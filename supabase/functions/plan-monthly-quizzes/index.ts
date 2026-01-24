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

    const dayOfWeek = theme.quiz_day_of_week ?? 1; // Default Monday
    const durationDays = theme.quiz_duration_days ?? 3;

    // Get all quiz start dates for the month
    const quizDates = getWeeklyDates(year, month_number, dayOfWeek);
    
    console.log(`Planning ${quizDates.length} quizzes for ${month_number}/${year}`);

    // Delete any existing schedules for this theme/month/year
    await supabase
      .from('egoless_quiz_schedule')
      .delete()
      .eq('theme_id', theme_id)
      .eq('month_number', month_number)
      .eq('year', year);

    // Create schedule entries for each week
    const schedules = quizDates.map((startDate, index) => {
      // Set start time to 07:00 local
      startDate.setHours(7, 0, 0, 0);
      
      // Calculate end date
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + durationDays);
      endDate.setHours(23, 59, 59, 999);

      return {
        theme_id,
        month_number,
        year,
        week_number: index + 1,
        scheduled_start: startDate.toISOString(),
        scheduled_end: endDate.toISOString(),
        status: 'pending',
      };
    });

    const { data: createdSchedules, error: insertError } = await supabase
      .from('egoless_quiz_schedule')
      .insert(schedules)
      .select();

    if (insertError) {
      throw new Error(`Failed to create schedules: ${insertError.message}`);
    }

    // Update theme to enable auto-generation
    await supabase
      .from('egoless_monthly_themes')
      .update({ quiz_auto_generation: true })
      .eq('id', theme_id);

    console.log(`Successfully planned ${createdSchedules?.length} quizzes`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Pianificati ${createdSchedules?.length} quiz per il mese`,
        schedules: createdSchedules 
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
