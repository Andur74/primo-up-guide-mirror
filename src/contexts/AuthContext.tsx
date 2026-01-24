import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type AppRole = Database['public']['Enums']['app_role'];

interface Profile {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  created_at: string;
  primoup_username: string | null;
  primoup_password: string | null;
  credentials_status: string | null;
  has_primoup_credentials: boolean | null;
  must_change_password: boolean | null;
}

interface Clinic {
  id: string;
  name: string;
  migration_date: string;
  area: string | null;
  is_primary?: boolean;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  role: AppRole | null;
  clinics: Clinic[];
  isAdmin: boolean;
  isHQ: boolean;
  hasMultipleClinics: boolean;
  mustChangePassword: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (data: SignUpData) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  clearMustChangePassword: () => Promise<void>;
}

interface SignUpData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: AppRole;
  clinicIds: string[];
  inviteCode?: string; // Made optional - no longer required for registration
  adminKey?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserData = useCallback(async (userId: string) => {
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      
      if (profileData) {
        setProfile(profileData);
      }

      // Fetch role
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();
      
      if (roleData) {
        setRole(roleData.role);
      }

      // Fetch clinic associations
      const { data: associationsData } = await supabase
        .from('user_clinic_associations')
        .select(`
          clinic_id,
          is_primary,
          clinics (
            id,
            name,
            migration_date,
            area
          )
        `)
        .eq('user_id', userId);
      
      if (associationsData) {
        const userClinics = associationsData
          .filter(a => a.clinics)
          .map(a => ({
            ...(a.clinics as unknown as Clinic),
            is_primary: a.is_primary || false
          }));
        setClinics(userClinics);
      }
    } catch (error) {
      console.error('Error fetching user data:', error);
    }
  }, []);

  const refreshUserData = useCallback(async () => {
    if (user) {
      await fetchUserData(user.id);
    }
  }, [user, fetchUserData]);

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        // Keep the app in a loading state until we have refreshed role/clinics.
        // This prevents pages (e.g. AM dashboard) from rendering with empty data
        // due to race conditions right after login.
        setIsLoading(true);

        setSession(session);
        setUser(session?.user ?? null);
        
        // Defer data fetching with setTimeout to avoid deadlock
        if (session?.user) {
          setTimeout(() => {
            void fetchUserData(session.user.id).finally(() => {
              setIsLoading(false);
            });
          }, 0);
        } else {
          setProfile(null);
          setRole(null);
          setClinics([]);
          setIsLoading(false);
        }
      }
    );

    // THEN check for existing session
    setIsLoading(true);
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);

      if (session?.user) {
        await fetchUserData(session.user.id);
      } else {
        setProfile(null);
        setRole(null);
        setClinics([]);
      }

      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchUserData]);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const signUp = async (data: SignUpData) => {
    try {
      // Validate admin key server-side if role is admin
      if (data.role === 'admin') {
        const response = await supabase.functions.invoke('validate-registration', {
          body: {
            action: 'validate-admin',
            role: data.role,
            adminKey: data.adminKey,
          },
        });
        
        if (response.error || !response.data?.valid) {
          throw new Error(response.data?.error || 'Chiave admin non valida');
        }
      }

      // Sign up user
      const redirectUrl = `${window.location.origin}/`;
      
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            first_name: data.firstName,
            last_name: data.lastName,
          },
        },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('Errore durante la registrazione');

      const userId = authData.user.id;

      // Setup user data via Edge Function (bypasses RLS)
      const setupResponse = await supabase.functions.invoke('validate-registration', {
        body: {
          action: 'setup-user-data',
          userId: userId,
          role: data.role,
          clinicIds: data.clinicIds,
          inviteCode: data.inviteCode,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
        },
      });

      if (setupResponse.error || !setupResponse.data?.success) {
        console.error('Error setting up user data:', setupResponse.error || setupResponse.data?.error);
        throw new Error(setupResponse.data?.error || 'Errore durante la configurazione del profilo');
      }

      return { error: null };
    } catch (error) {
      console.error('SignUp error:', error);
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setProfile(null);
    setRole(null);
    setClinics([]);
  };

  const clearMustChangePassword = async () => {
    if (user?.id) {
      await supabase
        .from('profiles')
        .update({ must_change_password: false })
        .eq('id', user.id);
      // Refresh profile data
      await refreshUserData();
    }
  };

  const value: AuthContextType = {
    user,
    session,
    profile,
    role,
    clinics,
    isAdmin: role === 'admin',
    isHQ: role === 'hq',
    hasMultipleClinics: clinics.length > 1,
    mustChangePassword: profile?.must_change_password === true,
    isLoading,
    signIn,
    signUp,
    signOut,
    refreshUserData,
    clearMustChangePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
