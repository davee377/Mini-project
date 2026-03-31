import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { Certificate } from '../types';
import { Award, Download, Share2, CheckCircle2, ShieldCheck, Calendar, User } from 'lucide-react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

export default function CertificatePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCertificate = async () => {
      if (!id) return;
      const { data } = await supabase
        .from('certificate')
        .select('*, event(*), teacher:approved_by(*), student(*)')
        .eq('certificate_id', id)
        .single();
      
      if (data) setCertificate(data);
      setLoading(false);
    };
    fetchCertificate();
  }, [id]);

  if (loading) return <div className="animate-pulse h-96 bg-gray-100 rounded-2xl"></div>;
  if (!certificate) return <div>Certificate not found.</div>;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Your Certificate</h1>
          <p className="text-gray-500 mt-1">Verified achievement for {certificate.event?.event_name}.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center px-4 py-2 bg-white border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50">
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </button>
          <button className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">
            <Share2 className="w-4 h-4 mr-2" />
            Share to LinkedIn
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Certificate Preview */}
        <div className="lg:col-span-2">
          <div className="bg-white p-12 rounded-2xl shadow-xl border-8 border-indigo-50 relative overflow-hidden aspect-[1.414/1] flex flex-col items-center justify-center text-center">
            {certificate.certificate_url && (
              <div className="absolute inset-0 opacity-10 pointer-events-none">
                <img src={certificate.certificate_url} alt="Template" className="w-full h-full object-cover" />
              </div>
            )}
            {/* Decorative elements */}
            <div className="absolute top-0 left-0 w-32 h-32 bg-indigo-600/5 rounded-br-full"></div>
            <div className="absolute bottom-0 right-0 w-32 h-32 bg-indigo-600/5 rounded-tl-full"></div>
            
            <Award className="w-16 h-16 text-indigo-600 mb-8" />
            
            <h2 className="text-sm font-bold text-indigo-600 uppercase tracking-[0.3em] mb-4">Certificate of Participation</h2>
            <p className="text-gray-500 mb-8">This is to certify that</p>
            
            <h3 className="text-4xl font-serif font-bold text-gray-900 mb-8 italic">{certificate.student?.name}</h3>
            
            <p className="max-w-md text-gray-600 leading-relaxed mb-12">
              has successfully participated in the event <span className="font-bold text-gray-900">"{certificate.event?.event_name}"</span> organized by the university club portal on <span className="font-bold text-gray-900">{new Date(certificate.issued_date).toLocaleDateString()}</span>.
            </p>
            
            <div className="flex justify-between w-full max-w-lg mt-12 border-t border-gray-100 pt-8">
              <div className="text-center">
                <div className="h-12 flex items-end justify-center mb-2">
                  <img src="https://picsum.photos/seed/sig/100/40" alt="Signature" className="opacity-50 grayscale" />
                </div>
                <div className="w-32 border-t border-gray-300 mx-auto mb-1"></div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Club Coordinator</p>
              </div>
              
              <div className="bg-white p-2 rounded border border-gray-100">
                <QRCodeSVG value={`verify:${certificate.certificate_id}`} size={60} />
              </div>
              
              <div className="text-center">
                <div className="h-12 flex items-end justify-center mb-2">
                  {certificate.status === 'approved' ? (
                    <img src={certificate.signed_certificate_url || "https://picsum.photos/seed/sig2/100/40"} alt="Teacher Signature" className="h-10 object-contain" />
                  ) : (
                    <div className="h-10 flex items-center justify-center text-[8px] text-gray-300 italic">Pending Signature</div>
                  )}
                </div>
                <div className="w-32 border-t border-gray-300 mx-auto mb-1"></div>
                <p className="text-[10px] font-bold text-gray-900 uppercase tracking-wider">{certificate.teacher?.name || 'Faculty Advisor'}</p>
                <p className="text-[8px] text-gray-400 uppercase tracking-wider">{certificate.teacher?.department || 'University'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Verification Info */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-6">
            <div className="flex items-center text-green-600">
              <ShieldCheck className="w-6 h-6 mr-2" />
              <span className="font-bold">Verified Achievement</span>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-start">
                <Calendar className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold">Issued Date</p>
                  <p className="text-sm font-medium text-gray-900">{new Date(certificate.issued_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-start">
                <Award className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold">Certificate ID</p>
                  <p className="text-sm font-mono font-medium text-gray-900">CC-{certificate.certificate_id.toString().padStart(6, '0')}</p>
                </div>
              </div>
              <div className="flex items-start">
                <User className="w-5 h-5 text-gray-400 mr-3 mt-0.5" />
                <div>
                  <p className="text-xs text-gray-500 uppercase font-bold">Recipient</p>
                  <p className="text-sm font-medium text-gray-900">{certificate.student?.name}</p>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-gray-100">
              <p className="text-xs text-gray-500 mb-4">Anyone with this QR code can verify the authenticity of this certificate on our public verification portal.</p>
              <Link to="/verify" className="text-sm font-bold text-indigo-600 hover:underline flex items-center">
                Go to Verification Portal
                <CheckCircle2 className="w-4 h-4 ml-2" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
