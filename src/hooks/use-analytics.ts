
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface AnalyticsMetrics {
  totalRevenue: number;
  totalReservations: number;
  totalCustomers: number;
  avgRating: number;
  revenueGrowth: number;
  reservationGrowth: number;
  customerGrowth: number;
}

interface ChartData {
  date: string;
  revenue: number;
  reservations: number;
  customers: number;
}

export const useAnalytics = (dateRange: string = '30d') => {
  const [metrics, setMetrics] = useState<AnalyticsMetrics | null>(null);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      setError(null);

      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      const days = parseInt(dateRange.replace('d', ''));
      startDate.setDate(endDate.getDate() - days);

      // Fetch reservations data
      const { data: reservations, error: reservationsError } = await supabase
        .from('reservations')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (reservationsError) throw reservationsError;

      // Fetch customer data (profiles)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString());

      if (profilesError) throw profilesError;

      // Fetch reviews for rating (using correct table name)
      const { data: reviews, error: reviewsError } = await supabase
        .from('reviews')
        .select('rating');

      if (reviewsError) throw reviewsError;

      // Calculate metrics
      const totalReservations = reservations?.length || 0;
      const totalCustomers = profiles?.length || 0;
      
      // Mock revenue calculation (in real app, would come from payments/bookings)
      const totalRevenue = totalReservations * 75; // Average booking value
      
      const reviewsData = (reviews || []) as { rating: number }[];
      const avgRating = reviewsData.length > 0 
        ? reviewsData.reduce((sum, review) => sum + review.rating, 0) / reviewsData.length 
        : 0;

      // Mock growth calculations (would compare with previous period)
      const revenueGrowth = 15.2;
      const reservationGrowth = 8.7;
      const customerGrowth = 12.3;

      setMetrics({
        totalRevenue,
        totalReservations,
        totalCustomers,
        avgRating,
        revenueGrowth,
        reservationGrowth,
        customerGrowth
      });

      // Generate chart data
      const chartDataPoints: ChartData[] = [];
      for (let i = days - 1; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        
        // Mock data generation (in real app, would aggregate by date)
        const dayReservations = Math.floor(Math.random() * 20) + 5;
        const dayRevenue = dayReservations * (Math.random() * 50 + 50);
        const dayCustomers = Math.floor(Math.random() * 10) + 2;

        chartDataPoints.push({
          date: date.toISOString().split('T')[0],
          revenue: dayRevenue,
          reservations: dayReservations,
          customers: dayCustomers
        });
      }

      setChartData(chartDataPoints);

    } catch (err) {
      console.error('Error fetching analytics:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  };

  const refreshAnalytics = () => {
    fetchAnalytics();
  };

  return {
    metrics,
    chartData,
    loading,
    error,
    refreshAnalytics
  };
};
