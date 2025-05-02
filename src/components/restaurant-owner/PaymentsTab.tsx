import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartContainer } from "@/components/ui/chart";
import { restaurantPaymentApi } from "@/api/restaurant/payment";
import {
  ArrowUpDown,
  Calendar as CalendarIcon,
  Download,
  DollarSign,
  ReceiptText,
  TrendingUp,
  Users,
  FilePieChart,
  FileSpreadsheet,
  FileText,
  Filter,
  CreditCard as CreditCardIcon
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { format, subDays, isToday } from "date-fns";
import { Bar, BarChart, ResponsiveContainer, Area, AreaChart, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { toast } from "sonner";
import { BookingFormField } from "@/components/booking/BookingFormField";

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

interface RevenueAnalytics {
  totalRevenue: number;
  reservationRevenue: number;
  averageTransaction: number;
  transactionCount: number;
  refunds: number;
  dailyRevenue: { name: string; value: number }[];
  monthlyRevenue: { name: string; value: number }[];
  transactionsByType: { name: string; value: number }[];
}

export function PaymentsTab({ restaurantId }: PaymentsTabProps) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [period, setPeriod] = useState("7d");
  const [dateRange, setDateRange] = useState<{start?: Date; end?: Date}>({
    start: subDays(new Date(), 7),
    end: new Date()
  });
  const [transactionType, setTransactionType] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [exportFormat, setExportFormat] = useState<"csv" | "pdf" | "excel">("csv");
  const [tabValue, setTabValue] = useState("overview");

  // Fetch revenue analytics
  const { data: analyticsData, isLoading: analyticsLoading } = useQuery({
    queryKey: ["restaurant-revenue-analytics", restaurantId, period],
    queryFn: async () => {
      if (!restaurantId) return null;
      
      // Call our enhanced API
      return await restaurantPaymentApi.getRevenueAnalytics(restaurantId, period);
    },
    enabled: !!restaurantId,
  });

  // Fetch transaction data with filters
  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ["restaurant-transactions", restaurantId, dateRange, transactionType, statusFilter],
    queryFn: async () => {
      if (!restaurantId) return [];
      
      const startDate = dateRange.start ? format(dateRange.start, 'yyyy-MM-dd') : undefined;
      const endDate = dateRange.end ? format(dateRange.end, 'yyyy-MM-dd') : undefined;
      
      // Use the type filter only if it's not "all"
      const typeFilter = transactionType !== "all" ? transactionType : undefined;
      
      // Use the status filter only if it's not "all"
      const statusFilterValue = statusFilter !== "all" ? statusFilter : undefined;
      
      return await restaurantPaymentApi.getTransactionHistory(
        restaurantId,
        startDate,
        endDate,
        statusFilterValue,
        typeFilter
      );
    },
    enabled: !!restaurantId,
  });

  // Default values for when data is loading or not available
  const defaultAnalytics: RevenueAnalytics = {
    totalRevenue: 0,
    reservationRevenue: 0,
    averageTransaction: 0,
    transactionCount: 0,
    refunds: 0,
    dailyRevenue: [],
    monthlyRevenue: [],
    transactionsByType: []
  };

  const analytics: RevenueAnalytics = analyticsData || defaultAnalytics;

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

  const handleExport = async () => {
    if (!restaurantId) {
      toast.error("No restaurant selected");
      return;
    }

    try {
      const startDate = dateRange.start ? format(dateRange.start, 'yyyy-MM-dd') : undefined;
      const endDate = dateRange.end ? format(dateRange.end, 'yyyy-MM-dd') : undefined;
      
      const types = transactionType !== "all" ? [transactionType] : undefined;
      const statuses = statusFilter !== "all" ? [statusFilter] : undefined;
      
      const result = await restaurantPaymentApi.exportTransactionReport(
        restaurantId,
        exportFormat,
        {
          startDate,
          endDate,
          types,
          statuses
        }
      );
      
      if (result.success) {
        toast.success(`Report exported successfully as ${exportFormat.toUpperCase()}`);
        // In a real app, this would download the file or open it in a new tab
        // window.open(result.downloadUrl, '_blank');
      } else {
        toast.error("Failed to export report");
      }
    } catch (error) {
      console.error("Error exporting report:", error);
      toast.error("Error exporting report");
    }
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
          <Tabs value={tabValue} onValueChange={setTabValue}>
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
                      {analyticsLoading ? (
                        <Skeleton className="h-8 w-28" />
                      ) : (
                        formatCurrency(analytics.totalRevenue)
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
                      {analyticsLoading ? (
                        <Skeleton className="h-8 w-16" />
                      ) : (
                        analytics.transactionCount
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(analytics.averageTransaction)} average value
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
                      {analyticsLoading ? (
                        <Skeleton className="h-8 w-28" />
                      ) : (
                        formatCurrency(analytics.reservationRevenue)
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {analyticsLoading ? '-' : 
                        `${Math.round((analytics.reservationRevenue / analytics.totalRevenue) * 100)}% of total revenue`
                      }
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
                      {analyticsLoading ? (
                        <Skeleton className="h-8 w-28" />
                      ) : (
                        formatCurrency(analytics.refunds)
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {analyticsLoading ? '-' : 
                        `${analytics.totalRevenue ? Math.round((analytics.refunds / analytics.totalRevenue) * 100) : 0}% refund rate`
                      }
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
                    <Button size="sm" variant="outline" onClick={handleExport}>
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                  {analyticsLoading ? (
                    <div className="h-80">
                      <Skeleton className="h-full w-full" />
                    </div>
                  ) : period === '7d' || period === '30d' || period === '90d' ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={analytics.dailyRevenue}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="value" fill="#8884d8" name="Revenue" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={analytics.monthlyRevenue}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Area type="monotone" dataKey="value" stroke="#8884d8" fill="#8884d8" name="Revenue" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Transaction Types</CardTitle>
                    <CardDescription>Breakdown by transaction category</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analyticsLoading ? (
                      <div className="h-60">
                        <Skeleton className="h-full w-full" />
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={analytics.transactionsByType}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="value" fill="#82ca9d" name="Transactions" />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                    <CardDescription>Last {transactions?.length || 0} transactions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {transactionsLoading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                          <div key={i} className="flex items-center">
                            <Skeleton className="h-12 w-12 rounded-full mr-3" />
                            <div className="space-y-2">
                              <Skeleton className="h-4 w-40" />
                              <Skeleton className="h-4 w-24" />
                            </div>
                          </div>
                        ))
                      ) : transactions && transactions.length > 0 ? (
                        transactions.slice(0, 3).map((transaction) => (
                          <div key={transaction.id} className="flex justify-between items-center">
                            <div className="flex items-center">
                              <div className={`flex-shrink-0 h-10 w-10 rounded-full mr-3 flex items-center justify-center
                                ${transaction.type === 'refund' || transaction.amount < 0 ? 
                                  'bg-red-100 text-red-600' : 
                                  transaction.type === 'deposit' ? 
                                    'bg-blue-100 text-blue-600' : 
                                    'bg-green-100 text-green-600'}`
                              }>
                                {transaction.type === 'refund' || transaction.amount < 0 ? 
                                  <ArrowUpDown className="h-5 w-5" /> : 
                                  transaction.type === 'deposit' ? 
                                    <DollarSign className="h-5 w-5" /> : 
                                    <Users className="h-5 w-5" />
                                }
                              </div>
                              <div>
                                <div className="font-medium">{transaction.customer}</div>
                                <div className="text-sm text-muted-foreground">
                                  {getTransactionTypeText(transaction.type, transaction.amount)}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className={transaction.amount < 0 ? 'text-red-600' : ''}>
                                {formatCurrency(transaction.amount)}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {isToday(new Date(transaction.date)) ? 
                                  format(new Date(transaction.date), "'Today at' h:mm a") : 
                                  format(new Date(transaction.date), "MMM d, h:mm a")}
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-3 text-center text-muted-foreground">
                          No recent transactions
                        </div>
                      )}
                      {transactions && transactions.length > 3 && (
                        <Button variant="ghost" className="w-full" size="sm" asChild>
                          <a href="#transactions">View all transactions</a>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="transactions" className="space-y-4" id="transactions">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h3 className="text-lg font-medium">Transaction History</h3>
                <div className="flex flex-col md:flex-row items-start md:items-center gap-2">
                  <div className="flex gap-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="flex gap-2">
                          <Filter className="h-4 w-4" />
                          Filter
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-80 p-4">
                        <div className="space-y-4">
                          <BookingFormField label="Transaction Type">
                            <Select 
                              value={transactionType} 
                              onValueChange={setTransactionType}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="All Types" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="reservation">Reservations</SelectItem>
                                <SelectItem value="deposit">Deposits</SelectItem>
                                <SelectItem value="refund">Refunds</SelectItem>
                              </SelectContent>
                            </Select>
                          </BookingFormField>
                          
                          <BookingFormField label="Status">
                            <Select 
                              value={statusFilter} 
                              onValueChange={setStatusFilter}
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="All Statuses" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="all">All Statuses</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="failed">Failed</SelectItem>
                              </SelectContent>
                            </Select>
                          </BookingFormField>
                          
                          <BookingFormField label="Date Range">
                            <div className="flex flex-col gap-2">
                              <Popover>
                                <PopoverTrigger asChild>
                                  <Button
                                    variant="outline"
                                    className="w-full justify-start text-left font-normal"
                                  >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {dateRange.start ? (
                                      dateRange.end ? (
                                        <>
                                          {format(dateRange.start, "MMM d, yyyy")} - {format(dateRange.end, "MMM d, yyyy")}
                                        </>
                                      ) : (
                                        format(dateRange.start, "MMM d, yyyy")
                                      )
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                  </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                  <Calendar
                                    mode="range"
                                    selected={{
                                      from: dateRange.start,
                                      to: dateRange.end,
                                    }}
                                    onSelect={(range) => {
                                      setDateRange({
                                        start: range?.from,
                                        end: range?.to,
                                      });
                                    }}
                                    initialFocus
                                  />
                                </PopoverContent>
                              </Popover>
                            </div>
                          </BookingFormField>
                          
                          <div className="flex justify-end">
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="mr-2"
                              onClick={() => {
                                setTransactionType("all");
                                setStatusFilter("all");
                                setDateRange({
                                  start: subDays(new Date(), 7),
                                  end: new Date()
                                });
                              }}
                            >
                              Reset
                            </Button>
                            <Button size="sm">Apply Filters</Button>
                          </div>
                        </div>
                      </PopoverContent>
                    </Popover>
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Download className="mr-2 h-4 w-4" />
                          Export
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={() => {
                          setExportFormat("csv");
                          handleExport();
                        }}>
                          <FileText className="mr-2 h-4 w-4" />
                          Export as CSV
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setExportFormat("excel");
                          handleExport();
                        }}>
                          <FileSpreadsheet className="mr-2 h-4 w-4" />
                          Export as Excel
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => {
                          setExportFormat("pdf");
                          handleExport();
                        }}>
                          <FilePieChart className="mr-2 h-4 w-4" />
                          Export as PDF
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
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
                    {transactionsLoading ? (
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
                    ) : transactions?.length ? (
                      transactions.map((transaction) => (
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
              
              {transactions && transactions.length > 10 && (
                <div className="flex justify-center mt-4">
                  <Button variant="outline" size="sm">Load More</Button>
                </div>
              )}
            </TabsContent>
            
            <TabsContent value="reports" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Revenue by Day of Week</CardTitle>
                    <CardDescription>Average daily revenue</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analyticsLoading ? (
                      <Skeleton className="h-60 w-full" />
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={analytics.dailyRevenue}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="value" fill="#8884d8" name="Revenue" />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle>Transaction Volume</CardTitle>
                    <CardDescription>Number of transactions by day</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {analyticsLoading ? (
                      <Skeleton className="h-60 w-full" />
                    ) : (
                      <ResponsiveContainer width="100%" height={240}>
                        <BarChart data={[
                          { name: "Mon", value: 12 },
                          { name: "Tue", value: 8 },
                          { name: "Wed", value: 15 },
                          { name: "Thu", value: 18 },
                          { name: "Fri", value: 24 },
                          { name: "Sat", value: 30 },
                          { name: "Sun", value: 22 },
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="name" />
                          <YAxis />
                          <Tooltip />
                          <Bar dataKey="value" fill="#82ca9d" name="Transactions" />
                        </BarChart>
                      </ResponsiveContainer>
                    )}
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
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Revenue Report</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          Detailed breakdown of revenue streams by category and time period
                        </p>
                        <Button variant="outline" size="sm" className="w-full">Generate Report</Button>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Customer Analysis</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          Analyze spending patterns, frequency, and customer loyalty
                        </p>
                        <Button variant="outline" size="sm" className="w-full">Generate Report</Button>
                      </CardContent>
                    </Card>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Tax Summary</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground mb-4">
                          Tax collected, deductions, and tax liability for selected period
                        </p>
                        <Button variant="outline" size="sm" className="w-full">Generate Report</Button>
                      </CardContent>
                    </Card>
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
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium mb-2">Payment Providers</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="flex items-center p-4 border rounded-md bg-muted/50">
                          <div className="h-10 w-10 rounded-md mr-4 flex items-center justify-center bg-primary/10">
                            <CreditCardIcon className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium">Stripe</h4>
                            <p className="text-sm text-muted-foreground">Connected</p>
                          </div>
                          <Button variant="outline" size="sm">Configure</Button>
                        </div>
                        <div className="flex items-center p-4 border rounded-md">
                          <div className="h-10 w-10 rounded-md mr-4 flex items-center justify-center bg-muted">
                            <CreditCardIcon className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-medium">PayPal</h4>
                            <p className="text-sm text-muted-foreground">Not connected</p>
                          </div>
                          <Button variant="outline" size="sm">Connect</Button>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">Payment Methods</h3>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between p-3 border rounded-md">
                          <div className="flex items-center">
                            <CreditCardIcon className="h-5 w-5 mr-2" />
                            <span>Credit Cards</span>
                          </div>
                          <Button variant="ghost" size="sm">Edit</Button>
                        </div>
                        <div className="flex items-center justify-between p-3 border rounded-md">
                          <div className="flex items-center">
                            <DollarSign className="h-5 w-5 mr-2" />
                            <span>Bank Transfers</span>
                          </div>
                          <Button variant="ghost" size="sm">Edit</Button>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-2">Deposit Requirements</h3>
                      <div className="space-y-4">
                        <BookingFormField label="Reservation Deposit">
                          <Select defaultValue="percentage">
                            <SelectTrigger>
                              <SelectValue placeholder="Deposit Type" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="percentage">Percentage of Total</SelectItem>
                              <SelectItem value="fixed">Fixed Amount</SelectItem>
                              <SelectItem value="none">No Deposit</SelectItem>
                            </SelectContent>
                          </Select>
                        </BookingFormField>
                        
                        <BookingFormField label="Deposit Amount">
                          <div className="flex">
                            <span className="flex items-center bg-muted px-3 border border-r-0 rounded-l-md">
                              20%
                            </span>
                            <input type="range" min="0" max="100" step="5" defaultValue="20"
                              className="flex-1 h-9 rounded-r-md border border-input bg-background px-3 py-1 shadow-sm transition-colors" />
                          </div>
                        </BookingFormField>
                      </div>
                    </div>
                    
                    <div className="flex justify-end">
                      <Button>Save Settings</Button>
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
