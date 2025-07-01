
import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Package, TrendingUp, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { InventoryList } from './InventoryList';
import { IngredientForm } from './IngredientForm';
import { StockTransactionForm } from './StockTransactionForm';
import { InventoryReports } from './InventoryReports';

interface InventoryStats {
  totalIngredients: number;
  lowStockItems: number;
  totalValue: number;
  recentTransactions: number;
}

export function InventoryDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['inventory-stats'],
    queryFn: async (): Promise<InventoryStats> => {
      const { data: ingredients } = await supabase.from('ingredients').select('*');
      const { data: stockLevels } = await supabase.from('stock_levels').select('*');
      const { data: transactions } = await supabase
        .from('stock_transactions')
        .select('*')
        .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

      const lowStockCount = stockLevels?.filter(
        (item) => item.current_quantity <= (item.minimum_quantity || 0)
      ).length || 0;

      return {
        totalIngredients: ingredients?.length || 0,
        lowStockItems: lowStockCount,
        totalValue: stockLevels?.reduce((sum, item) => sum + (item.current_quantity * (item.unit_cost || 0)), 0) || 0,
        recentTransactions: transactions?.length || 0,
      };
    },
  });

  const { data: lowStockItems, isLoading: lowStockLoading } = useQuery({
    queryKey: ['low-stock-items'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_levels')
        .select(`
          *,
          ingredients:ingredient_id (
            name,
            unit
          )
        `)
        .lte('current_quantity', supabase.raw('minimum_quantity'));

      if (error) throw error;
      return data || [];
    },
  });

  if (statsLoading) {
    return <div className="flex items-center justify-center h-64">Loading inventory data...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground">Manage ingredients, track stock levels, and monitor usage</p>
        </div>
        <Button>
          <Download className="mr-2 h-4 w-4" />
          Export Report
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Ingredients</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalIngredients || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{stats?.lowStockItems || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats?.totalValue?.toFixed(2) || '0.00'}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Transactions</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.recentTransactions || 0}</div>
            <p className="text-xs text-muted-foreground">Last 7 days</p>
          </CardContent>
        </Card>
      </div>

      {/* Low Stock Alert */}
      {!lowStockLoading && lowStockItems && lowStockItems.length > 0 && (
        <Alert className="border-destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>{lowStockItems.length} items</strong> are running low on stock and need attention.
          </AlertDescription>
        </Alert>
      )}

      {/* Search */}
      <div className="flex items-center space-x-2">
        <Input
          placeholder="Search ingredients..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="ingredients">Ingredients</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <InventoryList searchTerm={searchTerm} showLowStockOnly />
        </TabsContent>

        <TabsContent value="ingredients" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <InventoryList searchTerm={searchTerm} />
            </div>
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Add New Ingredient</CardTitle>
                  <CardDescription>Register a new ingredient in your inventory</CardDescription>
                </CardHeader>
                <CardContent>
                  <IngredientForm />
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <StockTransactionList />
            </div>
            <div>
              <Card>
                <CardHeader>
                  <CardTitle>Record Transaction</CardTitle>
                  <CardDescription>Add or remove stock from inventory</CardDescription>
                </CardHeader>
                <CardContent>
                  <StockTransactionForm />
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <InventoryReports />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function StockTransactionList() {
  const { data: transactions, isLoading } = useQuery({
    queryKey: ['stock-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_transactions')
        .select(`
          *,
          ingredients:ingredient_id (name, unit),
          profiles:created_by (first_name, last_name)
        `)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return data || [];
    },
  });

  if (isLoading) return <div>Loading transactions...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Transactions</CardTitle>
        <CardDescription>Latest stock movements and adjustments</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {transactions?.map((transaction) => (
            <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center space-x-3">
                <Badge variant={transaction.transaction_type === 'in' ? 'default' : 'destructive'}>
                  {transaction.transaction_type === 'in' ? '+' : '-'}{Math.abs(transaction.quantity_change)}
                </Badge>
                <div>
                  <p className="font-medium">{transaction.ingredients?.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {transaction.reason} • {new Date(transaction.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">
                  By {transaction.profiles?.first_name} {transaction.profiles?.last_name}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
