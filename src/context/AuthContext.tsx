import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { UserProfile, UserRole } from '../types';

interface AuthContextType {
  user: UserProfile | null;
  loading: boolean;
  signIn: (email: string, role: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check active sessions and sets the user
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        let role = session.user.user_metadata.role;
        if (!role) {
          const tables: { table: string, role: UserRole }[] = [
            { table: 'student', role: 'student' },
            { table: 'teacher', role: 'teacher' },
            { table: 'admin', role: 'admin' }
          ];
          for (const t of tables) {
            const { data } = await supabase.from(t.table).select('email').eq('email', session.user.email!).single();
            if (data) {
              role = t.role;
              break;
            }
          }
        }
        if (role) await fetchProfile(session.user.email!, role);
        else setLoading(false);
      } else {
        setLoading(false);
      }
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        let role = session.user.user_metadata.role;
        if (!role) {
          // Try to find role if missing
          const tables: { table: string, role: UserRole }[] = [
            { table: 'student', role: 'student' },
            { table: 'teacher', role: 'teacher' },
            { table: 'admin', role: 'admin' }
          ];
          for (const t of tables) {
            const { data } = await supabase.from(t.table).select('email').eq('email', session.user.email!).single();
            if (data) {
              role = t.role;
              break;
            }
          }
        }
        if (role) await fetchProfile(session.user.email!, role);
        else setLoading(false);
      } else {
        setUser(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (email: string, role: UserRole) => {
    try {
      let table = '';
      let idField = '';
      if (role === 'student' || role === 'organizer' || role === 'alumni') { 
        table = 'student'; 
        idField = 'student_id'; 
      }
      else if (role === 'teacher') { table = 'teacher'; idField = 'teacher_id'; }
      else if (role === 'admin') { table = 'admin'; idField = 'admin_id'; }

      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('email', email)
        .single();

      if (error || !data) {
        setUser(null);
        return null;
      }

      const profile: UserProfile = {
        id: data[idField].toString(),
        email: data.email,
        name: data.name,
        role: role,
        [idField]: data[idField],
        branch: data.branch,
        year: data.year,
        phone: data.phone,
      };

      setUser(profile);
      return profile;
    } catch (err) {
      console.error('Error fetching profile:', err);
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (email: string, role: UserRole) => {
    setLoading(true);
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password: 'password123', // Demo password
      });

      if (authError) {
        const errorMsg = authError.message.toLowerCase();
        
        // Handle "Email not confirmed"
        if (errorMsg.includes('email not confirmed')) {
          throw new Error('Your email is not confirmed. Please check your inbox for a confirmation link or disable "Confirm email" in your Supabase Auth settings.');
        }

        // Handle "Failed to fetch" (Network error)
        if (errorMsg.includes('failed to fetch')) {
          throw new Error('Unable to connect to Supabase. This usually means the Supabase project is paused, the URL is incorrect, or you have no internet connection.');
        }

        // If rate limit hit, try to fallback to manual profile fetch if user exists
        if (errorMsg.includes('rate limit')) {
          console.warn('Auth rate limit hit, attempting manual profile fallback');
          const profile = await fetchProfile(email, role);
          if (profile) return; // Success via fallback
        }

        // If user not in Auth, they might be from seeding.
        let table = '';
        if (role === 'student' || role === 'organizer' || role === 'alumni') table = 'student';
        else if (role === 'teacher') table = 'teacher';
        else if (role === 'admin') table = 'admin';

        const { data: profileData } = await supabase.from(table).select('*').eq('email', email).single();
        
        if (profileData) {
          try {
            // User exists in custom table but not in Auth. Let's auto-signup for demo.
            const { error: signUpError } = await supabase.auth.signUp({
              email,
              password: 'password123',
              options: { data: { role, name: profileData.name } }
            });
            
            if (signUpError) {
              const signUpMsg = signUpError.message.toLowerCase();
              if (signUpMsg.includes('email not confirmed')) {
                // If signup succeeded but requires confirmation, we still can't sign in yet
                throw new Error('Account created, but email confirmation is required. Please check your inbox or disable email confirmation in Supabase Auth settings.');
              }
              if (signUpMsg.includes('rate limit')) {
                console.warn('Signup rate limit hit, falling back to manual profile');
                const profile = await fetchProfile(email, role);
                if (profile) return;
              }
              throw signUpError;
            }
            return;
          } catch (signUpErr: any) {
            if (signUpErr.message.toLowerCase().includes('rate limit')) {
              const profile = await fetchProfile(email, role);
              if (profile) return;
            }
            throw signUpErr;
          }
        }
        throw authError;
      }
      
      if (data.user && !data.user.user_metadata.role) {
        await supabase.auth.updateUser({
          data: { role }
        });
      }

      await fetchProfile(email, role);
    } catch (err: any) {
      console.error('SignIn Error:', err);
      // Final fallback if we have a profile but auth is failing
      const profile = await fetchProfile(email, role);
      if (!profile) throw err;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
