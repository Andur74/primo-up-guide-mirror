import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ProcessResult {
  generated: number;
  activated: number;
  reminders_sent: number;
  completed: number;
  results_sent: number;
  errors: string[];
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const result: ProcessResult = {
    generated: 0,
    activated: 0,
    reminders_sent: 0,
    completed: 0,
    results_sent: 0,
    errors: [],
  };

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split('T')[0];

    console.log(`Processing scheduled quizzes for ${today}`);

    // ========================================
    // 1A. ACTIVATE PRE-GENERATED QUIZZES (from plan-monthly-quizzes)
    // These are quizzes already generated with status 'generated' or 'draft'
    // ========================================
    const { data: readySchedules } = await supabase
      .from('egoless_quiz_schedule')
      .select('*, quiz:egoless_quizzes(*), theme:egoless_monthly_themes(*)')
      .in('status', ['generated', 'pending'])
      .not('quiz_id', 'is', null)
      .lte('scheduled_start', now.toISOString());

    for (const schedule of readySchedules || []) {
      try {
        const quiz = schedule.quiz;
        if (!quiz) continue;

        console.log(`Activating pre-generated quiz ${quiz.id} for week ${schedule.week_number}`);

        // Activate the quiz (change status from draft to active)
        await supabase
          .from('egoless_quizzes')
          .update({ status: 'active' })
          .eq('id', quiz.id);

        // Update schedule status to active
        await supabase
          .from('egoless_quiz_schedule')
          .update({ status: 'active' })
          .eq('id', schedule.id);

        result.activated++;
        console.log(`Quiz ${quiz.id} activated`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        result.errors.push(`Activation ${schedule.id}: ${msg}`);
      }
    }

    // ========================================
    // 1B. GENERATE & ACTIVATE QUIZZES ON-THE-FLY (legacy flow for pending without quiz)
    // ========================================
    const { data: pendingSchedules } = await supabase
      .from('egoless_quiz_schedule')
      .select('*, theme:egoless_monthly_themes(*)')
      .eq('status', 'pending')
      .is('quiz_id', null)
      .lte('scheduled_start', now.toISOString());

    for (const schedule of pendingSchedules || []) {
      try {
        const theme = schedule.theme;
        if (!theme) continue;

        console.log(`Generating quiz on-the-fly for week ${schedule.week_number}, theme: ${theme.title}`);

        // Create quiz entry
        const { data: quiz, error: quizError } = await supabase
          .from('egoless_quizzes')
          .insert({
            title: `Quiz Settimana ${schedule.week_number} - ${theme.title}`,
            description: `Quiz settimanale del programma Egoless`,
            month_number: schedule.month_number,
            year: schedule.year,
            week_number: schedule.week_number,
            time_limit_minutes: theme.quiz_time_limit_minutes || 10,
            starts_at: schedule.scheduled_start,
            ends_at: schedule.scheduled_end,
            status: 'active',
            is_ai_generated: true,
          })
          .select()
          .single();

        if (quizError) {
          result.errors.push(`Quiz creation failed: ${quizError.message}`);
          continue;
        }

        // Generate questions using AI
        const generateResponse = await fetch(`${supabaseUrl}/functions/v1/generate-quiz-questions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            theme_id: theme.id,
            theme_title: theme.title,
            theme_description: theme.description,
            quiz_id: quiz.id,
            custom_prompt: theme.ai_prompt,
          }),
        });

        if (!generateResponse.ok) {
          const errorText = await generateResponse.text();
          result.errors.push(`Question generation failed: ${errorText}`);
          // Delete the quiz if questions couldn't be generated
          await supabase.from('egoless_quizzes').delete().eq('id', quiz.id);
          continue;
        }

        // Update schedule with quiz_id and status
        await supabase
          .from('egoless_quiz_schedule')
          .update({ 
            quiz_id: quiz.id, 
            status: 'active' 
          })
          .eq('id', schedule.id);

        result.generated++;
        result.activated++;

        console.log(`Quiz ${quiz.id} created and activated`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        result.errors.push(`Schedule ${schedule.id}: ${msg}`);
      }
    }

    // ========================================
    // 2. SEND START NOTIFICATIONS
    // ========================================
    const { data: needsStartNotif } = await supabase
      .from('egoless_quiz_schedule')
      .select('*, quiz:egoless_quizzes(*), theme:egoless_monthly_themes(*)')
      .eq('status', 'active')
      .eq('notification_start_sent', false)
      .not('quiz_id', 'is', null);

    for (const schedule of needsStartNotif || []) {
      try {
        const quiz = schedule.quiz;
        const theme = schedule.theme;
        if (!quiz || !theme) continue;

        // Get all CM users to notify
        const { data: users } = await supabase
          .from('profiles')
          .select('id, first_name, email');

        if (!users || users.length === 0) continue;

        const deadline = new Date(schedule.scheduled_end).toLocaleDateString('it-IT', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          hour: '2-digit',
          minute: '2-digit',
        });

        // Send email notification
        await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            action: 'send-newsletter',
            recipients: users.map(u => ({ email: u.email, name: u.first_name })),
            subject: `🧠 Nuovo Quiz Settimanale disponibile!`,
            html_content: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #1a365d;">🧠 Quiz Settimana ${schedule.week_number}</h1>
                <p>È disponibile il nuovo <strong>Quiz Settimanale</strong> del programma Egoless!</p>
                <div style="background: #f0f7ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <p><strong>📋 Quiz:</strong> ${quiz.title}</p>
                  <p><strong>⏰ Scadenza:</strong> ${deadline}</p>
                  <p><strong>⏱️ Tempo limite:</strong> ${quiz.time_limit_minutes} minuti</p>
                </div>
                <p>Completa il quiz per guadagnare punti e scalare la classifica!</p>
                <a href="https://egoless2026.lovable.app/quiz/${quiz.id}" style="display: inline-block; background: #3182ce; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Inizia il Quiz</a>
              </div>
            `,
          }),
        });

        // Send push notification
        await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            event_type: 'quiz_start',
            title: '🧠 Nuovo Quiz disponibile!',
            body: `Quiz Settimana ${schedule.week_number} - ${theme.title}`,
            url: `/quiz/${quiz.id}`,
            user_ids: users.map(u => u.id),
          }),
        });

        // Mark notification as sent
        await supabase
          .from('egoless_quiz_schedule')
          .update({ notification_start_sent: true })
          .eq('id', schedule.id);

        console.log(`Start notifications sent for quiz ${quiz.id}`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        result.errors.push(`Start notification ${schedule.id}: ${msg}`);
      }
    }

    // ========================================
    // 3. SEND REMINDER NOTIFICATIONS (24h before end)
    // ========================================
    const { data: needsReminder } = await supabase
      .from('egoless_quiz_schedule')
      .select('*, quiz:egoless_quizzes(*), theme:egoless_monthly_themes(*)')
      .eq('status', 'active')
      .eq('notification_reminder_sent', false)
      .gte('scheduled_end', now.toISOString())
      .lte('scheduled_end', new Date(now.getTime() + 36 * 60 * 60 * 1000).toISOString());

    for (const schedule of needsReminder || []) {
      try {
        const quiz = schedule.quiz;
        if (!quiz) continue;

        // Get users who haven't completed the quiz
        const { data: completedUsers } = await supabase
          .from('egoless_quiz_attempts')
          .select('user_id')
          .eq('quiz_id', quiz.id)
          .not('completed_at', 'is', null);

        const completedUserIds = (completedUsers || []).map(u => u.user_id);

        // Get all users except those who completed
        let query = supabase.from('profiles').select('id, first_name, email');
        if (completedUserIds.length > 0) {
          query = query.not('id', 'in', `(${completedUserIds.join(',')})`);
        }
        const { data: usersToRemind } = await query;

        if (!usersToRemind || usersToRemind.length === 0) {
          await supabase
            .from('egoless_quiz_schedule')
            .update({ notification_reminder_sent: true })
            .eq('id', schedule.id);
          continue;
        }

        const hoursRemaining = Math.ceil((new Date(schedule.scheduled_end).getTime() - now.getTime()) / (1000 * 60 * 60));

        // Send reminder email
        await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            action: 'send-newsletter',
            recipients: usersToRemind.map(u => ({ email: u.email, name: u.first_name })),
            subject: `⏰ Hai ancora ${hoursRemaining}h per completare il quiz!`,
            html_content: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #c53030;">⏰ Reminder Quiz</h1>
                <p>Non hai ancora completato il <strong>Quiz della Settimana ${schedule.week_number}</strong>!</p>
                <div style="background: #fff5f5; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #c53030;">
                  <p><strong>⏳ Tempo rimanente:</strong> ${hoursRemaining} ore</p>
                  <p><strong>📋 Quiz:</strong> ${quiz.title}</p>
                </div>
                <p>Non perdere l'opportunità di guadagnare punti!</p>
                <a href="https://egoless2026.lovable.app/quiz/${quiz.id}" style="display: inline-block; background: #c53030; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Completa Ora</a>
              </div>
            `,
          }),
        });

        // Send push reminder
        await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            event_type: 'quiz_reminder',
            title: `⏰ Quiz in scadenza!`,
            body: `Hai ancora ${hoursRemaining}h per completare il quiz`,
            url: `/quiz/${quiz.id}`,
            user_ids: usersToRemind.map(u => u.id),
          }),
        });

        await supabase
          .from('egoless_quiz_schedule')
          .update({ notification_reminder_sent: true })
          .eq('id', schedule.id);

        result.reminders_sent++;
        console.log(`Reminder sent to ${usersToRemind.length} users for quiz ${quiz.id}`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        result.errors.push(`Reminder ${schedule.id}: ${msg}`);
      }
    }

    // ========================================
    // 4. COMPLETE EXPIRED QUIZZES
    // ========================================
    const { data: expiredSchedules } = await supabase
      .from('egoless_quiz_schedule')
      .select('*, quiz:egoless_quizzes(*)')
      .eq('status', 'active')
      .lt('scheduled_end', now.toISOString());

    for (const schedule of expiredSchedules || []) {
      try {
        if (schedule.quiz_id) {
          await supabase
            .from('egoless_quizzes')
            .update({ status: 'completed' })
            .eq('id', schedule.quiz_id);
        }

        await supabase
          .from('egoless_quiz_schedule')
          .update({ status: 'completed' })
          .eq('id', schedule.id);

        result.completed++;
        console.log(`Quiz ${schedule.quiz_id} completed`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        result.errors.push(`Complete ${schedule.id}: ${msg}`);
      }
    }

    // ========================================
    // 5. SEND RESULTS NOTIFICATIONS
    // ========================================
    const { data: needsResults } = await supabase
      .from('egoless_quiz_schedule')
      .select('*, quiz:egoless_quizzes(*), theme:egoless_monthly_themes(*)')
      .eq('status', 'completed')
      .eq('notification_results_sent', false);

    for (const schedule of needsResults || []) {
      try {
        const quiz = schedule.quiz;
        if (!quiz) continue;

        // Get leaderboard for this quiz
        const { data: attempts } = await supabase
          .from('egoless_quiz_attempts')
          .select('user_id, score, profiles:user_id(first_name, last_name)')
          .eq('quiz_id', quiz.id)
          .not('completed_at', 'is', null)
          .order('score', { ascending: false });

        const totalParticipants = attempts?.length || 0;
        const top3 = (attempts || []).slice(0, 3);
        const top3Html = top3.map((a: any, i: number) => 
          `<li>${a.profiles?.first_name || 'Utente'} ${a.profiles?.last_name || ''} - ${a.score} punti</li>`
        ).join('');

        // Get all users to notify with their scores
        const { data: allUsers } = await supabase.from('profiles').select('id, first_name, email');

        for (const user of allUsers || []) {
          const userAttempt = attempts?.find((a: any) => a.user_id === user.id);
          const userScore = userAttempt?.score || 0;
          const userPosition = userAttempt 
            ? (attempts?.findIndex((a: any) => a.user_id === user.id) || 0) + 1 
            : 'N/A';

          await fetch(`${supabaseUrl}/functions/v1/send-email`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${supabaseServiceKey}`,
            },
            body: JSON.stringify({
              action: 'send-newsletter',
              recipients: [{ email: user.email, name: user.first_name }],
              subject: `🏆 Classifica Quiz Settimana ${schedule.week_number}`,
              html_content: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                  <h1 style="color: #2f855a;">🏆 Risultati Quiz</h1>
                  <p>Ciao ${user.first_name || 'Collega'},</p>
                  <p>Il Quiz della <strong>Settimana ${schedule.week_number}</strong> è terminato!</p>
                  <div style="background: #f0fff4; padding: 20px; border-radius: 8px; margin: 20px 0;">
                    <p><strong>📊 Il tuo punteggio:</strong> ${userScore} punti</p>
                    <p><strong>🎯 La tua posizione:</strong> #${userPosition} su ${totalParticipants}</p>
                  </div>
                  <h3>🥇 Top 3 della settimana:</h3>
                  <ol style="background: #fffaf0; padding: 20px 40px; border-radius: 8px;">
                    ${top3Html || '<li>Nessun partecipante</li>'}
                  </ol>
                  <p>Continua così per scalare la classifica mensile!</p>
                  <a href="https://egoless2026.lovable.app/egoless" style="display: inline-block; background: #2f855a; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; margin: 20px 0;">Vedi Classifica Completa</a>
                </div>
              `,
            }),
          });
        }

        // Send push notification to all
        await fetch(`${supabaseUrl}/functions/v1/send-push-notification`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            event_type: 'quiz_results',
            title: `🏆 Risultati Quiz Settimana ${schedule.week_number}`,
            body: `Scopri la tua posizione in classifica!`,
            url: '/egoless',
            user_ids: (allUsers || []).map(u => u.id),
          }),
        });

        await supabase
          .from('egoless_quiz_schedule')
          .update({ notification_results_sent: true })
          .eq('id', schedule.id);

        result.results_sent++;
        console.log(`Results sent for quiz ${quiz.id}`);

      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        result.errors.push(`Results ${schedule.id}: ${msg}`);
      }
    }

    console.log('Process complete:', result);

    return new Response(
      JSON.stringify({ success: true, result }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error processing scheduled quizzes:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message, result }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
