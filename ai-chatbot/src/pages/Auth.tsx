import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useToast } from '@/hooks/use-toast';
import { signIn, signUp } from '@/lib/supabase-auth';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { supabase } from '@/integrations/supabase/client';
import { Heart, Sparkles, AlertCircle } from 'lucide-react';
import { loginSchema, signupSchema } from '@/lib/validation';
import { Alert, AlertDescription } from '@/components/ui/alert';

export default function Auth() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAuthenticated, isLoading } = useSupabaseAuth();
  const [authConfig, setAuthConfig] = useState<any>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);

  useEffect(() => {
    loadAuthConfig();
  }, []);

  useEffect(() => {
    if (isAuthenticated && !isLoading) {
      navigate('/chat');
    }
  }, [isAuthenticated, isLoading, navigate]);

  const loadAuthConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('auth_config')
        .select('*')
        .single();

      if (error) throw error;
      setAuthConfig(data);
    } catch (error) {
      console.error('Error loading auth config:', error);
    } finally {
      setLoadingConfig(false);
    }
  };

  const isAuthAllowed = (type: 'login' | 'signup') => {
    if (!authConfig) return true;

    const isEnabled = type === 'login' ? authConfig.login_enabled : authConfig.signup_enabled;
    const startTime = type === 'login' ? authConfig.login_start_time : authConfig.signup_start_time;
    const endTime = type === 'login' ? authConfig.login_end_time : authConfig.signup_end_time;

    if (!isEnabled) return false;

    const now = new Date();
    if (startTime && new Date(startTime) > now) return false;
    if (endTime && new Date(endTime) < now) return false;

    return true;
  };

  const [loginData, setLoginData] = useState({ email: '', password: '' });
  const [signupData, setSignupData] = useState({
    email: '',
    password: '',
    username: '',
    name: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthAllowed('login')) {
      toast({
        title: 'Login disabled',
        description: 'Login is currently not available. Please try again later.',
        variant: 'destructive',
      });
      return;
    }

    // Validate input
    const validation = loginSchema.safeParse(loginData);
    if (!validation.success) {
      toast({
        title: 'Validation Error',
        description: validation.error.errors[0].message,
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    const result = await signIn(validation.data.email, validation.data.password);

    if (result.success) {
      toast({
        title: 'Login successful',
        description: 'Welcome back!',
      });
      // Navigation handled by useEffect watching isAuthenticated
    } else {
      toast({
        title: 'Login failed',
        description: result.error,
        variant: 'destructive',
      });
    }
    setSubmitting(false);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAuthAllowed('signup')) {
      toast({
        title: 'Signup disabled',
        description: 'New registrations are currently not available. Please try again later.',
        variant: 'destructive',
      });
      return;
    }

    // Validate input
    const validation = signupSchema.safeParse(signupData);
    if (!validation.success) {
      toast({
        title: 'Validation Error',
        description: validation.error.errors[0].message,
        variant: 'destructive',
      });
      return;
    }

    setSubmitting(true);
    const result = await signUp(
      validation.data.email,
      validation.data.password,
      validation.data.name,
      validation.data.username
    );

    if (result.success) {
      toast({
        title: 'Signup successful',
        description: 'Your account has been created!',
      });
      // Navigation handled by useEffect watching isAuthenticated
    } else {
      toast({
        title: 'Signup failed',
        description: result.error,
        variant: 'destructive',
      });
    }
    setSubmitting(false);
  };

  if (isLoading || loadingConfig) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="p-8">
          <p className="text-center text-muted-foreground">Loading...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 gradient-primary">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sparkles className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold gradient-text">AI Coding Assistant</h1>
          </div>
          <p className="text-muted-foreground">Your intelligent coding companion</p>
        </div>

        <Tabs defaultValue="login" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="signup">Sign Up</TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            {!isAuthAllowed('login') && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Login is currently disabled. Please try again later.
                </AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="your@email.com"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  required
                  disabled={!isAuthAllowed('login')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  value={loginData.password}
                  onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                  required
                  disabled={!isAuthAllowed('login')}
                />
              </div>
              <Button 
                type="submit" 
                className="w-full" 
                disabled={submitting || !isAuthAllowed('login')}
              >
                {submitting ? 'Logging in...' : 'Login'}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            {!isAuthAllowed('signup') && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  New registrations are currently disabled. Please try again later.
                </AlertDescription>
              </Alert>
            )}
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="signup-name">Full Name</Label>
                <Input
                  id="signup-name"
                  placeholder="John Doe"
                  value={signupData.name}
                  onChange={(e) => setSignupData({ ...signupData, name: e.target.value })}
                  required
                  disabled={!isAuthAllowed('signup')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-username">Username</Label>
                <Input
                  id="signup-username"
                  placeholder="johndoe"
                  value={signupData.username}
                  onChange={(e) => setSignupData({ ...signupData, username: e.target.value })}
                  required
                  disabled={!isAuthAllowed('signup')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-email">Email</Label>
                <Input
                  id="signup-email"
                  type="email"
                  placeholder="your@email.com"
                  value={signupData.email}
                  onChange={(e) => setSignupData({ ...signupData, email: e.target.value })}
                  required
                  disabled={!isAuthAllowed('signup')}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  value={signupData.password}
                  onChange={(e) => setSignupData({ ...signupData, password: e.target.value })}
                  required
                  disabled={!isAuthAllowed('signup')}
                />
              </div>
              <Button 
                type="submit" 
                className="w-full" 
                disabled={submitting || !isAuthAllowed('signup')}
              >
                {submitting ? 'Creating account...' : 'Sign Up'}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <div className="mt-6 text-center text-sm text-muted-foreground">Created by HA</div>
      </Card>
    </div>
  );
}
