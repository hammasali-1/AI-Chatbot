import { supabase } from "@/integrations/supabase/client";

export interface User {
  id: string;
  email: string;
  name: string;
  username: string;
  credits: number;
  role: 'admin' | 'user';
}

export const signUp = async (
  email: string,
  password: string,
  name: string,
  username: string
) => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name,
        username,
      },
      emailRedirectTo: `${window.location.origin}/chat`,
    },
  });

  if (error) {
    const msg = error.message || 'Signup failed';
    const friendly = msg.includes('Database error saving new user')
      ? 'Signup failed. The username may already be taken. Please try a different username.'
      : msg;
    return { success: false, error: friendly };
  }
  return { success: true, user: data.user };
};

export const signIn = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) return { success: false, error: error.message };
  
  // Check user status
  const { data: profile } = await supabase
    .from('profiles')
    .select('status')
    .eq('id', data.user.id)
    .single();
  
  if (profile?.status === 'inactive') {
    await supabase.auth.signOut();
    return { 
      success: false, 
      error: 'Your account is inactive. Please contact admin at contact@example.com' 
    };
  }
  
  return { success: true, user: data.user };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};

export const getCurrentUser = async (): Promise<User | null> => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (!profile) return null;

  const { data: roles } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', user.id)
    .single();

  return {
    id: user.id,
    email: profile.email,
    name: profile.name,
    username: profile.username,
    credits: profile.credits,
    role: roles?.role || 'user',
  };
};

export const updateUserCredits = async (userId: string, credits: number) => {
  const { error } = await supabase
    .from('profiles')
    .update({ credits })
    .eq('id', userId);

  if (error) throw error;
};

export const updateUserPassword = async (userId: string, newPassword: string) => {
  const { error } = await supabase.auth.admin.updateUserById(
    userId,
    { password: newPassword }
  );
  
  if (error) throw error;
};
