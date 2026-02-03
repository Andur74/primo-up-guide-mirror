import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const CAUSE_LABELS: Record<string, string> = {
  fewer_patients: "Meno pazienti in prima visita",
  proposal_difficulty: "Difficoltà nella fase di proposta",
  price_objections: "Obiezioni sul prezzo",
  internal_issues: "Problemi organizzativi interni",
  other: "Altro",
};

const MOMENT_LABELS: Record<string, string> = {
  welcome: "Accoglienza",
  proposal: "Proposta del piano",
  objections: "Gestione obiezioni",
  closing: "Chiusura",
};

const SUPPORT_LABELS: Record<string, string> = {
  shadowing: "Affiancamento durante le visite",
  roleplay: "Role play su casi specifici",
  materials: "Materiale formativo aggiuntivo",
  peer_discussion: "Confronto con colleghi",
  other: "Altro",
};

interface AnalyzeRequest {
  report_id: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const { report_id }: AnalyzeRequest = await req.json();
    
    if (!report_id) {
      throw new Error("report_id is required");
    }

    console.log(`Analyzing performance report: ${report_id}`);

    // Fetch the report with related data
    const { data: report, error: reportError } = await supabase
      .from("kpi_performance_reports")
      .select(`
        *,
        clinic:clinics(name),
        cm:profiles!kpi_performance_reports_cm_id_fkey(first_name, last_name, email)
      `)
      .eq("id", report_id)
      .single();

    if (reportError || !report) {
      throw new Error(`Report not found: ${reportError?.message}`);
    }

    // Build context for AI analysis
    const causeLabel = CAUSE_LABELS[report.q1_main_cause] || report.q1_main_cause || "Non specificato";
    const momentLabel = MOMENT_LABELS[report.q2_specific_moment] || report.q2_specific_moment || "Non specificato";
    const supportLabel = SUPPORT_LABELS[report.q5_support_needed] || report.q5_support_needed || "Non specificato";

    const prompt = `Sei un coach commerciale esperto nel settore odontoiatrico.

Analizza questo report di auto-riflessione di un Clinic Manager che ha avuto un calo nelle performance settimanali.

DATI DEL CALO:
- Variazione Ticket Medio: ${report.delta_ticket_pct !== null ? report.delta_ticket_pct.toFixed(1) + '%' : 'N/A'}
- Variazione Accept PV: ${report.delta_accept_pct !== null ? report.delta_accept_pct.toFixed(1) + '%' : 'N/A'}

RISPOSTE DEL CM:
1. Causa principale percepita: ${causeLabel}
2. Momento critico nella visita: ${momentLabel}
3. Obiezioni frequenti dei pazienti: ${report.q3_patient_objections || 'Non specificato'}
4. Autovalutazione (1-5): ${report.q4_self_evaluation || 'N/A'}
5. Tipo di supporto richiesto: ${supportLabel}
6. Note aggiuntive: ${report.additional_notes || 'Nessuna'}

ISTRUZIONI:
Fornisci una risposta strutturata JSON con:
1. "summary": Una sintesi di 2-3 frasi che evidenzi il problema principale e il contesto (max 300 caratteri)
2. "suggestions": Un array di 3 suggerimenti concreti e actionable per il tutor (ogni suggerimento max 150 caratteri)

I suggerimenti devono essere specifici e pratici, ad esempio:
- Proporre un role play su un caso specifico
- Suggerire un affiancamento mirato
- Consigliare materiale formativo specifico
- Proporre una call di confronto

Rispondi SOLO con il JSON, senza markdown o altro testo.`;

