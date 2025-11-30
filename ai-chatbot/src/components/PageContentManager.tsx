import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { FileText } from 'lucide-react';

interface PageContent {
  id: string;
  page_name: string;
  title: string;
  content: string;
}

export const PageContentManager = () => {
  const { toast } = useToast();
  const [pages, setPages] = useState<PageContent[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<PageContent | null>(null);

  useEffect(() => {
    loadPages();
  }, []);

  const loadPages = async () => {
    try {
      const { data, error } = await supabase
        .from('page_content')
        .select('*')
        .order('page_name');

      if (error) throw error;
      setPages(data || []);
    } catch (error) {
      console.error('Error loading pages:', error);
      toast({
        title: 'Error',
        description: 'Failed to load page content',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePage = async () => {
    if (!editingPage) return;

    try {
      const { error } = await supabase
        .from('page_content')
        .update({
          title: editingPage.title,
          content: editingPage.content,
        })
        .eq('id', editingPage.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Page content updated successfully',
      });

      loadPages();
      setEditingPage(null);
    } catch (error) {
      console.error('Error updating page:', error);
      toast({
        title: 'Error',
        description: 'Failed to update page content',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return <div className="text-center py-8">Loading pages...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <FileText className="h-5 w-5" />
        <h2 className="text-2xl font-bold">Page Content Management</h2>
      </div>

      {editingPage ? (
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4">
            Edit {editingPage.page_name.charAt(0).toUpperCase() + editingPage.page_name.slice(1)} Page
          </h3>
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Page Title</Label>
              <Input
                id="title"
                value={editingPage.title}
                onChange={(e) =>
                  setEditingPage({ ...editingPage, title: e.target.value })
                }
              />
            </div>
            <div>
              <Label htmlFor="content">Page Content</Label>
              <Textarea
                id="content"
                rows={10}
                value={editingPage.content}
                onChange={(e) =>
                  setEditingPage({ ...editingPage, content: e.target.value })
                }
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleUpdatePage}>Save Changes</Button>
              <Button variant="outline" onClick={() => setEditingPage(null)}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4">
          {pages.map((page) => (
            <Card key={page.id} className="p-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h3 className="text-xl font-semibold mb-2">
                    {page.page_name.charAt(0).toUpperCase() + page.page_name.slice(1)} Page
                  </h3>
                  <p className="text-sm text-muted-foreground mb-2">
                    <strong>Title:</strong> {page.title}
                  </p>
                  <p className="text-sm text-muted-foreground line-clamp-3">
                    {page.content}
                  </p>
                </div>
                <Button onClick={() => setEditingPage(page)}>Edit</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
