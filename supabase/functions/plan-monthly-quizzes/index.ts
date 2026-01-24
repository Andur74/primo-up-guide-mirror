import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PlanRequest {
  theme_id: string;
  month_number: number;
  year: number;
}

interface QuizQuestion {
  question_text: string;
  answers: {
    answer_text: string;
    is_correct: boolean;
  }[];
}

// Get all Mondays (or specified day) in a given month
function getWeeklyDates(year: number, month: number, dayOfWeek: number): Date[] {
  const dates: Date[] = [];
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);
  
  // Find first occurrence of dayOfWeek (0=Sun, 1=Mon, etc)
  let current = new Date(firstDay);
  while (current.getDay() !== dayOfWeek) {
    current.setDate(current.getDate() + 1);
  }
  
  // Collect all occurrences in the month
  while (current <= lastDay) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 7);
  }
  
  return dates;
}

// Generate quiz questions using AI
async function generateQuizQuestions(
  lovableApiKey: string,
  globalContextPrompt: string,
  themeTitle: string,
  themeDescription: string
): Promise<QuizQuestion[]> {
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

TEMA DEL MESE: "${themeTitle}"
${themeDescription ? `Descrizione del tema: ${themeDescription}` : ''}

IMPORTANTE: Tutte le domande devono essere strettamente correlate al tema "${themeTitle}".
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
        { role: 'user', content: `Genera 10 domande quiz sul tema "${themeTitle}" per Clinic Manager di cliniche dentali. Le domande devono testare la comprensione pratica e teorica del tema.` }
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

  const questionsData: { questions: QuizQuestion[] } = JSON.parse(content);
  
  if (!questionsData.questions || !Array.isArray(questionsData.questions)) {
    throw new Error('Invalid questions format from AI');
  }

  return questionsData.questions;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { theme_id, month_number, year }: PlanRequest = await req.json();

    if (!theme_id || !month_number || !year) {
      throw new Error('Missing required fields: theme_id, month_number, year');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
    
    if (!lovableApiKey) {
      throw new Error('LOVABLE_API_KEY not configured');
    }
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get theme configuration
    const { data: theme, error: themeError } = await supabase
      .from('egoless_monthly_themes')
      .select('*')
      .eq('id', theme_id)
      .single();

    if (themeError || !theme) {
      throw new Error(`Theme not found: ${themeError?.message}`);
    }

    // Get global AI context prompt
    const { data: program } = await supabase
      .from('egoless_program')
      .select('ai_context_prompt')
      .eq('is_active', true)
      .single();

    const globalContextPrompt = program?.ai_context_prompt || '';

    const dayOfWeek = theme.quiz_day_of_week ?? 1; // Default Monday
    const durationDays = theme.quiz_duration_days ?? 3;
    const timeLimitMinutes = theme.quiz_time_limit_minutes ?? 10;

    // Get all quiz start dates for the month
    const quizDates = getWeeklyDates(year, month_number, dayOfWeek);
    
    console.log(`Planning and generating ${quizDates.length} quizzes for ${month_number}/${year}`);

    // Delete any existing schedules for this theme/month/year
    await supabase
      .from('egoless_quiz_schedule')
      .delete()
      .eq('theme_id', theme_id)
      .eq('month_number', month_number)
      .eq('year', year);

    const createdQuizzes: any[] = [];

    // Create schedule entries AND generate quizzes for each week
    for (let index = 0; index < quizDates.length; index++) {
      const startDate = quizDates[index];
      
      // Set start time to 07:00 local
      startDate.setHours(7, 0, 0, 0);
      
      // Calculate end date
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + durationDays);
      endDate.setHours(23, 59, 59, 999);

      const weekNumber = index + 1;

      console.log(`Generating quiz for week ${weekNumber}...`);

      // 1. Create the quiz record
      const { data: newQuiz, error: quizError } = await supabase
        .from('egoless_quizzes')
        .insert({
          title: `Quiz ${theme.title} - Settimana ${weekNumber}`,
          description: theme.description || '',
          week_number: weekNumber,
          month_number: month_number,
          year: year,
          theme_id: theme_id,
          starts_at: startDate.toISOString(),
          ends_at: endDate.toISOString(),
          time_limit_minutes: timeLimitMinutes,
          status: 'draft',
          is_ai_generated: true
        })
        .select('id')
        .single();

      if (quizError) {
        console.error(`Error creating quiz for week ${weekNumber}:`, quizError);
        throw quizError;
      }

      // 2. Generate questions with AI
      const questions = await generateQuizQuestions(
        lovableApiKey,
        globalContextPrompt,
        theme.title,
        theme.description || ''
      );

      // 3. Insert questions and answers
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        
        const { data: questionData, error: questionError } = await supabase
          .from('egoless_quiz_questions')
          .insert({
            quiz_id: newQuiz.id,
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

      // 4. Create schedule entry with quiz linked
      const { data: schedule, error: scheduleError } = await supabase
        .from('egoless_quiz_schedule')
        .insert({
          theme_id,
          month_number,
          year,
          week_number: weekNumber,
          scheduled_start: startDate.toISOString(),
          scheduled_end: endDate.toISOString(),
          status: 'generated',
          quiz_id: newQuiz.id
        })
        .select()
        .single();

      if (scheduleError) {
        console.error(`Error creating schedule for week ${weekNumber}:`, scheduleError);
        throw scheduleError;
      }

      createdQuizzes.push({
        week: weekNumber,
        quiz_id: newQuiz.id,
        questions_count: questions.length
      });

      console.log(`Week ${weekNumber}: Quiz created with ${questions.length} questions`);
    }

    // Update theme to enable auto-generation
    await supabase
      .from('egoless_monthly_themes')
      .update({ quiz_auto_generation: true })
      .eq('id', theme_id);

    console.log(`Successfully planned and generated ${createdQuizzes.length} quizzes`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Pianificati e generati ${createdQuizzes.length} quiz per il mese`,
        quizzes: createdQuizzes 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error planning monthly quizzes:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
