import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Event, DutyLeave } from '../types';
import { 
  FileText, 
  Calendar, 
  AlertCircle, 
  CheckCircle2, 
  Clock,
  Send,
  Loader2
} from 'lucide-react';

export default function DutyLeavePage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<Event[]>([]);
  const [myLeaves, setMyLeaves] = useState<DutyLeave[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    event_id: '',
    reason: ''
  });

  useEffect(() => {
    if (!user?.student_id) return;
    const fetchData = async () => {
      // Fetch events student is registered for
      const { data: regs } = await supabase
        .from('event_registration')
        .select('*, event(*)')
        .eq('student_id', user.student_id);
      
      if (regs) setEvents(regs.map(r => r.event).filter(Boolean) as Event[]);

      // Fetch existing leave requests
      const { data: leaves } = await supabase
        .from('duty_leave')
        .select('*, event(*)')
        .eq('student_id', user.student_id);
      
      if (leaves) setMyLeaves(leaves);
    };
    fetchData();
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.student_id) return;
    setLoading(true);

    try {
      const { error } = await supabase.from('duty_leave').insert({
        student_id: user.student_id,
        event_id: parseInt(formData.event_id),
        reason: formData.reason,
        status: 'pending'
      });

      if (error) throw error;
      alert('Duty leave request submitted!');
      setFormData({ event_id: '', reason: '' });
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert('Submission failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Duty Leave Management</h1>
        <p className="text-gray-500 mt-1">Apply for duty leave for events you've participated in.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Application Form */}
        <div className="lg:col-span-1">
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-4 sticky top-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">New Request</h2>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Event</label>
              <select
                required
                value={formData.event_id}
                onChange={(e) => setFormData({...formData, event_id: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
              >
                <option value="">Choose an event</option>
                {events.map(event => (
                  <option key={event.event_id} value={event.event_id}>{event.event_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Reason / Details</label>
              <textarea
                required
                rows={4}
                value={formData.reason}
                onChange={(e) => setFormData({...formData, reason: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                placeholder="Explain why you need duty leave..."
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={loading || !formData.event_id}
              className="w-full flex items-center justify-center py-2 px-4 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Send className="w-4 h-4 mr-2" /> Submit Request</>}
            </button>
          </form>
        </div>

        {/* Request History */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-lg font-bold text-gray-900">Your Requests</h2>
          <div className="space-y-4">
            {myLeaves.length > 0 ? myLeaves.map((leave) => (
              <div key={leave.leave_id} className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="flex items-center">
                  <div className={`p-3 rounded-xl mr-4 ${
                    leave.status === 'approved' ? 'bg-green-50 text-green-600' :
                    leave.status === 'rejected' ? 'bg-red-50 text-red-600' :
                    'bg-amber-50 text-amber-600'
                  }`}>
                    {leave.status === 'approved' ? <CheckCircle2 className="w-6 h-6" /> :
                     leave.status === 'rejected' ? <AlertCircle className="w-6 h-6" /> :
                     <Clock className="w-6 h-6" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">{leave.event?.event_name}</h3>
                    <p className="text-xs text-gray-500 mt-1 line-clamp-1">{leave.reason}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-2 py-1 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                    leave.status === 'approved' ? 'bg-green-100 text-green-700' :
                    leave.status === 'rejected' ? 'bg-red-100 text-red-700' :
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {leave.status}
                  </span>
                  <p className="text-[10px] text-gray-400 mt-2">ID: #{leave.leave_id}</p>
                </div>
              </div>
            )) : (
              <div className="bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No duty leave requests found.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
