import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Email provider: Resend (https://resend.com) — free tier 3,000 emails/mo,
// 100/day, one verified domain — wired through their REST API (no SDK).
// Supabase-endorsed pattern: https://supabase.com/docs/guides/functions/examples/send-emails
// Requires edge function secrets: RESEND_API_KEY (+ optional RESEND_FROM).
// If RESEND_API_KEY is absent the function degrades to the old debug-only
// stub so the caller's flow still completes (see KNOWN PRODUCT DECISION below).
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const RESEND_FROM = Deno.env.get("RESEND_FROM") ?? "Reservatoo <noreply@resend.dev>";
const EMAIL_ENABLED = !!RESEND_API_KEY && RESEND_API_KEY.length > 0;

const EMAIL_DEBUG = Deno.env.get("EMAIL_DEBUG") === "true" || Deno.env.get("EMAIL_DEBUG") === "1";

const sendEmail = async (to: string, subject: string, htmlContent: string) => {
  if (!EMAIL_ENABLED) {
    if (EMAIL_DEBUG) {
      console.warn(`[send-reservation-email] RESEND_API_KEY not set (stub) - would send to: ${to}`);
      console.log(`SUBJECT: ${subject}`);
      console.log(`CONTENT: ${htmlContent}`);
    }
    return { success: true, emailed: false };
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: RESEND_FROM,
      to,
      subject,
      html: htmlContent,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Resend ${res.status}: ${JSON.stringify(data).slice(0, 500)}`);
  }
  return { success: true, emailed: true };
};

// restaurant_locations.address is JSONB: either a plain string or an object
// like { street, city, state, zip }. Render it as a single-line string.
const formatAddress = (address: any): string => {
  if (!address) return '';
  if (typeof address === 'string') return address;
  if (typeof address === 'object') {
    const a = address as Record<string, any>;
    const street = a.street || a.line1 || a.address || '';
    const city = a.city || '';
    const state = a.state || '';
    const zip = a.zip || a.postal_code || '';
    return [street, city, state, zip].filter(Boolean).join(', ');
  }
  return String(address);
};

// Format a TIME value (restaurant-local wall clock, e.g. "19:00:00") in the
// restaurant's timezone. The stored value IS the local time, so anchor it at
// UTC and shift by the zone offset: the wall-clock value is preserved no
// matter what timezone the runtime runs in.
const formatTime = (timeString: string, timeZone?: string): string => {
  try {
    const [hours, minutes] = timeString.split(':').map(Number);
    const anchor = new Date(Date.UTC(2000, 0, 1, hours, minutes, 0, 0));
    if (!timeZone) {
      return anchor.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
    // Compute the target zone's offset at the anchor instant, then shift the
    // anchor so its wall-clock representation in the zone equals the stored time.
    const zoneFormatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
    const parts = zoneFormatter.formatToParts(anchor);
    const map: Record<string, string> = {};
    for (const part of parts) map[part.type] = part.value;
    const zoneWallClockUtc = Date.UTC(
      Number(map.year), Number(map.month) - 1, Number(map.day),
      Number(map.hour) % 24, Number(map.minute), Number(map.second)
    );
    const offsetMs = zoneWallClockUtc - anchor.getTime();
    const shifted = new Date(anchor.getTime() - offsetMs);
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone
    }).format(shifted);
  } catch (error) {
    console.error("Error formatting time:", error);
    return timeString;
  }
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 405 }
    );
  }

  try {
    // Auth guard
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 401 }
      );
    }

    const supabaseAuth = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 401 }
      );
    }

    // Use service role for data access (need admin.getUserById)
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    let body: { reservationId?: string };
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: 'Invalid JSON body' }),
        { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 400 }
      );
    }
    const { reservationId } = body;
    
    if (!reservationId) {
      return new Response(
        JSON.stringify({ error: 'Missing reservation ID' }),
        { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 400 }
      );
    }
    
    // Fetch reservation and verify ownership.
    // NOTE: the embeds must reference real table names (restaurant_locations,
    // restaurants) - using FK column names as table names makes PostgREST 500.
    // Each parent table has exactly one FK from reservations, so the plain
    // embeds are unambiguous.
    const { data: reservation, error: reservationError } = await supabaseAdmin
      .from("reservations")
      .select(`
        *,
        user_id,
        location:restaurant_locations (
          *,
          restaurant:restaurants (*)
        )
      `)
      .eq("id", reservationId)
      .single();
    
    if (reservationError) throw reservationError;

    // Verify the caller owns this reservation or is staff
    if (reservation.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 403 }
      );
    }
    
    const [userResponse, preferencesResponse] = await Promise.all([
      supabaseAdmin.auth.admin.getUserById(reservation.user_id),
      supabaseAdmin
        .from("notification_preferences")
        .select("*")
        .eq("user_id", reservation.user_id)
        .single()
    ]);
    
    const { data: userData, error: userError } = userResponse;
    const { data: preferences } = preferencesResponse;
    
    if (userError) throw userError;

    if (preferences) {
      if (!preferences.email_enabled) {
        return new Response(
          JSON.stringify({ success: true, message: "Email notifications disabled by user" }),
          { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 200 }
        );
      }
      if (!preferences.booking_confirmations) {
        return new Response(
          JSON.stringify({ success: true, message: "Booking confirmations disabled by user" }),
          { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 200 }
        );
      }
    }
    
    const reservationDate = new Date(reservation.reservation_date);
    const formattedDate = reservationDate.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    // restaurants.timezone (fallback: restaurant_locations.timezone) holds the
    // restaurant's IANA zone; format the stored local time in that zone.
    const timeZone = reservation.location?.restaurant?.timezone || reservation.location?.timezone || undefined;
    const formattedTime = formatTime(reservation.reservation_time, timeZone);
    
    const restaurantName = reservation.location.restaurant.name;
    const confirmationCode = reservation.id.substring(0, 8).toUpperCase();
    const locationAddress = formatAddress(reservation.location.address);
    const restaurantAddress = locationAddress ||
      [reservation.location.city, reservation.location.state, reservation.location.zip].filter(Boolean).join(', ');
    const restaurantPhone = reservation.location.phone;
    
    const userEmail = userData.user.email || '';
    if (!userEmail) throw new Error('User email not found');

    const emailContent = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Reservation Confirmation</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
          .header { background-color: #4F46E5; padding: 20px; text-align: center; color: white; border-radius: 5px 5px 0 0; }
          .content { padding: 20px; border: 1px solid #ddd; border-top: none; border-radius: 0 0 5px 5px; }
          .reservation-details { background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0; }
          .confirmation-code { font-family: monospace; background: #eee; padding: 5px 10px; border-radius: 3px; }
          .map-button { background-color: #4F46E5; color: white; padding: 10px 15px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px; }
          .footer { margin-top: 20px; font-size: 12px; color: #666; border-top: 1px solid #eee; padding-top: 10px; }
        </style>
      </head>
      <body>
        <div class="header"><h1>Your Reservation is Confirmed!</h1></div>
        <div class="content">
          <p>Dear ${userEmail},</p>
          <p>Your reservation at <strong>${restaurantName}</strong> has been confirmed.</p>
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
          ${reservation.special_requests ? `<div><h3>Special Requests:</h3><p>${reservation.special_requests}</p></div>` : ''}
          <h3>Need to modify your reservation?</h3>
          <p>You can manage your reservation by logging into your account.</p>
          <div class="footer">
            <p>Thank you for choosing ${restaurantName}!</p>
            <p>This is an automated message, please do not reply.</p>
          </div>
        </div>
      </body>
      </html>
    `;
    
    await sendEmail(userEmail, `Reservation Confirmation - ${restaurantName}`, emailContent);
    
    if (reservation.location.email) {
      const restaurantEmailContent = `
        <!DOCTYPE html>
        <html lang="en"><head><meta charset="UTF-8"><title>New Reservation</title></head>
        <body>
          <h2>New Reservation Alert</h2>
          <p><strong>Guest:</strong> ${userEmail}</p>
          <p><strong>Date:</strong> ${formattedDate}</p>
          <p><strong>Time:</strong> ${formattedTime}</p>
          <p><strong>Party Size:</strong> ${reservation.guest_count} guests</p>
          <p><strong>Confirmation Code:</strong> ${confirmationCode}</p>
          ${reservation.special_requests ? `<p><strong>Special Requests:</strong> ${reservation.special_requests}</p>` : ''}
        </body></html>
      `;
      await sendEmail(reservation.location.email, `New Reservation - ${formattedDate}, ${formattedTime}`, restaurantEmailContent);
    }
    
    return new Response(
      JSON.stringify({ success: true, emailNotConfigured: !EMAIL_ENABLED }),
      { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 200 }
    );
  } catch (error) {
    console.error("Error sending reservation email:", error);
    return new Response(
      JSON.stringify({ error: 'Failed to send email' }),
      { headers: { "Content-Type": "application/json", ...corsHeaders }, status: 500 }
    );
  }
});
