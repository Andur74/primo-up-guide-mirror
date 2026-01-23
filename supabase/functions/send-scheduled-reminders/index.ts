import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface RoleplaySession {
  id: string;
  group_id: string;
  scheduled_date: string;
  teams_link: string | null;
  month_number: number;
  year: number;
}

interface MonthlyTheme {
  id: string;
  month_number: number;
  year: number;
  title: string;
  is_active: boolean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Set time boundaries for "tomorrow"
    const tomorrowStart = new Date(tomorrow);
    tomorrowStart.setHours(0, 0, 0, 0);
    const tomorrowEnd = new Date(tomorrow);
    tomorrowEnd.setHours(23, 59, 59, 999);

    const results = {
      roleplayReminders: { sent: 0, failed: 0 },
      themeNotifications: { sent: 0, failed: 0 },
    };

    // === 1. ROLE PLAY REMINDERS (24h before) ===
    console.log('Checking for Role Play sessions scheduled for tomorrow...');
    
    const { data: sessions, error: sessionsError } = await supabase
      .from('egoless_roleplay_sessions')
      .select('id, group_id, scheduled_date, teams_link, month_number, year')
      .gte('scheduled_date', tomorrowStart.toISOString())
      .lte('scheduled_date', tomorrowEnd.toISOString())
      .eq('status', 'scheduled');

    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
    } else if (sessions && sessions.length > 0) {
      console.log(`Found ${sessions.length} sessions for tomorrow`);

      for (const session of sessions as RoleplaySession[]) {
        // Get users in the group
        const { data: userIds } = await supabase.rpc('get_group_user_ids', {
          p_group_id: session.group_id
        });

        if (userIds && userIds.length > 0) {
          const sessionDate = new Date(session.scheduled_date);
          const timeStr = sessionDate.toLocaleTimeString('it-IT', { 
            hour: '2-digit', 
            minute: '2-digit' 
          });

          // Send push notification
          const { error: pushError } = await supabase.functions.invoke('send-push-notification', {
            body: {
              event_type: 'roleplay_reminder_24h',
              title: '⏰ Role Play Domani',
              body: `Ricorda: hai una sessione Role Play domani alle ${timeStr}`,
              url: '/egoless',
              user_ids: userIds,
            }
          });

          if (pushError) {
            console.error(`Failed to send reminder for session ${session.id}:`, pushError);
            results.roleplayReminders.failed++;
          } else {
            console.log(`Sent reminder for session ${session.id} to ${userIds.length} users`);
            results.roleplayReminders.sent++;
          }
        }
      }
    } else {
      console.log('No Role Play sessions scheduled for tomorrow');
    }

    // === 2. MONTHLY THEME NOTIFICATION (1st of month) ===
    if (now.getDate() === 1) {
      console.log('First day of month - checking for new theme...');

      const currentMonth = now.getMonth() + 1;
      const currentYear = now.getFullYear();

      const { data: theme, error: themeError } = await supabase
        .from('egoless_themes')
        .select('id, month_number, year, title, is_active')
        .eq('month_number', currentMonth)
        .eq('year', currentYear)
        .eq('is_active', true)
        .single();

      if (themeError && themeError.code !== 'PGRST116') {
        console.error('Error fetching theme:', themeError);
      } else if (theme) {
        console.log(`Found active theme: ${theme.title}`);

        // Get all push subscriptions
        const { data: subscriptions } = await supabase
          .from('push_subscriptions')
          .select('user_id')
          .not('user_id', 'is', null);

        if (subscriptions && subscriptions.length > 0) {
          const userIds = [...new Set(subscriptions.map(s => s.user_id).filter(Boolean))];

          const monthNames = [
            'Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
            'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'
          ];

          const { error: pushError } = await supabase.functions.invoke('send-push-notification', {
            body: {
              event_type: 'new_theme',
              title: '📚 Tema del Mese',
              body: `È online il tema di ${monthNames[currentMonth - 1]}: ${theme.title}`,
              url: '/egoless',
              user_ids: userIds,
            }
          });

          if (pushError) {
            console.error('Failed to send theme notification:', pushError);
            results.themeNotifications.failed++;
          } else {
            console.log(`Sent theme notification to ${userIds.length} users`);
            results.themeNotifications.sent++;
          }
        }
      } else {
        console.log('No active theme found for this month');
      }
    }

    return new Response(JSON.stringify({
      success: true,
      timestamp: now.toISOString(),
      results,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Error in send-scheduled-reminders:', error);
    return new Response(JSON.stringify({ 
      success: false, 
      error: errorMessage 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
