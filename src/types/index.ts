export type UserRole = 'student' | 'teacher' | 'admin' | 'alumni' | 'organizer';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  student_id?: number;
  teacher_id?: number;
  admin_id?: number;
  branch?: string;
  year?: number;
  phone?: string;
}

export interface Club {
  club_id: number;
  club_name: string;
  description: string;
  created_by: number;
  category: 'tech' | 'cultural' | 'sports';
}

export interface Event {
  event_id: number;
  event_name: string;
  club_id: number;
  event_date: string;
  event_time: string;
  venue: string;
  description: string;
  created_by: number;
  club?: Club;
}

export interface EventRegistration {
  reg_id: number;
  student_id: number;
  event_id: number;
  status: 'registered' | 'cancelled';
  event?: Event;
}

export interface Attendance {
  attendance_id: number;
  student_id: number;
  event_id: number;
  status: 'present' | 'absent';
}

export interface Certificate {
  certificate_id: number;
  student_id: number;
  event_id: number;
  certificate_url: string;
  issued_date: string;
  approved_by: number;
  status: 'pending' | 'approved';
  signed_certificate_url?: string;
  event?: Event;
  teacher?: {
    name: string;
    department: string;
  };
  student?: {
    name: string;
    branch: string;
    year: number;
  };
}

export interface DutyLeave {
  leave_id: number;
  student_id: number;
  event_id: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  approved_by?: number;
  event?: Event;
  student?: {
    name: string;
    branch: string;
    year: number;
  };
}
