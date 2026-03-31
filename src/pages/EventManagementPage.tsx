import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Event, Attendance, UserProfile } from '../types';
import { 
  Settings, 
  Users, 
  CheckCircle2, 
  Clock, 
  MoreVertical,
  Search,
  ExternalLink,
  Award,
  Send,
  X
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EventManagementPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [attendees, setAttendees] = useState<(Attendance & { student: any, certificate?: any })[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [certificateTemplate, setCertificateTemplate] = useState('https://picsum.photos/seed/cert-template/800/600');

  const templates = [
    { id: 'standard', name: 'Standard Academic', url: 'https://picsum.photos/seed/standard/800/600' },
    { id: 'modern', name: 'Modern Achievement', url: 'https://picsum.photos/seed/modern/800/600' },
    { id: 'classic', name: 'Classic Excellence', url: 'https://picsum.photos/seed/classic/800/600' },
  ];

  useEffect(() => {
    if (!user?.student_id) return;
    const fetchEvents = async () => {
      const { data } = await supabase
        .from('event')
        .select('*, club(*)')
        .eq('created_by', user.student_id);
      
      if (data) setEvents(data);
      setLoading(false);
    };
    fetchEvents();
  }, [user]);

  const viewAttendees = async (event: Event) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
    
    // Fetch attendance and check if certificates already exist
    const { data: attendanceData } = await supabase
      .from('attendance')
      .select('*, student(*)')
      .eq('event_id', event.event_id)
      .eq('status', 'present');
    
    if (attendanceData) {
      const { data: certData } = await supabase
        .from('certificate')
        .select('*')
        .eq('event_id', event.event_id);

      const attendeesWithCerts = attendanceData.map(att => ({
        ...att,
        certificate: certData?.find(c => c.student_id === att.student_id)
      }));
      
      setAttendees(attendeesWithCerts);
    }
  };

  const requestCertificates = async () => {
    if (!selectedEvent) return;
    setIsSending(true);
    try {
      // 1. Ensure we have the club data and the teacher ID
      let teacherId = selectedEvent.club?.created_by;
      
      if (!teacherId) {
        // Try to fetch club data if missing
        const { data: clubData, error: clubError } = await supabase
          .from('club')
          .select('created_by')
          .eq('club_id', selectedEvent.club_id)
          .single();
        
        if (clubError || !clubData) {
          throw new Error('Could not find the teacher-in-charge for this club. Please contact support.');
        }
        teacherId = clubData.created_by;
      }

      // 2. Create pending certificates only for those who don't have one yet
      const pendingAttendees = attendees.filter(att => !att.certificate);
      
      if (pendingAttendees.length === 0) {
        alert('All attendees already have certificate requests.');
        setIsSending(false);
        return;
      }

      const certs = pendingAttendees.map(att => ({
        student_id: att.student_id,
        event_id: selectedEvent.event_id,
        status: 'pending',
        certificate_url: certificateTemplate,
        issued_date: new Date().toISOString().split('T')[0],
        approved_by: teacherId
      }));

      // Use insert instead of upsert to be safer if unique constraints aren't perfect
      // or just use upsert if we want to overwrite. 
      // Given we filtered by !att.certificate, insert should be fine.
      const { error } = await supabase.from('certificate').insert(certs);
      
      if (error) {
        // If it fails due to duplicates, it might be because someone else requested or a race condition
        console.error('Insert error:', error);
        if (error.code === '23505') { // Unique violation
          throw new Error('Some certificate requests already exist. Please refresh and try again.');
        }
        throw error;
      }

      alert(`Certificate requests for ${pendingAttendees.length} students sent to the faculty advisor!`);
      
      // Refresh attendees list
      await viewAttendees(selectedEvent);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to send certificate requests.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Manage Your Events</h1>
          <p className="text-gray-500 mt-1">Track registrations and attendance for events you organize.</p>
        </div>
        <Link to="/organizer/create-event" className="px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 transition-colors">
          Create New Event
        </Link>
      </header>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="text" 
              placeholder="Filter events..." 
              className="pl-9 pr-4 py-1.5 border border-gray-300 rounded-lg text-sm outline-none w-full"
            />
          </div>
        </div>

        <table className="w-full text-left">
          <thead className="bg-gray-50 text-xs font-bold text-gray-500 uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4">Event Details</th>
              <th className="px-6 py-4">Club</th>
              <th className="px-6 py-4">Date</th>
              <th className="px-6 py-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {events.length > 0 ? events.map((event) => (
              <tr key={event.event_id} className="hover:bg-gray-50 transition-colors">
                <td className="px-6 py-4">
                  <p className="text-sm font-bold text-gray-900">{event.event_name}</p>
                  <p className="text-xs text-gray-500">{event.venue}</p>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">{event.club?.club_name}</td>
                <td className="px-6 py-4 text-sm text-gray-600">{new Date(event.event_date).toLocaleDateString()}</td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => viewAttendees(event)}
                      className="flex items-center px-3 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg hover:bg-indigo-100 transition-colors"
                    >
                      <Users className="w-4 h-4 mr-1.5" />
                      Attendees
                    </button>
                    <Link to={`/events/${event.event_id}`} className="p-2 text-gray-400 hover:text-indigo-600">
                      <ExternalLink className="w-4 h-4" />
                    </Link>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                  You haven't organized any events yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Attendees Modal */}
      {isModalOpen && selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <div>
                <h2 className="text-xl font-bold text-gray-900">Attendees: {selectedEvent.event_name}</h2>
                <p className="text-sm text-gray-500">List of students verified via QR scan.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6">
              {attendees.length > 0 ? (
                <div className="space-y-3">
                  {attendees.map((att) => (
                    <div key={att.attendance_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold mr-3 text-xs">
                          {att.student?.name?.[0]}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-900">{att.student?.name}</p>
                          <p className="text-xs text-gray-500">{att.student?.branch} • Year {att.student?.year}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {att.certificate ? (
                          <span className={`px-2 py-1 text-[10px] font-bold rounded-full uppercase ${
                            att.certificate.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {att.certificate.status === 'approved' ? 'Issued' : 'Pending Approval'}
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-[10px] font-bold rounded-full uppercase">Verified</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Users className="w-12 h-12 text-gray-200 mx-auto mb-4" />
                  <p className="text-gray-500">No attendance records found for this event.</p>
                </div>
              )}
            </div>

            <div className="p-6 bg-gray-50 border-t border-gray-100 space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Select Certificate Template</label>
                <div className="grid grid-cols-3 gap-3">
                  {templates.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setCertificateTemplate(t.url)}
                      className={`p-2 border rounded-lg text-xs font-medium transition-all ${
                        certificateTemplate === t.url 
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm' 
                          : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-300'
                      }`}
                    >
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-between items-center pt-2">
                <div className="text-sm text-gray-500">
                  <span className="font-bold text-gray-900">{attendees.length}</span> present • 
                  <span className="font-bold text-indigo-600 ml-1">{attendees.filter(a => !a.certificate).length}</span> to request
                </div>
                <button
                  onClick={requestCertificates}
                  disabled={attendees.filter(a => !a.certificate).length === 0 || isSending}
                  className="flex items-center px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                  {isSending ? 'Sending...' : (
                    <>
                      <Award className="w-5 h-5 mr-2" />
                      Send to Teacher
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

