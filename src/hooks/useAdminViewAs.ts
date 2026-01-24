import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface ViewAsUser {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: string | null;
  clinics: { id: string; name: string }[];
  egoless_group: { id: string; name: string } | null;
}

// Fetch all users with their roles and clinics for admin view selection
export const useViewAsUsers = () => {
  return useQuery({
    queryKey: ['view-as-users'],
    queryFn: async () => {
      // Fetch profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .order('first_name');

      if (profilesError) throw profilesError;

      // Fetch roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Fetch clinic associations
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select(`
          user_id,
          clinic_id,
          clinics (id, name)
        `);

      if (assocError) throw assocError;

      // Fetch egoless group assignments
      const { data: groupClinics, error: gcError } = await supabase
        .from('egoless_group_clinics')
        .select(`
          clinic_id,
          group:egoless_groups (id, name)
        `);

      if (gcError) throw gcError;

      // Build clinic to group map
      const clinicToGroup: Record<string, { id: string; name: string }> = {};
      groupClinics?.forEach(gc => {
        const group = gc.group as { id: string; name: string } | null;
        if (group) {
          clinicToGroup[gc.clinic_id] = group;
        }
      });

      // Combine data
      const users: ViewAsUser[] = (profiles || []).map(profile => {
        const role = roles?.find(r => r.user_id === profile.id)?.role || null;
        const userAssocs = associations?.filter(a => a.user_id === profile.id) || [];
        const clinics = userAssocs
          .map(a => a.clinics as { id: string; name: string } | null)
          .filter((c): c is { id: string; name: string } => c !== null);

        // Find egoless group from first clinic
        let egolessGroup: { id: string; name: string } | null = null;
        for (const clinic of clinics) {
          if (clinicToGroup[clinic.id]) {
            egolessGroup = clinicToGroup[clinic.id];
            break;
          }
        }

        return {
          id: profile.id,
          first_name: profile.first_name,
          last_name: profile.last_name,
          email: profile.email,
          role,
          clinics,
          egoless_group: egolessGroup,
        };
      });

      // Filter to only users with roles (exclude unactivated users)
      return users.filter(u => u.role && u.role !== 'admin');
    }
  });
};

// Fetch data for a specific user when viewing as them
export const useViewAsUserData = (userId: string | null) => {
  return useQuery({
    queryKey: ['view-as-user-data', userId],
    queryFn: async () => {
      if (!userId) return null;

      // Fetch role
      const { data: roleData, error: roleError } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .single();

      if (roleError && roleError.code !== 'PGRST116') throw roleError;

      // Fetch clinics
      const { data: associations, error: assocError } = await supabase
        .from('user_clinic_associations')
        .select(`
          clinic_id,
          is_primary,
          clinics (id, name, area)
        `)
        .eq('user_id', userId);

      if (assocError) throw assocError;

      const clinics = (associations || [])
        .map(a => ({
          ...(a.clinics as { id: string; name: string; area: string | null }),
          is_primary: a.is_primary
        }))
        .filter(c => c.id);

      // Fetch egoless group
      let egolessGroup: { id: string; name: string; tutor_id: string | null } | null = null;
      if (clinics.length > 0) {
        const { data: groupClinic, error: gcError } = await supabase
          .from('egoless_group_clinics')
          .select(`
            group:egoless_groups (id, name, tutor_id)
          `)
          .eq('clinic_id', clinics[0].id)
          .limit(1)
          .single();

        if (!gcError && groupClinic) {
          egolessGroup = groupClinic.group as { id: string; name: string; tutor_id: string | null };
        }
      }

      return {
        userId,
        role: roleData?.role || null,
        clinics,
        egolessGroup,
        isTutor: egolessGroup?.tutor_id === userId,
      };
    },
    enabled: !!userId
  });
};
