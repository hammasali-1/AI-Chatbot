import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ThemeToggle } from '@/components/ThemeToggle';
import { ChatSidebar } from '@/components/ChatSidebar';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { signOut, updateUserCredits } from '@/lib/supabase-auth';
import { sendMessage, Message } from '@/lib/chatbot';
import {
  createChatSession,
  getChatSessions,
  getChatMessages,
  saveChatMessage,
  deleteChatSession,
  updateChatSession,
  ChatSession,
} from '@/lib/chat-service';
import { useToast } from '@/hooks/use-toast';
import { Send, LogOut, Settings, Heart, Sparkles } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function NewChat() {
  const navigate = useNavigate();
  const { user, refreshUser } = useSupabaseAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (user) {
      loadSessions();
    }
  }, [user]);

  useEffect(() => {
    if (currentSessionId) {
      loadMessages(currentSessionId);
    }
  }, [currentSessionId]);

  const loadSessions = async () => {
    if (!user) return;
    try {
      const data = await getChatSessions(user.id);
      setSessions(data);
      if (data.length > 0 && !currentSessionId) {
        setCurrentSessionId(data[0].id);
      }
    } catch (error) {
      console.error('Error loading sessions:', error);
    }
  };

  const loadMessages = async (sessionId: string) => {
    try {
      const data = await getChatMessages(sessionId);
      setMessages(data.map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })));
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const handleCreateSession = async () => {
    if (!user) return;
    try {
      const newSession = await createChatSession(user.id);
      setSessions([newSession, ...sessions]);
      setCurrentSessionId(newSession.id);
      setMessages([]);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create new chat session',
        variant: 'destructive',
      });
    }
  };

  const handleSelectSession = (sessionId: string) => {
    setCurrentSessionId(sessionId);
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await deleteChatSession(sessionId);
      setSessions(sessions.filter(s => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        const remaining = sessions.filter(s => s.id !== sessionId);
        setCurrentSessionId(remaining.length > 0 ? remaining[0].id : null);
        setMessages([]);
      }
      toast({
        title: 'Success',
        description: 'Chat session deleted',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete chat session',
        variant: 'destructive',
      });
    }
  };

  const handleRenameSession = async (sessionId: string, title: string) => {
    try {
      await updateChatSession(sessionId, title);
      setSessions(sessions.map(s => s.id === sessionId ? { ...s, title } : s));
      toast({
        title: 'Success',
        description: 'Chat renamed',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to rename chat',
        variant: 'destructive',
      });
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading || !user) return;

    if (user.credits <= 0) {
      toast({
        title: 'No credits remaining',
        description: 'Please contact an admin to get more credits',
        variant: 'destructive',
      });
      return;
    }

    // Create session if none exists
    let sessionId = currentSessionId;
    if (!sessionId) {
      try {
        const newSession = await createChatSession(user.id);
        setSessions([newSession, ...sessions]);
        sessionId = newSession.id;
        setCurrentSessionId(sessionId);
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to create chat session',
          variant: 'destructive',
        });
        return;
      }
    }

    const userMessage: Message = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Save user message
      await saveChatMessage(sessionId, 'user', userMessage.content);

      // Get AI response
      const response = await sendMessage([...messages, userMessage]);
      const assistantMessage: Message = { role: 'assistant', content: response };
      
      setMessages((prev) => [...prev, assistantMessage]);

      // Save assistant message
      await saveChatMessage(sessionId, 'assistant', assistantMessage.content);

      // Update session title based on first message
      if (messages.length === 0) {
        const title = userMessage.content.slice(0, 50) + (userMessage.content.length > 50 ? '...' : '');
        await updateChatSession(sessionId, title);
        setSessions(sessions.map(s => s.id === sessionId ? { ...s, title } : s));
      }

      // Deduct credit
      await updateUserCredits(user.id, user.credits - 1);
      await refreshUser();

      toast({
        title: 'Response received',
        description: `${user.credits - 1} credits remaining`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to get response. Please try again.',
        variant: 'destructive',
      });
    }

    setIsLoading(false);
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/auth');
  };

  const handleSettings = () => {
    if (user?.role === 'admin') {
      navigate('/admin');
    }
  };

  if (!user) return null;

  return (
    <div className="flex h-screen bg-background">
      <ChatSidebar
        sessions={sessions}
        currentSessionId={currentSessionId}
        onSelectSession={handleSelectSession}
        onCreateSession={handleCreateSession}
        onDeleteSession={handleDeleteSession}
        onRenameSession={handleRenameSession}
      />

      <div className="flex flex-col flex-1">
        {/* Header */}
        <header className="border-b gradient-primary">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Sparkles className="h-6 w-6 text-white" />
              <h1 className="text-xl font-bold text-white">AI Coding Assistant</h1>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-white/90">
                {user.name} • {user.credits} credits
              </span>
              <ThemeToggle />
              {user.role === 'admin' && (
                <Button variant="outline" size="icon" onClick={handleSettings} className="bg-white/20 text-white border-white/30 hover:bg-white/30">
                  <Settings className="h-5 w-5" />
                </Button>
              )}
              <Button variant="outline" size="icon" onClick={handleLogout} className="bg-white/20 text-white border-white/30 hover:bg-white/30">
                <LogOut className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="container mx-auto max-w-4xl">
            {messages.length === 0 ? (
              <Card className="p-8 text-center">
                <Sparkles className="h-12 w-12 mx-auto mb-4 text-primary" />
                <h2 className="text-2xl font-bold gradient-text mb-2">
                  Welcome to AI Coding Assistant
                </h2>
                <p className="text-muted-foreground">
                  Ask me anything about coding, debugging, or development!
                </p>
              </Card>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} mb-4`}
                >
                  <Card
                    className={`max-w-[80%] p-4 ${
                      msg.role === 'user'
                        ? 'gradient-primary text-white shadow-lg'
                        : 'bg-card shadow-md border-border'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap break-words text-white">{msg.content}</p>
                    ) : (
                      <div className="markdown-content">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </Card>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input */}
        <div className="border-t bg-card">
          <div className="container mx-auto max-w-4xl p-4">
            <div className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="Ask me anything about coding..."
                disabled={isLoading}
                className="flex-1"
              />
              <Button onClick={handleSend} disabled={isLoading || !input.trim()}>
                <Send className="h-5 w-5" />
              </Button>
            </div>
            <p className="text-xs text-center text-muted-foreground mt-2">Created by HA</p>
          </div>
        </div>
      </div>
    </div>
  );
}
