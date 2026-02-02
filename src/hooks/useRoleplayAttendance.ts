import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'justified';

export interface RoleplayAttendance {
  id: string;
  session_id: string;
  user_id: string;
  status: AttendanceStatus;
  recorded_by: string | null;
  created_at: string;
  profile?: {
    first_name: string | null;
    last_name: string | null;
  };
}

export interface AttendanceInput {
  session_id: string;
  user_id: string;
  status: AttendanceStatus;
}

// Fetch attendance for a specific session
export const useSessionAttendance = (sessionId: string | undefined) => {
  return useQuery({
    queryKey: ['roleplay-attendance', sessionId],
    queryFn: async () => {
      if (!sessionId) return [];
      
      const { data, error } = await supabase
        .from('egoless_roleplay_attendance')
        .select(`
          *,
          profile:profiles!egoless_roleplay_attendance_user_id_fkey(first_name, last_name)
        `)
        .eq('session_id', sessionId);

      if (error) throw error;
      return data as RoleplayAttendance[];
    },
    enabled: !!sessionId,
  });
};

// Save attendance records (bulk upsert)
export const useSaveAttendance = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      sessionId, 
      attendances, 
      recordedBy 
    }: { 
      sessionId: string; 
      attendances: AttendanceInput[]; 
      recordedBy: string;
    }) => {
      // Prepare records with recorded_by
      const records = attendances.map(a => ({
        session_id: a.session_id,
        user_id: a.user_id,
        status: a.status,
        recorded_by: recordedBy,
      }));

      const { error } = await supabase
        .from('egoless_roleplay_attendance')
        .upsert(records, { 
          onConflict: 'session_id,user_id',
          ignoreDuplicates: false 
        });

      if (error) throw error;
      return true;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['roleplay-attendance', variables.sessionId] });
      toast({
        title: "Presenze salvate",
        description: "Le presenze sono state registrate con successo",
      });
    },
    onError: (error: Error) => {
      console.error("Error saving attendance:", error);
      toast({
        title: "Errore",
        description: "Impossibile salvare le presenze",
        variant: "destructive",
      });
    },
  });
};

// Get attendance statistics for a group in a specific month
export const useAttendanceStats = (groupId: string | undefined, month: number, year: number) => {
  return useQuery({
    queryKey: ['attendance-stats', groupId, month, year],
    queryFn: async () => {
      if (!groupId) return null;

      // Get all sessions for this group in the specified month
      const { data: sessions, error: sessionsError } = await supabase
        .from('egoless_roleplay_sessions')
        .select('id')
        .eq('group_id', groupId)
        .eq('month_number', month)
        .eq('year', year);

      if (sessionsError) throw sessionsError;
      if (!sessions || sessions.length === 0) return { 
        total_convocati: 0, 
        presenti: 0, 
        assenti: 0,
        participation_rate: 0 
      };

      const sessionIds = sessions.map(s => s.id);

      // Get attendance for these sessions
      const { data: attendances, error: attendanceError } = await supabase
        .from('egoless_roleplay_attendance')
        .select('status')
        .in('session_id', sessionIds);

      if (attendanceError) throw attendanceError;

      const total = attendances?.length || 0;
      const presenti = attendances?.filter(a => a.status === 'present' || a.status === 'late').length || 0;
      const assenti = attendances?.filter(a => a.status === 'absent').length || 0;

      return {
        total_convocati: total,
        presenti,
        assenti,
        participation_rate: total > 0 ? (presenti / total) * 100 : 0,
      };
    },
    enabled: !!groupId && !!month && !!year,
  });
};

// Get user's own attendance history
export const useMyAttendance = (userId: string | undefined) => {
  return useQuery({
    queryKey: ['my-attendance', userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('egoless_roleplay_attendance')
        .select(`
          *,
          session:egoless_roleplay_sessions(
            id,
            month_number,
            year,
            scheduled_date,
            group:egoless_groups(name)
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!userId,
  });
};
