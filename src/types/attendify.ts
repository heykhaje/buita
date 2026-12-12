export type UserRole = 'admin' | 'lecturer' | 'student';

export type AttendanceStatus = 'present' | 'permission' | 'sick' | 'absent';

export type SortField = 'nim' | 'full_name' | 'attendance_rate';
export type SortDirection = 'asc' | 'desc';

export interface SortOption {
  field: SortField;
  direction: SortDirection;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface Student {
  id: string;
  profile_id: string | null;
  nim: string;
  full_name: string;
  email: string | null;
  study_program: string | null;
  class_name: string | null;
  qr_code_hash: string | null;
  qr_registered_at: string | null;
  pin_hash: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Course {
  id: string;
  course_code: string;
  course_name: string;
  lecturer_id: string | null;
  class_name: string;
  semester: number;
  created_at: string;
}

export interface AttendanceSession {
  id: string;
  course_id: string;
  session_number: number;
  attendance_date: string;
  topic: string;
  created_by: string | null;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  session_id: string;
  student_id: string;
  status: AttendanceStatus;
  recorded_at: string;
  updated_at: string;
}

export interface QrLoginAttempt {
  id: string;
  student_id: string | null;
  success: boolean;
  attempted_at: string;
  failure_reason: string | null;
}

export interface StudentAttendanceStats {
  student: Student;
  totalSessions: number;
  presentCount: number;
  permissionCount: number;
  sickCount: number;
  absentCount: number;
  attendancePercentage: number;
}

export interface QrParserConfig {
  mode: 'auto' | 'raw_text' | 'url_param' | 'delimited' | 'json';
  urlParamKey: string;
  delimiter: string;
  delimiterIndex: number;
  jsonField: string;
  nimExtractRegex: string;
}

export interface ParsedKtmPayload {
  rawLength: number;
  detectedFormat: 'url' | 'json' | 'delimited' | 'text';
  extractedToken: string;
  extractedNimCandidate: string | null;
}

export interface AuthSession {
  role: UserRole;
  profile: Profile;
  studentId?: string;
  authenticatedAt: string;
  mode: 'supabase' | 'local';
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export type AppPageId =
  | 'login'
  | 'qr-scanner'
  | 'pin-verification'
  | 'dashboard'
  | 'students'
  | 'student-detail'
  | 'qr-registration'
  | 'courses'
  | 'lecturers'
  | 'attendance-sessions'
  | 'attendance-input'
  | 'attendance-history'
  | 'attendance-statistics'
  | 'student-profile'
  | 'settings';
