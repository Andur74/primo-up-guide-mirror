import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HeadphonesIcon, Send, ChevronLeft, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ConversationList from '@/components/messages/ConversationList';
import ConversationView from '@/components/messages/ConversationView';
import MessageComposer from '@/components/messages/MessageComposer';
import { useConversations } from '@/hooks/useConversations';
import { useAuth } from '@/contexts/AuthContext';

const Messages = () => {
  const { user } = useAuth();
  const { 
    conversations, 
    isLoading, 
    getConversationMessages, 
    getContactInfo,
    totalUnreadCount 
  } = useConversations();
  
  const [isComposing, setIsComposing] = useState(false);
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);

  const selectedContact = selectedContactId ? getContactInfo(selectedContactId) : null;
  const conversationMessages = selectedContactId 
    ? getConversationMessages(selectedContactId) 
    : [];

  const handleBack = () => {
    if (selectedContactId) {
      setSelectedContactId(null);
    } else if (isComposing) {
      setIsComposing(false);
    }
  };

  const handleMessageSent = () => {
    setIsComposing(false);
  };

  const handleConversationClick = (contactId: string) => {
    setSelectedContactId(contactId);
  };

  const contactInitials = selectedContact?.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '';

  return (
    <div className="flex flex-col h-full max-w-lg mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-background sticky top-0 z-10">
        {(isComposing || selectedContactId) ? (
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={handleBack}>
              <ChevronLeft className="w-5 h-5" />
            </Button>
            {selectedContact && (
              <>
                <Avatar className="h-9 w-9">
                  <AvatarFallback className="bg-primary/10 text-primary text-sm">
                    {contactInitials || <User className="w-4 h-4" />}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium text-sm">{selectedContact.name}</p>
                  {selectedContact.email && (
                    <p className="text-xs text-muted-foreground">{selectedContact.email}</p>
                  )}
                </div>
              </>
            )}
            {isComposing && (
              <h1 className="text-lg font-display">Nuovo messaggio</h1>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <HeadphonesIcon className="w-6 h-6 text-primary" />
            <div>
              <h1 className="text-xl font-display">Supporto</h1>
              <p className="text-xs text-muted-foreground">Contatta l'amministrazione</p>
            </div>
            {totalUnreadCount > 0 && (
              <Badge variant="destructive" className="text-xs">
                {totalUnreadCount}
              </Badge>
            )}
          </div>
        )}

        {!isComposing && !selectedContactId && (
          <Button onClick={() => setIsComposing(true)} size="sm" className="gap-1">
            <Send className="w-4 h-4" />
            Nuovo
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isComposing ? (
          <motion.div
            key="composer"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="p-4"
          >
            <MessageComposer onMessageSent={handleMessageSent} />
          </motion.div>
        ) : selectedContactId ? (
          <motion.div
            key="conversation"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex-1"
          >
            <ConversationView
              contactId={selectedContactId}
              contactName={selectedContact?.name || 'Utente'}
              messages={conversationMessages}
              isLoading={isLoading}
              onMessageDeleted={() => {}}
            />
          </motion.div>
        ) : (
          <motion.div
            key="list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-4 flex-1"
          >
            <ConversationList
              conversations={conversations}
              isLoading={isLoading}
              currentUserId={user?.id || ''}
              onConversationClick={handleConversationClick}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Messages;
