import { supabase } from "@/integrations/supabase/client";

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatSettings {
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
}

const DEFAULT_SETTINGS: ChatSettings = {
  systemPrompt: "You are a helpful coding assistant. You help users with code generation, debugging, and answering programming questions.",
  temperature: 0.7,
  maxTokens: 1024,
};

export const getChatSettings = (): ChatSettings => {
  const settings = localStorage.getItem('chatbot_settings');
  return settings ? JSON.parse(settings) : DEFAULT_SETTINGS;
};

export const saveChatSettings = (settings: ChatSettings) => {
  localStorage.setItem('chatbot_settings', JSON.stringify(settings));
};

export const sendMessage = async (messages: Message[]): Promise<string> => {
  try {
    const { data, error } = await supabase.functions.invoke('chat-groq', {
      body: { messages }
    });

    if (error) {
      console.error('Error calling chat function:', error);
      throw new Error('Failed to get AI response');
    }

    return data?.choices?.[0]?.message?.content || "";
  } catch (error) {
    console.error('Error in sendMessage:', error);
    throw error;
  }
};

export interface ChatHistory {
  id: string;
  userId: string;
  messages: Message[];
  createdAt: string;
  updatedAt: string;
}

const CHAT_HISTORY_KEY = 'chatbot_history';

export const getChatHistory = (userId: string): ChatHistory[] => {
  const history = localStorage.getItem(CHAT_HISTORY_KEY);
  const allHistory: ChatHistory[] = history ? JSON.parse(history) : [];
  return allHistory.filter(h => h.userId === userId);
};

export const saveChatHistory = (chatHistory: ChatHistory) => {
  const history = localStorage.getItem(CHAT_HISTORY_KEY);
  const allHistory: ChatHistory[] = history ? JSON.parse(history) : [];
  
  const index = allHistory.findIndex(h => h.id === chatHistory.id);
  if (index >= 0) {
    allHistory[index] = chatHistory;
  } else {
    allHistory.push(chatHistory);
  }
  
  localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(allHistory));
};

export const deleteChatHistory = (chatId: string) => {
  const history = localStorage.getItem(CHAT_HISTORY_KEY);
  const allHistory: ChatHistory[] = history ? JSON.parse(history) : [];
  const filtered = allHistory.filter(h => h.id !== chatId);
  localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(filtered));
};
