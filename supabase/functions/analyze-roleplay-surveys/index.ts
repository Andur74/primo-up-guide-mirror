import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface AnalyzeRequest {
  session_id: string;
}

serve(async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { session_id }: AnalyzeRequest = await req.json();

    if (!session_id) {
      return new Response(
        JSON.stringify({ error: "session_id is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get session with group info
    const { data: session, error: sessionError } = await supabase
      .from("egoless_roleplay_sessions")
      .select(`
        id,
        month_number,
        year,
        group_id,
        egoless_groups (
          id,
          name
        )
      `)
      .eq("id", session_id)
      .single();

    if (sessionError || !session) {
      return new Response(
        JSON.stringify({ error: "Session not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get theme
    const { data: theme } = await supabase
      .from("egoless_monthly_themes")
      .select("title, description")
      .eq("month_number", session.month_number)
      .eq("year", session.year)
      .single();

    // Get all survey responses
    const { data: responses, error: responsesError } = await supabase
      .from("roleplay_pre_surveys")
      .select("*")
      .eq("session_id", session_id);

    if (responsesError) {
      return new Response(
        JSON.stringify({ error: "Failed to fetch responses" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!responses || responses.length === 0) {
      return new Response(
        JSON.stringify({ error: "No survey responses found", ai_summary: null }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Calculate aggregates
    const avgUnderstanding = responses.reduce((sum, r) => sum + (r.theme_understanding || 0), 0) / responses.length;
    const avgApplication = responses.reduce((sum, r) => sum + (r.practical_application || 0), 0) / responses.length;
    const avgMotivation = responses.reduce((sum, r) => sum + (r.motivation_level || 0), 0) / responses.length;

    const difficulties = responses.filter(r => r.main_difficulties).map(r => r.main_difficulties);
    const topics = responses.filter(r => r.topic_to_deepen).map(r => r.topic_to_deepen);
    const scenarios = responses.filter(r => r.roleplay_scenario).map(r => r.roleplay_scenario);
    const questions = responses.filter(r => r.question_for_tutor).map(r => r.question_for_tutor);

    const groupName = (session as any).egoless_groups?.name || "Gruppo";

    // Build AI prompt
    const prompt = `Sei un coach specializzato in formazione vendite per cliniche odontoiatriche nel programma "Egoless 2026".

CONTESTO:
- Gruppo: ${groupName}
- Tema del mese: ${theme?.title || "Non specificato"}
- Descrizione tema: ${theme?.description || "Non disponibile"}
- Numero risposte: ${responses.length}

DATI AGGREGATI:
- Comprensione media del tema: ${avgUnderstanding.toFixed(1)}/5
- Applicazione pratica media: ${avgApplication.toFixed(1)}/5
- Motivazione media: ${avgMotivation.toFixed(1)}/5

DIFFICOLTÀ SEGNALATE:
${difficulties.length > 0 ? difficulties.map((d, i) => `${i + 1}. ${d}`).join('\n') : "Nessuna difficoltà segnalata"}

ARGOMENTI DA APPROFONDIRE RICHIESTI:
${topics.length > 0 ? topics.map((t, i) => `${i + 1}. ${t}`).join('\n') : "Nessun argomento specifico richiesto"}

SCENARI PROPOSTI PER ROLE PLAY:
${scenarios.length > 0 ? scenarios.map((s, i) => `${i + 1}. ${s}`).join('\n') : "Nessuno scenario proposto"}

DOMANDE PER IL TUTOR:
${questions.length > 0 ? questions.map((q, i) => `${i + 1}. ${q}`).join('\n') : "Nessuna domanda"}

ISTRUZIONI:
Genera una risposta JSON con questa struttura esatta:
{
  "executive_summary": "Riassunto esecutivo dello stato del gruppo in max 150 parole",
  "critical_points": ["punto critico 1", "punto critico 2", "punto critico 3"],
  "tutor_suggestions": ["suggerimento 1 per il tutor", "suggerimento 2", "suggerimento 3"],
  "roleplay_scenarios": [
    {
      "title": "Titolo scenario",
      "description": "Descrizione breve della situazione",
      "learning_objective": "Obiettivo formativo"
    }
  ],
  "key_questions": ["domanda chiave 1 da affrontare", "domanda chiave 2"]
}

Rispondi SOLO con il JSON, senza markdown o altro testo.`;

    // Call Lovable AI
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${lovableApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: "Sei un esperto coach di vendite per cliniche odontoiatriche. Rispondi sempre in italiano e in formato JSON valido." },
          { role: "user", content: prompt }
        ],
        temperature: 0.7,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI API error:", aiResponse.status, errorText);
      
      // Return a fallback summary if AI fails
      const fallbackSuggestions = {
        executive_summary: `Il gruppo ${groupName} ha completato ${responses.length} pre-survey. Comprensione media: ${avgUnderstanding.toFixed(1)}/5, Applicazione: ${avgApplication.toFixed(1)}/5, Motivazione: ${avgMotivation.toFixed(1)}/5.`,
        critical_points: difficulties.slice(0, 3),
        tutor_suggestions: ["Dedicare tempo alle domande emerse dalla survey", "Usare gli scenari proposti dal gruppo per il role play"],
        roleplay_scenarios: scenarios.slice(0, 2).map(s => ({ title: "Scenario proposto", description: s, learning_objective: "Da definire" })),
        key_questions: questions.slice(0, 3),
      };

      await supabase
        .from("egoless_roleplay_sessions")
        .update({
          ai_summary: fallbackSuggestions.executive_summary,
          ai_suggestions: fallbackSuggestions,
        })
        .eq("id", session_id);

      return new Response(
        JSON.stringify({ success: true, ai_suggestions: fallbackSuggestions, fallback: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices?.[0]?.message?.content || "";

    // Parse AI response
    let aiSuggestions;
    try {
      // Clean up the response (remove markdown code blocks if present)
      let cleanContent = aiContent.trim();
      if (cleanContent.startsWith("```json")) {
        cleanContent = cleanContent.slice(7);
      }
      if (cleanContent.startsWith("```")) {
        cleanContent = cleanContent.slice(3);
      }
      if (cleanContent.endsWith("```")) {
        cleanContent = cleanContent.slice(0, -3);
      }
      
      aiSuggestions = JSON.parse(cleanContent.trim());
    } catch (parseError) {
      console.error("Failed to parse AI response:", parseError, aiContent);
      
      // Fallback structure
      aiSuggestions = {
        executive_summary: `Analisi del gruppo ${groupName}: ${responses.length} risposte ricevute con media comprensione ${avgUnderstanding.toFixed(1)}/5.`,
        critical_points: difficulties.slice(0, 3),
        tutor_suggestions: ["Revisione dei concetti chiave", "Role play su situazioni reali"],
        roleplay_scenarios: [],
        key_questions: questions.slice(0, 3),
      };
    }

    // Update session with AI analysis
    const { error: updateError } = await supabase
      .from("egoless_roleplay_sessions")
      .update({
        ai_summary: aiSuggestions.executive_summary,
        ai_suggestions: aiSuggestions,
      })
      .eq("id", session_id);

    if (updateError) {
      console.error("Failed to update session:", updateError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        responses_count: responses.length,
        ai_suggestions: aiSuggestions,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
