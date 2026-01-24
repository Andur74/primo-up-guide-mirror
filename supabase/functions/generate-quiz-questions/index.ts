import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface QuizQuestion {
  question_text: string;
  answers: {
    answer_text: string;
    is_correct: boolean;
  }[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { theme_id, theme_title, theme_description, quiz_id, schedule_id } = await req.json();

    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the global AI context prompt from egoless_program
    const { data: program } = await supabase
      .from('egoless_program')
      .select('ai_context_prompt')
      .eq('is_active', true)
      .single();

    const globalContextPrompt = program?.ai_context_prompt || '';

    // Get theme info if theme_id is provided
    let themeInfo = { title: theme_title || 'Vendita e Comunicazione', description: theme_description || '' };
    
    if (theme_id) {
      const { data: theme } = await supabase
        .from('egoless_monthly_themes')
        .select('title, description')
        .eq('id', theme_id)
        .single();
      
      if (theme) {
        themeInfo = { title: theme.title, description: theme.description || '' };
      }
    }

    console.log('Generating quiz questions');
    console.log('Global context prompt length:', globalContextPrompt.length);
    console.log('Theme:', themeInfo.title);

    // Build system prompt - combine global context with theme-specific content
    const defaultGlobalContext = `Sei un esperto formatore commerciale per Clinic Manager di cliniche dentali.

CONTESTO PROGRAMMA EGOLESS FOR SALES:
- Focus su tecniche di vendita etica in ambito odontoiatrico
- Gestione della relazione con i pazienti
- Costruzione del valore percepito dei trattamenti
- Dialoghi realistici paziente-CM

STILE DOMANDE:
- 70% situazioni pratiche di vendita in reception/studio
- 30% teoria e concetti chiave
- Dialoghi da completare
- Scelte tra diverse risposte a obiezioni comuni

DIFFICOLTÀ: 3 facili, 4 medie, 3 difficili`;

    const contextToUse = globalContextPrompt.trim() || defaultGlobalContext;

    const systemPrompt = `${contextToUse}

---

TEMA DEL MESE: "${themeInfo.title}"
${themeInfo.description ? `Descrizione del tema: ${themeInfo.description}` : ''}

IMPORTANTE: Tutte le domande devono essere strettamente correlate al tema "${themeInfo.title}".
Ogni domanda deve testare la conoscenza o l'applicazione pratica di concetti legati a questo tema specifico.

---

REGOLE TECNICHE:
- Genera esattamente 10 domande a risposta multipla
- Ogni domanda deve avere esattamente 4 risposte possibili
- Una sola risposta deve essere corretta
- Le risposte sbagliate devono essere plausibili (non ovviamente errate)
- Usa un linguaggio professionale ma accessibile

FORMATO OUTPUT (JSON valido):
{
  "questions": [
    {
      "question_text": "Domanda qui?",
      "answers": [
        { "answer_text": "Risposta A", "is_correct": false },
        { "answer_text": "Risposta B", "is_correct": true },
        { "answer_text": "Risposta C", "is_correct": false },
        { "answer_text": "Risposta D", "is_correct": false }
      ]
    }
  ]
}

Genera SOLO il JSON, senza testo aggiuntivo.`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${lovableApiKey}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Genera 10 domande quiz sul tema "${themeInfo.title}" per Clinic Manager di cliniche dentali. Le domande devono testare la comprensione pratica e teorica del tema.` }
        ],
        temperature: 0.7,
        max_tokens: 4000,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI API error:', errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const aiResponse = await response.json();
    let content = aiResponse.choices?.[0]?.message?.content || '';
    
    // Clean up the response - remove markdown code blocks if present
    content = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    console.log('AI response content:', content.substring(0, 200));

    let questionsData: { questions: QuizQuestion[] };
    try {
      questionsData = JSON.parse(content);
    } catch (parseError) {
      console.error('Failed to parse AI response:', content);
      throw new Error('Failed to parse AI-generated questions');
    }

    if (!questionsData.questions || !Array.isArray(questionsData.questions)) {
      throw new Error('Invalid questions format from AI');
    }

    // If quiz_id is provided, save questions to database
    if (quiz_id) {
      console.log('Saving questions to quiz:', quiz_id);
      
      for (let i = 0; i < questionsData.questions.length; i++) {
        const q = questionsData.questions[i];
        
        // Insert question
        const { data: questionData, error: questionError } = await supabase
          .from('egoless_quiz_questions')
          .insert({
            quiz_id,
            question_order: i + 1,
            question_text: q.question_text,
            points: 10
          })
          .select('id')
          .single();

        if (questionError) {
          console.error('Error inserting question:', questionError);
          throw questionError;
        }

        // Insert answers
        const answersToInsert = q.answers.map((a, idx) => ({
          question_id: questionData.id,
          answer_text: a.answer_text,
          answer_order: idx + 1,
          is_correct: a.is_correct
        }));

        const { error: answersError } = await supabase
          .from('egoless_quiz_answers')
          .insert(answersToInsert);

        if (answersError) {
          console.error('Error inserting answers:', answersError);
          throw answersError;
        }
      }

      // NOTE: We do NOT update is_ai_generated here anymore.
      // Manual quizzes should stay manual even if AI generates their questions.
      // is_ai_generated should only be true for quizzes created via automation.
    }

    // If schedule_id is provided, update the schedule status
    if (schedule_id) {
      await supabase
        .from('egoless_quiz_schedule')
        .update({ status: 'generated' })
        .eq('id', schedule_id);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        questions: questionsData.questions,
        count: questionsData.questions.length 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error generating quiz questions:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
