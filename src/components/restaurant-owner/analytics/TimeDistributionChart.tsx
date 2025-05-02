
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer 
} from 'recharts';
import { processDataByHour } from './utils';
import { CHART_CONFIG, COLORS } from './constants';

interface TimeDistributionChartProps {
  reservationsData: any[];
}

export function TimeDistributionChart({ reservationsData }: TimeDistributionChartProps) {
  const reservationsByHour = processDataByHour(reservationsData);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Reservations by Time of Day</CardTitle>
        <CardDescription>
          Distribution of reservations across hours
        </CardDescription>
      </CardHeader>
      <CardContent className="h-[300px]">
        {reservationsByHour.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={reservationsByHour}
              margin={CHART_CONFIG.margin}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="hour" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="count" name="Reservations" fill={COLORS[0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-muted-foreground">No time of day data available</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
