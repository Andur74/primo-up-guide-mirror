import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

// =====================================================
// TYPES
// =====================================================

export interface SimulatorContest {
  id: string;
  title: string;
  description: string | null;
  start_date: string;
  end_date: string;
  status: "draft" | "active" | "closed";
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SimulatorContestPhase {
  id: string;
  contest_id: string;
  phase_number: number;
  name: string;
  objective: string;
  ai_prompt: string | null;
  created_at: string;
  updated_at: string;
}

export interface SimulatorSession {
  id: string;
  user_id: string;
  contest_id: string;
  status: "in_progress" | "completed" | "abandoned";
  current_phase: number;
  started_at: string;
  completed_at: string | null;
  created_at: string;
  contest?: SimulatorContest;
  user?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
    email: string | null;
  };
}

export interface SimulatorSessionTurn {
  id: string;
  session_id: string;
  phase_number: number;
  user_message: string;
  ai_response: string;
  created_at: string;
}

// =====================================================
// CONTEST QUERIES
// =====================================================

export const useSimulatorContests = () => {
  return useQuery({
    queryKey: ["simulator-contests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_simulator_contests")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as SimulatorContest[];
    },
  });
};

export const useActiveContest = () => {
  return useQuery({
    queryKey: ["simulator-contests", "active"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_simulator_contests")
        .select("*")
        .eq("status", "active")
        .maybeSingle();

      if (error) throw error;
      return data as SimulatorContest | null;
    },
  });
};

export const useContestPhases = (contestId: string | undefined) => {
  return useQuery({
    queryKey: ["simulator-contest-phases", contestId],
    queryFn: async () => {
      if (!contestId) return [];
      
      const { data, error } = await supabase
        .from("egoless_simulator_contest_phases")
        .select("*")
        .eq("contest_id", contestId)
        .order("phase_number", { ascending: true });

      if (error) throw error;
      return data as SimulatorContestPhase[];
    },
    enabled: !!contestId,
  });
};

// =====================================================
// CONTEST MUTATIONS
// =====================================================

export const useCreateContest = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (data: {
      title: string;
      description?: string;
      start_date: string;
      end_date: string;
    }) => {
      const { data: contest, error } = await supabase
        .from("egoless_simulator_contests")
        .insert({
          title: data.title,
          description: data.description || null,
          start_date: data.start_date,
          end_date: data.end_date,
          status: "draft",
          created_by: user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return contest;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-contests"] });
    },
  });
};

export const useUpdateContest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<SimulatorContest> & { id: string }) => {
      const { data, error } = await supabase
        .from("egoless_simulator_contests")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-contests"] });
    },
  });
};

export const useUpdateContestPhase = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<SimulatorContestPhase> & { id: string }) => {
      const { data, error } = await supabase
        .from("egoless_simulator_contest_phases")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["simulator-contest-phases"] });
    },
  });
};

export const useActivateContest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (contestId: string) => {
      // First, close any existing active contest
      await supabase
        .from("egoless_simulator_contests")
        .update({ status: "closed" })
        .eq("status", "active");

      // Then activate the new one
      const { data, error } = await supabase
        .from("egoless_simulator_contests")
        .update({ status: "active" })
        .eq("id", contestId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-contests"] });
    },
  });
};

export const useCloseContest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (contestId: string) => {
      const { data, error } = await supabase
        .from("egoless_simulator_contests")
        .update({ status: "closed" })
        .eq("id", contestId)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-contests"] });
    },
  });
};

// =====================================================
// SESSION QUERIES
// =====================================================

export const useUserSimulatorSessions = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["simulator-sessions", "user", user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      const { data, error } = await supabase
        .from("egoless_simulator_sessions")
        .select(`
          *,
          contest:egoless_simulator_contests(*)
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as (SimulatorSession & { contest: SimulatorContest })[];
    },
    enabled: !!user?.id,
  });
};

export const useSimulatorSession = (sessionId: string | undefined) => {
  return useQuery({
    queryKey: ["simulator-session", sessionId],
    queryFn: async () => {
      if (!sessionId) return null;

      const { data: session, error: sessionError } = await supabase
        .from("egoless_simulator_sessions")
        .select(`
          *,
          contest:egoless_simulator_contests(*)
        `)
        .eq("id", sessionId)
        .single();

      if (sessionError) throw sessionError;

      const { data: turns, error: turnsError } = await supabase
        .from("egoless_simulator_session_turns")
        .select("*")
        .eq("session_id", sessionId)
        .order("phase_number", { ascending: true });

      if (turnsError) throw turnsError;

      return {
        ...session,
        turns: turns as SimulatorSessionTurn[],
      } as SimulatorSession & { contest: SimulatorContest; turns: SimulatorSessionTurn[] };
    },
    enabled: !!sessionId,
  });
};

export const useTeamSimulatorSessions = () => {
  const { role } = useAuth();

  return useQuery({
    queryKey: ["simulator-sessions", "team", role],
    queryFn: async () => {
      // First get the sessions
      const { data: sessions, error: sessionsError } = await supabase
        .from("egoless_simulator_sessions")
        .select(`
          *,
          contest:egoless_simulator_contests(*)
        `)
        .order("created_at", { ascending: false });

      if (sessionsError) throw sessionsError;
      if (!sessions || sessions.length === 0) return [];

      // Get unique user IDs
      const userIds = [...new Set(sessions.map(s => s.user_id))];

      // Fetch user profiles
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, email")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      // Map profiles to sessions
      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      return sessions.map(session => ({
        ...session,
        user: profileMap.get(session.user_id) || null,
      })) as (SimulatorSession & { contest: SimulatorContest })[];
    },
    enabled: role === "tutor" || role === "am" || role === "admin",
  });
};

// =====================================================
// SESSION MUTATIONS
// =====================================================

export const useStartSimulation = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (contestId: string) => {
      if (!user?.id) throw new Error("User not authenticated");

      const { data, error } = await supabase
        .from("egoless_simulator_sessions")
        .insert({
          user_id: user.id,
          contest_id: contestId,
          status: "in_progress",
          current_phase: 1,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-sessions"] });
    },
  });
};

export const useSendSimulatorMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sessionId,
      phaseNumber,
      userMessage,
    }: {
      sessionId: string;
      phaseNumber: number;
      userMessage: string;
    }) => {
      const { data, error } = await supabase.functions.invoke("simulator-chat", {
        body: {
          session_id: sessionId,
          phase_number: phaseNumber,
          user_message: userMessage,
        },
      });

      if (error) throw error;
      return data as {
        ai_response: string;
        phase_complete: boolean;
        simulation_complete: boolean;
        next_phase: number | null;
      };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["simulator-session", variables.sessionId],
      });
      queryClient.invalidateQueries({ queryKey: ["simulator-sessions"] });
    },
  });
};
