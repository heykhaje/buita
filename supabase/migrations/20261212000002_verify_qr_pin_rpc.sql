-- Attendify: server-side KTM QR + PIN verification as a SECURITY DEFINER RPC.
-- Allows anon/authenticated clients to verify the hashed QR payload and PIN
-- without exposing hashes and without requiring a service role key.

CREATE OR REPLACE FUNCTION public.verify_qr_pin(
    p_step TEXT,
    p_qr_hash TEXT,
    p_pin TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
    v_student public.students%ROWTYPE;
    v_found BOOLEAN := FALSE;
    v_failures INTEGER := 0;
    v_pin_hash TEXT;
    v_uid UUID := auth.uid();
    v_profile_id UUID;
BEGIN
    IF p_qr_hash IS NULL OR p_qr_hash !~* '^[a-f0-9]{64}$' THEN
        RETURN jsonb_build_object('error', 'Payload hash QR tidak valid.');
    END IF;

    SELECT * INTO v_student
      FROM public.students
     WHERE qr_code_hash = lower(p_qr_hash)
     LIMIT 1;
    v_found := FOUND;

    IF NOT v_found OR v_student.is_active IS NOT TRUE THEN
        INSERT INTO public.qr_login_attempts (student_id, success, failure_reason)
        VALUES (
            CASE WHEN v_found THEN v_student.id ELSE NULL END,
            FALSE,
            CASE WHEN v_found THEN 'student_inactive' ELSE 'qr_not_registered' END
        );
        RETURN jsonb_build_object(
            'error', 'QR KTM tidak terdaftar. Silakan hubungi administrator.'
        );
    END IF;

    SELECT COUNT(*) INTO v_failures
      FROM public.qr_login_attempts
     WHERE student_id = v_student.id
       AND success = FALSE
       AND attempted_at >= NOW() - INTERVAL '15 minutes';

    IF v_failures >= 5 THEN
        RETURN jsonb_build_object(
            'error', 'Terlalu banyak percobaan gagal. Silakan tunggu 15 menit atau hubungi administrator.'
        );
    END IF;

    IF p_step = 'verify_qr' THEN
        RETURN jsonb_build_object(
            'verified', TRUE,
            'student', jsonb_build_object(
                'id', v_student.id,
                'nim', v_student.nim,
                'full_name', v_student.full_name,
                'study_program', v_student.study_program,
                'class_name', v_student.class_name,
                'has_pin', v_student.pin_hash IS NOT NULL
            )
        );
    END IF;

    IF p_pin IS NULL OR p_pin !~ '^[0-9]{6}$' THEN
        RETURN jsonb_build_object('error', 'PIN harus berupa 6 digit angka.');
    END IF;

    v_pin_hash := encode(digest(v_student.nim || ':' || p_pin, 'sha256'), 'hex');

    IF v_student.pin_hash IS NULL OR v_pin_hash <> v_student.pin_hash THEN
        INSERT INTO public.qr_login_attempts (student_id, success, failure_reason)
        VALUES (v_student.id, FALSE, 'invalid_pin');
        RETURN jsonb_build_object('error', 'PIN yang Anda masukkan tidak sesuai.');
    END IF;

    v_profile_id := v_student.profile_id;

    IF v_uid IS NOT NULL THEN
        INSERT INTO public.profiles (id, full_name, email, role)
        VALUES (
            v_uid,
            v_student.full_name,
            v_uid::TEXT || '@student.attendify.local',
            'student'
        )
        ON CONFLICT (id) DO UPDATE
            SET full_name = EXCLUDED.full_name,
                role = EXCLUDED.role;
        UPDATE public.students SET profile_id = v_uid WHERE id = v_student.id;
        v_profile_id := v_uid;
    END IF;

    INSERT INTO public.qr_login_attempts (student_id, success, failure_reason)
    VALUES (v_student.id, TRUE, NULL);

    RETURN jsonb_build_object(
        'authenticated', TRUE,
        'student', jsonb_build_object(
            'id', v_student.id,
            'nim', v_student.nim,
            'full_name', v_student.full_name,
            'study_program', v_student.study_program,
            'class_name', v_student.class_name,
            'profile_id', v_profile_id
        )
    );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_qr_pin(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_qr_pin(TEXT, TEXT, TEXT) TO anon, authenticated;
