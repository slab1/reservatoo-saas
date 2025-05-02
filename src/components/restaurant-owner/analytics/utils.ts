
import { COLORS } from './constants';

export const processReservationsByDate = (reservationsData: any[], timeRange: 'week' | 'month' | 'year') => {
  const now = new Date();
  const dateFormat: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
  
  // Create a map to count reservations by date
  const reservationsByDate = new Map();
  
  // Filter based on time range
  const filteredData = reservationsData.filter(reservation => {
    const reservationDate = new Date(reservation.reservation_date);
    
    if (timeRange === 'week') {
      const oneWeekAgo = new Date(now);
      oneWeekAgo.setDate(now.getDate() - 7);
      return reservationDate >= oneWeekAgo;
    } else if (timeRange === 'month') {
      const oneMonthAgo = new Date(now);
      oneMonthAgo.setMonth(now.getMonth() - 1);
      return reservationDate >= oneMonthAgo;
    } else if (timeRange === 'year') {
      const oneYearAgo = new Date(now);
      oneYearAgo.setFullYear(now.getFullYear() - 1);
      return reservationDate >= oneYearAgo;
    }
    
    return true;
  });
  
  // Group by date
  filteredData.forEach(reservation => {
    const date = new Date(reservation.reservation_date);
    const dateString = date.toLocaleDateString('en-US', dateFormat);
    
    if (reservationsByDate.has(dateString)) {
      reservationsByDate.set(dateString, reservationsByDate.get(dateString) + 1);
    } else {
      reservationsByDate.set(dateString, 1);
    }
  });
  
  // Convert map to array for Recharts
  return Array.from(reservationsByDate, ([date, count]) => ({ date, count }));
};

export const processDataByPartySize = (reservationsData: any[]) => {
  const partySizeCounts = new Map();
  
  reservationsData.forEach(reservation => {
    const partySize = reservation.party_size;
    
    if (partySizeCounts.has(partySize)) {
      partySizeCounts.set(partySize, partySizeCounts.get(partySize) + 1);
    } else {
      partySizeCounts.set(partySize, 1);
    }
  });
  
  return Array.from(partySizeCounts, ([size, count]) => ({ 
    name: `${size} people`, 
    value: count 
  }));
};

export const processDataByStatus = (reservationsData: any[]) => {
  const statusCounts = new Map();
  
  reservationsData.forEach(reservation => {
    const status = reservation.status;
    
    if (statusCounts.has(status)) {
      statusCounts.set(status, statusCounts.get(status) + 1);
    } else {
      statusCounts.set(status, 1);
    }
  });
  
  return Array.from(statusCounts, ([status, count]) => ({ 
    name: status.charAt(0).toUpperCase() + status.slice(1), 
    value: count 
  }));
};

export const processDataByHour = (reservationsData: any[]) => {
  const hourCounts = new Map();
  
  // Initialize all hours with 0
  for (let i = 0; i < 24; i++) {
    hourCounts.set(i, 0);
  }
  
  reservationsData.forEach(reservation => {
    const time = reservation.reservation_time;
    const hour = parseInt(time.split(':')[0], 10);
    
    hourCounts.set(hour, hourCounts.get(hour) + 1);
  });
  
  return Array.from(hourCounts, ([hour, count]) => ({ 
    hour: `${hour}:00`, 
    count 
  }));
};
