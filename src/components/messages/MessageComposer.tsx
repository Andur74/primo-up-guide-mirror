import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Send, User, AlertCircle, Loader2, Check, ChevronsUpDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { useMessages, useAllUsers } from '@/hooks/useMessages';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const messageSchema = z.object({
  recipient_id: z.string().min(1, 'Seleziona un destinatario'),
  subject: z.string().optional(),
  content: z.string().min(1, 'Scrivi un messaggio'),
  isProfileChangeRequest: z.boolean().default(false),
  requestedChanges: z.object({
    first_name: z.string().optional(),
    last_name: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
  }).optional(),
});

type MessageFormData = z.infer<typeof messageSchema>;

interface MessageComposerProps {
  onMessageSent?: () => void;
  preselectedRecipient?: string;
}

const MessageComposer = ({ onMessageSent, preselectedRecipient }: MessageComposerProps) => {
  const { sendMessage, isSending } = useMessages();
  const { data: users = [], isLoading: isLoadingUsers } = useAllUsers();
  const [isProfileRequest, setIsProfileRequest] = useState(false);
  const [recipientOpen, setRecipientOpen] = useState(false);

  const form = useForm<MessageFormData>({
    resolver: zodResolver(messageSchema),
    defaultValues: {
      recipient_id: preselectedRecipient || '',
      subject: '',
      content: '',
      isProfileChangeRequest: false,
      requestedChanges: {},
    },
  });

  // Filter admin users for profile change requests
  const adminUsers = users.filter(u => true); // All users can receive messages

  const onSubmit = async (data: MessageFormData) => {
    try {
      let messageType = 'general';
      let relatedData: Record<string, unknown> = {};
      let content = data.content;

      if (isProfileRequest) {
        messageType = 'profile_change_request';
        relatedData = { requestedChanges: data.requestedChanges };
        
        // Build content with requested changes
        const changes: string[] = [];
        if (data.requestedChanges?.first_name) {
          changes.push(`Nome: ${data.requestedChanges.first_name}`);
        }
        if (data.requestedChanges?.last_name) {
          changes.push(`Cognome: ${data.requestedChanges.last_name}`);
        }
        if (data.requestedChanges?.email) {
          changes.push(`Email: ${data.requestedChanges.email}`);
        }
        
        if (changes.length > 0) {
          content = `Richiesta di modifica dati profilo:\n\n${changes.join('\n')}\n\nNote: ${data.content}`;
        }
      }

      await sendMessage({
        recipient_id: data.recipient_id,
        subject: data.subject || (isProfileRequest ? 'Richiesta modifica profilo' : undefined),
        content,
        message_type: messageType,
        related_data: relatedData,
      });

      toast.success('Messaggio inviato con successo');
      form.reset();
      onMessageSent?.();
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Errore nell\'invio del messaggio');
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Send className="w-5 h-5" />
          Nuovo Messaggio
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="recipient_id"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Destinatario</FormLabel>
                  <Popover open={recipientOpen} onOpenChange={setRecipientOpen}>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={recipientOpen}
                          className={cn(
                            "w-full justify-between",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value
                            ? (() => {
                                const selectedUser = adminUsers.find(u => u.id === field.value);
                                return selectedUser
                                  ? (selectedUser.first_name && selectedUser.last_name
                                      ? `${selectedUser.first_name} ${selectedUser.last_name}`
                                      : selectedUser.email)
                                  : "Seleziona un utente...";
                              })()
                            : "Seleziona un utente..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-full p-0 z-50" align="start">
                      <Command>
                        <CommandInput placeholder="Cerca utente..." />
                        <CommandList>
                          <CommandEmpty>
                            {isLoadingUsers ? "Caricamento..." : "Nessun utente trovato."}
                          </CommandEmpty>
                          <CommandGroup>
                            {adminUsers.map((user) => {
                              const displayName = user.first_name && user.last_name
                                ? `${user.first_name} ${user.last_name}`
                                : user.email;
                              return (
                                <CommandItem
                                  key={user.id}
                                  value={`${user.first_name || ''} ${user.last_name || ''} ${user.email || ''}`}
                                  onSelect={() => {
                                    field.onChange(user.id);
                                    setRecipientOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      field.value === user.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  <User className="mr-2 h-4 w-4" />
                                  {displayName}
                                </CommandItem>
                              );
                            })}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-warning" />
                <span className="text-sm">Richiesta modifica profilo</span>
              </div>
              <Switch
                checked={isProfileRequest}
                onCheckedChange={(checked) => {
                  setIsProfileRequest(checked);
                  form.setValue('isProfileChangeRequest', checked);
                }}
              />
            </div>

            {isProfileRequest && (
              <div className="space-y-3 p-3 rounded-lg border border-warning/30 bg-warning/5">
                <p className="text-xs text-muted-foreground">
                  Inserisci i dati corretti che vorresti modificare:
                </p>
                <FormField
                  control={form.control}
                  name="requestedChanges.first_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Nome corretto</FormLabel>
                      <FormControl>
                        <Input placeholder="Inserisci il nome corretto" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requestedChanges.last_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Cognome corretto</FormLabel>
                      <FormControl>
                        <Input placeholder="Inserisci il cognome corretto" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="requestedChanges.email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs">Email corretta</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Inserisci l'email corretta" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            )}

            {!isProfileRequest && (
              <FormField
                control={form.control}
                name="subject"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Oggetto (opzionale)</FormLabel>
                    <FormControl>
                      <Input placeholder="Oggetto del messaggio" {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{isProfileRequest ? 'Note aggiuntive' : 'Messaggio'}</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={isProfileRequest 
                        ? "Aggiungi eventuali note o spiegazioni..."
                        : "Scrivi il tuo messaggio..."
                      }
                      rows={4}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full" disabled={isSending}>
              {isSending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Invio in corso...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Invia Messaggio
                </>
              )}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default MessageComposer;
