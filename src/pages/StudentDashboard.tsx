import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Event, EventRegistration, Certificate } from '../types';
import EventCard from '../components/EventCard';
import { 
  Calendar, 
  Award, 
  TrendingUp, 
  Clock,
  ChevronRight,
  FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState<EventRegistration[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [stats, setStats] = useState({
    registered: 0,
    attended: 0,
    certificates: 0
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.student_id) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        // Fetch registrations
        const { data: regs } = await supabase
          .from('event_registration')
          .select('*, event(*, club(*))')
          .eq('student_id', user.student_id)
          .eq('status', 'registered');
        
        if (regs) setUpcomingEvents(regs);

        // Fetch certificates
        const { data: certs } = await supabase
          .from('certificate')
          .select('*, event(*)')
          .eq('student_id', user.student_id)
          .eq('status', 'approved');
        
        if (certs) setCertificates(certs);

        // Fetch attendance for stats
        const { count: attendedCount } = await supabase
          .from('attendance')
          .select('*', { count: 'exact', head: true })
          .eq('student_id', user.student_id)
          .eq('status', 'present');

        setStats({
          registered: regs?.length || 0,
          attended: attendedCount || 0,
          certificates: certs?.length || 0
        });
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
        <p className="text-gray-500 mt-1">Here's what's happening with your clubs and events.</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-blue-50 rounded-lg">
              <Calendar className="w-6 h-6 text-blue-600" />
            </div>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-full">+2 this week</span>
          </div>
          <p className="text-sm font-medium text-gray-500">Registered Events</p>
          <p className="text-2xl font-bold text-gray-900">{stats.registered}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-green-50 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded-full">85% rate</span>
          </div>
          <p className="text-sm font-medium text-gray-500">Events Attended</p>
          <p className="text-2xl font-bold text-gray-900">{stats.attended}</p>
        </div>

        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Award className="w-6 h-6 text-purple-600" />
            </div>
            <span className="text-xs font-medium text-purple-600 bg-purple-50 px-2 py-1 rounded-full">Verified</span>
          </div>
          <p className="text-sm font-medium text-gray-500">Certificates Earned</p>
          <p className="text-2xl font-bold text-gray-900">{stats.certificates}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upcoming Events */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Your Upcoming Events</h2>
            <Link to="/events" className="text-sm font-medium text-indigo-600 hover:text-indigo-700 flex items-center">
              Browse More <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {upcomingEvents.length > 0 ? (
              upcomingEvents.map((reg) => (
                reg.event && <EventCard key={reg.reg_id} event={reg.event} />
              ))
            ) : (
              <div className="col-span-2 bg-gray-50 border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No upcoming events. Time to join some clubs!</p>
                <Link to="/events" className="mt-4 inline-block text-indigo-600 font-medium">Explore Events</Link>
              </div>
            )}
          </div>
        </div>

        {/* Recent Activity & Certificates */}
        <div className="space-y-6">
          <h2 className="text-xl font-bold text-gray-900">Recent Certificates</h2>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm divide-y divide-gray-100">
            {certificates.length > 0 ? (
              certificates.map((cert) => (
                <div key={cert.certificate_id} className="p-4 flex items-center hover:bg-gray-50 transition-colors">
                  <div className="p-2 bg-indigo-50 rounded-lg mr-4">
                    <Award className="w-5 h-5 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{cert.event?.event_name}</p>
                    <p className="text-xs text-gray-500">Issued on {new Date(cert.issued_date).toLocaleDateString()}</p>
                  </div>
                  <Link to={`/certificates/${cert.certificate_id}`} className="p-2 text-gray-400 hover:text-indigo-600">
                    <ChevronRight className="w-5 h-5" />
                  </Link>
                </div>
              ))
            ) : (
              <div className="p-8 text-center">
                <Award className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No certificates yet.</p>
              </div>
            )}
          </div>

          <h2 className="text-xl font-bold text-gray-900">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-3">
            <Link to="/organizer/create-event" className="flex items-center p-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors">
              <Clock className="w-5 h-5 mr-3" />
              <span className="font-medium">Organize an Event</span>
            </Link>
            <Link to="/duty-leave" className="flex items-center p-4 bg-white border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors">
              <FileText className="w-5 h-5 mr-3 text-indigo-600" />
              <span className="font-medium">Apply for Duty Leave</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
