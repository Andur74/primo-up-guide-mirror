import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export interface NewsletterSend {
  id: string;
  subject: string;
  html_content: string;
  recipient_filter: string;
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  status: string;
  created_at: string;
  completed_at: string | null;
  created_by: string | null;
}

export interface Recipient {
  email: string;
  name: string;
  clinic_name?: string;
  migration_date?: string;
}

export function useNewsletterSends() {
  const queryClient = useQueryClient();

  const { data: newsletters, isLoading, error } = useQuery({
    queryKey: ['newsletter-sends'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('newsletter_sends')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as NewsletterSend[];
    },
  });

  const createNewsletter = useMutation({
    mutationFn: async (data: {
      subject: string;
      html_content: string;
      recipient_filter: string;
      recipient_count: number;
    }) => {
      const { data: session } = await supabase.auth.getSession();
      
      const { data: newsletter, error } = await supabase
        .from('newsletter_sends')
        .insert({
          ...data,
          created_by: session?.session?.user?.id,
          status: 'sending',
        })
        .select()
        .single();

      if (error) throw error;
      return newsletter;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['newsletter-sends'] });
    },
    onError: (error: Error) => {
      toast({ 
        title: 'Errore', 
        description: error.message, 
        variant: 'destructive' 
      });
    },
  });

  const sendNewsletter = async (
    subject: string,
    htmlContent: string,
    recipients: Recipient[],
    recipientFilter: string
  ) => {
    try {
      // Create newsletter record
      const newsletter = await createNewsletter.mutateAsync({
        subject,
        html_content: htmlContent,
        recipient_filter: recipientFilter,
        recipient_count: recipients.length,
      });

      // Send emails via edge function
      const { data, error } = await supabase.functions.invoke('send-email', {
        body: {
          action: 'send-newsletter',
          subject,
          html_content: htmlContent,
          recipients: recipients.map(r => ({
            email: r.email,
            name: r.name,
            variables: {
              recipient_name: r.name,
              clinic_name: r.clinic_name || '',
              migration_date: r.migration_date || '',
            },
          })),
          newsletter_id: newsletter.id,
        },
      });

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['newsletter-sends'] });

      toast({
        title: 'Newsletter inviata',
        description: `Inviate ${data.sent_count} email${data.failed_count > 0 ? `, ${data.failed_count} fallite` : ''}`,
      });

      return data;
    } catch (error: any) {
      toast({
        title: 'Errore invio newsletter',
        description: error.message,
        variant: 'destructive',
      });
      throw error;
    }
  };

  return {
    newsletters,
    isLoading,
    error,
    sendNewsletter,
    isSending: createNewsletter.isPending,
  };
}

export function useRecipients(filter: 'all' | 'future_migration' | 'manual' | 'custom_emails') {
  return useQuery({
    queryKey: ['email-recipients', filter],
    queryFn: async () => {
      // For "all" filter, get ALL users with email, regardless of clinic association
      if (filter === 'all') {
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .not('email', 'is', null);

        if (profilesError) throw profilesError;

        // Remove duplicates by email
        const emailsSeen = new Set<string>();
        const recipients: Recipient[] = [];

        for (const profile of profiles || []) {
          if (!profile.email) continue;
          const emailLower = profile.email.toLowerCase();
          if (emailsSeen.has(emailLower)) continue;
          emailsSeen.add(emailLower);

          recipients.push({
            email: profile.email,
            name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Utente',
          });
        }

        return recipients;
      }

      // For "future_migration" filter, get users with clinic associations
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select(`
          user_id,
          clinic_id,
          clinics (
            name,
            migration_date
          )
        `);

      if (assocError) throw assocError;

      // Get profiles for those users
      const userIds = [...new Set(associations?.map(a => a.user_id) || [])];
      
      if (userIds.length === 0) {
        return [];
      }

      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, first_name, last_name')
        .in('id', userIds);

      if (profilesError) throw profilesError;

      // Combine data
      const recipients: Recipient[] = [];
      const today = new Date().toISOString().split('T')[0];
      const emailsSeen = new Set<string>();

      for (const assoc of associations || []) {
        const profile = profiles?.find(p => p.id === assoc.user_id);
        if (!profile?.email) continue;

        const emailLower = profile.email.toLowerCase();
        if (emailsSeen.has(emailLower)) continue;

        const clinic = assoc.clinics as any;
        const migrationDate = clinic?.migration_date;

        // Filter for future migrations only
        if (filter === 'future_migration' && migrationDate) {
          if (migrationDate <= today) continue;
        }

        emailsSeen.add(emailLower);
        recipients.push({
          email: profile.email,
          name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Utente',
          clinic_name: clinic?.name || '',
          migration_date: migrationDate || '',
        });
      }

      return recipients;
    },
    enabled: filter !== 'manual' && filter !== 'custom_emails',
  });
}
