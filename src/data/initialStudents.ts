import { Course, Profile, Student } from '../types/attendify';

const SEED_TIMESTAMP = '2026-09-01T08:00:00.000Z';

export const INITIAL_STUDENTS: Student[] = [
  { nim: '251011400109', full_name: 'Arya Putra Sadewa' },
  { nim: '251011401560', full_name: 'Muhammad Sulta Hafiz' },
  { nim: '251011400095', full_name: 'Ahmad Rifaldo' },
  { nim: '251011401267', full_name: 'Rohmat Fajaruddin' },
  { nim: '251011400106', full_name: 'Gerry Yan' },
  { nim: '251011400118', full_name: 'Ulul Azmi' },
  { nim: '251011401274', full_name: 'Damar Alamsyah' },
  { nim: '251011400124', full_name: 'Adji Prasetyo' },
  { nim: '251011400120', full_name: 'Aisyah Alya Khumaira' },
  { nim: '251011400145', full_name: 'Tiara Ajeng Rachmawati Andryana' },
  { nim: '251011400108', full_name: 'Muhammad Alamsyah' },
  { nim: '251011401986', full_name: 'Arjuna Islami Putra' },
  { nim: '251011400130', full_name: 'Rakan Daffa Syadat' },
  { nim: '251011401276', full_name: 'Muhammad Rizqi Pratama' },
  { nim: '251011401687', full_name: 'Muhamad Fadel Annasyeh' },
  { nim: '221011403065', full_name: 'Affan Shuja' },
  { nim: '251011400133', full_name: 'Satrio Pambudi Sadewo' },
  { nim: '251011401268', full_name: 'Jaysen Syahputra Tibgsantoso' },
  { nim: '251011402533', full_name: 'Wikall Yurendy Pratama' },
  { nim: '251011400104', full_name: 'Kelvin Almustawa' },
  { nim: '251011401266', full_name: 'Nesya Lestari Handayani' },
  { nim: '251011400119', full_name: 'Ani Geatri' },
  { nim: '251011400245', full_name: 'Muhammad Afriansyah' },
  { nim: '251011401575', full_name: 'Muhamad Tirta Febi Fadilah' },
  { nim: '251011401402', full_name: 'Tiara' },
  { nim: '251011402050', full_name: 'Maya Evi Apriliya' },
  { nim: '251011400135', full_name: 'Eri Java Aryanto' },
  { nim: '251011401406', full_name: 'Muhamad Az Zahari' },
  { nim: '251011400701', full_name: 'Arjuna Zaidan Zidna Fann' }
].map((entry, idx) => ({
  id: `00000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
  profile_id: null,
  nim: entry.nim,
  full_name: entry.full_name,
  email: null,
  study_program: null,
  class_name: null,
  qr_code_hash: null,
  qr_registered_at: null,
  pin_hash: null,
  is_active: true,
  created_at: SEED_TIMESTAMP,
  updated_at: SEED_TIMESTAMP
}));

export const INITIAL_PROFILES: Profile[] = [
  {
    id: '10000000-0000-4000-8000-000000000001',
    full_name: 'Administrator Akademik',
    email: 'admin@attendify.example.com',
    role: 'admin',
    created_at: SEED_TIMESTAMP
  },
  {
    id: '10000000-0000-4000-8000-000000000002',
    full_name: 'Dosen Pengampu (Contoh)',
    email: 'dosen@attendify.example.com',
    role: 'lecturer',
    created_at: SEED_TIMESTAMP
  }
];

export const INITIAL_COURSES: Course[] = [
  {
    id: '20000000-0000-4000-8000-000000000001',
    course_code: 'IF-201',
    course_name: 'Algoritma dan Struktur Data',
    lecturer_id: '10000000-0000-4000-8000-000000000002',
    class_name: '01TPLP001',
    semester: 3,
    created_at: SEED_TIMESTAMP
  }
];
