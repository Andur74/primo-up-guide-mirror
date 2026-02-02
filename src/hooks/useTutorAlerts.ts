import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTutorGroup } from "@/hooks/useTutorData";
import { toast } from "sonner";

export interface TutorAlert {
  id: string;
  clinic_id: string;
  cm_id: string;
  week_number: number;
  year: number;
  delta_ticket_pct: number | null;
  delta_accept_pct: number | null;
  status: string;
  q1_main_cause: string | null;
  q2_specific_moment: string | null;
  q3_patient_objections: string | null;
  q4_self_evaluation: number | null;
  q5_support_needed: string | null;
  additional_notes: string | null;
  ai_summary: string | null;
  ai_suggestions: string[] | null;
  tutor_action_taken: string | null;
  created_at: string;
  submitted_at: string | null;
  clinic: {
    name: string;
  };
  cm: {
    first_name: string | null;
    last_name: string | null;
  };
}

export const useTutorAlerts = () => {
  const { user } = useAuth();
  const { data: tutorGroup } = useTutorGroup();
  const queryClient = useQueryClient();

  // Get all alerts for clinics in the tutor's group
  const { data: alerts, isLoading } = useQuery({
    queryKey: ["tutor-alerts", tutorGroup?.id],
    queryFn: async () => {
      if (!tutorGroup?.id) return [];

      // First get clinic IDs in the group
      const { data: groupClinics } = await supabase
        .from("egoless_group_clinics")
        .select("clinic_id")
        .eq("group_id", tutorGroup.id);

      if (!groupClinics || groupClinics.length === 0) return [];

      const clinicIds = groupClinics.map((gc) => gc.clinic_id);

      // Get all performance reports for these clinics
      const { data, error } = await supabase
        .from("kpi_performance_reports")
        .select(`
          id,
          clinic_id,
          cm_id,
          week_number,
          year,
          delta_ticket_pct,
          delta_accept_pct,
          status,
          q1_main_cause,
          q2_specific_moment,
          q3_patient_objections,
          q4_self_evaluation,
          q5_support_needed,
          additional_notes,
          ai_summary,
          ai_suggestions,
          tutor_action_taken,
          created_at,
          submitted_at,
          clinic:clinics(name),
          cm:profiles!kpi_performance_reports_cm_id_fkey(first_name, last_name)
        `)
        .in("clinic_id", clinicIds)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching tutor alerts:", error);
        return [];
      }

      return data as TutorAlert[];
    },
    enabled: !!tutorGroup?.id,
  });

  // Mark report as reviewed with action taken
  const markAsReviewed = useMutation({
    mutationFn: async ({
      reportId,
      actionTaken,
    }: {
      reportId: string;
      actionTaken: string;
    }) => {
      const { error } = await supabase
        .from("kpi_performance_reports")
        .update({
          status: "reviewed",
          tutor_action_taken: actionTaken,
          tutor_notified_at: new Date().toISOString(),
        })
        .eq("id", reportId);

      if (error) throw error;
      return { success: true };
    },
    onSuccess: () => {
      toast.success("Report contrassegnato come gestito");
      queryClient.invalidateQueries({ queryKey: ["tutor-alerts"] });
    },
    onError: (error) => {
      console.error("Error marking report as reviewed:", error);
      toast.error("Errore nell'aggiornamento");
    },
  });

  // Computed stats
  const pendingAlerts = alerts?.filter((a) => a.status === "pending") || [];
  const submittedAlerts = alerts?.filter((a) => a.status === "submitted") || [];
  const reviewedAlerts = alerts?.filter((a) => a.status === "reviewed") || [];

  return {
    alerts: alerts || [],
    pendingAlerts,
    submittedAlerts,
    reviewedAlerts,
    isLoading,
    hasPendingAlerts: pendingAlerts.length > 0,
    hasSubmittedAlerts: submittedAlerts.length > 0,
    markAsReviewed,
  };
};
