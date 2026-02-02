import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface OkrMonthlyReport {
  id: string;
  year: number;
  month_number: number;
  kr1_company_ticket_value: number | null;
  kr1_company_ticket_delta: number | null;
  kr1_previous_month_ticket: number | null;
  kr2_participation_rate_company: number | null;
  kr2_quality_rate_company: number | null;
  kr2_report_rate_company: number | null;
  kr2_sessions_total: number;
  kr2_sessions_completed: number;
  kr3_company_distribution: Record<string, number> | null;
  kr4_avg_group_score: number | null;
  group_details: GroupDetail[] | null;
  generated_at: string;
  email_sent_at: string | null;
  report_status: 'generated' | 'sent' | 'failed';
}

export interface GroupDetail {
  group_id: string;
  group_name: string;
  tutor_name: string | null;
  participation_rate: number;
  quality_rate: number;
  quality_score: number; // NEW: Weighted quality score
  report_rate: number;
  ia_score: number; // Indice Allenamento
  ticket_delta: number | null;
  kr3_status: 'strong' | 'partial' | 'weak';
  clinics_count: number;
  avg_theme_coverage: number | null;
  avg_engagement: number | null;
  avg_method_adherence: number | null;
  avg_improvement: number | null;
  survey_completion_rate: number | null;
}

const MONTHS_IT = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];

export const getMonthName = (monthNumber: number): string => {
  return MONTHS_IT[monthNumber - 1] || '';
};

// Fetch all OKR reports
export const useOkrReports = () => {
  return useQuery({
    queryKey: ['okr-reports'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_okr_monthly_reports')
        .select('*')
        .order('year', { ascending: false })
        .order('month_number', { ascending: false });

      if (error) throw error;
      return (data || []) as unknown as OkrMonthlyReport[];
    },
  });
};

// Fetch single OKR report detail
export const useOkrReportDetail = (reportId: string | undefined) => {
  return useQuery({
    queryKey: ['okr-report', reportId],
    queryFn: async () => {
      if (!reportId) return null;
      
      const { data, error } = await supabase
        .from('egoless_okr_monthly_reports')
        .select('*')
        .eq('id', reportId)
        .single();

      if (error) throw error;
      return data as unknown as OkrMonthlyReport;
    },
    enabled: !!reportId,
  });
};

// Fetch report by year and month
export const useOkrReportByMonth = (year: number, month: number) => {
  return useQuery({
    queryKey: ['okr-report', year, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_okr_monthly_reports')
        .select('*')
        .eq('year', year)
        .eq('month_number', month)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as OkrMonthlyReport | null;
    },
    enabled: !!year && !!month,
  });
};

// Generate OKR report manually (admin only)
export const useGenerateOkrReport = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ year, month }: { year: number; month: number }) => {
      const { data, error } = await supabase.functions.invoke('generate-monthly-okr-report', {
        body: { year, month, force: true }
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['okr-reports'] });
      toast({
        title: "Report generato",
        description: "Il report OKR è stato generato con successo",
      });
    },
    onError: (error: Error) => {
      console.error("Error generating OKR report:", error);
      toast({
        title: "Errore",
        description: "Impossibile generare il report OKR",
        variant: "destructive",
      });
    },
  });
};

// Get latest report
export const useLatestOkrReport = () => {
  return useQuery({
    queryKey: ['okr-report-latest'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('egoless_okr_monthly_reports')
        .select('*')
        .order('year', { ascending: false })
        .order('month_number', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data as unknown as OkrMonthlyReport | null;
    },
  });
};
