import { useMemo } from 'react';
import { useMessages, InternalMessage } from './useMessages';
import { useAuth } from '@/contexts/AuthContext';
import { Conversation } from '@/components/messages/ConversationList';

export function useConversations() {
  const { user } = useAuth();
  const { receivedMessages, sentMessages, isLoading } = useMessages();

  // Combine all messages
  const allMessages = useMemo(() => {
    return [...receivedMessages, ...sentMessages];
  }, [receivedMessages, sentMessages]);

  // Group messages into conversations by contact
  const conversations = useMemo<Conversation[]>(() => {
    if (!user?.id) return [];

    const conversationMap = new Map<string, {
      messages: InternalMessage[];
      contactId: string;
      contactName: string;
      contactEmail: string | null;
    }>();

    allMessages.forEach(message => {
      // Determine who the "other" person is in this message
      const isReceived = message.recipient_id === user.id;
      const contactId = isReceived ? message.sender_id : message.recipient_id;
      const contactProfile = isReceived ? message.sender_profile : message.recipient_profile;
      
      const contactName = contactProfile?.first_name && contactProfile?.last_name
        ? `${contactProfile.first_name} ${contactProfile.last_name}`
        : contactProfile?.email || 'Utente sconosciuto';

      if (!conversationMap.has(contactId)) {
        conversationMap.set(contactId, {
          messages: [],
          contactId,
          contactName,
          contactEmail: contactProfile?.email || null,
        });
      }

      conversationMap.get(contactId)!.messages.push(message);
    });

    // Convert to array and calculate last message + unread count
    const conversationList: Conversation[] = [];

    conversationMap.forEach((data) => {
      // Sort messages by date (newest first)
      const sortedMessages = data.messages.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      const lastMessage = sortedMessages[0];
      
      // Count unread messages (only received ones that are unread)
      const unreadCount = data.messages.filter(
        m => m.recipient_id === user.id && !m.is_read
      ).length;

      conversationList.push({
        contactId: data.contactId,
        contactName: data.contactName,
        contactEmail: data.contactEmail,
        lastMessage: {
          content: lastMessage.content,
          created_at: lastMessage.created_at,
          is_read: lastMessage.is_read,
          sender_id: lastMessage.sender_id,
        },
        unreadCount,
      });
    });

    // Sort by last message date (newest first)
    return conversationList.sort(
      (a, b) => new Date(b.lastMessage.created_at).getTime() - new Date(a.lastMessage.created_at).getTime()
    );
  }, [allMessages, user?.id]);

  // Get messages for a specific conversation
  const getConversationMessages = (contactId: string): InternalMessage[] => {
    return allMessages.filter(
      m => m.sender_id === contactId || m.recipient_id === contactId
    );
  };

  // Get contact info
  const getContactInfo = (contactId: string) => {
    const conversation = conversations.find(c => c.contactId === contactId);
    return conversation ? {
      name: conversation.contactName,
      email: conversation.contactEmail,
    } : null;
  };

  // Total unread count
  const totalUnreadCount = useMemo(() => {
    return conversations.reduce((sum, c) => sum + c.unreadCount, 0);
  }, [conversations]);

  return {
    conversations,
    allMessages,
    isLoading,
    getConversationMessages,
    getContactInfo,
    totalUnreadCount,
  };
}
