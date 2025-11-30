import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { signOut, updateUserCredits } from '@/lib/supabase-auth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { LogOut, MessageSquare, Trash2, Edit, Plus, Heart, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AuthConfigManager } from '@/components/AuthConfigManager';
import { PageContentManager } from '@/components/PageContentManager';
import { ContactInfoManager } from '@/components/ContactInfoManager';
import { userFormSchema } from '@/lib/validation';

interface Profile {
  id: string;
  email: string;
  name: string;
  username: string;
  credits: number;
  role?: string;
  status?: string;
}

const SUPERUSER_EMAIL = 'Admin123@gmail.com';

export default function Admin() {
  const navigate = useNavigate();
  const { user } = useSupabaseAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState<Profile | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get roles for each user
      const { data: roles } = await supabase
        .from('user_roles')
        .select('user_id, role');

      const profilesWithRoles = profiles?.map(profile => ({
        ...profile,
        role: roles?.find(r => r.user_id === profile.id)?.role || 'user'
      })) || [];

      setUsers(profilesWithRoles);
    } catch (error) {
      console.error('Error loading users:', error);
      toast({
        title: 'Error',
        description: 'Failed to load users',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleDeleteUser = async (userId: string, userEmail: string) => {
    // Prevent self-deletion
    if (userId === user?.id) {
      toast({
        title: 'Cannot delete yourself',
        description: 'You cannot delete your own account',
        variant: 'destructive'
      });
      return;
    }

    // Prevent superuser deletion
    if (userEmail === SUPERUSER_EMAIL) {
      toast({
        title: 'Cannot delete superuser',
        description: 'The superuser account cannot be deleted',
        variant: 'destructive'
      });
      return;
    }

    if (!confirm('Are you sure you want to delete this user?')) return;

    try {
      // Delete user's profile (will cascade to user_roles)
      const { error } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (error) throw error;

      await loadUsers();
      toast({ title: 'User deleted successfully' });
    } catch (error) {
      console.error('Error deleting user:', error);
      toast({
        title: 'Delete failed',
        description: 'Failed to delete user',
        variant: 'destructive'
      });
    }
  };

  const handleUpdateUser = async () => {
    if (!editingUser) return;

    // Prevent superuser editing
    if (editingUser.email === SUPERUSER_EMAIL) {
      toast({
        title: 'Cannot edit superuser',
        description: 'The superuser account cannot be modified',
        variant: 'destructive'
      });
      return;
    }

    // Validate input
    const validation = userFormSchema.safeParse({
      email: editingUser.email,
      username: editingUser.username,
      name: editingUser.name,
      credits: editingUser.credits
    });

    if (!validation.success) {
      toast({
        title: 'Validation Error',
        description: validation.error.errors[0].message,
        variant: 'destructive'
      });
      return;
    }

    // Prevent self-demotion or self-deactivation
    if (editingUser.id === user?.id) {
      if (editingUser.role && editingUser.role !== 'admin') {
        toast({
          title: 'Not allowed',
          description: 'You cannot change your own role from admin.',
          variant: 'destructive',
        });
        return;
      }
      if (editingUser.status === 'inactive') {
        toast({
          title: 'Not allowed',
          description: 'You cannot set your own account to inactive.',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from('profiles')
        .update({
          email: editingUser.email,
          username: editingUser.username,
          name: editingUser.name,
          credits: editingUser.credits,
          status: editingUser.status,
        })
        .eq('id', editingUser.id);

      if (profileError) {
        const msg = profileError.message || 'Failed to update profile';
        const friendly = msg.includes('duplicate key') && msg.toLowerCase().includes('username')
          ? 'Username already exists. Please choose a different username.'
          : msg;
        throw new Error(friendly);
      }

      // Note: Password updates require service role access
      // For now, passwords can only be updated through email reset
      if (newPassword) {
        toast({
          title: 'Password Update',
          description: 'Password updates require service role access. User can reset password via email.',
          variant: 'default'
        });
      }

      // Update role if changed
      if (editingUser.role) {
        // Delete existing role
        await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', editingUser.id);

        // Insert new role
        const { error: roleError } = await supabase
          .from('user_roles')
          .insert({
            user_id: editingUser.id,
            role: editingUser.role as 'admin' | 'user'
          });

        if (roleError) {
          throw new Error(roleError.message || 'Failed to update role');
        }
      }

      await loadUsers();
      setIsEditDialogOpen(false);
      setEditingUser(null);
      setNewPassword('');
      toast({ title: 'User updated successfully' });
    } catch (error) {
      console.error('Error updating user:', error);
      toast({
        title: 'Update failed',
        description: error instanceof Error ? error.message : 'Failed to update user',
        variant: 'destructive'
      });
    }
  };

  const openEditDialog = (userToEdit: Profile) => {
    // Prevent superuser editing
    if (userToEdit.email === SUPERUSER_EMAIL) {
      toast({
        title: 'Cannot edit superuser',
        description: 'The superuser account cannot be modified',
        variant: 'destructive'
      });
      return;
    }
    setEditingUser(userToEdit);
    setNewPassword('');
    setIsEditDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/chat')}>
              <MessageSquare className="mr-2 h-4 w-4" />
              Chat
            </Button>
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="tabs-scroll flex w-full overflow-x-auto overflow-y-hidden whitespace-nowrap gap-2 sm:gap-3 mb-8 bg-background/60 backdrop-blur-md pl-6 pr-4 py-2 rounded-xl border no-scrollbar">
            <TabsTrigger value="users" className="first:ml-2 last:mr-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 hover:bg-white/50 dark:hover:bg-neutral-800 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=active]:animate-in data-[state=active]:zoom-in-95 flex-shrink-0 min-w-max">User Management</TabsTrigger>
            <TabsTrigger value="auth-config" className="first:ml-2 last:mr-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 hover:bg-white/50 dark:hover:bg-neutral-800 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=active]:animate-in data-[state=active]:zoom-in-95 flex-shrink-0 min-w-max">Auth Control</TabsTrigger>
            <TabsTrigger value="pages" className="first:ml-2 last:mr-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 hover:bg-white/50 dark:hover:bg-neutral-800 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=active]:animate-in data-[state=active]:zoom-in-95 flex-shrink-0 min-w-max">Page Content</TabsTrigger>
            <TabsTrigger value="contact" className="first:ml-2 last:mr-2 rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 hover:bg-white/50 dark:hover:bg-neutral-800 data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=active]:animate-in data-[state=active]:zoom-in-95 flex-shrink-0 min-w-max">Contact Info</TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>Manage user accounts and permissions</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Username</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Credits</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell>{u.name}</TableCell>
                        <TableCell>{u.username}</TableCell>
                        <TableCell>
                          {u.email}
                          {u.email === SUPERUSER_EMAIL && (
                            <span className="ml-2 text-xs bg-primary/20 text-primary px-2 py-1 rounded">Superuser</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <span className={u.role === 'admin' ? 'text-primary font-semibold' : ''}>
                            {u.role}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`px-2 py-1 rounded text-xs ${
                            u.status === 'active' 
                              ? 'bg-green-500/20 text-green-700 dark:text-green-300' 
                              : 'bg-red-500/20 text-red-700 dark:text-red-300'
                          }`}>
                            {u.status || 'active'}
                          </span>
                        </TableCell>
                        <TableCell>{u.credits}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openEditDialog(u)}
                              disabled={u.email === SUPERUSER_EMAIL}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteUser(u.id, u.email)}
                              disabled={u.id === user?.id || u.email === SUPERUSER_EMAIL}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="auth-config">
            <AuthConfigManager />
          </TabsContent>

          <TabsContent value="pages">
            <PageContentManager />
          </TabsContent>

          <TabsContent value="contact">
            <ContactInfoManager />
          </TabsContent>
        </Tabs>
      </main>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user information</DialogDescription>
          </DialogHeader>
          {editingUser && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Username</Label>
                <Input
                  id="edit-username"
                  value={editingUser.username}
                  onChange={(e) => setEditingUser({ ...editingUser, username: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-credits">Credits</Label>
                <Input
                  id="edit-credits"
                  type="number"
                  value={editingUser.credits}
                  onChange={(e) => setEditingUser({ ...editingUser, credits: parseInt(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <select
                  id="edit-status"
                  value={editingUser.status || 'active'}
                  onChange={(e) => setEditingUser({ ...editingUser, status: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  disabled={editingUser.id === user?.id}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-role">Role</Label>
                <select
                  id="edit-role"
                  value={editingUser.role}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  disabled={editingUser.id === user?.id}
                >
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-password">New Password (leave blank to keep current)</Label>
                <Input
                  id="edit-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleUpdateUser} className="flex-1">
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <footer className="border-t mt-12">
        <div className="px-4 py-6 text-center text-sm text-muted-foreground">Created by HA</div>
      </footer>
    </div>
  );
}
