import { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { Send, Loader2, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { InternalMessage, useMessages } from '@/hooks/useMessages';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface ConversationViewProps {
  contactId: string;
  contactName: string;
  messages: InternalMessage[];
  isLoading: boolean;
  onMessageDeleted?: () => void;
}

const ConversationView = ({ 
  contactId, 
  contactName, 
  messages, 
  isLoading,
  onMessageDeleted 
}: ConversationViewProps) => {
  const { user } = useAuth();
  const { sendMessage, deleteMessage, markAsRead, isSending, isDeleting } = useMessages();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Sort messages by date (oldest first for chat view)
  const sortedMessages = [...messages].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );

  // Mark unread messages as read when viewing
  useEffect(() => {
    const unreadMessages = messages.filter(
      m => m.recipient_id === user?.id && !m.is_read
    );
    unreadMessages.forEach(m => markAsRead(m.id));
  }, [messages, user?.id, markAsRead]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [sortedMessages.length]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    
    try {
      await sendMessage({
        recipient_id: contactId,
        content: newMessage,
        message_type: 'general',
      });
      
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error("Errore nell'invio del messaggio");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDelete = async (messageId: string) => {
    setDeletingId(messageId);
    try {
      await deleteMessage(messageId);
      toast.success('Messaggio eliminato');
      onMessageDeleted?.();
    } catch (error) {
      console.error('Error deleting message:', error);
      toast.error("Errore nell'eliminazione del messaggio");
    } finally {
      setDeletingId(null);
    }
  };

  const contactInitials = contactName
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  if (isLoading) {
    return (
      <div className="flex flex-col h-full">
        <div className="flex-1 p-4 space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-16 w-3/4" />
          ))}
        </div>
      </div>
    );
  }

  // Group messages by date
  const groupedMessages: { date: string; messages: InternalMessage[] }[] = [];
  let currentDate = '';
  
  sortedMessages.forEach(message => {
    const messageDate = format(new Date(message.created_at), 'yyyy-MM-dd');
    if (messageDate !== currentDate) {
      currentDate = messageDate;
      groupedMessages.push({
        date: messageDate,
        messages: [message],
      });
    } else {
      groupedMessages[groupedMessages.length - 1].messages.push(message);
    }
  });

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] min-h-[400px]">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {sortedMessages.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">Nessun messaggio ancora</p>
            <p className="text-xs mt-1">Inizia la conversazione!</p>
          </div>
        ) : (
          groupedMessages.map((group) => (
            <div key={group.date}>
              {/* Date separator */}
              <div className="flex items-center justify-center my-4">
                <span className="text-[10px] text-muted-foreground bg-muted px-3 py-1 rounded-full">
                  {format(new Date(group.date), 'd MMMM yyyy', { locale: it })}
                </span>
              </div>

              {/* Messages for this date */}
              <div className="space-y-2">
                {group.messages.map((message) => {
                  const isFromMe = message.sender_id === user?.id;

                  return (
                    <div
                      key={message.id}
                      className={cn(
                        'flex gap-2 group',
                        isFromMe ? 'justify-end' : 'justify-start'
                      )}
                    >
                      {!isFromMe && (
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarFallback className="bg-muted text-xs">
                            {contactInitials || <User className="w-3 h-3" />}
                          </AvatarFallback>
                        </Avatar>
                      )}

                      <div
                        className={cn(
                          'max-w-[75%] rounded-2xl px-4 py-2 relative',
                          isFromMe
                            ? 'bg-primary text-primary-foreground rounded-br-md'
                            : 'bg-muted rounded-bl-md'
                        )}
                      >
                        {/* Subject if exists */}
                        {message.subject && (
                          <p className={cn(
                            'text-xs font-medium mb-1',
                            isFromMe ? 'text-primary-foreground/80' : 'text-muted-foreground'
                          )}>
                            {message.subject}
                          </p>
                        )}
                        
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {message.content}
                        </p>
                        
                        <div className={cn(
                          'flex items-center gap-2 mt-1',
                          isFromMe ? 'justify-end' : 'justify-start'
                        )}>
                          <span className={cn(
                            'text-[10px]',
                            isFromMe ? 'text-primary-foreground/60' : 'text-muted-foreground'
                          )}>
                            {format(new Date(message.created_at), 'HH:mm', { locale: it })}
                          </span>
                        </div>

                        {/* Delete button on hover */}
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className={cn(
                                'absolute -top-2 opacity-0 group-hover:opacity-100 transition-opacity h-6 w-6',
                                isFromMe ? '-left-8' : '-right-8'
                              )}
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Eliminare questo messaggio?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Il messaggio verrà eliminato definitivamente.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annulla</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(message.id)}
                                disabled={isDeleting && deletingId === message.id}
                                className="bg-destructive hover:bg-destructive/90"
                              >
                                {isDeleting && deletingId === message.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                ) : null}
                                Elimina
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>

                      {isFromMe && (
                        <Avatar className="h-8 w-8 shrink-0">
                          <AvatarFallback className="bg-primary/10 text-primary text-xs">
                            Tu
                          </AvatarFallback>
                        </Avatar>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input area */}
      <div className="border-t bg-background p-3">
        <div className="flex gap-2 items-end">
          <Textarea
            placeholder={`Scrivi a ${contactName.split(' ')[0]}...`}
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            className="resize-none min-h-[44px] max-h-[120px]"
          />
          <Button
            onClick={handleSend}
            disabled={!newMessage.trim() || isSending}
            size="icon"
            className="h-11 w-11 shrink-0"
          >
            {isSending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ConversationView;
