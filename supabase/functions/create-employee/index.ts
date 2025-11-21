import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

    if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
      console.error("Missing Supabase configuration:", {
        hasUrl: !!supabaseUrl,
        hasKey: !!supabaseServiceKey,
        hasAnonKey: !!supabaseAnonKey,
      });
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
          status: 500,
        }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabaseClient = createClient(
      supabaseUrl,
      supabaseAnonKey,
      {
        global: {
          headers: { Authorization: authHeader },
        },
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    // Check if user is admin using secure RPC function
    const { data: isAdmin, error: adminCheckError } = await supabaseClient
      .rpc("has_role", {
        _user_id: user.id,
        _role: "admin"
      });

    if (adminCheckError || !isAdmin) {
      throw new Error("Only admins can create employees");
    }

    const { email, password, full_name, phone, address, role, salary_type, salary_value, commission_enabled, commission_percentage } = await req.json();

    if (!email || !password) {
      throw new Error("Email and password are required");
    }

    // Get organization_id from current user's profile using admin client to bypass RLS
    const { data: orgData, error: orgError } = await supabaseAdmin
      .from("profiles")
      .select("organization_id")
      .eq("id", user.id)
      .maybeSingle();

    if (orgError) {
      console.error("Failed to fetch organization:", orgError);
      throw new Error("Failed to fetch user organization");
    }

    if (!orgData?.organization_id) {
      throw new Error("Organization not found for current user");
    }

    // Create the new user with organization context in metadata
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        phone,
        organization_id: orgData.organization_id,
        is_employee: true,
        created_by: user.id,
      },
    });

    if (createError || !newUser.user) {
      throw createError || new Error("Failed to create user");
    }

    // Upsert profile for the new employee (ensure it exists even if trigger didn't run)
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: newUser.user.id,
        organization_id: orgData.organization_id,
        full_name,
        phone,
        address,
        salary_type,
        salary_value,
        commission_enabled: commission_enabled || false,
        commission_percentage,
      }, { onConflict: 'id' });

    if (profileError) {
      console.error("Profile upsert error:", profileError);
      // Rollback - delete the user if profile creation failed
      await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
      throw new Error(`Failed to create employee profile: ${profileError.message}`);
    }

    // Insert user_roles entry - trigger already created default, so delete and recreate with correct role
    // First delete the default 'technician' role created by trigger
    await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", newUser.user.id);
    
    // Then insert the correct role
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({
        user_id: newUser.user.id,
        role: role || "technician",
      });

    if (roleError) {
      console.error("Role upsert error:", roleError);
      // Rollback - delete the user if role assignment failed
      await supabaseAdmin.auth.admin.deleteUser(newUser.user.id);
      throw new Error(`Failed to assign user role: ${roleError.message}`);
    }

    return new Response(
      JSON.stringify({ success: true, user: newUser.user }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 200,
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 400,
      }
    );
  }
});
