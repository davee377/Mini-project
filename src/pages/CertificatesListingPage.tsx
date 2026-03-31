import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Certificate } from '../types';
import { Award, Search, Filter, ChevronRight, Calendar, Download, ShieldCheck, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function CertificatesListingPage() {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending'>('all');

  useEffect(() => {
    const fetchCertificates = async () => {
      if (!user?.student_id) {
        setLoading(false);
        return;
      }

      let query = supabase
        .from('certificate')
        .select('*, event(*), teacher:approved_by(*)')
        .eq('student_id', user.student_id);
      
      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query.order('issued_date', { ascending: false });
      
      if (error) {
        console.error('Error fetching certificates:', error);
        setLoading(false);
        return;
      }

      if (data) setCertificates(data);
      setLoading(false);
    };

    fetchCertificates().catch(err => {
      console.error('Unhandled error in fetchCertificates:', err);
      setLoading(false);
    });
  }, [user, filter]);

  const filteredCertificates = certificates.filter(cert => 
    (cert.event?.event_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (!user?.student_id && !loading) {
    return (
      <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
        <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-gray-900">Access Restricted</h3>
        <p className="text-gray-500 max-w-xs mx-auto mt-2">
          Only students can view their earned certificates.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Certificates</h1>
          <p className="text-gray-500 mt-1">Manage and download your verified achievements.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search certificates..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full md:w-64"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as any)}
            className="px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          >
            <option value="all">All Status</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
          </select>
        </div>
      </header>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse"></div>
          ))}
        </div>
      ) : filteredCertificates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCertificates.map((cert) => (
            <div key={cert.certificate_id} className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow group">
              <div className="p-6 space-y-4">
                <div className="flex justify-between items-start">
                  <div className={`p-3 rounded-xl ${cert.status === 'approved' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                    <Award className="w-6 h-6" />
                  </div>
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    cert.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                  }`}>
                    {cert.status}
                  </span>
                </div>
                
                <div>
                  <h3 className="font-bold text-gray-900 line-clamp-1">{cert.event?.event_name}</h3>
                  <div className="flex items-center text-xs text-gray-500 mt-1">
                    <Calendar className="w-3 h-3 mr-1" />
                    {new Date(cert.issued_date).toLocaleDateString()}
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-50 flex items-center justify-between">
                  {cert.status === 'approved' ? (
                    <div className="flex items-center text-xs text-green-600 font-medium">
                      <ShieldCheck className="w-3 h-3 mr-1" />
                      Verified
                    </div>
                  ) : (
                    <div className="flex items-center text-xs text-amber-600 font-medium">
                      <Clock className="w-3 h-3 mr-1" />
                      Awaiting Signature
                    </div>
                  )}
                  <Link 
                    to={`/certificates/${cert.certificate_id}`}
                    className="text-sm font-bold text-indigo-600 hover:text-indigo-700 flex items-center"
                  >
                    View Details
                    <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border-2 border-dashed border-gray-200 rounded-2xl p-12 text-center">
          <Award className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-gray-900">No certificates found</h3>
          <p className="text-gray-500 max-w-xs mx-auto mt-2">
            Attend events and get them signed by faculty to see your certificates here.
          </p>
          <Link to="/events" className="mt-6 inline-block px-6 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700">
            Explore Events
          </Link>
        </div>
      )}
    </div>
  );
}
