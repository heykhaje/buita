// Supabase Edge Function: verify-qr-pin
// Verifies a hashed KTM QR payload and 6-digit personal PIN with rate limiting.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type'
};

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MINUTES = 15;

async function sha256Hex(value: string): Promise<string> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceRoleKey) {
      return new Response(
        JSON.stringify({ error: 'Konfigurasi server Supabase belum lengkap.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const body = await req.json();
    const step = body?.step as 'verify_qr' | 'verify_pin';
    const qrHash = String(body?.qr_hash ?? '').trim();

    if (!qrHash || !/^[a-f0-9]{64}$/i.test(qrHash)) {
      return new Response(
        JSON.stringify({ error: 'Payload hash QR tidak valid.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { data: student, error: lookupError } = await adminClient
      .from('students')
      .select('id, nim, full_name, study_program, class_name, qr_code_hash, pin_hash, is_active, profile_id')
      .eq('qr_code_hash', qrHash)
      .maybeSingle();

    if (lookupError) {
      throw lookupError;
    }

    if (!student || !student.is_active) {
      await adminClient.from('qr_login_attempts').insert({
        student_id: student?.id ?? null,
        success: false,
        failure_reason: !student ? 'qr_not_registered' : 'student_inactive'
      });

      return new Response(
        JSON.stringify({ error: 'QR KTM tidak terdaftar. Silakan hubungi administrator.' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const windowStart = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000).toISOString();
    const { count: recentFailures } = await adminClient
      .from('qr_login_attempts')
      .select('id', { count: 'exact', head: true })
      .eq('student_id', student.id)
      .eq('success', false)
      .gte('attempted_at', windowStart);

    if ((recentFailures ?? 0) >= MAX_FAILED_ATTEMPTS) {
      return new Response(
        JSON.stringify({
          error: 'Terlalu banyak percobaan gagal. Silakan tunggu 15 menit atau hubungi administrator.'
        }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (step === 'verify_qr') {
      return new Response(
        JSON.stringify({
          verified: true,
          student: {
            id: student.id,
            nim: student.nim,
            full_name: student.full_name,
            study_program: student.study_program,
            class_name: student.class_name,
            has_pin: Boolean(student.pin_hash)
          }
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const pin = String(body?.pin ?? '').trim();
    if (!/^[0-9]{6}$/.test(pin)) {
      return new Response(
        JSON.stringify({ error: 'PIN harus berupa 6 digit angka.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const computedPinHash = await sha256Hex(`${student.nim}:${pin}`);
    if (!student.pin_hash || computedPinHash !== student.pin_hash) {
      await adminClient.from('qr_login_attempts').insert({
        student_id: student.id,
        success: false,
        failure_reason: 'invalid_pin'
      });

      return new Response(
        JSON.stringify({ error: 'PIN yang Anda masukkan tidak sesuai.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Link the caller's (anonymous) Supabase session to this student so RLS lets
    // the authenticated student read only their own rows after login.
    let profileId: string | null = student.profile_id ?? null;
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (token) {
      try {
        const { data: userData } = await adminClient.auth.getUser(token);
        const uid = userData?.user?.id;
        if (uid) {
          await adminClient.from('profiles').upsert(
            {
              id: uid,
              full_name: student.full_name,
              email: `${uid}@student.attendify.local`,
              role: 'student'
            },
            { onConflict: 'id' }
          );
          await adminClient
            .from('students')
            .update({ profile_id: uid })
            .eq('id', student.id);
          profileId = uid;
        }
      } catch (linkError) {
        console.error(
          'link student session failed:',
          linkError instanceof Error ? linkError.message : 'Unknown error'
        );
      }
    }

    await adminClient.from('qr_login_attempts').insert({
      student_id: student.id,
      success: true,
      failure_reason: null
    });

    return new Response(
      JSON.stringify({
        authenticated: true,
        student: {
          id: student.id,
          nim: student.nim,
          full_name: student.full_name,
          study_program: student.study_program,
          class_name: student.class_name,
          profile_id: profileId
        }
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    console.error('verify-qr-pin error:', err instanceof Error ? err.message : 'Unknown error');
    return new Response(
      JSON.stringify({ error: 'Terjadi kesalahan saat memverifikasi KTM.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
