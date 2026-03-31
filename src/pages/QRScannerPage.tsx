import React, { useEffect, useState, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { supabase } from '../lib/supabase';
import { CheckCircle2, XCircle, QrCode, User, Calendar, Camera, RefreshCw } from 'lucide-react';

export default function QRScannerPage() {
  const [scanResult, setScanResult] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [participantInfo, setParticipantInfo] = useState<any>(null);
  const [isCameraStarted, setIsCameraStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);

  useEffect(() => {
    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(err => console.error("Error stopping scanner on unmount", err));
      }
    };
  }, []);

  const startScanner = async () => {
    setError(null);
    setIsCameraStarted(true); // Make the reader visible first
    
    // Give the DOM a moment to update so #reader is visible and has dimensions
    setTimeout(async () => {
      try {
        // Request cameras first to trigger permission prompt if needed
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (!cameras || cameras.length === 0) {
            setError("No cameras found on this device.");
            setIsCameraStarted(false);
            return;
          }
        } catch (e) {
          console.error("Error getting cameras:", e);
          // Don't return here, try starting anyway as getCameras can fail on some browsers
        }

        if (!scannerRef.current) {
          try {
            scannerRef.current = new Html5Qrcode("reader");
          } catch (e) {
            console.error("Failed to initialize Html5Qrcode:", e);
            setError("Scanner initialization failed. Please refresh the page.");
            setIsCameraStarted(false);
            return;
          }
        }
        
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }

        await scannerRef.current.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: { width: 250, height: 250 },
            aspectRatio: 1.0
          },
          onScanSuccess,
          onScanFailure
        );
      } catch (err: any) {
        console.error("Failed to start scanner:", err);
        // Fallback: try without facingMode if environment fails
        try {
          await scannerRef.current?.start(
            { facingMode: "user" },
            {
              fps: 10,
              qrbox: { width: 250, height: 250 },
              aspectRatio: 1.0
            },
            onScanSuccess,
            onScanFailure
          );
        } catch (fallbackErr: any) {
          console.error("Fallback scanner start failed:", fallbackErr);
          setError("Could not access camera. Please ensure you have granted permission and are using a supported browser.");
          setIsCameraStarted(false);
        }
      }
    }, 300); // Increased delay to ensure DOM is ready
  };

  const onScanSuccess = async (decodedText: string) => {
    if (decodedText.startsWith('attendance:')) {
      // Stop scanning immediately to prevent multiple scans
      if (scannerRef.current && scannerRef.current.isScanning) {
        try {
          await scannerRef.current.stop();
          setIsCameraStarted(false);
        } catch (err) {
          console.error("Error stopping scanner:", err);
        }
      }
      // Use a small timeout to let the DOM settle before updating state
      setTimeout(() => {
        handleAttendance(decodedText);
      }, 100);
    }
  };

  const onScanFailure = (error: any) => {
    // Silent failure for continuous scanning
  };

  const handleAttendance = async (data: string) => {
    const [_, eventId, studentId] = data.split(':');
    setScanResult(data);
    
    try {
      // 1. Verify registration
      const { data: reg, error: regError } = await supabase
        .from('event_registration')
        .select('*, student(*), event(*)')
        .eq('event_id', eventId)
        .eq('student_id', studentId)
        .single();

      if (regError || !reg) {
        setStatus('error');
        setMessage('Student is not registered for this event.');
        return;
      }

      setParticipantInfo({
        student: reg.student,
        event: reg.event
      });

      // 2. Mark attendance
      const { error: attError } = await supabase
        .from('attendance')
        .upsert({
          student_id: parseInt(studentId),
          event_id: parseInt(eventId),
          status: 'present'
        });

      if (attError) throw attError;

      // 3. Log participation
      await supabase.from('participation_log').insert({
        student_id: parseInt(studentId),
        event_id: parseInt(eventId),
        role: 'participant',
        points: 10
      });

      setStatus('success');
      setMessage('Attendance marked successfully! The club organiser will now review the list and send it to the faculty advisor for certificate issuance.');
    } catch (err) {
      console.error(err);
      setStatus('error');
      setMessage('An error occurred while marking attendance.');
    }
  };

  const resetScanner = async () => {
    // Ensure scanner is stopped before resetting
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
      } catch (err) {
        console.error("Error stopping scanner on reset:", err);
      }
    }
    
    setStatus('idle');
    setScanResult(null);
    setParticipantInfo(null);
    setMessage('');
    setError(null);
    setIsCameraStarted(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-gray-900">Attendance Scanner</h1>
        <p className="text-gray-500 mt-1">Scan student QR codes to verify attendance and issue certificates.</p>
      </header>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Always keep the reader in the DOM but hide it when not in use */}
        <div className={status === 'idle' ? 'block' : 'hidden'}>
          <div className="p-8">
            <div className="relative w-full overflow-hidden rounded-xl bg-gray-50 border-2 border-dashed border-gray-200 min-h-[300px] flex items-center justify-center">
              {/* Dedicated scanner container - React should not manage its children */}
              <div 
                id="reader" 
                className={`w-full min-h-[300px] ${isCameraStarted ? 'block' : 'hidden'}`}
              ></div>

              {/* Start Camera UI - Sibling to reader, not a child */}
              {!isCameraStarted && (
                <div className="text-center p-6 absolute inset-0 flex flex-col items-center justify-center bg-gray-50 z-10">
                  <Camera className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 mb-6">Camera access is required to scan QR codes</p>
                  <button
                    onClick={startScanner}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center mx-auto"
                  >
                    <Camera className="w-5 h-5 mr-2" />
                    Start Camera
                  </button>
                  {error && (
                    <p className="mt-4 text-sm text-red-600 font-medium">{error}</p>
                  )}
                </div>
              )}
            </div>
            
            {isCameraStarted && (
              <div className="mt-8 flex items-center justify-center text-gray-400">
                <QrCode className="w-6 h-6 mr-2 animate-pulse" />
                <p className="text-sm">Position the QR code within the frame</p>
              </div>
            )}
          </div>
        </div>

        {/* Status display */}
        <div className={status !== 'idle' ? 'block' : 'hidden'}>
          <div className="p-12 text-center space-y-6">
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto ${
              status === 'success' ? 'bg-green-100' : 'bg-red-100'
            }`}>
              {status === 'success' ? (
                <CheckCircle2 className="w-12 h-12 text-green-600" />
              ) : (
                <XCircle className="w-12 h-12 text-red-600" />
              )}
            </div>
            
            <div>
              <h2 className={`text-2xl font-bold ${
                status === 'success' ? 'text-green-700' : 'text-red-700'
              }`}>
                {status === 'success' ? 'Verified' : 'Verification Failed'}
              </h2>
              <p className="text-gray-600 mt-2">{message}</p>
            </div>

            {participantInfo && (
              <div className="bg-gray-50 rounded-xl p-6 text-left space-y-4 border border-gray-100">
                <div className="flex items-center">
                  <User className="w-5 h-5 text-indigo-600 mr-3" />
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Student</p>
                    <p className="text-gray-900 font-medium">{participantInfo.student.name}</p>
                  </div>
                </div>
                <div className="flex items-center">
                  <Calendar className="w-5 h-5 text-indigo-600 mr-3" />
                  <div>
                    <p className="text-xs text-gray-500 uppercase font-bold tracking-wider">Event</p>
                    <p className="text-gray-900 font-medium">{participantInfo.event.event_name}</p>
                  </div>
                </div>
              </div>
            )}

            <button 
              onClick={resetScanner}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-colors flex items-center justify-center"
            >
              <RefreshCw className="w-5 h-5 mr-2" />
              Scan Next
            </button>
          </div>
        </div>
      </div>

      <div className="bg-indigo-50 rounded-xl p-6 border border-indigo-100">
        <h3 className="text-sm font-bold text-indigo-900 mb-2 uppercase tracking-wider">How it works</h3>
        <ul className="text-sm text-indigo-700 space-y-2 list-disc pl-4">
          <li>Students present their unique event QR code from their details page.</li>
          <li>Scanning automatically marks attendance and logs participation.</li>
          <li>Certificates are queued for generation after attendance is confirmed.</li>
        </ul>
      </div>
    </div>
  );
}
