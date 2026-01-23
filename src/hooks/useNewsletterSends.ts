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
  group_name?: string;
}

export type RecipientFilter = 
  | 'all' 
  | 'active_users' 
  | 'pending_users'
  | 'tutors'
  | 'admins'
  | 'by_group'
  | 'manual' 
  | 'custom_emails';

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
              group_name: r.group_name || '',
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

export function useRecipients(filter: RecipientFilter, selectedGroupIds?: string[]) {
  const isEnabled = filter !== 'manual' && filter !== 'custom_emails' && 
    (filter !== 'by_group' || (selectedGroupIds && selectedGroupIds.length > 0));

  return useQuery({
    queryKey: ['email-recipients', filter, selectedGroupIds],
    queryFn: async (): Promise<Recipient[]> => {
      const emailsSeen = new Set<string>();
      const recipients: Recipient[] = [];

      // For "all" filter, get ALL users with email
      if (filter === 'all') {
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .not('email', 'is', null);

        if (profilesError) throw profilesError;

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

      // For "active_users" - users with activation_confirmed_at set (activated accounts)
      if (filter === 'active_users') {
        const { data: profiles, error } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name, activation_confirmed_at')
          .not('email', 'is', null)
          .not('activation_confirmed_at', 'is', null);

        if (error) throw error;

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

      // For "pending_users" - users without activation_confirmed_at (pending accounts)
      if (filter === 'pending_users') {
        const { data: profiles, error } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name, activation_confirmed_at')
          .not('email', 'is', null)
          .is('activation_confirmed_at', null);

        if (error) throw error;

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

      // For "tutors" - users with tutor role
      if (filter === 'tutors') {
        const { data: tutorRoles, error: rolesError } = await supabase
          .from('user_roles')
          .select('user_id')
          .eq('role', 'tutor');

        if (rolesError) throw rolesError;

        const userIds = tutorRoles?.map(r => r.user_id) || [];
        if (userIds.length === 0) return [];

        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .in('id', userIds)
          .not('email', 'is', null);

        if (profilesError) throw profilesError;

        for (const profile of profiles || []) {
          if (!profile.email) continue;
          const emailLower = profile.email.toLowerCase();
          if (emailsSeen.has(emailLower)) continue;
          emailsSeen.add(emailLower);

          recipients.push({
            email: profile.email,
            name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Tutor',
          });
        }

        return recipients;
      }

      // For "admins" - users with admin or hq role
      if (filter === 'admins') {
        const { data: adminRoles, error: rolesError } = await supabase
          .from('user_roles')
          .select('user_id')
          .in('role', ['admin', 'hq']);

        if (rolesError) throw rolesError;

        const userIds = [...new Set(adminRoles?.map(r => r.user_id) || [])];
        if (userIds.length === 0) return [];

        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .in('id', userIds)
          .not('email', 'is', null);

        if (profilesError) throw profilesError;

        for (const profile of profiles || []) {
          if (!profile.email) continue;
          const emailLower = profile.email.toLowerCase();
          if (emailsSeen.has(emailLower)) continue;
          emailsSeen.add(emailLower);

          recipients.push({
            email: profile.email,
            name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Admin',
          });
        }

        return recipients;
      }

      // For "by_group" - users in selected Egoless groups
      if (filter === 'by_group' && selectedGroupIds && selectedGroupIds.length > 0) {
        // Get group names
        const { data: groups, error: groupsError } = await supabase
          .from('egoless_groups')
          .select('id, name')
          .in('id', selectedGroupIds);

        if (groupsError) throw groupsError;

        const groupMap = new Map(groups?.map(g => [g.id, g.name]) || []);

        // Get clinics associated with these groups
        const { data: groupClinics, error: gcError } = await supabase
          .from('egoless_group_clinics')
          .select('group_id, clinic_id')
          .in('group_id', selectedGroupIds);

        if (gcError) throw gcError;

        const clinicIds = [...new Set(groupClinics?.map(gc => gc.clinic_id) || [])];
        if (clinicIds.length === 0) return [];

        // Create clinic to group mapping
        const clinicToGroup = new Map<string, string>();
        for (const gc of groupClinics || []) {
          clinicToGroup.set(gc.clinic_id, groupMap.get(gc.group_id) || '');
        }

        // Get users associated with these clinics
        const { data: associations, error: assocError } = await supabase
          .from('user_clinic_associations')
          .select(`
            user_id,
            clinic_id,
            clinics (name)
          `)
          .in('clinic_id', clinicIds);

        if (assocError) throw assocError;

        const userIds = [...new Set(associations?.map(a => a.user_id) || [])];
        if (userIds.length === 0) return [];

        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('id, email, first_name, last_name')
          .in('id', userIds)
          .not('email', 'is', null);

        if (profilesError) throw profilesError;

        for (const assoc of associations || []) {
          const profile = profiles?.find(p => p.id === assoc.user_id);
          if (!profile?.email) continue;

          const emailLower = profile.email.toLowerCase();
          if (emailsSeen.has(emailLower)) continue;
          emailsSeen.add(emailLower);

          const clinic = assoc.clinics as any;
          recipients.push({
            email: profile.email,
            name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Utente',
            clinic_name: clinic?.name || '',
            group_name: clinicToGroup.get(assoc.clinic_id) || '',
          });
        }

        return recipients;
      }

      return recipients;
    },
    enabled: isEnabled,
  });
}