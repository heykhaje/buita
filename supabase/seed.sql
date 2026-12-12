-- Attendify Initial Seed Data (29 Students)
-- Idempotent seed: safe to run repeatedly without duplicate NIMs.

INSERT INTO public.students
    (nim, full_name, is_active)
VALUES
    ('251011400109', 'Arya Putra Sadewa', true),
    ('251011401560', 'Muhammad Sulta Hafiz', true),
    ('251011400095', 'Ahmad Rifaldo', true),
    ('251011401267', 'Rohmat Fajaruddin', true),
    ('251011400106', 'Gerry Yan', true),
    ('251011400118', 'Ulul Azmi', true),
    ('251011401274', 'Damar Alamsyah', true),
    ('251011400124', 'Adji Prasetyo', true),
    ('251011400120', 'Aisyah Alya Khumaira', true),
    ('251011400145', 'Tiara Ajeng Rachmawati Andryana', true),
    ('251011400108', 'Muhammad Alamsyah', true),
    ('251011401986', 'Arjuna Islami Putra', true),
    ('251011400130', 'Rakan Daffa Syadat', true),
    ('251011401276', 'Muhammad Rizqi Pratama', true),
    ('251011401687', 'Muhamad Fadel Annasyeh', true),
    ('221011403065', 'Affan Shuja', true),
    ('251011400133', 'Satrio Pambudi Sadewo', true),
    ('251011401268', 'Jaysen Syahputra Tibgsantoso', true),
    ('251011402533', 'Wikall Yurendy Pratama', true),
    ('251011400104', 'Kelvin Almustawa', true),
    ('251011401266', 'Nesya Lestari Handayani', true),
    ('251011400119', 'Ani Geatri', true),
    ('251011400245', 'Muhammad Afriansyah', true),
    ('251011401575', 'Muhamad Tirta Febi Fadilah', true),
    ('251011401402', 'Tiara', true),
    ('251011402050', 'Maya Evi Apriliya', true),
    ('251011400135', 'Eri Java Aryanto', true),
    ('251011401406', 'Muhamad Az Zahari', true),
    ('251011400701', 'Arjuna Zaidan Zidna Fann', true)
ON CONFLICT (nim)
DO UPDATE SET
    full_name = EXCLUDED.full_name,
    is_active = EXCLUDED.is_active,
    updated_at = NOW();
