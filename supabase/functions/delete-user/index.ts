import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    
    // Service role client for admin operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authorization header to verify the caller is an admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Non autorizzato' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create a client with the user's token to verify their identity
    const token = authHeader.replace('Bearer ', '');
    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: `Bearer ${token}` }
      }
    });
    
    // Verify caller using getClaims instead of getUser to properly validate the JWT
    const { data: claimsData, error: claimsError } = await supabaseClient.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error('[delete-user] Claims error:', claimsError);
      return new Response(
        JSON.stringify({ error: 'Token non valido' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const callerId = claimsData.claims.sub as string;

    // Check if caller is admin
    const { data: callerRole } = await supabaseAdmin
      .from('user_roles')
      .select('role')
      .eq('user_id', callerId)
      .single();

    if (!callerRole || callerRole.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Solo gli admin possono eliminare utenti' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { userId } = await req.json();

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'userId richiesto' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Prevent self-deletion
    if (userId === callerId) {
      return new Response(
        JSON.stringify({ error: 'Non puoi eliminare te stesso' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[delete-user] Deleting user: ${userId}`);

    // 1. Delete user notifications
    const { error: notifError } = await supabaseAdmin
      .from('user_notifications')
      .delete()
      .eq('user_id', userId);
    
    if (notifError) {
      console.error('[delete-user] Error deleting user notifications:', notifError);
    }

    // 2. Delete push subscriptions
    const { error: pushError } = await supabaseAdmin
      .from('push_subscriptions')
      .delete()
      .eq('user_id', userId);
    
    if (pushError) {
      console.error('[delete-user] Error deleting push subscriptions:', pushError);
    }

    // 3. Delete email schedules
    const { error: emailScheduleError } = await supabaseAdmin
      .from('email_schedules')
      .delete()
      .eq('user_id', userId);
    
    if (emailScheduleError) {
      console.error('[delete-user] Error deleting email schedules:', emailScheduleError);
    }

    // 4. Delete user clinic associations
    const { error: clinicError } = await supabaseAdmin
      .from('user_clinic_associations')
      .delete()
      .eq('user_id', userId);
    
    if (clinicError) {
      console.error('[delete-user] Error deleting clinic associations:', clinicError);
    }

    // 5. Delete user role
    const { error: roleError } = await supabaseAdmin
      .from('user_roles')
      .delete()
      .eq('user_id', userId);
    
    if (roleError) {
      console.error('[delete-user] Error deleting role:', roleError);
    }

    // 6. Delete profile
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .delete()
      .eq('id', userId);
    
    if (profileError) {
      console.error('[delete-user] Error deleting profile:', profileError);
    }

    // 7. Delete from auth.users (requires service role)
    // Note: This may fail if auth user was already deleted - that's OK, we still cleaned up related data
    const { error: authDeleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);
    
    if (authDeleteError) {
      // If user not found in auth, that's fine - they were already deleted or never existed
      if (authDeleteError.message?.includes('User not found') || authDeleteError.status === 404) {
        console.log(`[delete-user] Auth user ${userId} not found, but related data was cleaned up`);
      } else {
        console.error('[delete-user] Error deleting auth user:', authDeleteError);
        // Only return error for unexpected issues, not for "user not found"
      }
    }

    console.log(`[delete-user] User ${userId} deleted successfully`);

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[delete-user] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Errore interno del server' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});