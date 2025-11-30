import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import { supabase } from '@/integrations/supabase/client';
import { ArrowLeft, Heart, Mail, Phone, MapPin } from 'lucide-react';

interface ContactInfo {
  email: string;
  phone: string | null;
  address: string | null;
}

export default function Contact() {
  const navigate = useNavigate();
  const [content, setContent] = useState({ title: '', content: '' });
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContent();
    loadContactInfo();
  }, []);

  const loadContent = async () => {
    try {
      const { data, error } = await supabase
        .from('page_content')
        .select('*')
        .eq('page_name', 'contact')
        .maybeSingle();

      if (error) throw error;
      if (data) {
        setContent({ title: data.title, content: data.content });
      }
    } catch (error) {
      console.error('Error loading contact content:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadContactInfo = async () => {
    try {
      const { data, error } = await supabase
        .from('contact_info')
        .select('*')
        .maybeSingle();

      if (error) throw error;
      setContactInfo(data);
    } catch (error) {
      console.error('Error loading contact info:', error);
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

      <div className="container mx-auto px-4 sm:px-6 md:px-8 py-8 sm:py-12 md:py-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
          <Card className="p-4 sm:p-6 md:p-8 shadow-2xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 sm:mb-6 gradient-text">
              {content.title}
            </h1>
            <div className="prose prose-sm sm:prose-base md:prose-lg max-w-none">
              <p className="text-muted-foreground whitespace-pre-wrap text-sm sm:text-base md:text-lg leading-relaxed">
                {content.content}
              </p>
            </div>
          </Card>

          {contactInfo && (
            <Card className="shadow-2xl">
              <CardHeader className="p-4 sm:p-6">
                <CardTitle className="text-2xl sm:text-3xl md:text-4xl">Get in Touch</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6">
                <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl bg-muted/50 hover:bg-muted transition-all">
                  <Mail className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-primary mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm sm:text-base md:text-lg mb-1">Email</h3>
                    <a 
                      href={`mailto:${contactInfo.email}`} 
                      className="text-muted-foreground hover:text-primary transition-colors text-xs sm:text-sm md:text-base break-all"
                    >
                      {contactInfo.email}
                    </a>
                  </div>
                </div>
                
                {contactInfo.phone && (
                  <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl bg-muted/50 hover:bg-muted transition-all">
                    <Phone className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base md:text-lg mb-1">Phone</h3>
                      <a 
                        href={`tel:${contactInfo.phone}`} 
                        className="text-muted-foreground hover:text-primary transition-colors text-xs sm:text-sm md:text-base"
                      >
                        {contactInfo.phone}
                      </a>
                    </div>
                  </div>
                )}
                
                {contactInfo.address && (
                  <div className="flex items-start gap-3 sm:gap-4 p-3 sm:p-4 md:p-6 rounded-lg sm:rounded-xl bg-muted/50 hover:bg-muted transition-all">
                    <MapPin className="h-5 w-5 sm:h-6 sm:w-6 md:h-8 md:w-8 text-primary mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm sm:text-base md:text-lg mb-1">Address</h3>
                      <p className="text-muted-foreground whitespace-pre-line text-xs sm:text-sm md:text-base">
                        {contactInfo.address}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
          
        <div className="mt-6 sm:mt-8 md:mt-12 text-center text-xs sm:text-sm text-white/80">Created by HA</div>
      </div>
    </div>
  );
}
