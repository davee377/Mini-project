import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Event, EventRegistration } from '../types';
import { 
  Calendar, 
  MapPin, 
  Clock, 
  Users, 
  ArrowLeft, 
  CheckCircle2,
  AlertCircle,
  Share2
} from 'lucide-react';
import { formatDate } from '../lib/utils';
import { QRCodeSVG } from 'qrcode.react';

export default function EventDetailsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState<Event | null>(null);
  const [registration, setRegistration] = useState<EventRegistration | null>(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      const { data: eventData } = await supabase
        .from('event')
        .select('*, club(*)')
        .eq('event_id', id)
        .single();

      if (eventData) setEvent(eventData);

      if (user?.student_id) {
        const { data: regData } = await supabase
          .from('event_registration')
          .select('*')
          .eq('event_id', id)
          .eq('student_id', user.student_id)
          .single();
        
        if (regData) setRegistration(regData);
      }

      setLoading(false);
    };

    fetchData();
  }, [id, user]);

  const handleRegister = async () => {
    if (!user?.student_id || !id) return;
    setRegistering(true);
    
    try {
      const { data, error } = await supabase
        .from('event_registration')
        .insert({
          student_id: user.student_id,
          event_id: parseInt(id),
          status: 'registered'
        })
        .select()
        .single();

      if (error) throw error;
      setRegistration(data);
    } catch (err) {
      console.error(err);
      alert('Failed to register for event.');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) return <div className="animate-pulse space-y-8">
    <div className="h-64 bg-gray-200 rounded-2xl"></div>
    <div className="h-8 w-1/2 bg-gray-200 rounded"></div>
    <div className="h-32 bg-gray-200 rounded"></div>
  </div>;

  if (!event) return <div>Event not found.</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <button 
        onClick={() => navigate(-1)}
        className="flex items-center text-gray-500 hover:text-indigo-600 transition-colors"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back to Events
      </button>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header Image Placeholder */}
        <div className="h-64 bg-gradient-to-r from-indigo-500 to-purple-600 relative">
          <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black/60 to-transparent">
            <span className="px-3 py-1 bg-white/20 backdrop-blur-md text-white text-xs font-semibold rounded-full uppercase tracking-wider mb-4 inline-block">
              {event.club?.category}
            </span>
            <h1 className="text-4xl font-bold text-white">{event.event_name}</h1>
          </div>
        </div>

        <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-xl font-bold text-gray-900 mb-4">About the Event</h2>
              <p className="text-gray-600 leading-relaxed">
                {event.description}
              </p>
            </section>

            <section className="grid grid-cols-2 gap-6">
              <div className="flex items-start">
                <div className="p-2 bg-indigo-50 rounded-lg mr-4">
                  <Calendar className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Date</p>
                  <p className="text-gray-900 font-semibold">{formatDate(event.event_date)}</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="p-2 bg-indigo-50 rounded-lg mr-4">
                  <Clock className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Time</p>
                  <p className="text-gray-900 font-semibold">{event.event_time}</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="p-2 bg-indigo-50 rounded-lg mr-4">
                  <MapPin className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Venue</p>
                  <p className="text-gray-900 font-semibold">{event.venue}</p>
                </div>
              </div>
              <div className="flex items-start">
                <div className="p-2 bg-indigo-50 rounded-lg mr-4">
                  <Users className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Club</p>
                  <p className="text-gray-900 font-semibold">{event.club?.club_name}</p>
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
              {registration ? (
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10 text-green-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900">You're Registered!</h3>
                  <p className="text-sm text-gray-500">Scan this QR code at the venue for attendance.</p>
                  <div className="bg-white p-4 rounded-lg shadow-sm inline-block">
                    <QRCodeSVG 
                      value={`attendance:${event.event_id}:${user?.student_id}`} 
                      size={150}
                    />
                  </div>
                  <p className="text-xs text-gray-400 font-mono">REG ID: {registration.reg_id}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-gray-900">Registration</h3>
                  <p className="text-sm text-gray-500">Join this event to earn participation points and certificates.</p>
                  <button 
                    onClick={handleRegister}
                    disabled={registering}
                    className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
                  >
                    {registering ? 'Registering...' : 'Register Now'}
                  </button>
                  <div className="flex items-center text-xs text-amber-600 bg-amber-50 p-2 rounded border border-amber-100">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    Limited seats available!
                  </div>
                </div>
              )}
            </div>

            <button className="w-full flex items-center justify-center py-3 border border-gray-200 rounded-xl font-medium text-gray-600 hover:bg-gray-50 transition-colors">
              <Share2 className="w-5 h-5 mr-2" />
              Share Event
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
