
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { BarChart, AreaChart } from "@/components/ui/chart";
import { restaurantPaymentApi } from "@/api/restaurant/payment";
import {
  ArrowUpDown,
  Calendar as CalendarIcon,
  Download,
  DollarSign,
  ReceiptText,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";

interface PaymentsTabProps {
  restaurantId?: string;
}

interface Transaction {
  id: string;
  amount: number;
  date: string;
  status: "completed" | "pending" | "failed";
  type: "reservation" | "deposit" | "refund";
  customer: string;
}

export function PaymentsTab({ restaurantId }: PaymentsTabProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [period, setPeriod] = useState("7d");

  // Fetch transaction data
  const { data: transactionData, isLoading } = useQuery({
    queryKey: ["restaurant-transactions", restaurantId, period],
    queryFn: async () => {
      if (!restaurantId) return { transactions: [], summary: defaultSummary };
      
      // This would call your API in a real implementation
      console.log(`Fetching transaction data for restaurant: ${restaurantId}, period: ${period}`);
      
      // For demo purposes, returning mock data
      return {
        transactions: mockTransactions,
        summary: {
          totalRevenue: 4385.75,
          reservationRevenue: 2850.00,
          averageTransaction: 146.19,
          transactionCount: 30,
          refunds: 175.00,
        }
      };
    },
    enabled: !!restaurantId,
  });

  const defaultSummary = {
    totalRevenue: 0,
    reservationRevenue: 0,
    averageTransaction: 0,
    transactionCount: 0,
    refunds: 0,
  };

  const summary = transactionData?.summary || defaultSummary;

  // Mock transaction data
  const mockTransactions: Transaction[] = [
    {
      id: "TX12345",
      amount: 125.00,
      date: "2025-04-05T19:30:00",
      status: "completed",
      type: "reservation",
      customer: "John Smith"
    },
    {
      id: "TX12346",
      amount: 95.50,
      date: "2025-04-05T18:15:00",
      status: "completed",
      type: "reservation",
      customer: "Maria Garcia"
    },
    {
      id: "TX12347",
      amount: 75.00,
      date: "2025-04-04T20:00:00",
      status: "completed",
      type: "deposit",
      customer: "Robert Johnson"
    },
    {
      id: "TX12348",
      amount: -50.00,
      date: "2025-04-03T14:25:00",
      status: "completed",
      type: "refund",
      customer: "Emily Wong"
    },
    {
      id: "TX12349",
      amount: 200.00,
      date: "2025-04-02T19:00:00",
      status: "completed",
      type: "reservation",
      customer: "David Miller"
    },
    {
      id: "TX12350",
      amount: 115.25,
      date: "2025-04-01T17:30:00",
      status: "pending",
      type: "reservation",
      customer: "Sarah Johnson"
    },
  ];

  // Mock data for charts
  const dailyRevenueData = [
    { name: "Mon", total: 580 },
    { name: "Tue", total: 420 },
    { name: "Wed", total: 650 },
    { name: "Thu", total: 700 },
    { name: "Fri", total: 980 },
    { name: "Sat", total: 1100 },
    { name: "Sun", total: 950 },
  ];

  const monthlyRevenueData = [
    { name: "Jan", total: 12000 },
    { name: "Feb", total: 14000 },
    { name: "Mar", total: 18500 },
    { name: "Apr", total: 17000 },
    { name: "May", total: 19800 },
    { name: "Jun", total: 22500 },
  ];

  // Helper functions
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', { 
      style: 'currency', 
      currency: 'USD' 
    }).format(amount);
  };
  
  const formatDate = (dateString: string) => {
    return format(new Date(dateString), 'MMM d, yyyy h:mm a');
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'completed': return 'text-green-600';
      case 'pending': return 'text-amber-600';
      case 'failed': return 'text-red-600';
      default: return '';
    }
  };

  const getTransactionTypeText = (type: string, amount: number) => {
    if (type === 'refund' || amount < 0) {
      return <span className="text-red-600">Refund</span>;
    }
    if (type === 'deposit') {
      return "Deposit";
    }
    return "Reservation Payment";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Management</CardTitle>
        <CardDescription>
          View and manage financial transactions for your restaurant
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!restaurantId ? (
          <div className="bg-muted p-6 rounded-lg text-center">
            <p>No restaurant selected</p>
          </div>
        ) : (
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="transactions">Transactions</TabsTrigger>
              <TabsTrigger value="reports">Reports</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {isLoading ? (
                        <Skeleton className="h-8 w-28" />
                      ) : (
                        formatCurrency(summary.totalRevenue)
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      +20.1% from last period
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Transactions</CardTitle>
                    <ReceiptText className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {isLoading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : (
                        summary.transactionCount
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(summary.averageTransaction)} average value
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Reservation Revenue</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {isLoading ? (
                        <Skeleton className="h-8 w-28" />
                      ) : (
                        formatCurrency(summary.reservationRevenue)
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {Math.round((summary.reservationRevenue / summary.totalRevenue) * 100)}% of total revenue
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Refunds</CardTitle>
                    <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {isLoading ? (
                        <Skeleton className="h-8 w-28" />
                      ) : (
                        formatCurrency(summary.refunds)
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {Math.round((summary.refunds / summary.totalRevenue) * 100)}% refund rate
                    </p>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Revenue Overview</CardTitle>
                </CardHeader>
                <CardContent className="pl-2">
                  <div className="flex items-center justify-end space-x-2 py-4">
                    <Select
                      value={period}
                      onValueChange={setPeriod}
                    >
                      <SelectTrigger className="w-[140px]">
                        <SelectValue placeholder="Select period" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7d">Last 7 days</SelectItem>
                        <SelectItem value="30d">Last 30 days</SelectItem>
                        <SelectItem value="90d">Last 90 days</SelectItem>
                        <SelectItem value="12m">Last 12 months</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button size="sm" variant="outline">
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                  {period === '7d' || period === '30d' || period === '90d' ? (
                    <BarChart 
                      data={dailyRevenueData}
                      className="aspect-[4/3] h-80 mx-auto"
                    />
                  ) : (
                    <AreaChart 
                      data={monthlyRevenueData}
                      className="aspect-[4/3] h-80 mx-auto"
                    />
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="transactions" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Recent Transactions</h3>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    <div className="inline-block">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        className="rounded-md border shadow"
                      />
                    </div>
                  </div>
                  <Button variant="outline">
                    <Download className="mr-2 h-4 w-4" />
                    Export
                  </Button>
                </div>
              </div>

              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[100px]">ID</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <TableRow key={i}>
                          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                          <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                        </TableRow>
                      ))
                    ) : transactionData?.transactions.length ? (
                      transactionData.transactions.map((transaction) => (
                        <TableRow key={transaction.id}>
                          <TableCell className="font-medium">{transaction.id}</TableCell>
                          <TableCell>{formatDate(transaction.date)}</TableCell>
                          <TableCell>{transaction.customer}</TableCell>
                          <TableCell>{getTransactionTypeText(transaction.type, transaction.amount)}</TableCell>
                          <TableCell className="text-right">
                            <span className={transaction.amount < 0 ? 'text-red-600' : ''}>
                              {formatCurrency(transaction.amount)}
                            </span>
                          </TableCell>
                          <TableCell>
                            <span className={getStatusColor(transaction.status)}>
                              {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-4">
                          No transactions found
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
            
            <TabsContent value="reports" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Day of Week</CardTitle>
                    <CardDescription>Average daily revenue</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <BarChart 
                      data={[
                        { name: "Mon", total: 580 },
                        { name: "Tue", total: 420 },
                        { name: "Wed", total: 650 },
                        { name: "Thu", total: 700 },
                        { name: "Fri", total: 980 },
                        { name: "Sat", total: 1100 },
                        { name: "Sun", total: 950 },
                      ]}
                    />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Transaction Volume</CardTitle>
                    <CardDescription>Number of transactions by day</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <BarChart
                      data={[
                        { name: "Mon", total: 12 },
                        { name: "Tue", total: 8 },
                        { name: "Wed", total: 15 },
                        { name: "Thu", total: 18 },
                        { name: "Fri", total: 24 },
                        { name: "Sat", total: 30 },
                        { name: "Sun", total: 22 },
                      ]}
                    />
                  </CardContent>
                </Card>
              </div>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle>Custom Reports</CardTitle>
                    <CardDescription>Generate and download custom reports</CardDescription>
                  </div>
                  <Button>
                    <TrendingUp className="mr-2 h-4 w-4" />
                    New Report
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center p-8">
                    <div className="text-center">
                      <p className="text-muted-foreground">
                        Custom reports will be available in a future update.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="settings" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Payment Settings</CardTitle>
                  <CardDescription>Configure payment methods and processing options</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-center p-8">
                    <div className="text-center">
                      <p className="text-muted-foreground">
                        Payment method configuration will be available in a future update.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  );
}
