import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Database, Loader2, CheckCircle, AlertCircle } from 'lucide-react';

export default function SeedData() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  const seedDatabase = async () => {
    setLoading(true);
    setStatus(null);

    try {
      // 1. Seed Teachers
      const { data: teachers, error: teacherError } = await supabase.from('teacher').insert([
        { name: 'Dr. Sarah Smith', email: 'sarah.smith@university.edu', password: 'password123', department: 'Computer Science' },
        { name: 'Prof. James Wilson', email: 'james.wilson@university.edu', password: 'password123', department: 'Electronics' }
      ]).select();

      if (teacherError) throw teacherError;

      // 2. Seed Students
      const { data: students, error: studentError } = await supabase.from('student').insert([
        { name: 'Alice Johnson', email: 'alice@university.edu', password: 'password123', branch: 'CS', year: 3 },
        { name: 'Bob Miller', email: 'bob@university.edu', password: 'password123', branch: 'CS', year: 2 },
        { name: 'Charlie Davis', email: 'charlie@university.edu', password: 'password123', branch: 'EC', year: 4 },
        { name: 'Diana Prince', email: 'diana@university.edu', password: 'password123', branch: 'ME', year: 1 },
        { name: 'Ethan Hunt', email: 'ethan@university.edu', password: 'password123', branch: 'CS', year: 3 }
      ]).select();

      if (studentError) throw studentError;

      // 3. Seed Admins
      const { error: adminError } = await supabase.from('admin').insert([
        { name: 'System Admin', email: 'admin@university.edu', password: 'password123' }
      ]);

      if (adminError) throw adminError;

      // 4. Seed Clubs
      const { data: clubs, error: clubError } = await supabase.from('club').insert([
        { club_name: 'Coding Club', description: 'Mastering algorithms and competitive programming.', created_by: teachers[0].teacher_id, category: 'tech' },
        { club_name: 'Robotics Society', description: 'Building the future of automation.', created_by: teachers[1].teacher_id, category: 'tech' },
        { club_name: 'Cultural Hub', description: 'Celebrating diversity through arts and music.', created_by: teachers[0].teacher_id, category: 'cultural' }
      ]).select();

      if (clubError) throw clubError;

      // 5. Seed Events
      const { data: events, error: eventError } = await supabase.from('event').insert([
        { event_name: 'Hackathon 2024', club_id: clubs[0].club_id, event_date: '2024-05-15', event_time: '09:00', venue: 'Main Lab', description: '24-hour coding challenge.', created_by: students[0].student_id },
        { event_name: 'Robo-Wars', club_id: clubs[1].club_id, event_date: '2024-06-10', event_time: '10:00', venue: 'Sports Complex', description: 'Battle of the bots.', created_by: students[2].student_id },
        { event_name: 'Cultural Fest', club_id: clubs[2].club_id, event_date: '2024-04-20', event_time: '18:00', venue: 'Open Theater', description: 'Annual cultural extravaganza.', created_by: students[1].student_id },
        { event_name: 'AI Workshop', club_id: clubs[0].club_id, event_date: '2024-05-20', event_time: '14:00', venue: 'Seminar Hall', description: 'Introduction to Generative AI.', created_by: students[0].student_id },
        { event_name: 'Circuit Design', club_id: clubs[1].club_id, event_date: '2024-06-15', event_time: '11:00', venue: 'EC Lab', description: 'Hands-on circuit building.', created_by: students[2].student_id }
      ]).select();

      if (eventError) throw eventError;

      // 6. Seed Registrations
      const { data: regs, error: regError } = await supabase.from('event_registration').insert([
        { student_id: students[0].student_id, event_id: events[1].event_id, status: 'registered' },
        { student_id: students[1].student_id, event_id: events[0].event_id, status: 'registered' },
        { student_id: students[2].student_id, event_id: events[0].event_id, status: 'registered' },
        { student_id: students[3].student_id, event_id: events[2].event_id, status: 'registered' },
        { student_id: students[4].student_id, event_id: events[0].event_id, status: 'registered' }
      ]).select();

      if (regError) throw regError;

      // 7. Seed Attendance
      const { error: attError } = await supabase.from('attendance').insert([
        { student_id: students[1].student_id, event_id: events[0].event_id, status: 'present' },
        { student_id: students[2].student_id, event_id: events[0].event_id, status: 'present' }
      ]);

      if (attError) throw attError;

      // 8. Seed Duty Leaves
      const { error: dlError } = await supabase.from('duty_leave').insert([
        { student_id: students[1].student_id, event_id: events[0].event_id, reason: 'Organizing Hackathon', status: 'pending' },
        { student_id: students[2].student_id, event_id: events[0].event_id, reason: 'Participant in Hackathon', status: 'approved', approved_by: teachers[0].teacher_id }
      ]);

      if (dlError) throw dlError;
      
      // 9. Seed Certificates
      const { error: certError } = await supabase.from('certificate').insert([
        { 
          student_id: students[1].student_id, 
          event_id: events[0].event_id, 
          status: 'approved', 
          certificate_url: 'https://picsum.photos/seed/cert1/800/600',
          issued_date: '2024-05-16',
          approved_by: teachers[0].teacher_id,
          signed_certificate_url: 'https://picsum.photos/seed/sig1/200/80'
        },
        { 
          student_id: students[2].student_id, 
          event_id: events[0].event_id, 
          status: 'pending', 
          certificate_url: 'https://picsum.photos/seed/cert2/800/600',
          issued_date: '2024-05-16',
          approved_by: teachers[0].teacher_id
        }
      ]);

      if (certError) throw certError;

      setStatus({ type: 'success', message: 'Database populated successfully!' });
    } catch (err: any) {
      console.error(err);
      setStatus({ type: 'error', message: err.message || 'Failed to seed database.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm space-y-4">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-indigo-50 rounded-lg">
          <Database className="w-6 h-6 text-indigo-600" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-gray-900">Seed Database</h3>
          <p className="text-sm text-gray-500 text-left">Populate all tables with sample data for testing.</p>
        </div>
      </div>

      {status && (
        <div className={`p-3 rounded-lg flex items-center text-sm ${
          status.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'
        }`}>
          {status.type === 'success' ? <CheckCircle className="w-4 h-4 mr-2" /> : <AlertCircle className="w-4 h-4 mr-2" />}
          {status.message}
        </div>
      )}

      <button
        onClick={seedDatabase}
        disabled={loading}
        className="w-full flex items-center justify-center px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Seeding...
          </>
        ) : (
          'Populate Tables'
        )}
      </button>
    </div>
  );
}
