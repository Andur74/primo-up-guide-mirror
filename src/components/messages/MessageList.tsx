import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { Mail, MailOpen, User, AlertCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { InternalMessage } from '@/hooks/useMessages';
import { cn } from '@/lib/utils';

interface MessageListProps {
  messages: InternalMessage[];
  isLoading: boolean;
  type: 'received' | 'sent';
  onMessageClick: (message: InternalMessage) => void;
}

const MESSAGE_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  general: { label: 'Messaggio', color: 'bg-primary/10 text-primary' },
  profile_change_request: { label: 'Richiesta modifica', color: 'bg-warning/10 text-warning' },
};

const MessageList = ({ messages, isLoading, type, onMessageClick }: MessageListProps) => {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <Mail className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="text-sm">
          {type === 'received' ? 'Nessun messaggio ricevuto' : 'Nessun messaggio inviato'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {messages.map((message) => {
        const profile = type === 'received' ? message.sender_profile : message.recipient_profile;
        const name = profile?.first_name && profile?.last_name
          ? `${profile.first_name} ${profile.last_name}`
          : profile?.email || 'Utente sconosciuto';
        const typeConfig = MESSAGE_TYPE_LABELS[message.message_type] || MESSAGE_TYPE_LABELS.general;

        return (
          <Card
            key={message.id}
            className={cn(
              'cursor-pointer transition-all hover:shadow-md',
              !message.is_read && type === 'received' && 'border-primary/50 bg-primary/5'
            )}
            onClick={() => onMessageClick(message)}
          >
            <CardContent className="p-3">
              <div className="flex items-start gap-3">
                <div className={cn(
                  'p-2 rounded-full',
                  !message.is_read && type === 'received' ? 'bg-primary text-primary-foreground' : 'bg-muted'
                )}>
                  {!message.is_read && type === 'received' ? (
                    <Mail className="w-4 h-4" />
                  ) : (
                    <MailOpen className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={cn(
                        'text-sm font-medium truncate',
                        !message.is_read && type === 'received' && 'font-semibold'
                      )}>
                        {name}
                      </span>
                      <Badge variant="outline" className={cn('text-[10px] shrink-0', typeConfig.color)}>
                        {typeConfig.label}
                      </Badge>
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {format(new Date(message.created_at), 'd MMM HH:mm', { locale: it })}
                    </span>
                  </div>

                  {message.subject && (
                    <p className={cn(
                      'text-sm truncate mb-0.5',
                      !message.is_read && type === 'received' ? 'font-medium' : 'text-muted-foreground'
                    )}>
                      {message.subject}
                    </p>
                  )}

                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {message.content}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default MessageList;
