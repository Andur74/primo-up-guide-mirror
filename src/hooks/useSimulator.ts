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
  active_phase_id: string | null;
  max_attempts_per_user: number;
  reward_amount: number;
  enabled_phase_numbers: number[];
  created_by: string | null;
  created_at: string;
  updated_at: string;
  prize_1st: string | null;
  prize_2nd: string | null;
  prize_3rd: string | null;
}

// Global phase (shared across all contests)
export interface SimulatorPhase {
  id: string;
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
  contest_id: string | null;
  mode: "contest" | "training";
  phase_number: number;
  status: "in_progress" | "completed" | "abandoned";
  current_phase: number;
  outcome: "ok" | "ko" | null;
  feedback: string | null;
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
  turn_number: number;
  user_message: string;
  ai_response: string;
  created_at: string;
}

export interface SimulatorWallet {
  id: string;
  user_id: string;
  contest_id: string;
  total_amount: number;
  ok_count: number;
  ko_count: number;
  attempts_used: number;
  created_at: string;
  updated_at: string;
  user?: {
    id: string;
    first_name: string | null;
    last_name: string | null;
  };
}

// =====================================================
// GLOBAL PHASES QUERIES (shared across all contests)
// =====================================================

export const useSimulatorPhases = () => {
  return useQuery({
    queryKey: ["simulator-phases"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("egoless_simulator_phases" as any)
        .select("*")
        .order("phase_number", { ascending: true });

      if (error) throw error;
      return data as unknown as SimulatorPhase[];
    },
  });
};

export const useSimulatorPhaseByNumber = (phaseNumber: number | undefined) => {
  return useQuery({
    queryKey: ["simulator-phase", "number", phaseNumber],
    queryFn: async () => {
      if (!phaseNumber) return null;
      
      const { data, error } = await supabase
        .from("egoless_simulator_phases" as any)
        .select("*")
        .eq("phase_number", phaseNumber)
        .single();

      if (error) throw error;
      return data as unknown as SimulatorPhase;
    },
    enabled: !!phaseNumber,
  });
};

export const useUpdateSimulatorPhase = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      ...updates
    }: Partial<SimulatorPhase> & { id: string }) => {
      const { data, error } = await supabase
        .from("egoless_simulator_phases" as any)
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-phases"] });
    },
  });
};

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
      return data as unknown as SimulatorContest[];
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
      return data as unknown as SimulatorContest | null;
    },
  });
};

// Get the active phase for a contest
export const useContestActivePhase = (activePhaseId: string | null | undefined) => {
  return useQuery({
    queryKey: ["simulator-phase", activePhaseId],
    queryFn: async () => {
      if (!activePhaseId) return null;
      
      const { data, error } = await supabase
        .from("egoless_simulator_phases" as any)
        .select("*")
        .eq("id", activePhaseId)
        .single();

      if (error) throw error;
      return data as unknown as SimulatorPhase;
    },
    enabled: !!activePhaseId,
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
      max_attempts_per_user?: number;
      reward_amount?: number;
      enabled_phase_numbers?: number[];
      prize_1st?: string;
      prize_2nd?: string;
      prize_3rd?: string;
    }) => {
      const { data: contest, error } = await supabase
        .from("egoless_simulator_contests")
        .insert({
          title: data.title,
          description: data.description || null,
          start_date: data.start_date,
          end_date: data.end_date,
          max_attempts_per_user: data.max_attempts_per_user || 3,
          reward_amount: data.reward_amount || 100,
          enabled_phase_numbers: data.enabled_phase_numbers || [1, 2, 3, 4, 5],
          prize_1st: data.prize_1st || null,
          prize_2nd: data.prize_2nd || null,
          prize_3rd: data.prize_3rd || null,
          status: "draft",
          created_by: user?.id,
        } as any)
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
        .update(updates as any)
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

export const useActivateContest = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ contestId, activePhaseId }: { contestId: string; activePhaseId: string }) => {
      // First, close any existing active contest
      await supabase
        .from("egoless_simulator_contests")
        .update({ status: "closed" })
        .eq("status", "active");

      // Then activate the new one with selected phase
      const { data, error } = await supabase
        .from("egoless_simulator_contests")
        .update({ status: "active", active_phase_id: activePhaseId } as any)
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
// WALLET QUERIES
// =====================================================

export const useUserWallet = (contestId: string | undefined) => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["simulator-wallet", contestId, user?.id],
    queryFn: async () => {
      if (!contestId || !user?.id) return null;

      const { data, error } = await supabase
        .from("egoless_simulator_wallets" as any)
        .select("*")
        .eq("contest_id", contestId)
        .eq("user_id", user.id)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as SimulatorWallet | null;
    },
    enabled: !!contestId && !!user?.id,
  });
};

export const useContestLeaderboard = (contestId: string | undefined) => {
  return useQuery({
    queryKey: ["simulator-leaderboard", contestId],
    queryFn: async () => {
      if (!contestId) return [];

      const { data: wallets, error: walletsError } = await supabase
        .from("egoless_simulator_wallets" as any)
        .select("*")
        .eq("contest_id", contestId)
        .order("total_amount", { ascending: false });

      if (walletsError) throw walletsError;
      if (!wallets || wallets.length === 0) return [];

      // Get user profiles
      const userIds = wallets.map((w: any) => w.user_id);
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Sort by total_amount desc, then by attempts_used asc (tie-break)
      const sorted = (wallets as unknown as SimulatorWallet[])
        .map(w => ({
          ...w,
          user: profileMap.get(w.user_id) || null,
        }))
        .sort((a, b) => {
          if (a.total_amount !== b.total_amount) {
            return b.total_amount - a.total_amount;
          }
          return a.attempts_used - b.attempts_used;
        });

      return sorted;
    },
    enabled: !!contestId,
  });
};

