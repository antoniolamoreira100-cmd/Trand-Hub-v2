import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, MessageCircle, Search, Circle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, Message, Profile } from '@/lib/supabase';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

type Conversation = {
  contact: Profile;
  lastMessage?: Message;
  unread: number;
};

export function ChatPage() {
  const { user, profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedContact, setSelectedContact] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!user || !selectedContact) return;

    const channel = supabase.channel(`messages:${user.id}:${selectedContact.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        (payload: any) => {
          const msg = payload.new as Message;
          const isMine = msg.sender_id === user.id;
          const isFromContact = msg.sender_id === selectedContact.id;

          if ((isMine && msg.receiver_id === selectedContact.id) || isFromContact) {
            setMessages(prev => {
              const exists = prev.some(m => m.id === msg.id);
              return exists ? prev : [...prev, msg];
            });
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [user, selectedContact]);

  const fetchConversations = useCallback(async () => {
    if (!user) return;

    try {
      const { data: messagesData, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('data_envio', { ascending: false });

      if (messagesError) {
        throw messagesError;
      }

      const conversationIds = new Set<string>();
      const lastMessages = new Map<string, Message>();
      const unreadCounts = new Map<string, number>();

      messagesData?.forEach(msg => {
        const contactId = msg.sender_id === user.id ? msg.receiver_id : msg.sender_id;
        if (!conversationIds.has(contactId)) {
          conversationIds.add(contactId);
          lastMessages.set(contactId, msg);
        }

        if (msg.receiver_id === user.id && !msg.lida) {
          unreadCounts.set(contactId, (unreadCounts.get(contactId) || 0) + 1);
        }
      });

      let conversationProfiles: Profile[] = [];
      if (conversationIds.size > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, nome, avatar_url, bio')
          .in('id', Array.from(conversationIds));

        conversationProfiles = profilesData || [];
      }

      const convs = conversationProfiles
        .map(contact => ({
          contact,
          lastMessage: lastMessages.get(contact.id),
          unread: unreadCounts.get(contact.id) || 0,
        }))
        .sort((a, b) => {
          const aTime = a.lastMessage ? new Date(a.lastMessage.data_envio).getTime() : 0;
          const bTime = b.lastMessage ? new Date(b.lastMessage.data_envio).getTime() : 0;
          return bTime - aTime;
        });

      if (convs.length > 0) {
        setConversations(convs);
        return;
      }

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, nome, avatar_url, bio')
        .neq('id', user.id)
        .order('nome', { ascending: true })
        .limit(50);

      setConversations((profiles || []).map(contact => ({ contact, unread: 0 })));
    } catch {
      setConversations([]);
    }
  }, [user]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase.channel('messages-list')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload: any) => {
          const newMsg = payload.new as Message;
          setConversations(prev => {
            const updated = prev.map(c =>
              (c.contact.id === newMsg.sender_id || c.contact.id === newMsg.receiver_id)
                ? { ...c, lastMessage: newMsg }
                : c
            );

            if (newMsg.receiver_id === user.id) {
              const contact = updated.find(c => c.contact.id === newMsg.sender_id);
              if (contact) {
                contact.unread = (contact.unread || 0) + 1;
              }
            }

            return updated.sort((a, b) => {
              const aTime = a.lastMessage ? new Date(a.lastMessage.data_envio).getTime() : 0;
              const bTime = b.lastMessage ? new Date(b.lastMessage.data_envio).getTime() : 0;
              return bTime - aTime;
            });
          });
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [user]);

  const fetchMessages = useCallback(async (contactId: string) => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${contactId}),and(sender_id.eq.${contactId},receiver_id.eq.${user.id})`)
        .order('data_envio', { ascending: true });

      if (error || !data) {
        setMessages([]);
      } else {
        setMessages(data);
      }
    } catch {
      setMessages([]);
    }
    setLoading(false);
  }, [user]);

  const markMessagesAsRead = useCallback(async (contactId: string) => {
    if (!user) return;
    await supabase
      .from('messages')
      .update({ lida: true })
      .eq('receiver_id', user.id)
      .eq('sender_id', contactId)
      .eq('lida', false);
  }, [user]);

  const handleSelectContact = (contact: Profile) => {
    setSelectedContact(contact);
    fetchMessages(contact.id);
    markMessagesAsRead(contact.id);
    setConversations(prev => prev.map(c => c.contact.id === contact.id ? { ...c, unread: 0 } : c));
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedContact || !user) return;

    const msg: Message = {
      id: Math.random().toString(36).slice(2),
      sender_id: user.id,
      receiver_id: selectedContact.id,
      texto: newMessage.trim(),
      lida: false,
      data_envio: new Date().toISOString(),
    };

    // Optimistic update
    setMessages(prev => [...prev, msg]);
    setNewMessage('');

    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: selectedContact.id,
      texto: msg.texto,
    });

    if (error) {
      setMessages(prev => prev.filter(message => message.id !== msg.id));
      return;
    }

    setConversations(prev => {
      const updated = prev.map(c =>
        c.contact.id === selectedContact.id ? { ...c, lastMessage: msg } : c
      );

      if (!updated.some(c => c.contact.id === selectedContact.id)) {
        updated.unshift({ contact: selectedContact, lastMessage: msg, unread: 0 });
      }

      return updated.sort((a, b) => {
        const aTime = a.lastMessage ? new Date(a.lastMessage.data_envio).getTime() : 0;
        const bTime = b.lastMessage ? new Date(b.lastMessage.data_envio).getTime() : 0;
        return bTime - aTime;
      });
    });
  };

  const filteredConversations = conversations.filter(c =>
    c.contact.nome.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="h-[calc(100vh-8rem)] md:h-[calc(100vh-5rem)] flex rounded-2xl border border-slate-200 dark:border-slate-700/50 overflow-hidden bg-white dark:bg-slate-800/60 shadow-sm">
      {/* Left Sidebar - Conversations */}
      <div className={cn(
        'flex flex-col border-r border-slate-200 dark:border-slate-700/50',
        'w-full md:w-72 lg:w-80 shrink-0',
        selectedContact && 'hidden md:flex'
      )}>
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-700/50">
          <h2 className="font-bold text-slate-900 dark:text-white mb-3">Mensagens</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar conversas..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/30 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
            />
          </div>
        </div>

        {/* Conversations list */}
        <div className="flex-1 overflow-y-auto">
          {filteredConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6 text-center">
              <MessageCircle className="h-10 w-10 text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm text-slate-500 dark:text-slate-400">Nenhuma conversa ainda</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">Siga pessoas para iniciar conversas</p>
            </div>
          ) : (
            filteredConversations.map(({ contact, lastMessage, unread }) => (
              <button
                key={contact.id}
                onClick={() => handleSelectContact(contact)}
                className={cn(
                  'w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors text-left',
                  selectedContact?.id === contact.id && 'bg-cyan-50 dark:bg-cyan-900/20'
                )}
              >
                <div className="relative">
                  <Avatar src={contact.avatar_url} name={contact.nome} size="md" />
                  <Circle className="absolute -bottom-0.5 -right-0.5 h-3 w-3 text-emerald-500 fill-emerald-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{contact.nome}</p>
                    {lastMessage && (
                      <span className="text-xs text-slate-400 shrink-0 ml-1">
                        {formatDistanceToNow(new Date(lastMessage.data_envio), { locale: ptBR, addSuffix: false })}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {lastMessage?.texto || contact.bio || 'Iniciar conversa'}
                  </p>
                </div>
                {unread > 0 && (
                  <span className="shrink-0 flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500 text-[10px] font-bold text-white">
                    {unread}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Right - Chat Window */}
      <div className={cn(
        'flex flex-col flex-1',
        !selectedContact && 'hidden md:flex'
      )}>
        {selectedContact ? (
          <>
            {/* Chat Header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100 dark:border-slate-700/50">
              <button
                className="md:hidden text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-white mr-1"
                onClick={() => setSelectedContact(null)}
              >
                ←
              </button>
              <Avatar src={selectedContact.avatar_url} name={selectedContact.nome} size="md" />
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{selectedContact.nome}</p>
                <p className="text-xs text-emerald-500 flex items-center gap-1">
                  <Circle className="h-2 w-2 fill-emerald-500" /> Online
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loading ? (
                <div className="flex items-center justify-center h-full">
                  <div className="h-6 w-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : (
                <>
                  {messages.map(msg => {
                    const isMe = msg.sender_id === user?.id || msg.sender_id === 'me';
                    return (
                      <div key={msg.id} className={cn('flex', isMe ? 'justify-end' : 'justify-start')}>
                        <div className={cn(
                          'max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm',
                          isMe
                            ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-tr-sm'
                            : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-tl-sm'
                        )}>
                          <p className="text-sm">{msg.texto}</p>
                          <p className={cn('text-[10px] mt-1', isMe ? 'text-white/70' : 'text-slate-400')}>
                            {formatDistanceToNow(new Date(msg.data_envio), { locale: ptBR, addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-700/50">
              <div className="flex items-center gap-2">
                <Avatar src={profile?.avatar_url} name={profile?.nome} size="sm" />
                <div className="flex-1 flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700/30 px-3 py-2">
                  <input
                    ref={inputRef}
                    type="text"
                    placeholder="Escreva uma mensagem..."
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                    className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
                    maxLength={500}
                  />
                </div>
                <Button
                  onClick={handleSend}
                  disabled={!newMessage.trim()}
                  size="icon"
                  className="shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          /* Empty state */
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-cyan-500/20 to-blue-600/20 flex items-center justify-center mb-4">
              <MessageCircle className="h-10 w-10 text-cyan-500" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Suas mensagens</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
              Selecione uma conversa à esquerda para começar a trocar mensagens privadas
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
