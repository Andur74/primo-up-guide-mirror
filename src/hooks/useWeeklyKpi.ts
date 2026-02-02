import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface WeeklyKpiRecord {
  id: string;
  clinic_id: string;
  week_number: number;
  year: number;
  month_number: number | null;
  week_in_month: number | null;
  is_month_end: boolean;
  ticket_medio: number | null;
  accept_pv: number | null;
  delta_ticket_pct: number | null;
  delta_accept_pct: number | null;
  alert_triggered: boolean | null;
  alert_severity: string | null;
  created_at: string;
  clinic?: {
    name: string;
    area: string | null;
  };
}

interface WeeklyKpiImportData {
  clinic_id: string;
  clinic_name: string;
  week_number: number;
  year: number;
  month_number: number;
  week_in_month: number;
  is_month_end: boolean;
  ticket_medio: number;
  accept_pv: number;
}

// Fetch weekly KPI data with optional filters
export const useWeeklyKpiData = (filters?: {
  year?: number;
  month?: number;
  week_in_month?: number;
}) => {
  return useQuery({
    queryKey: ['weekly-kpi-data', filters],
    queryFn: async () => {
      let query = supabase
        .from('kpi_weekly_data')
        .select(`
          *,
          clinic:clinics(name, area)
        `)
        .order('year', { ascending: false })
        .order('week_number', { ascending: false });

      if (filters?.year) {
        query = query.eq('year', filters.year);
      }
      if (filters?.month) {
        query = query.eq('month_number', filters.month);
      }
      if (filters?.week_in_month) {
        query = query.eq('week_in_month', filters.week_in_month);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as WeeklyKpiRecord[];
    }
  });
};

// Fetch latest week for each clinic to show weekly leaderboard
export const useWeeklyLeaderboard = (year: number, month: number) => {
  return useQuery({
    queryKey: ['weekly-leaderboard', year, month],
    queryFn: async () => {
      // Get all weekly data for the specified month
      const { data: weeklyData, error } = await supabase
        .from('kpi_weekly_data')
        .select(`
          *,
          clinic:clinics(name, area)
        `)
        .eq('year', year)
        .eq('month_number', month)
        .order('week_in_month', { ascending: false });

      if (error) throw error;
      
      // Group by clinic and get the latest week for each
      const clinicMap = new Map<string, WeeklyKpiRecord>();
      for (const record of weeklyData || []) {
        if (!clinicMap.has(record.clinic_id)) {
          clinicMap.set(record.clinic_id, record);
        }
      }

      // Convert to array and sort by delta (best performers first)
      const leaderboard = Array.from(clinicMap.values())
        .map(record => ({
          ...record,
          // Score based on week-over-week delta
          weekly_score: ((record.delta_ticket_pct ?? 0) * 0.7) + ((record.delta_accept_pct ?? 0) * 0.3)
        }))
        .sort((a, b) => (b.weekly_score || 0) - (a.weekly_score || 0))
        .map((record, index) => ({
          ...record,
          rank: index + 1
        }));

      return leaderboard;
    },
    enabled: !!year && !!month
  });
};

// Import weekly KPI data via edge function
export const useWeeklyKpiImport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      weeklyData: WeeklyKpiImportData[];
      sendNotifications?: boolean;
    }) => {
      const { data, error } = await supabase.functions.invoke('process-weekly-kpi', {
        body: {
          weeklyData: params.weeklyData,
          sendNotifications: params.sendNotifications ?? true
        }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['weekly-kpi-data'] });
      queryClient.invalidateQueries({ queryKey: ['weekly-leaderboard'] });
      queryClient.invalidateQueries({ queryKey: ['clinic-leaderboard'] });
      
      toast.success(`Import completato: ${data.processed} record, ${data.alerts} alert`);
    },
    onError: (error) => {
      console.error('Weekly KPI import error:', error);
      toast.error('Errore durante l\'import dei KPI settimanali');
    }
  });
};

// Get available months/weeks for selection
export const useAvailableWeeklyPeriods = () => {
  return useQuery({
    queryKey: ['available-weekly-periods'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('kpi_weekly_data')
        .select('year, month_number, week_in_month')
        .not('month_number', 'is', null)
        .order('year', { ascending: false })
        .order('month_number', { ascending: false });

      if (error) throw error;

      // Group unique periods
      const periods = new Map<string, { year: number; month: number; weeks: number[] }>();
      for (const record of data || []) {
        if (!record.month_number) continue;
        const key = `${record.year}-${record.month_number}`;
        if (!periods.has(key)) {
          periods.set(key, { year: record.year, month: record.month_number, weeks: [] });
        }
        if (record.week_in_month && !periods.get(key)!.weeks.includes(record.week_in_month)) {
          periods.get(key)!.weeks.push(record.week_in_month);
        }
      }

      return Array.from(periods.values()).map(p => ({
        ...p,
        weeks: p.weeks.sort((a, b) => a - b)
      }));
    }
  });
};

// Fetch alert statistics for admin dashboard
export const useCoachingAlertStats = () => {
  return useQuery({
    queryKey: ['coaching-alert-stats'],
    queryFn: async () => {
      const { data: reports, error } = await supabase
        .from('kpi_performance_reports')
        .select('id, status, created_at');

      if (error) throw error;

      const pending = reports?.filter(r => r.status === 'pending').length || 0;
      const submitted = reports?.filter(r => r.status === 'submitted').length || 0;
      const reviewed = reports?.filter(r => r.status === 'reviewed').length || 0;
      const total = reports?.length || 0;

      return {
        pending,
        submitted,
        reviewed,
        total,
        activeAlerts: pending + submitted
      };
    }
  });
};
