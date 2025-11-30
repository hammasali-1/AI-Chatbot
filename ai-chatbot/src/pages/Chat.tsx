import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';
import { signOut, updateUserCredits } from '@/lib/supabase-auth';
import { sendMessage, Message, saveChatHistory, getChatHistory, ChatHistory } from '@/lib/chatbot';
import { useToast } from '@/hooks/use-toast';
import { Send, LogOut, Settings, Heart, Sparkles, Menu } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { chatMessageSchema } from '@/lib/validation';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { ChatSidebar } from '@/components/ChatSidebar';
import { ChatSession, createChatSession, getChatSessions, getChatMessages, saveChatMessage, deleteChatSession, updateChatSession } from '@/lib/chat-service';

export default function Chat() {
  const navigate = useNavigate();
  const { user, refreshUser } = useSupabaseAuth();
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentChatId, setCurrentChatId] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [pendingAssistant, setPendingAssistant] = useState<string>('');
  const [visibleAssistant, setVisibleAssistant] = useState<string>('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [sessions, setSessions] = useState<ChatSession[]>([]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const init = async () => {
      if (!user) return;
      const list = await getChatSessions(user.id);
      setSessions(list);
      if (list.length === 0) {
        const created = await createChatSession(user.id);
        setSessions([created]);
        setCurrentChatId(created.id);
        setMessages([]);
      } else {
        setCurrentChatId(list[0].id);
        const msgs = await getChatMessages(list[0].id);
        setMessages(msgs.map(m => ({ role: m.role, content: m.content })));
      }
    };
    init();
  }, [user?.id]);

  const selectSession = async (id: string) => {
    setCurrentChatId(id);
    const msgs = await getChatMessages(id);
    setMessages(msgs.map(m => ({ role: m.role, content: m.content })));
    setIsSidebarOpen(false);
  };

  const createSession = async () => {
    if (!user) return;
    const created = await createChatSession(user.id);
    const list = await getChatSessions(user.id);
    setSessions(list);
    await selectSession(created.id);
  };

  const deleteSession = async (id: string) => {
    await deleteChatSession(id);
    if (!user) return;
    const list = await getChatSessions(user.id);
    setSessions(list);
    if (list.length) await selectSession(list[0].id);
    else setMessages([]);
  };

  const renameSession = async (id: string, title: string) => {
    await updateChatSession(id, title);
    if (!user) return;
    const list = await getChatSessions(user.id);
    setSessions(list);
  };

  useEffect(() => {
    if (!isTyping || !pendingAssistant) return;
    let index = 0;
    const speed = 20;
    const chunk = 4;
    const t = setInterval(() => {
      index += chunk;
      const next = pendingAssistant.slice(0, index);
      setVisibleAssistant(next);
      if (next.length >= pendingAssistant.length) {
        clearInterval(t);
        setIsTyping(false);
        setPendingAssistant('');
        const assistantMessage: Message = { role: 'assistant', content: pendingAssistant };
        const newMessages = [...messages, assistantMessage];
        setMessages(newMessages);
        if (currentChatId) {
          try { saveChatMessage(currentChatId, 'assistant', assistantMessage.content); } catch (error) { console.error(error); }
        }
      }
    }, speed);
    return () => clearInterval(t);
  }, [isTyping, pendingAssistant]);

  const handleSend = async () => {
    if (!input.trim() || isLoading || !user) return;

    // Validate input
    const validation = chatMessageSchema.safeParse({ content: input });
    if (!validation.success) {
      toast({
        title: 'Invalid Message',
        description: validation.error.errors[0].message,
        variant: 'destructive',
      });
      return;
    }

    if (user.credits <= 0) {
      toast({
        title: 'No credits remaining',
        description: 'Please contact an admin to get more credits',
        variant: 'destructive',
      });
      return;
    }

    const userMessage: Message = { role: 'user', content: validation.data.content };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    if (currentChatId) {
      try { await saveChatMessage(currentChatId, 'user', userMessage.content); } catch (error) { console.error(error); }
    }

    try {
      const response = await sendMessage([...messages, userMessage]);
      setPendingAssistant(response);
      setVisibleAssistant('');
      setIsTyping(true);

      // Save chat history
      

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
    try {
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleSettings = () => {
    if (user?.role === 'admin') {
      navigate('/admin');
    }
  };

  return (
    <div className="flex min-h-[100dvh] bg-background overflow-x-hidden">
      <div className="hidden lg:flex border-r">
        <ChatSidebar
          sessions={sessions}
          currentSessionId={currentChatId}
          onSelectSession={selectSession}
          onCreateSession={createSession}
          onDeleteSession={deleteSession}
          onRenameSession={renameSession}
        />
      </div>
      <div className="flex flex-1 flex-col min-w-0">
      {/* Header */}
      <header className="border-b gradient-primary backdrop-blur-sm shadow-lg">
        <div className="w-full px-3 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-white" />
            <h1 className="text-xl font-bold text-white">AI Coding Assistant</h1>
          </div>
          <div className="flex items-center gap-2">
            <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
              <Button variant="outline" size="icon" onClick={() => setIsSidebarOpen(true)} className="bg-white/20 text-white border-white/30 hover:bg-white/30 lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
              <SheetContent side="left" className="p-0 w-72 bg-background/95 backdrop-blur-sm">
                <ChatSidebar
                  sessions={sessions}
                  currentSessionId={currentChatId}
                  onSelectSession={selectSession}
                  onCreateSession={createSession}
                  onDeleteSession={deleteSession}
                  onRenameSession={renameSession}
                />
              </SheetContent>
            </Sheet>
            <span className="text-sm text-white/90">
              {user?.name} • {user?.credits} credits
            </span>
            <ThemeToggle />
            {user?.role === 'admin' && (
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
      <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-4 pb-24">
        <div className="w-full">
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
                  className={`max-w-[96%] sm:max-w-[88%] md:max-w-[78%] lg:max-w-[68%] xl:max-w-[58%] p-4 rounded-2xl transition-all duration-300 ${
                    msg.role === 'user'
                      ? 'gradient-primary text-white shadow-xl ring-1 ring-white/30 animate-in fade-in-0 slide-in-from-right-2'
                      : 'bg-card/95 backdrop-blur-sm shadow-xl border border-border animate-in fade-in-0 slide-in-from-left-2'
                  }`}
                >
                  {msg.role === 'user' ? (
                    <p className="whitespace-pre-wrap break-words text-white leading-relaxed">{msg.content}</p>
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
          {isLoading && (
            <div className="flex justify-start mb-4">
              <Card className="max-w-[96%] sm:max-w-[88%] md:max-w-[78%] lg:max-w-[68%] xl:max-w-[58%] p-4 bg-card/95 backdrop-blur-sm shadow-xl border border-border rounded-2xl">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-6 w-6 rounded-full" />
                  <p className="text-muted-foreground">Thinking…</p>
                </div>
                <div className="mt-3 space-y-2 animate-pulse">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </Card>
            </div>
          )}
          {isTyping && pendingAssistant && (
            <div className="flex justify-start mb-4">
              <Card className="max-w-[96%] sm:max-w-[88%] md:max-w-[78%] lg:max-w-[68%] xl:max-w-[58%] p-4 bg-card/95 backdrop-blur-sm shadow-xl border border-border rounded-2xl">
                <div className="markdown-content transition-opacity duration-300 ease-in">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {visibleAssistant}
                  </ReactMarkdown>
                </div>
              </Card>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t bg-background/80 backdrop-blur-md sticky bottom-0 inset-x-0 z-10">
        <div className="w-full p-2 sm:p-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="Ask me anything about coding..."
              disabled={isLoading}
              className="flex-1 rounded-full px-5 py-6 bg-white/95 dark:bg-neutral-900 shadow-md focus-visible:ring-2"
            />
            <Button onClick={handleSend} disabled={isLoading || !input.trim()} className="rounded-full px-6 shadow-md">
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
