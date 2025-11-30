import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Heart } from 'lucide-react';

export default function About() {
  const navigate = useNavigate();
  const [content, setContent] = useState({ title: '', content: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContent();
  }, []);

  const loadContent = async () => {
    try {
      const { data, error } = await supabase
        .from('page_content')
        .select('*')
        .eq('page_name', 'about')
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setContent({ title: data.title, content: data.content });
      }
    } catch (error) {
      console.error('Error loading about content:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-primary">
      {/* Header with back button and theme toggle */}
      <div className="sticky top-0 z-50 backdrop-blur-sm bg-black/20 border-b border-white/10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)} 
            className="text-white hover:bg-white/10"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <ThemeToggle />
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-16 lg:py-20">
        <Card className="max-w-5xl mx-auto p-4 sm:p-6 md:p-8 lg:p-12 shadow-2xl">
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6 md:mb-8 gradient-text text-center md:text-left">
            {content.title}
          </h1>
          <div className="prose prose-sm sm:prose-base md:prose-lg lg:prose-xl max-w-none">
            <p className="text-muted-foreground whitespace-pre-wrap text-sm sm:text-base md:text-lg leading-relaxed">
              {content.content}
            </p>
          </div>
          
          <div className="mt-6 sm:mt-8 md:mt-12 pt-6 sm:pt-8 border-t text-center text-xs sm:text-sm text-muted-foreground">Created by HA</div>
        </Card>
      </div>
    </div>
  );
}
