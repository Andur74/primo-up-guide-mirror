import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { MessageCircle, User } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

export interface Conversation {
  contactId: string;
  contactName: string;
  contactEmail: string | null;
  lastMessage: {
    content: string;
    created_at: string;
    is_read: boolean;
    sender_id: string;
  };
  unreadCount: number;
}

interface ConversationListProps {
  conversations: Conversation[];
  isLoading: boolean;
  currentUserId: string;
  onConversationClick: (contactId: string) => void;
}

const ConversationList = ({ 
  conversations, 
  isLoading, 
  currentUserId,
  onConversationClick 
}: ConversationListProps) => {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <MessageCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="text-sm">Nessuna conversazione</p>
        <p className="text-xs mt-1">Inizia una nuova conversazione!</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {conversations.map((conversation) => {
        const initials = conversation.contactName
          .split(' ')
          .map(n => n[0])
          .join('')
          .toUpperCase()
          .slice(0, 2);
        
        const isLastMessageFromMe = conversation.lastMessage.sender_id === currentUserId;
        const hasUnread = conversation.unreadCount > 0;

        return (
          <Card
            key={conversation.contactId}
            className={cn(
              'cursor-pointer transition-all hover:shadow-md',
              hasUnread && 'border-primary/50 bg-primary/5'
            )}
            onClick={() => onConversationClick(conversation.contactId)}
          >
            <CardContent className="p-3">
              <div className="flex items-center gap-3">
                <Avatar className={cn(
                  'h-10 w-10',
                  hasUnread && 'ring-2 ring-primary ring-offset-2'
                )}>
                  <AvatarFallback className={cn(
                    hasUnread ? 'bg-primary text-primary-foreground' : 'bg-muted'
                  )}>
                    {initials || <User className="w-4 h-4" />}
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn(
                      'text-sm truncate',
                      hasUnread ? 'font-semibold' : 'font-medium'
                    )}>
                      {conversation.contactName}
                    </span>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {format(new Date(conversation.lastMessage.created_at), 'd MMM', { locale: it })}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <p className={cn(
                      'text-xs truncate',
                      hasUnread ? 'text-foreground font-medium' : 'text-muted-foreground'
                    )}>
                      {isLastMessageFromMe && (
                        <span className="text-muted-foreground">Tu: </span>
                      )}
                      {conversation.lastMessage.content}
                    </p>
                    {hasUnread && (
                      <Badge className="h-5 min-w-5 flex items-center justify-center text-[10px] shrink-0">
                        {conversation.unreadCount}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default ConversationList;