    // Call Lovable AI
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "Sei un coach commerciale esperto. Rispondi sempre in italiano e in formato JSON valido." },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) {
        console.error("AI rate limit exceeded");
        // Fallback: update without AI analysis
        await supabase
          .from("kpi_performance_reports")
          .update({
            ai_summary: "Analisi AI non disponibile al momento.",
            ai_suggestions: ["Contatta il CM per un confronto diretto"],
          })
          .eq("id", report_id);
        
        return new Response(
          JSON.stringify({ success: true, fallback: true }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await aiResponse.text();
      console.error("AI gateway error:", aiResponse.status, errorText);
      throw new Error(`AI gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content;

    if (!aiContent) {
      throw new Error("No AI response content");
    }

    console.log("AI response:", aiContent);

    // Parse AI response
    let analysis: { summary: string; suggestions: string[] };
    try {
      // Clean potential markdown code blocks
      const cleanContent = aiContent.replace(/```json\n?|\n?```/g, "").trim();
      analysis = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError);
      // Fallback
      analysis = {
        summary: "Il CM ha segnalato difficoltà nelle performance. Si consiglia un confronto diretto per approfondire.",
        suggestions: [
          "Programmare una call di confronto con il CM",
          "Verificare i dati settimanali in dettaglio",
          "Proporre un affiancamento in clinica"
        ],
      };
    }

    // Update report with AI analysis
    const { error: updateError } = await supabase
      .from("kpi_performance_reports")
      .update({
        ai_summary: analysis.summary,
        ai_suggestions: analysis.suggestions,
      })
      .eq("id", report_id);

    if (updateError) {
      console.error("Failed to update report:", updateError);
      throw new Error(`Failed to update report: ${updateError.message}`);
    }

    // Get Area Manager for this clinic
    const { data: amAssociations } = await supabase
      .from("user_clinic_associations")
      .select(`
        user_id,
        profiles!inner(id, email, first_name, last_name)
      `)
      .eq("clinic_id", report.clinic_id);

    // Filter to only AM role users
    let amData: { am_id: string | null; am_email: string | null; am_name: string | null } = {
      am_id: null,
      am_email: null,
      am_name: null,
    };

    if (amAssociations && amAssociations.length > 0) {
      for (const assoc of amAssociations) {
        // Check if this user has AM role
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", assoc.user_id)
          .eq("role", "am")
          .single();
        
        if (roleData) {
          const profile = assoc.profiles as any;
          amData = {
            am_id: assoc.user_id,
            am_email: profile?.email || null,
            am_name: [profile?.first_name, profile?.last_name].filter(Boolean).join(" ") || "Area Manager",
          };
          break;
        }
      }
    }

    // Create notification for Area Manager
    if (amData.am_id) {
      await supabase.from("user_notifications").insert({
        user_id: amData.am_id,
        title: `📊 Report Performance: ${report.clinic?.name}`,
        body: `${report.cm?.first_name} ha compilato il questionario performance. Leggi l'analisi AI.`,
        event_type: "kpi_report_submitted",
        url: "/group?tab=kpi",
      });
    }

    // Send email to Area Manager
    if (amData.am_email) {
      try {
        await supabase.functions.invoke("send-email", {
          body: {
            action: "send-kpi-report-to-am",
            am_email: amData.am_email,
            am_name: amData.am_name || "Area Manager",
            cm_name: `${report.cm?.first_name || ""} ${report.cm?.last_name || ""}`.trim(),
            clinic_name: report.clinic?.name || "Clinica",
            week_number: report.week_number,
            delta_ticket: report.delta_ticket_pct,
            delta_accept: report.delta_accept_pct,
            cause: causeLabel,
            moment: momentLabel,
            objections: report.q3_patient_objections,
            self_evaluation: report.q4_self_evaluation,
            support_needed: supportLabel,
            additional_notes: report.additional_notes,
            ai_summary: analysis.summary,
            ai_suggestions: analysis.suggestions,
          },
        });
        console.log(`Email sent to AM: ${amData.am_email}`);
      } catch (emailError) {
        console.error("Failed to send AM email:", emailError);
        // Don't fail the whole operation for email errors
      }
    }

    console.log(`Analysis complete for report ${report_id}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        summary: analysis.summary,
        suggestions: analysis.suggestions,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error in analyze-performance-report:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
