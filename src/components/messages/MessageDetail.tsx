import { useState } from 'react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { User, Clock, Reply, AlertCircle, Send, Loader2, Trash2 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { InternalMessage, useMessages } from '@/hooks/useMessages';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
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

interface MessageDetailProps {
  message: InternalMessage;
  onReply: () => void;
  onReplySent?: () => void;
  onDeleted?: () => void;
}

const MESSAGE_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  general: { label: 'Messaggio', color: 'bg-primary/10 text-primary' },
  profile_change_request: { label: 'Richiesta modifica', color: 'bg-warning/10 text-warning' },
};

const MessageDetail = ({ message, onReplySent, onDeleted }: MessageDetailProps) => {
  const { user } = useAuth();
  const { sendMessage, deleteMessage, isSending, isDeleting } = useMessages();
  const [replyContent, setReplyContent] = useState('');
  const [showReplyForm, setShowReplyForm] = useState(false);
  
  const isReceived = message.recipient_id === user?.id;
  
  const senderProfile = message.sender_profile;
  const recipientProfile = message.recipient_profile;
  
  const senderName = senderProfile?.first_name && senderProfile?.last_name
    ? `${senderProfile.first_name} ${senderProfile.last_name}`
    : senderProfile?.email || 'Utente sconosciuto';
    
  const recipientName = recipientProfile?.first_name && recipientProfile?.last_name
    ? `${recipientProfile.first_name} ${recipientProfile.last_name}`
    : recipientProfile?.email || 'Utente sconosciuto';

  const typeConfig = MESSAGE_TYPE_LABELS[message.message_type] || MESSAGE_TYPE_LABELS.general;

  const handleSendReply = async () => {
    if (!replyContent.trim()) return;
    
    try {
      await sendMessage({
        recipient_id: message.sender_id,
        subject: message.subject ? `Re: ${message.subject}` : undefined,
        content: replyContent,
        message_type: 'general',
      });
      
      toast.success('Risposta inviata');
      setReplyContent('');
      setShowReplyForm(false);
      onReplySent?.();
    } catch (error) {
      console.error('Error sending reply:', error);
      toast.error('Errore nell\'invio della risposta');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteMessage(message.id);
      toast.success('Messaggio eliminato');
      onDeleted?.();
    } catch (error) {
      console.error('Error deleting message:', error);
      toast.error('Errore nell\'eliminazione del messaggio');
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-1">
            <Badge variant="outline" className={typeConfig.color}>
              {typeConfig.label}
            </Badge>
            {message.subject && (
              <h3 className="text-lg font-semibold">{message.subject}</h3>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-2">
          <div className="flex items-center gap-1">
            <User className="w-3 h-3" />
            <span>Da: {senderName}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            <span>{format(new Date(message.created_at), "d MMMM yyyy 'alle' HH:mm", { locale: it })}</span>
          </div>
        </div>
        
        {!isReceived && (
          <div className="text-sm text-muted-foreground">
            <span>A: {recipientName}</span>
          </div>
        )}
      </CardHeader>

      <Separator />

      <CardContent className="pt-4">
        {message.message_type === 'profile_change_request' && message.related_data?.requestedChanges && (
          <div className="mb-4 p-3 rounded-lg border border-warning/30 bg-warning/5">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-warning" />
              <span className="font-medium text-sm">Modifiche richieste:</span>
            </div>
            <div className="space-y-1 text-sm">
              {(message.related_data.requestedChanges as Record<string, string>).first_name && (
                <p><strong>Nome:</strong> {(message.related_data.requestedChanges as Record<string, string>).first_name}</p>
              )}
              {(message.related_data.requestedChanges as Record<string, string>).last_name && (
                <p><strong>Cognome:</strong> {(message.related_data.requestedChanges as Record<string, string>).last_name}</p>
              )}
              {(message.related_data.requestedChanges as Record<string, string>).email && (
                <p><strong>Email:</strong> {(message.related_data.requestedChanges as Record<string, string>).email}</p>
              )}
            </div>
          </div>
        )}

        <div className="prose prose-sm dark:prose-invert max-w-none">
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {/* Action buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {isReceived && (
            <>
              {!showReplyForm ? (
                <Button onClick={() => setShowReplyForm(true)} className="gap-2">
                  <Reply className="w-4 h-4" />
                  Rispondi a {senderName.split(' ')[0]}
                </Button>
              ) : null}
            </>
          )}
          
          {/* Delete button */}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="gap-2 text-destructive hover:text-destructive">
                <Trash2 className="w-4 h-4" />
                Elimina
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Eliminare questo messaggio?</AlertDialogTitle>
                <AlertDialogDescription>
                  Il messaggio verrà eliminato definitivamente. Questa azione non può essere annullata.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annulla</AlertDialogCancel>
                <AlertDialogAction 
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-destructive hover:bg-destructive/90"
                >
                  {isDeleting ? (
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                  ) : null}
                  Elimina
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Reply form */}
        {isReceived && showReplyForm && (
          <div className="mt-4 space-y-3 p-4 rounded-lg border bg-muted/30">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Reply className="w-4 h-4" />
              <span>Rispondi a <strong>{senderName}</strong></span>
            </div>
            <Textarea
              placeholder="Scrivi la tua risposta..."
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              rows={3}
              autoFocus
            />
            <div className="flex gap-2">
              <Button 
                onClick={handleSendReply} 
                disabled={!replyContent.trim() || isSending}
                className="gap-2"
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                Invia
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => {
                  setShowReplyForm(false);
                  setReplyContent('');
                }}
              >
                Annulla
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default MessageDetail;