// Global leaderboard aggregating all contests
export const useGlobalSimulatorLeaderboard = () => {
  return useQuery({
    queryKey: ["simulator-global-leaderboard"],
    queryFn: async () => {
      // Get all wallets from all contests
      const { data: wallets, error: walletsError } = await supabase
        .from("egoless_simulator_wallets" as any)
        .select("*");

      if (walletsError) throw walletsError;
      if (!wallets || wallets.length === 0) return [];

      // Aggregate by user_id
      const userAggregates = new Map<string, {
        user_id: string;
        total_amount: number;
        ok_count: number;
        ko_count: number;
        attempts_used: number;
      }>();

      for (const wallet of wallets as any[]) {
        const existing = userAggregates.get(wallet.user_id);
        if (existing) {
          existing.total_amount += Number(wallet.total_amount) || 0;
          existing.ok_count += wallet.ok_count || 0;
          existing.ko_count += wallet.ko_count || 0;
          existing.attempts_used += wallet.attempts_used || 0;
        } else {
          userAggregates.set(wallet.user_id, {
            user_id: wallet.user_id,
            total_amount: Number(wallet.total_amount) || 0,
            ok_count: wallet.ok_count || 0,
            ko_count: wallet.ko_count || 0,
            attempts_used: wallet.attempts_used || 0,
          });
        }
      }

      // Get user profiles
      const userIds = Array.from(userAggregates.keys());
      const { data: profiles, error: profilesError } = await supabase
        .from("profiles")
        .select("id, first_name, last_name")
        .in("id", userIds);

      if (profilesError) throw profilesError;

      const profileMap = new Map(profiles?.map(p => [p.id, p]) || []);

      // Build sorted leaderboard
      const leaderboard = Array.from(userAggregates.values())
        .map(agg => ({
          ...agg,
          user: profileMap.get(agg.user_id) || null,
        }))
        .sort((a, b) => {
          if (a.total_amount !== b.total_amount) {
            return b.total_amount - a.total_amount;
          }
          return a.attempts_used - b.attempts_used;
        });

      return leaderboard;
    },
  });
};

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
      return data as unknown as (SimulatorSession & { contest: SimulatorContest | null })[];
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
        .order("created_at", { ascending: true });

      if (turnsError) throw turnsError;

      return {
        ...session,
        turns: turns as unknown as SimulatorSessionTurn[],
      } as SimulatorSession & { contest: SimulatorContest | null; turns: SimulatorSessionTurn[] };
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
      })) as unknown as (SimulatorSession & { contest: SimulatorContest | null })[];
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
    mutationFn: async ({
      mode,
      phaseNumber,
      contestId,
    }: {
      mode: "contest" | "training";
      phaseNumber: number;
      contestId?: string;
    }) => {
      if (!user?.id) throw new Error("User not authenticated");

      // If contest mode, validate attempts server-side
      if (mode === "contest" && contestId) {
        // Get contest info
        const { data: contest, error: contestError } = await supabase
          .from("egoless_simulator_contests")
          .select("max_attempts_per_user, enabled_phase_numbers")
          .eq("id", contestId)
          .single();

        if (contestError || !contest) {
          throw new Error("Contest non trovato");
        }

        // Check if phase is enabled for this contest
        const enabledPhases = (contest as any).enabled_phase_numbers || [1, 2, 3, 4, 5];
        if (!enabledPhases.includes(phaseNumber)) {
          throw new Error("Fase non abilitata per questo contest");
        }

        // Check attempts used
        const { count, error: countError } = await supabase
          .from("egoless_simulator_sessions")
          .select("*", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("contest_id", contestId)
          .eq("mode", "contest");

        if (countError) throw countError;

        const maxAttempts = (contest as any).max_attempts_per_user || 3;
        if ((count || 0) >= maxAttempts) {
          throw new Error("Tentativi esauriti per questo contest");
        }
      }

      // Create session
      const { data, error } = await supabase
        .from("egoless_simulator_sessions")
        .insert({
          user_id: user.id,
          contest_id: mode === "contest" ? contestId : null,
          mode,
          phase_number: phaseNumber,
          status: "in_progress",
          current_phase: 1,
        } as any)
        .select()
        .single();

      if (error) throw error;
      return data as unknown as SimulatorSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["simulator-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["simulator-wallet"] });
    },
  });
};

export const useSendSimulatorMessage = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sessionId,
      userMessage,
    }: {
      sessionId: string;
      userMessage: string;
    }) => {
      const { data, error } = await supabase.functions.invoke("simulator-chat", {
        body: {
          session_id: sessionId,
          user_message: userMessage,
        },
      });

      if (error) throw error;
      return data as {
        ai_response: string;
        turn_number: number;
        simulation_complete: boolean;
        outcome?: "ok" | "ko";
        feedback?: string;
        wallet_updated?: boolean;
      };
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["simulator-session", variables.sessionId],
      });
      queryClient.invalidateQueries({ queryKey: ["simulator-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["simulator-wallet"] });
      queryClient.invalidateQueries({ queryKey: ["simulator-leaderboard"] });
    },
  });
};
