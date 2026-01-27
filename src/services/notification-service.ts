import { supabase } from '@/integrations/supabase/client';

// Email/SMS notification service
export class NotificationService {

  // Send booking confirmation email
  static async sendBookingConfirmationEmail(reservationData: any, userEmail: string, restaurantName: string) {
    try {
      // In production, this would integrate with an email service like SendGrid, Mailgun, etc.
      // For now, we'll log the email that would be sent

      const emailData = {
        to: userEmail,
        subject: `Reservation Confirmed - ${restaurantName}`,
        template: 'booking-confirmation',
        data: {
          restaurantName,
          reservationDate: new Date(reservationData.reservation_date).toLocaleDateString(),
          reservationTime: new Date(reservationData.reservation_time).toLocaleTimeString(),
          partySize: reservationData.guest_count,
          reservationId: reservationData.id,
          specialRequests: reservationData.special_requests || 'None'
        }
      };

      console.log('📧 Would send email:', emailData);

      // Store email notification in database
      await (supabase.from('email_notifications') as any).insert({
        customer_id: reservationData.customer_id,
        type: 'booking_confirmation',
        recipient_email: reservationData.email || 'guest@example.com',
        subject: 'Booking Confirmation',
        email_data: emailData,
        status: 'pending',
        created_at: new Date().toISOString()
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to send booking confirmation email:', error);
      return { success: false, error };
    }
  }

  // Send booking confirmation SMS
  static async sendBookingConfirmationSMS(reservationData: any, userPhone: string, restaurantName: string) {
    try {
      // In production, this would integrate with an SMS service like Twilio, AWS SNS, etc.
      const smsData = {
        to: userPhone,
        message: `✅ Reservation confirmed at ${restaurantName}!\n📅 ${new Date(reservationData.reservation_date).toLocaleDateString()}\n🕐 ${new Date(reservationData.reservation_time).toLocaleTimeString()}\n👥 ${reservationData.guest_count} people\nID: ${reservationData.id.slice(0, 8)}`
      };

      console.log('📱 Would send SMS:', smsData);

      // Store SMS notification in database
      await supabase.from('sms_notifications').insert({
        customer_id: reservationData.customer_id,
        type: 'booking_confirmation',
        phone_number: userPhone,
        message: smsData.message,
        status: 'pending',
        created_at: new Date().toISOString()
      });

      return { success: true };
    } catch (error) {
      console.error('Failed to send booking confirmation SMS:', error);
      return { success: false, error };
    }
  }

  // Send push notification via service worker
  static async sendPushNotification(userId: string, title: string, body: string, data?: any) {
    try {
      // Get user's push subscriptions
      const { data: subscriptions, error } = await supabase
        .from('push_subscriptions')
        .select('subscription')
        .eq('customer_id', userId);

      if (error || !subscriptions?.length) {
        console.log('No push subscriptions found for user:', userId);
        return { success: false, reason: 'no_subscriptions' };
      }

      // In production, this would send to a push service like Firebase Cloud Messaging
      // For now, we'll use the browser Notification API if available
      if ('Notification' in window && Notification.permission === 'granted') {
        const notification = new Notification(title, {
          body,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          data
        });

        // Auto-close after 5 seconds
        setTimeout(() => notification.close(), 5000);

        return { success: true };
      }

      return { success: false, reason: 'permission_denied' };
    } catch (error) {
      console.error('Failed to send push notification:', error);
      return { success: false, error };
    }
  }

  // Send admin notification for new booking
  static async notifyAdminsOfNewBooking(reservationData: any, restaurantName: string) {
    try {
      // Get all admin users
      const { data: adminUsers, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, email')
        .or('role.eq.system_admin,role.eq.superadmin,role.eq.restaurant_owner');

      if (error || !adminUsers?.length) {
        console.log('No admin users found');
        return;
      }

      // Send notifications to all admins
      const notifications = adminUsers.map(admin => ({
        customer_id: admin.id,
        type: 'new_booking',
        title: 'New Reservation Received',
        message: `New booking at ${restaurantName} for ${new Date(reservationData.reservation_date).toLocaleDateString()} at ${new Date(reservationData.reservation_time).toLocaleTimeString()}. Party of ${reservationData.guest_count}.`,
        data: reservationData,
        read: false,
        created_at: new Date().toISOString()
      }));

      await supabase.from('notifications').insert(notifications);

      // Send push notifications to admins
      for (const admin of adminUsers) {
        await this.sendPushNotification(
          admin.id,
          'New Reservation Received',
          `Booking at ${restaurantName} - Party of ${reservationData.guest_count}`,
          reservationData
        );
      }

      return { success: true, notifiedAdmins: adminUsers.length };
    } catch (error) {
      console.error('Failed to notify admins:', error);
      return { success: false, error };
    }
  }

  // Send reminder notifications (for upcoming reservations)
  static async sendReservationReminders() {
    try {
      // Get reservations happening in the next 2 hours
      const now = new Date();
      const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);

      const { data: upcomingReservations, error } = await supabase
        .from('reservations')
        .select(`
          *,
          restaurant:restaurants!fk_reservations_restaurant (name),
          user:profiles!fk_reservations_customer_profile (email, phone_number)
        `)
        .eq('status', 'confirmed')
        .gte('reservation_date', now.toISOString().split('T')[0])
        .lte('reservation_time', twoHoursFromNow.toISOString())
        .gt('reservation_time', now.toISOString());

      if (error || !upcomingReservations?.length) {
        return { success: true, remindersSent: 0 };
      }

      let remindersSent = 0;

      for (const reservation of upcomingReservations) {
        // Check if reminder already sent (you'd typically have a reminder_sent flag)
        const reminderKey = `reminder_${reservation.id}`;
        const reminderSent = localStorage.getItem(reminderKey);

        if (!reminderSent) {
          // Send reminder notification
          await supabase.from('notifications').insert({
            customer_id: reservation.customer_id,
            type: 'reservation_reminder',
            title: 'Reservation Reminder',
            message: `Your reservation at ${reservation.restaurant?.name} is in 2 hours. Don't forget to arrive on time!`,
            data: reservation,
            read: false
          });

          // Send push notification
          await this.sendPushNotification(
            reservation.customer_id,
            'Reservation Reminder',
            `Your booking at ${reservation.restaurant?.name} is coming up in 2 hours`,
            reservation
          );

          // Mark reminder as sent
          localStorage.setItem(reminderKey, 'sent');
          remindersSent++;
        }
      }

      return { success: true, remindersSent };
    } catch (error) {
      console.error('Failed to send reservation reminders:', error);
      return { success: false, error };
    }
  }

  // Comprehensive notification dispatch for new bookings
  static async sendBookingNotifications(reservationData: any, restaurantName: string) {
    try {
      // Get user profile for contact info
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('email, phone_number')
        .eq('id', reservationData.customer_id)
        .single();

      const results = await Promise.allSettled([
        // Send email confirmation
        userProfile?.email ? this.sendBookingConfirmationEmail(reservationData, userProfile.email, restaurantName) : Promise.resolve({ success: false, reason: 'no_email' }),

        // Send SMS confirmation
        userProfile?.phone_number ? this.sendBookingConfirmationSMS(reservationData, userProfile.phone_number, restaurantName) : Promise.resolve({ success: false, reason: 'no_phone' }),

        // Send push notification
        this.sendPushNotification(reservationData.customer_id, 'Reservation Confirmed!', `Your booking at ${restaurantName} has been confirmed.`, reservationData),

        // Notify admins
        this.notifyAdminsOfNewBooking(reservationData, restaurantName)
      ]);

      const summary = {
        emailSent: results[0].status === 'fulfilled' && results[0].value.success,
        smsSent: results[1].status === 'fulfilled' && results[1].value.success,
        pushSent: results[2].status === 'fulfilled' && results[2].value.success,
        adminsNotified: results[3].status === 'fulfilled' ? results[3].value.notifiedAdmins || 0 : 0
      };

      console.log('📤 Booking notifications summary:', summary);

      return { success: true, summary };
    } catch (error) {
      console.error('Failed to send booking notifications:', error);
      return { success: false, error };
    }
  }
}
