import { useState, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { getCurrentUser, User as AppUser } from '@/lib/supabase-auth';

export const useSupabaseAuth = () => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authUser, setAuthUser] = useState<User | null>(null);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setAuthUser(session?.user ?? null);
      if (session?.user) {
        // Defer to avoid blocking
        setTimeout(() => {
          getCurrentUser().then((userData) => {
            setUser(userData);
            setIsLoading(false); // Set loading false AFTER profile is loaded
          });
        }, 0);
      } else {
        // No session, loading complete
        setIsLoading(false);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthUser(session?.user ?? null);
      if (session?.user) {
        // CRITICAL: Use setTimeout to defer Supabase calls outside callback
        // This prevents deadlocks as per Supabase documentation
        setTimeout(() => {
          getCurrentUser().then(setUser);
        }, 0);
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const refreshUser = async () => {
    const updatedUser = await getCurrentUser();
    setUser(updatedUser);
  };

  return {
    user,
    authUser,
    isLoading,
    isAuthenticated: !!authUser,
    refreshUser,
  };
};
