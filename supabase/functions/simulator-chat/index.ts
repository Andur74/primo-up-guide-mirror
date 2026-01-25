/// <reference types="https://esm.sh/@supabase/functions-js/src/edge-runtime.d.ts" />
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  session_id: string;
  user_message: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get auth header to verify user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the user
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { session_id, user_message }: RequestBody = await req.json();

    // Validate input
    if (!session_id || !user_message) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get session and verify ownership
    const { data: session, error: sessionError } = await supabase
      .from("egoless_simulator_sessions")
      .select("*")
      .eq("id", session_id)
      .single();

    if (sessionError || !session) {
      return new Response(
        JSON.stringify({ error: "Session not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (session.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: "Not authorized to access this session" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (session.status === "completed") {
      return new Response(
        JSON.stringify({ error: "Session already completed" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get contest with active_phase_id
    const { data: contest, error: contestError } = await supabase
      .from("egoless_simulator_contests")
      .select("*")
      .eq("id", session.contest_id)
      .single();

    if (contestError || !contest) {
      return new Response(
        JSON.stringify({ error: "Contest not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!contest.active_phase_id) {
      return new Response(
        JSON.stringify({ error: "No active phase configured for this contest" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the active global phase
    const { data: phase, error: phaseError } = await supabase
      .from("egoless_simulator_phases")
      .select("*")
      .eq("id", contest.active_phase_id)
      .single();

    if (phaseError || !phase) {
      return new Response(
        JSON.stringify({ error: "Phase not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build system prompt
    const systemPrompt = `Sei un paziente in una clinica odontoiatrica. Stai partecipando a un role play di training per clinic manager.

REGOLE IMPORTANTI:
- Rispondi SOLO come paziente, in prima persona
- NON uscire mai dal personaggio
- Mantieni un comportamento realistico: non essere né troppo collaborativo né troppo ostile
- Rispondi in italiano, in modo naturale e conversazionale
- Le tue risposte devono essere concise (2-4 frasi massimo)
- Esprimi emozioni, dubbi e obiezioni tipiche di un paziente reale

FASE: ${phase.name}
OBIETTIVO FORMATIVO PER IL CM: ${phase.objective}

${phase.ai_prompt ? `ISTRUZIONI SPECIFICHE PER QUESTA FASE:\n${phase.ai_prompt}` : ""}

Rispondi come farebbe un vero paziente.`;

    // Call Lovable AI Gateway
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      console.error("LOVABLE_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: user_message },
        ],
        temperature: 0.7,
        max_tokens: 500,
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error("AI Gateway error:", aiResponse.status, errorText);
      
      if (aiResponse.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (aiResponse.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ error: "AI service error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const aiData = await aiResponse.json();
    const aiMessage = aiData.choices?.[0]?.message?.content || "Mi scusi, non ho capito. Potrebbe ripetere?";

    // Save the turn (using phase_number from the global phase)
    const { error: turnError } = await supabase
      .from("egoless_simulator_session_turns")
      .insert({
        session_id,
        phase_number: phase.phase_number,
        user_message,
        ai_response: aiMessage,
      });

    if (turnError) {
      console.error("Turn save error:", turnError);
      return new Response(
        JSON.stringify({ error: "Failed to save turn" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Mark session as completed (only 1 turn per simulation now)
    await supabase
      .from("egoless_simulator_sessions")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        current_phase: phase.phase_number,
      })
      .eq("id", session_id);

    return new Response(
      JSON.stringify({
        ai_response: aiMessage,
        simulation_complete: true,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
