import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MONTHS = [
  'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
  'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    
    const results = {
      roleplayReminders24h: { sent: 0, failed: 0 },
      roleplayReminders7d: { sent: 0, failed: 0 },
      preSurveys7d: { sent: 0, failed: 0 },
      themeNotifications: { sent: 0, failed: 0 },
    };

    // === 1. ROLE PLAY REMINDERS (7 days before) ===
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
    const sevenDaysStart = new Date(sevenDaysFromNow);
    sevenDaysStart.setHours(0, 0, 0, 0);
    const sevenDaysEnd = new Date(sevenDaysFromNow);
    sevenDaysEnd.setHours(23, 59, 59, 999);

    console.log('Checking for Role Play sessions 7 days from now...');
    
    const { data: sessions7d } = await supabase
      .from('egoless_roleplay_sessions')
      .select('*')
      .gte('scheduled_date', sevenDaysStart.toISOString())
      .lte('scheduled_date', sevenDaysEnd.toISOString())
      .eq('status', 'scheduled')
      .eq('reminder_7d_sent', false);

    if (sessions7d && sessions7d.length > 0) {
      console.log(`Found ${sessions7d.length} sessions for 7-day reminder`);

      for (const session of sessions7d) {
        const { data: userIds } = await supabase.rpc('get_group_user_ids', { p_group_id: session.group_id });
        
        if (userIds && userIds.length > 0) {
          const { data: userProfiles } = await supabase.from('profiles').select('id, email, first_name, last_name').in('id', userIds);
          const { data: tutorProfile } = await supabase.from('profiles').select('first_name, last_name').eq('id', session.tutor_id).single();
          const { data: group } = await supabase.from('egoless_groups').select('name').eq('id', session.group_id).single();

          const sessionDate = new Date(session.scheduled_date);
          const dateFormatted = sessionDate.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          const timeFormatted = session.session_time || sessionDate.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

          // Send email reminder
          if (userProfiles && userProfiles.length > 0) {
            await supabase.functions.invoke('send-email', {
              body: {
                action: 'send-roleplay-reminder',
                roleplay_data: {
                  date: dateFormatted,
                  time: timeFormatted,
                  location_type: session.location_type || 'teams',
                  location: session.physical_address || 'Riunione Microsoft Teams',
                  tutor_name: tutorProfile ? `${tutorProfile.first_name} ${tutorProfile.last_name}` : 'Tutor',
                  group_name: group?.name || 'Gruppo',
                  month_name: MONTHS[session.month_number - 1],
                  teams_link: session.teams_link,
                  is_reminder_7d: true,
                },
                participants: userProfiles.map(p => ({ email: p.email, name: `${p.first_name} ${p.last_name}` })),
              }
            });
          }

          // Send push notification
          await supabase.functions.invoke('send-push-notification', {
            body: {
              event_type: 'roleplay_reminder_7d',
              title: '📅 Role Play tra 7 giorni',
              body: `Ricorda: hai una sessione Role Play il ${dateFormatted} alle ${timeFormatted}`,
              url: '/egoless',
              user_ids: userIds,
            }
          });

          await supabase.from('egoless_roleplay_sessions').update({ reminder_7d_sent: true }).eq('id', session.id);
          results.roleplayReminders7d.sent++;
        }
      }
    }

    // === 2. ROLE PLAY REMINDERS (24h before) ===
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStart = new Date(tomorrow);
    tomorrowStart.setHours(0, 0, 0, 0);
    const tomorrowEnd = new Date(tomorrow);
    tomorrowEnd.setHours(23, 59, 59, 999);

    console.log('Checking for Role Play sessions for tomorrow...');
    
    const { data: sessions1d } = await supabase
      .from('egoless_roleplay_sessions')
      .select('*')
      .gte('scheduled_date', tomorrowStart.toISOString())
      .lte('scheduled_date', tomorrowEnd.toISOString())
      .eq('status', 'scheduled')
      .eq('reminder_1d_sent', false);

    if (sessions1d && sessions1d.length > 0) {
      console.log(`Found ${sessions1d.length} sessions for 24h reminder`);

      for (const session of sessions1d) {
        const { data: userIds } = await supabase.rpc('get_group_user_ids', { p_group_id: session.group_id });
        
        if (userIds && userIds.length > 0) {
          const { data: userProfiles } = await supabase.from('profiles').select('id, email, first_name, last_name').in('id', userIds);
          const { data: tutorProfile } = await supabase.from('profiles').select('first_name, last_name').eq('id', session.tutor_id).single();
          const { data: group } = await supabase.from('egoless_groups').select('name').eq('id', session.group_id).single();

          const sessionDate = new Date(session.scheduled_date);
          const dateFormatted = sessionDate.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
          const timeFormatted = session.session_time || sessionDate.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

          // Send email reminder
          if (userProfiles && userProfiles.length > 0) {
            await supabase.functions.invoke('send-email', {
              body: {
                action: 'send-roleplay-reminder',
                roleplay_data: {
                  date: dateFormatted,
                  time: timeFormatted,
                  location_type: session.location_type || 'teams',
                  location: session.physical_address || 'Riunione Microsoft Teams',
                  tutor_name: tutorProfile ? `${tutorProfile.first_name} ${tutorProfile.last_name}` : 'Tutor',
                  group_name: group?.name || 'Gruppo',
                  month_name: MONTHS[session.month_number - 1],
                  teams_link: session.teams_link,
                  is_reminder_1d: true,
                },
                participants: userProfiles.map(p => ({ email: p.email, name: `${p.first_name} ${p.last_name}` })),
              }
            });
          }

          // Send push notification
          await supabase.functions.invoke('send-push-notification', {
            body: {
              event_type: 'roleplay_reminder_24h',
              title: '⏰ Role Play Domani!',
              body: `Ricorda: hai una sessione Role Play domani alle ${timeFormatted}`,
              url: '/egoless',
              user_ids: userIds,
            }
          });

          await supabase.from('egoless_roleplay_sessions').update({ reminder_1d_sent: true }).eq('id', session.id);
          results.roleplayReminders24h.sent++;
        }
      }
    }

    // === 3. PRE-SURVEY AUTOMATION (7 days before) ===
    console.log('Checking for sessions needing pre-survey (7 days before)...');
    
    const { data: sessionsForSurvey } = await supabase
      .from('egoless_roleplay_sessions')
      .select('*')
      .gte('scheduled_date', sevenDaysStart.toISOString())
      .lte('scheduled_date', sevenDaysEnd.toISOString())
      .eq('status', 'scheduled')
      .is('survey_sent_at', null);

    if (sessionsForSurvey && sessionsForSurvey.length > 0) {
      console.log(`Found ${sessionsForSurvey.length} sessions for pre-survey sending`);

      for (const session of sessionsForSurvey) {
        try {
          // Invoke the send-roleplay-survey function
          const { error: invokeError } = await supabase.functions.invoke('send-roleplay-survey', {
            body: { session_id: session.id }
          });

          if (invokeError) {
            console.error(`Failed to send pre-survey for session ${session.id}:`, invokeError);
            results.preSurveys7d.failed++;
          } else {
            console.log(`Pre-survey sent for session ${session.id}`);
            results.preSurveys7d.sent++;
          }
        } catch (err) {
          console.error(`Error sending pre-survey for session ${session.id}:`, err);
          results.preSurveys7d.failed++;
        }
      }
    }

    // === 4. MONTHLY THEME NOTIFICATION (1st of month) ===
    if (now.getDate() === 1) {
      console.log('First day of month - checking for new theme...');
      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      const { data: theme } = await supabase
        .from('egoless_themes')
        .select('id, month_number, year, title, is_active')
        .eq('month_number', currentMonth)
        .eq('year', currentYear)
        .eq('is_active', true)
        .single();

      if (theme) {
        const { data: subscriptions } = await supabase.from('push_subscriptions').select('user_id').not('user_id', 'is', null);
        if (subscriptions && subscriptions.length > 0) {
          const userIds = [...new Set(subscriptions.map(s => s.user_id).filter(Boolean))];
          await supabase.functions.invoke('send-push-notification', {
            body: {
              event_type: 'new_theme',
              title: '📚 Tema del Mese',
              body: `È online il tema di ${MONTHS[currentMonth - 1]}: ${theme.title}`,
              url: '/egoless',
              user_ids: userIds,
            }
          });
          results.themeNotifications.sent++;
        }
      }
    }

    return new Response(JSON.stringify({ success: true, timestamp: now.toISOString(), results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in send-scheduled-reminders:', error);
    return new Response(JSON.stringify({ success: false, error: errorMessage }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
