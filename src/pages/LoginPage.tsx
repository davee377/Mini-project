import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';
import { LogIn, UserPlus, UserCircle, Loader2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

import SeedData from '../components/SeedData';

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signIn(email, role);
        navigate('/dashboard');
      } else {
        // Sign Up Logic
        let table = '';
        if (role === 'student' || role === 'organizer' || role === 'alumni') table = 'student';
        else if (role === 'teacher') table = 'teacher';
        else if (role === 'admin') table = 'admin';

        // 1. Create Auth User
        try {
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password: 'password123',
            options: {
              data: {
                role: role,
                name: name
              }
            }
          });

          if (authError) {
            if (authError.message.toLowerCase().includes('rate limit')) {
              console.warn('Signup auth rate limit hit, proceeding with profile creation');
              setError('Email rate limit hit. We will try to create your profile anyway, but you might need to sign in later.');
            } else {
              throw authError;
            }
          }

          // 2. Create Profile in custom table
          const { error: profileError } = await supabase
            .from(table)
            .insert({
              name,
              email,
              password: 'password123', // Demo password
              ...(table === 'student' ? { branch: 'CS', year: 1 } : {})
            });

          if (profileError) {
            console.error('Profile creation error:', profileError);
            // If profile already exists, we might still be able to sign in
            if (!profileError.message.includes('already exists')) {
              throw profileError;
            }
          }

          // 3. Sign in to trigger session (if signUp didn't)
          await signIn(email, role);
          navigate('/dashboard');
        } catch (signupErr: any) {
          if (signupErr.message.toLowerCase().includes('rate limit')) {
            // If rate limit hit during signup, try to just sign in manually
            await signIn(email, role);
            navigate('/dashboard');
            return;
          }
          throw signupErr;
        }
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
            {isLogin ? <LogIn className="w-8 h-8 text-white" /> : <UserPlus className="w-8 h-8 text-white" />}
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          {isLogin ? 'Sign in to Club Connect' : 'Create your account'}
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          {isLogin ? 'Access your university dashboard' : 'Join the university club community'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-xl sm:px-10 border border-gray-200">
          <form className="space-y-6" onSubmit={handleSubmit}>
            {!isLogin && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <div className="mt-1">
                  <input
                    id="name"
                    name="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                    placeholder="John Doe"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email address
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="name@university.edu"
                />
              </div>
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700">
                I am a...
              </label>
              <div className="mt-1 grid grid-cols-2 gap-3">
                {(['student', 'organizer', 'teacher', 'admin', 'alumni'] as UserRole[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`flex items-center justify-center px-3 py-2 border rounded-lg text-sm font-medium transition-colors ${
                      role === r
                        ? 'bg-indigo-50 border-indigo-600 text-indigo-700'
                        : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <UserCircle className="w-4 h-4 mr-2" />
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg border border-red-100 flex flex-col gap-2">
                <div className="flex items-center">
                  <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span>{error}</span>
                </div>
                {error.toLowerCase().includes('email not confirmed') && (
                  <div className="mt-2 p-2 bg-white rounded border border-red-200 text-xs text-gray-600">
                    <strong>Tip:</strong> Go to your Supabase Dashboard &gt; Authentication &gt; Providers &gt; Email and disable "Confirm email".
                  </div>
                )}
                {error.toLowerCase().includes('failed to fetch') && (
                  <div className="mt-2 p-2 bg-white rounded border border-red-200 text-xs text-gray-600">
                    <strong>Tip:</strong> Check if your Supabase project is paused or if your VITE_SUPABASE_URL is correct in the environment settings.
                  </div>
                )}
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  isLogin ? 'Sign In' : 'Sign Up'
                )}
              </button>
            </div>
          </form>

          <div className="mt-6 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300" />
              </div>
              <div className="relative flex justify-center text-sm">
                <button 
                  onClick={() => setIsLogin(!isLogin)}
                  className="px-2 bg-white text-indigo-600 font-medium hover:text-indigo-500"
                >
                  {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
                </button>
              </div>
            </div>

            <div className="flex justify-center">
              <button
                onClick={() => setShowSetup(!showSetup)}
                className="text-xs text-gray-500 hover:text-gray-700 underline"
              >
                {showSetup ? "Hide Setup Options" : "Show Setup Options"}
              </button>
            </div>

            {showSetup && (
              <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                <SeedData />
                <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-100 text-xs text-yellow-800">
                  <p className="font-bold mb-1">Demo Credentials:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Student: alice@university.edu</li>
                    <li>Teacher: sarah.smith@university.edu</li>
                    <li>Admin: admin@university.edu</li>
                    <li>Password: password123</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
