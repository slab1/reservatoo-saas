
import { Button } from "@/components/ui/button";
import { Calendar as CalendarIcon, Download } from "lucide-react";
import { formatISO } from "date-fns";

interface CalendarIntegrationProps {
  restaurantName: string;
  location: string;
  date: string;
  time: string;
  partySize: number;
  reservationId: string;
}

export function CalendarIntegration({
  restaurantName,
  location,
  date,
  time,
  partySize,
  reservationId,
}: CalendarIntegrationProps) {
  const generateGoogleCalendarUrl = () => {
    // Parse the date and time
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);
    
    // Create Date objects for start and end (assuming 1.5 hour duration)
    const startDate = new Date(year, month - 1, day, hour, minute);
    const endDate = new Date(year, month - 1, day, hour + 1, minute + 30);
    
    // Format dates for Google Calendar
    const startISO = formatISO(startDate).replace(/[-:]/g, '').replace(/\.\d+/g, '').replace('T', '');
    const endISO = formatISO(endDate).replace(/[-:]/g, '').replace(/\.\d+/g, '').replace('T', '');
    
    // Build the event details
    const details = `Reservation at ${restaurantName}\nParty size: ${partySize} people\nReservation ID: ${reservationId}`;
    
    // Build the URL
    return `https://www.google.com/calendar/render?action=TEMPLATE&text=Reservation at ${encodeURIComponent(restaurantName)}&dates=${startISO}/${endISO}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(location)}&sf=true&output=xml`;
  };
  
  const generateIcsFile = () => {
    // Parse the date and time
    const [year, month, day] = date.split('-').map(Number);
    const [hour, minute] = time.split(':').map(Number);
    
    // Create Date objects for start and end (assuming 1.5 hour duration)
    const startDate = new Date(year, month - 1, day, hour, minute);
    const endDate = new Date(year, month - 1, day, hour + 1, minute + 30);
    
    // Format dates for ICS
    const formatDateForIcs = (date: Date) => {
      return date.toISOString().replace(/[-:]/g, '').replace(/\.\d+/g, '');
    };
    
    const startICS = formatDateForIcs(startDate);
    const endICS = formatDateForIcs(endDate);
    
    // Build the ICS content
    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Restaurant Booking System//Restaurant Reservation//EN',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:${reservationId}@restaurantbooking.com`,
      `DTSTAMP:${formatDateForIcs(new Date())}`,
      `DTSTART:${startICS}`,
      `DTEND:${endICS}`,
      `SUMMARY:Reservation at ${restaurantName}`,
      `DESCRIPTION:Party size: ${partySize} people\\nReservation ID: ${reservationId}`,
      `LOCATION:${location}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    
    // Create a Blob with the ICS content
    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    
    // Create a URL for the Blob
    const url = URL.createObjectURL(blob);
    
    // Create a temporary link element
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${restaurantName}-reservation.ics`);
    
    // Append the link to the document, click it, and remove it
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Release the URL object
    URL.revokeObjectURL(url);
  };
  
  return (
    <div className="flex flex-col sm:flex-row gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.open(generateGoogleCalendarUrl(), '_blank')}
        className="flex items-center"
      >
        <CalendarIcon className="h-4 w-4 mr-2" />
        Add to Google Calendar
      </Button>
      
      <Button
        variant="outline"
        size="sm"
        onClick={generateIcsFile}
        className="flex items-center"
      >
        <Download className="h-4 w-4 mr-2" />
        Download for Apple Calendar
      </Button>
    </div>
  );
}
