import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Sparkles, Code, Zap, Heart } from 'lucide-react';

const Index = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading && user) {
      navigate(user.role === 'admin' ? '/admin' : '/chat');
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen gradient-primary">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-primary flex flex-col">
      {/* Hero Section */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="text-center text-white max-w-7xl w-full">
          <Sparkles className="h-12 w-12 sm:h-16 sm:w-16 md:h-20 md:w-20 mx-auto mb-4 sm:mb-6 animate-pulse" />
          <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-3 sm:mb-4 md:mb-6">
            AI Coding Assistant
          </h1>
          <p className="text-base sm:text-lg md:text-xl lg:text-2xl mb-8 sm:mb-10 md:mb-12 text-white/90 max-w-3xl mx-auto px-4">
            Your intelligent companion for code generation, debugging, and development
          </p>

          {/* Features Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 mb-8 sm:mb-10 md:mb-12 px-4">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 md:p-8 hover:bg-white/15 transition-all duration-300 hover:scale-105">
              <Code className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 mx-auto mb-3 sm:mb-4" />
              <h3 className="font-semibold text-base sm:text-lg md:text-xl mb-2">Code Generation</h3>
              <p className="text-xs sm:text-sm md:text-base text-white/80">Generate clean, efficient code snippets instantly</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 md:p-8 hover:bg-white/15 transition-all duration-300 hover:scale-105">
              <Zap className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 mx-auto mb-3 sm:mb-4" />
              <h3 className="font-semibold text-base sm:text-lg md:text-xl mb-2">Instant Answers</h3>
              <p className="text-xs sm:text-sm md:text-base text-white/80">Get quick solutions to complex coding problems</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg sm:rounded-xl p-4 sm:p-6 md:p-8 hover:bg-white/15 transition-all duration-300 hover:scale-105 sm:col-span-2 lg:col-span-1">
              <Sparkles className="h-8 w-8 sm:h-10 sm:w-10 md:h-12 md:w-12 mx-auto mb-3 sm:mb-4" />
              <h3 className="font-semibold text-base sm:text-lg md:text-xl mb-2">AI Powered</h3>
              <p className="text-xs sm:text-sm md:text-base text-white/80">Advanced AI models for best results</p>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center mb-8 sm:mb-10 px-4">
            <Button
              size="lg"
              onClick={() => navigate('/auth')}
              className="bg-white text-primary hover:bg-white/90 text-base sm:text-lg md:text-xl px-6 sm:px-8 md:px-12 py-5 sm:py-6 md:py-7 w-full sm:w-auto"
            >
              Get Started
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/about')}
              className="bg-white/10 text-white hover:bg-white/20 border-white/20 text-base sm:text-lg md:text-xl px-6 sm:px-8 md:px-12 py-5 sm:py-6 md:py-7 w-full sm:w-auto"
            >
              About Us
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/contact')}
              className="bg-white/10 text-white hover:bg-white/20 border-white/20 text-base sm:text-lg md:text-xl px-6 sm:px-8 md:px-12 py-5 sm:py-6 md:py-7 w-full sm:w-auto"
            >
              Contact
            </Button>
          </div>

          <p className="mt-8 sm:mt-12 text-sm sm:text-base text-white/70 px-4 text-center">Created by HA</p>
        </div>
      </div>
    </div>
  );
};

export default Index;
