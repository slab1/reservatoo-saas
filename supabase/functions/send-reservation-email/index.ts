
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

const formatTime = (timeString: string): string => {
  try {
    // Parse the time string (HH:MM:SS format)
    const [hours, minutes] = timeString.split(':').map(Number);
    
    // Create a new date object and set the hours and minutes
    const date = new Date();
    date.setHours(hours);
    date.setMinutes(minutes);
    
    // Format the time with AM/PM
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    console.error("Error formatting time:", error);
    return timeString; // Return the original time string if there's an error
  }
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
    
    // Get the user's email and preferences
    const [userResponse, preferencesResponse] = await Promise.all([
      supabaseClient.auth.admin.getUserById(reservation.user_id),
      supabaseClient
        .from("notification_preferences")
        .select("*")
        .eq("user_id", reservation.user_id)
        .single()
    ]);
    
    const { data: user, error: userError } = userResponse;
    const { data: preferences, error: preferencesError } = preferencesResponse;
    
    if (userError) throw userError;

    // Check if user has disabled email notifications or specifically booking confirmations
    if (preferences) {
      if (!preferences.email_enabled) {
        console.log(`Email notifications disabled for user ${reservation.user_id}. Skipping email.`);
        return new Response(
          JSON.stringify({ success: true, message: "Email notifications disabled by user" }),
          { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 200 }
        );
      }
      if (!preferences.booking_confirmations) {
        console.log(`Booking confirmations disabled for user ${reservation.user_id}. Skipping email.`);
        return new Response(
          JSON.stringify({ success: true, message: "Booking confirmations disabled by user" }),
          { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 200 }
        );
      }
    }
    
    // Format the date and time for display
    const reservationDate = new Date(reservation.reservation_date);
    const formattedDate = reservationDate.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    
    const formattedTime = formatTime(reservation.reservation_time);
    
    // Build the email content
    const restaurantName = reservation.location.restaurant.name;
    const confirmationCode = reservation.id.substring(0, 8).toUpperCase();
    const restaurantAddress = `${reservation.location.address}, ${reservation.location.city}, ${reservation.location.state} ${reservation.location.zip}`;
    const restaurantPhone = reservation.location.phone;
    
    const emailContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reservation Confirmation</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            line-height: 1.6; 
            color: #333; 
            max-width: 600px; 
            margin: 0 auto;
          }
          .header { 
            background-color: #4F46E5; 
            padding: 20px; 
            text-align: center; 
            color: white; 
            border-radius: 5px 5px 0 0; 
          }
          .content { 
            padding: 20px; 
            border: 1px solid #ddd; 
            border-top: none; 
            border-radius: 0 0 5px 5px; 
          }
          .reservation-details { 
            background-color: #f9f9f9; 
            padding: 15px; 
            border-radius: 5px; 
            margin: 20px 0; 
          }
          .confirmation-code { 
            font-family: monospace; 
            background: #eee; 
            padding: 5px 10px; 
            border-radius: 3px; 
          }
          .map-button {
            background-color: #4F46E5;
            color: white;
            padding: 10px 15px;
            text-decoration: none;
            border-radius: 5px;
            display: inline-block;
            margin-top: 10px;
          }
          .footer { 
            margin-top: 20px; 
            font-size: 12px; 
            color: #666; 
            border-top: 1px solid #eee; 
            padding-top: 10px; 
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>Your Reservation is Confirmed!</h1>
        </div>
        
        <div class="content">
          <p>Dear ${user.user.email},</p>
          
          <p>Your reservation at <strong>${restaurantName}</strong> has been confirmed. We're looking forward to serving you!</p>
          
          <div class="reservation-details">
            <h3 style="margin-top: 0;">${restaurantName}</h3>
            <p><strong>Date:</strong> ${formattedDate}</p>
            <p><strong>Time:</strong> ${formattedTime}</p>
            <p><strong>Party Size:</strong> ${reservation.guest_count} guests</p>
            <p><strong>Confirmation Code:</strong> <span class="confirmation-code">${confirmationCode}</span></p>
            <p><strong>Address:</strong> ${restaurantAddress}</p>
            <p><strong>Phone:</strong> ${restaurantPhone}</p>
            
            <a href="https://maps.google.com/?q=${encodeURIComponent(restaurantAddress)}" class="map-button" target="_blank">View on Map</a>
          </div>
          
          ${reservation.special_requests ? `
          <div>
            <h3>Special Requests:</h3>
            <p>${reservation.special_requests}</p>
          </div>
          ` : ''}
          
          <h3>Need to modify your reservation?</h3>
          <p>You can manage your reservation by logging into your account. For urgent matters, please contact the restaurant directly.</p>
          
          <div class="footer">
            <p>Thank you for choosing ${restaurantName}!</p>
            <p>This is an automated message, please do not reply to this email.</p>
          </div>
        </div>
      </body>
      </html>
    `;
    
    // Send the email
    const userEmail = user.user.email || '';
    if (!userEmail) {
      throw new Error('User email not found');
    }
    
    await sendEmail(
      userEmail,
      `Reservation Confirmation - ${restaurantName}`,
      emailContent
    );
    
    // Send notification to the restaurant as well
    if (reservation.location.email) {
      const restaurantEmailContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>New Reservation</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .box { border: 1px solid #ddd; border-radius: 5px; padding: 20px; margin-bottom: 20px; }
            .header { background-color: #4F46E5; color: white; padding: 10px; border-radius: 5px 5px 0 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>New Reservation Alert</h2>
            </div>
            <div class="box">
              <h3>A new reservation has been confirmed:</h3>
              <p><strong>Guest:</strong> ${user.user.email}</p>
              <p><strong>Date:</strong> ${formattedDate}</p>
              <p><strong>Time:</strong> ${formattedTime}</p>
              <p><strong>Party Size:</strong> ${reservation.guest_count} guests</p>
              <p><strong>Confirmation Code:</strong> ${confirmationCode}</p>
              ${reservation.special_requests ? `<p><strong>Special Requests:</strong> ${reservation.special_requests}</p>` : ''}
              <p>View all details in your restaurant dashboard.</p>
            </div>
          </div>
        </body>
        </html>
      `;
      
      await sendEmail(
        reservation.location.email,
        `New Reservation - ${formattedDate}, ${formattedTime}`,
        restaurantEmailContent
      );
    }
    
    return new Response(
      JSON.stringify({ success: true }),
      {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 200
      }
    );
  } catch (error) {
    console.error("Error sending reservation email:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        headers: { "Content-Type": "application/json", ...corsHeaders },
        status: 500
      }
    );
  }
});
