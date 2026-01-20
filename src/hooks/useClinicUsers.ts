import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ClinicUser {
  user_id: string;
  email: string;
  name: string;
  clinic_id: string;
  clinic_name: string;
}

export function useClinicUsers(clinicIds: string[]) {
  return useQuery({
    queryKey: ['clinic-users', clinicIds],
    queryFn: async () => {
      if (clinicIds.length === 0) return [];

      // Get user-clinic associations for selected clinics
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select(`
          user_id,
          clinic_id,
          clinics (
            id,
            name
          )
        `)
        .in('clinic_id', clinicIds);

      if (assocError) throw assocError;

      if (!associations || associations.length === 0) return [];

      // Get unique user IDs
      const userIds = [...new Set(associations.map(a => a.user_id))];

      // Get profiles for those users
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, email, first_name, last_name')
        .in('id', userIds)
        .not('email', 'is', null);

      if (profilesError) throw profilesError;

      // Combine data - one entry per user (avoiding duplicates)
      const emailsSeen = new Set<string>();
      const users: ClinicUser[] = [];

      for (const assoc of associations) {
        const profile = profiles?.find(p => p.id === assoc.user_id);
        if (!profile?.email) continue;

        const emailLower = profile.email.toLowerCase();
        if (emailsSeen.has(emailLower)) continue;
        emailsSeen.add(emailLower);

        const clinic = assoc.clinics as any;

        users.push({
          user_id: profile.id,
          email: profile.email,
          name: [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Utente',
          clinic_id: assoc.clinic_id,
          clinic_name: clinic?.name || '',
        });
      }

      return users;
    },
    enabled: clinicIds.length > 0,
  });
}
