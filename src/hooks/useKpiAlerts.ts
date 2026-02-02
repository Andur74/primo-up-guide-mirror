import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export interface KpiAlert {
  id: string;
  clinic_id: string;
  week_number: number;
  year: number;
  delta_ticket_pct: number | null;
  delta_accept_pct: number | null;
  status: string;
  created_at: string;
  clinic?: {
    name: string;
  };
}

export interface PerformanceReportForm {
  q1_main_cause: string;
  q2_specific_moment: string;
  q3_patient_objections: string;
  q4_self_evaluation: number;
  q5_support_needed: string;
  additional_notes?: string;
}

export const useKpiAlerts = () => {
  const { user, clinics } = useAuth();
  const queryClient = useQueryClient();

  // Get pending alerts for the current CM
  const { data: pendingAlerts, isLoading } = useQuery({
    queryKey: ["kpi-alerts", user?.id],
    queryFn: async () => {
      if (!user?.id || clinics.length === 0) return [];

      const { data, error } = await supabase
        .from("kpi_performance_reports")
        .select(`
          id,
          clinic_id,
          week_number,
          year,
          delta_ticket_pct,
          delta_accept_pct,
          status,
          created_at,
          clinic:clinics(name)
        `)
        .eq("cm_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching KPI alerts:", error);
        return [];
      }

      return data as KpiAlert[];
    },
    enabled: !!user?.id && clinics.length > 0,
  });

  // Submit performance report
  const submitReport = useMutation({
    mutationFn: async ({
      reportId,
      form,
    }: {
      reportId: string;
      form: PerformanceReportForm;
    }) => {
      // First update the report
      const { error } = await supabase
        .from("kpi_performance_reports")
        .update({
          q1_main_cause: form.q1_main_cause,
          q2_specific_moment: form.q2_specific_moment,
          q3_patient_objections: form.q3_patient_objections,
          q4_self_evaluation: form.q4_self_evaluation,
          q5_support_needed: form.q5_support_needed,
          additional_notes: form.additional_notes || null,
          status: "submitted",
          submitted_at: new Date().toISOString(),
        })
        .eq("id", reportId);

      if (error) throw error;

      // Trigger AI analysis
      try {
        await supabase.functions.invoke("analyze-performance-report", {
          body: { report_id: reportId },
        });
      } catch (aiError) {
        console.error("AI analysis failed, but report was saved:", aiError);
        // Don't throw - the report is saved, AI is optional
      }

      return { success: true };
    },
    onSuccess: () => {
      toast.success("Report inviato!", {
        description: "Il tuo tutor riceverà il feedback a breve.",
      });
      queryClient.invalidateQueries({ queryKey: ["kpi-alerts"] });
    },
    onError: (error) => {
      console.error("Error submitting report:", error);
      toast.error("Errore nell'invio del report");
    },
  });

  return {
    pendingAlerts: pendingAlerts || [],
    isLoading,
    hasActiveAlert: (pendingAlerts?.length || 0) > 0,
    submitReport,
  };
};
