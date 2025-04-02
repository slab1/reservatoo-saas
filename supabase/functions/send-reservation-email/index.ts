
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Replace with your emailer of choice
const sendEmail = async (to: string, subject: string, htmlContent: string) => {
  // This is a placeholder - in a real implementation, you'd use a service like Resend, SendGrid, etc.
  console.log(`EMAIL SENT TO: ${to}`);
  console.log(`SUBJECT: ${subject}`);
  console.log(`CONTENT: ${htmlContent}`);
  
  // Return success for now - in a real implementation, this would return the response from your email provider
  return { success: true };
};

serve(async (req) => {
  // Handle CORS
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    // Get the reservation data from the request
    const { reservationId } = await req.json();
    
    if (!reservationId) {
      throw new Error("Missing reservation ID");
    }
    
    // Fetch the reservation details
    const { data: reservation, error: reservationError } = await supabaseClient
      .from("reservations")
      .select(`
        *,
        user_id,
        location:restaurant_location_id (
          *,
          restaurant:restaurant_id (*)
        ),
        table:table_id (*)
      `)
      .eq("id", reservationId)
      .single();
    
    if (reservationError) throw reservationError;
    
    // Get the user's email
    const { data: user, error: userError } = await supabaseClient.auth.admin.getUserById(
      reservation.user_id
    );
    
    if (userError) throw userError;
    
    // Format the date and time for display
    const reservationDate = new Date(reservation.reservation_date);
    const formattedDate = reservationDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    // Build the email content
    const restaurantName = reservation.location.restaurant.name;
    const confirmationCode = reservation.id.substring(0, 8).toUpperCase();
    
    const emailContent = `
      <h1>Reservation Confirmation</h1>
      <p>Hello ${user.user.email},</p>
      <p>Your reservation at ${restaurantName} has been confirmed!</p>
      <div style="margin: 20px 0; padding: 20px; border: 1px solid #ddd; border-radius: 5px;">
        <h2>${restaurantName}</h2>
        <p><strong>Date:</strong> ${formattedDate}</p>
        <p><strong>Time:</strong> ${reservation.reservation_time}</p>
        <p><strong>Party Size:</strong> ${reservation.party_size} guests</p>
        <p><strong>Confirmation Code:</strong> ${confirmationCode}</p>
      </div>
      <p>If you need to make changes to your reservation, please visit your account page.</p>
      <p>Thank you for choosing ${restaurantName}!</p>
    `;
    
    // Send the email
    await sendEmail(
      user.user.email,
      `Reservation Confirmation - ${restaurantName}`,
      emailContent
    );
    
    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 200
      }
    );
  } catch (error) {
    console.error("Error sending reservation email:", error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 500
      }
    );
  }
});
