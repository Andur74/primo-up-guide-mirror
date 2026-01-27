import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestBody {
  session_id: string;
  user_message: string;
}

const MAX_TURNS = 5;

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
      console.error("Session error:", sessionError);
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

    // Get existing turns to determine turn number
    const { data: existingTurns, error: turnsError } = await supabase
      .from("egoless_simulator_session_turns")
      .select("*")
      .eq("session_id", session_id)
      .order("created_at", { ascending: true });

    if (turnsError) {
      console.error("Turns fetch error:", turnsError);
      return new Response(
        JSON.stringify({ error: "Failed to fetch turns" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const turnNumber = (existingTurns?.length || 0) + 1;
    console.log(`Processing turn ${turnNumber} of ${MAX_TURNS}`);

    // Get the phase using phase_number from session
    const { data: phase, error: phaseError } = await supabase
      .from("egoless_simulator_phases")
      .select("*")
      .eq("phase_number", session.phase_number)
      .single();

    if (phaseError || !phase) {
      console.error("Phase error:", phaseError);
      return new Response(
        JSON.stringify({ error: "Phase not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build conversation history for context
    const conversationHistory = (existingTurns || []).flatMap((turn: any) => [
      { role: "user" as const, content: turn.user_message },
      { role: "assistant" as const, content: turn.ai_response },
    ]);

    // Build system prompt for patient simulation
    const systemPrompt = `Sei un paziente in una clinica odontoiatrica. Stai partecipando a un role play di training per clinic manager.

REGOLE IMPORTANTI:
- Rispondi SOLO come paziente, in prima persona
- NON uscire mai dal personaggio
- Mantieni un comportamento realistico: non essere né troppo collaborativo né troppo ostile
- Rispondi in italiano, in modo naturale e conversazionale
- Le tue risposte devono essere concise (2-4 frasi massimo)
- Esprimi emozioni, dubbi e obiezioni tipiche di un paziente reale
- Questa è la conversazione turno ${turnNumber} di ${MAX_TURNS}

FASE: ${phase.name}
OBIETTIVO FORMATIVO PER IL CM: ${phase.objective}

${phase.ai_prompt ? `ISTRUZIONI SPECIFICHE PER QUESTA FASE:\n${phase.ai_prompt}` : ""}

${turnNumber === MAX_TURNS ? "Questo è l'ULTIMO turno. Conclude la conversazione in modo naturale." : ""}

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
          ...conversationHistory,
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

    // Save the turn
    const { error: turnError } = await supabase
      .from("egoless_simulator_session_turns")
      .insert({
        session_id,
        phase_number: session.phase_number,
        turn_number: turnNumber,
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

    // If NOT turn 5: return only response, no completion
    if (turnNumber < MAX_TURNS) {
      // Update current_phase (turn counter)
      await supabase
        .from("egoless_simulator_sessions")
        .update({ current_phase: turnNumber })
        .eq("id", session_id);

      return new Response(
        JSON.stringify({
          ai_response: aiMessage,
          turn_number: turnNumber,
          simulation_complete: false,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ============================================================
    // TURN 5: Evaluate outcome and complete session
    // ============================================================
    console.log("Turn 5 reached - evaluating outcome...");

    // Build full conversation for evaluation
    const fullConversation = [
      ...conversationHistory,
      { role: "user", content: user_message },
      { role: "assistant", content: aiMessage },
    ].map((m, i) => `${m.role === "user" ? "CM" : "Paziente"}: ${m.content}`).join("\n");

    // Evaluation prompt
    const evaluationPrompt = `Sei un valutatore di competenze comunicative per Clinic Manager in ambito odontoiatrico.

OBIETTIVO DELLA FASE "${phase.name}":
${phase.objective}

CONVERSAZIONE COMPLETA (5 turni):
${fullConversation}

Valuta se il Clinic Manager ha raggiunto l'obiettivo della fase.
Considera:
- Tono e approccio comunicativo
- Capacità di gestire le obiezioni
- Chiarezza nelle spiegazioni
- Empatia dimostrata

Rispondi SOLO con questo JSON valido (senza markdown o altro):
{"outcome": "ok", "feedback": "Spiegazione in 2-3 frasi del perché"}

oppure

{"outcome": "ko", "feedback": "Spiegazione in 2-3 frasi del perché"}`;

    const evaluationResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LOVABLE_API_KEY}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "user", content: evaluationPrompt },
        ],
        temperature: 0.3,
        max_tokens: 300,
      }),
    });

    let outcome: "ok" | "ko" = "ko";
    let feedback = "Valutazione non disponibile.";

    if (evaluationResponse.ok) {
      const evalData = await evaluationResponse.json();
      const evalContent = evalData.choices?.[0]?.message?.content || "";
      
      try {
        // Try to parse JSON from response
        const jsonMatch = evalContent.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          outcome = parsed.outcome === "ok" ? "ok" : "ko";
          feedback = parsed.feedback || feedback;
        }
      } catch (e) {
        console.error("Failed to parse evaluation:", e, evalContent);
        // Default to ko if parsing fails
      }
    } else {
      console.error("Evaluation API error:", evaluationResponse.status);
    }

    console.log(`Outcome: ${outcome}, Feedback: ${feedback}`);

    // Update session with outcome and mark as completed
    const { error: updateError } = await supabase
      .from("egoless_simulator_sessions")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
        current_phase: MAX_TURNS,
        outcome,
        feedback,
      })
      .eq("id", session_id);

    if (updateError) {
      console.error("Session update error:", updateError);
    }

    // If mode=contest AND outcome=ok: update wallet
    let walletUpdated = false;
    let pointsAwarded = false;
    
    // Award points for any successful simulation (both contest and training)
    if (outcome === "ok") {
      const { error: pointsError } = await supabase.rpc("increment_simulator_points", {
        p_user_id: session.user_id,
        p_points: 15, // 15 points per successful simulation
      });

      if (pointsError) {
        console.error("Points update error:", pointsError);
      } else {
        pointsAwarded = true;
        console.log(`Points awarded: +15 pt`);
      }
    }
    
    if (session.mode === "contest" && session.contest_id && outcome === "ok") {
      // Get contest reward amount
      const { data: contest } = await supabase
        .from("egoless_simulator_contests")
        .select("reward_amount")
        .eq("id", session.contest_id)
        .single();

      const rewardAmount = contest?.reward_amount || 100;

      // Call the increment function for wallet (€)
      const { error: walletError } = await supabase.rpc("increment_simulator_wallet", {
        p_user_id: session.user_id,
        p_contest_id: session.contest_id,
        p_amount: rewardAmount,
        p_is_ok: true,
      });

      if (walletError) {
        console.error("Wallet update error:", walletError);
      } else {
        walletUpdated = true;
        console.log(`Wallet updated: +€${rewardAmount}`);
      }
    } else if (session.mode === "contest" && session.contest_id && outcome === "ko") {
      // Still track the attempt even if KO
      const { error: walletError } = await supabase.rpc("increment_simulator_wallet", {
        p_user_id: session.user_id,
        p_contest_id: session.contest_id,
        p_amount: 0,
        p_is_ok: false,
      });

      if (walletError) {
        console.error("Wallet KO update error:", walletError);
      }
    }

    return new Response(
      JSON.stringify({
        ai_response: aiMessage,
        turn_number: MAX_TURNS,
        simulation_complete: true,
        outcome,
        feedback,
        wallet_updated: walletUpdated,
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
