import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

interface AuthConfig {
  id: string;
  login_enabled: boolean;
  signup_enabled: boolean;
  login_start_time: string | null;
  login_end_time: string | null;
  signup_start_time: string | null;
  signup_end_time: string | null;
}

export const AuthConfigManager = () => {
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('auth_config')
        .select('*')
        .single();

      if (error) throw error;
      setConfig(data);
    } catch (error) {
      console.error('Error loading auth config:', error);
      toast({
        title: 'Error',
        description: 'Failed to load authentication settings',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!config) return;

    // Validate login time window
    if (config.login_start_time && config.login_end_time) {
      const loginStart = new Date(config.login_start_time);
      const loginEnd = new Date(config.login_end_time);
      
      if (loginEnd <= loginStart) {
        toast({
          title: 'Invalid Time Range',
          description: 'Login end time must be after start time',
          variant: 'destructive'
        });
        return;
      }
    }

    // Validate signup time window
    if (config.signup_start_time && config.signup_end_time) {
      const signupStart = new Date(config.signup_start_time);
      const signupEnd = new Date(config.signup_end_time);
      
      if (signupEnd <= signupStart) {
        toast({
          title: 'Invalid Time Range',
          description: 'Signup end time must be after start time',
          variant: 'destructive'
        });
        return;
      }
    }

    // Warn if setting end dates in the past
    const now = new Date();
    if (config.login_end_time && new Date(config.login_end_time) < now) {
      if (!window.confirm('Login end time is in the past. This will disable login. Continue?')) {
        return;
      }
    }
    if (config.signup_end_time && new Date(config.signup_end_time) < now) {
      if (!window.confirm('Signup end time is in the past. This will disable signup. Continue?')) {
        return;
      }
    }

    setSaving(true);
    try {
      const { error } = await supabase
        .from('auth_config')
        .update({
          login_enabled: config.login_enabled,
          signup_enabled: config.signup_enabled,
          login_start_time: config.login_start_time || null,
          login_end_time: config.login_end_time || null,
          signup_start_time: config.signup_start_time || null,
          signup_end_time: config.signup_end_time || null,
        })
        .eq('id', config.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Authentication settings updated successfully'
      });
    } catch (error) {
      console.error('Error saving auth config:', error);
      toast({
        title: 'Error',
        description: 'Failed to update authentication settings',
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  if (!config) {
    return (
      <Card>
        <CardContent className="py-8">
          <p className="text-center text-muted-foreground">Failed to load configuration</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Authentication Control</CardTitle>
        <CardDescription>
          Manage login and signup availability with toggle switches and time period restrictions
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Login Controls */}
        <div className="space-y-4 border-b pb-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="login-enabled">Enable Login</Label>
              <p className="text-sm text-muted-foreground">Allow users to login to the application</p>
            </div>
            <Switch
              id="login-enabled"
              checked={config.login_enabled}
              onCheckedChange={(checked) => setConfig({ ...config, login_enabled: checked })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="login-start">Login Start Time (Optional)</Label>
              <Input
                id="login-start"
                type="datetime-local"
                value={config.login_start_time ? new Date(config.login_start_time).toISOString().slice(0, 16) : ''}
                onChange={(e) => setConfig({ ...config, login_start_time: e.target.value || null })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-end">Login End Time (Optional)</Label>
              <Input
                id="login-end"
                type="datetime-local"
                value={config.login_end_time ? new Date(config.login_end_time).toISOString().slice(0, 16) : ''}
                onChange={(e) => setConfig({ ...config, login_end_time: e.target.value || null })}
              />
            </div>
          </div>
        </div>

        {/* Signup Controls */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="signup-enabled">Enable Signup</Label>
              <p className="text-sm text-muted-foreground">Allow new users to register</p>
            </div>
            <Switch
              id="signup-enabled"
              checked={config.signup_enabled}
              onCheckedChange={(checked) => setConfig({ ...config, signup_enabled: checked })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="signup-start">Signup Start Time (Optional)</Label>
              <Input
                id="signup-start"
                type="datetime-local"
                value={config.signup_start_time ? new Date(config.signup_start_time).toISOString().slice(0, 16) : ''}
                onChange={(e) => setConfig({ ...config, signup_start_time: e.target.value || null })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="signup-end">Signup End Time (Optional)</Label>
              <Input
                id="signup-end"
                type="datetime-local"
                value={config.signup_end_time ? new Date(config.signup_end_time).toISOString().slice(0, 16) : ''}
                onChange={(e) => setConfig({ ...config, signup_end_time: e.target.value || null })}
              />
            </div>
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            'Save Settings'
          )}
        </Button>
      </CardContent>
    </Card>
  );
};
