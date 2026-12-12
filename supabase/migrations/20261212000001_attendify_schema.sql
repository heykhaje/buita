-- Attendify v2.0 Database Schema & RLS Policies
-- PostgreSQL / Supabase Migration

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (linked to Supabase Auth users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'lecturer', 'student')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Students
CREATE TABLE IF NOT EXISTS public.students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    profile_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    nim VARCHAR(12) UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT NULL,
    study_program TEXT NULL,
    class_name TEXT NULL,
    qr_code_hash TEXT NULL UNIQUE,
    qr_registered_at TIMESTAMPTZ NULL,
    pin_hash TEXT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT students_nim_format_chk CHECK (nim ~ '^[0-9]{12}$')
);

-- 3. Courses
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_code VARCHAR(24) UNIQUE NOT NULL,
    course_name TEXT NOT NULL,
    lecturer_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    class_name TEXT NOT NULL,
    semester INTEGER NOT NULL CHECK (semester >= 1 AND semester <= 14),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Attendance Sessions
CREATE TABLE IF NOT EXISTS public.attendance_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    session_number INTEGER NOT NULL CHECK (session_number >= 1),
    attendance_date DATE NOT NULL,
    topic TEXT NOT NULL,
    created_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT attendance_sessions_course_num_uniq UNIQUE (course_id, session_number)
);

-- 5. Attendance Records
CREATE TABLE IF NOT EXISTS public.attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.attendance_sessions(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    status TEXT NOT NULL CHECK (status IN ('present', 'permission', 'sick', 'absent')),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT attendance_records_session_student_uniq UNIQUE (session_id, student_id)
);

-- 6. QR Login Attempts (audit & rate-limiting, zero plaintext QR/PIN)
CREATE TABLE IF NOT EXISTS public.qr_login_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NULL REFERENCES public.students(id) ON DELETE SET NULL,
    success BOOLEAN NOT NULL,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    failure_reason TEXT NULL
);

-- Updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
    BEFORE UPDATE ON public.students
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_attendance_records_updated_at ON public.attendance_records;
CREATE TRIGGER trg_attendance_records_updated_at
    BEFORE UPDATE ON public.attendance_records
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper function to inspect current user's role safely
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

-- Enable Row Level Security across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_login_attempts ENABLE ROW LEVEL SECURITY;

-- Policies: profiles
CREATE POLICY "profiles_select_own_or_admin"
    ON public.profiles FOR SELECT
    USING (id = auth.uid() OR public.get_user_role() IN ('admin', 'lecturer'));

CREATE POLICY "profiles_admin_all"
    ON public.profiles FOR ALL
    USING (public.get_user_role() = 'admin')
    WITH CHECK (public.get_user_role() = 'admin');

-- Policies: students
CREATE POLICY "students_select_authorized"
    ON public.students FOR SELECT
    USING (
        public.get_user_role() IN ('admin', 'lecturer')
        OR profile_id = auth.uid()
    );

CREATE POLICY "students_admin_manage"
    ON public.students FOR ALL
    USING (public.get_user_role() = 'admin')
    WITH CHECK (public.get_user_role() = 'admin');

-- Policies: courses
CREATE POLICY "courses_select_authenticated"
    ON public.courses FOR SELECT
    USING (auth.uid() IS NOT NULL);

CREATE POLICY "courses_admin_or_assigned_lecturer"
    ON public.courses FOR ALL
    USING (
        public.get_user_role() = 'admin'
        OR (public.get_user_role() = 'lecturer' AND lecturer_id = auth.uid())
    )
    WITH CHECK (
        public.get_user_role() = 'admin'
        OR (public.get_user_role() = 'lecturer' AND lecturer_id = auth.uid())
    );

-- Policies: attendance_sessions
CREATE POLICY "sessions_select_authenticated"
    ON public.attendance_sessions FOR SELECT
    USING (auth.uid() IS NOT NULL);

CREATE POLICY "sessions_admin_or_lecturer_manage"
    ON public.attendance_sessions FOR ALL
    USING (public.get_user_role() IN ('admin', 'lecturer'))
    WITH CHECK (public.get_user_role() IN ('admin', 'lecturer'));

-- Policies: attendance_records (students can read own records only, never write)
CREATE POLICY "records_select_authorized"
    ON public.attendance_records FOR SELECT
    USING (
        public.get_user_role() IN ('admin', 'lecturer')
        OR EXISTS (
            SELECT 1 FROM public.students s
            WHERE s.id = attendance_records.student_id AND s.profile_id = auth.uid()
        )
    );

CREATE POLICY "records_admin_or_lecturer_write"
    ON public.attendance_records FOR INSERT
    WITH CHECK (public.get_user_role() IN ('admin', 'lecturer'));

CREATE POLICY "records_admin_or_lecturer_update"
    ON public.attendance_records FOR UPDATE
    USING (public.get_user_role() IN ('admin', 'lecturer'))
    WITH CHECK (public.get_user_role() IN ('admin', 'lecturer'));

CREATE POLICY "records_admin_delete"
    ON public.attendance_records FOR DELETE
    USING (public.get_user_role() = 'admin');

-- Policies: qr_login_attempts (strictly admin only; Edge Function uses service role)
CREATE POLICY "qr_attempts_admin_select"
    ON public.qr_login_attempts FOR SELECT
    USING (public.get_user_role() = 'admin');

-- 7. Role privileges (grants make tables reachable; RLS still restricts the rows)
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Anonymous clients may query these tables; RLS returns only what each policy allows.
GRANT SELECT ON public.students TO anon;
GRANT SELECT ON public.profiles TO anon;
GRANT SELECT ON public.courses TO anon;
GRANT SELECT ON public.attendance_sessions TO anon;
GRANT SELECT ON public.attendance_records TO anon;

-- Signed-in staff: RLS policies decide which rows they may read or write.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.students TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.courses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.attendance_records TO authenticated;
GRANT SELECT ON public.qr_login_attempts TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_user_role() TO anon, authenticated;

