
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Search, Package, AlertTriangle, TrendingDown, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from "@/integrations/supabase/client";
import { StockTransaction } from '@/api/stockTransactions';
import { InventoryList } from './InventoryList';
import { IngredientForm } from './IngredientForm';
import { StockTransactionForm } from './StockTransactionForm';
import { InventoryReports } from './InventoryReports';

interface StockLevelItem {
  id: string;
  current_quantity: number;
  ingredient_id: string;
  ingredients?: {
    minimum_stock_level?: number;
    cost_per_unit?: number;
  };
}

interface TransactionItem {
  id: string;
  transaction_type: string;
  quantity_change: number;
  created_at: string;
  ingredients?: {
    name?: string;
  };
  profiles?: {
    first_name?: string;
    last_name?: string;
  };
}

export function InventoryDashboard() {
  const [searchTerm, setSearchTerm] = useState('');
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  // Get inventory statistics
  const { data: stats } = useQuery({
    queryKey: ['inventory-stats'],
    queryFn: async () => {
      const { data: stockData, error: stockError } = await (supabase as any)
        .from('stock_levels')
        .select(`
          *,
          ingredients:ingredient_id (
            minimum_stock_level,
            cost_per_unit
          )
        `);

      if (stockError) throw stockError;

      const items = (stockData || []) as StockLevelItem[];
      const totalItems = items.length;
      const lowStockItems = items.filter(item => {
        const minimumLevel = item.ingredients?.minimum_stock_level || 10;
        return item.current_quantity <= minimumLevel;
      }).length;

      const totalValue = items.reduce((sum, item) => {
        const cost = item.ingredients?.cost_per_unit || 0;
        return sum + (item.current_quantity * cost);
      }, 0);

      const criticalItems = items.filter(item => {
        const minimumLevel = item.ingredients?.minimum_stock_level || 10;
        return item.current_quantity <= minimumLevel * 0.5;
      }).length;

      return {
        totalItems,
        lowStockItems,
        criticalItems,
        totalValue,
      };
    },
  });

  const { data: recentTransactions } = useQuery({
    queryKey: ['recent-transactions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stock_transactions')
        .select(`
          *,
          ingredients:ingredient_id (
            name
          ),
          profiles:created_by (
            first_name,
            last_name
          )
        `)
        .order('created_at', { ascending: false })
        .limit(5);

      if (error) throw error;
      return (data || []) as unknown as StockTransaction[];
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory Management</h1>
          <p className="text-muted-foreground">
            Track ingredients, manage stock levels, and monitor inventory health
          </p>
        </div>
        <Button onClick={() => setActiveTab('add-ingredient')}>
          <Plus className="mr-2 h-4 w-4" />
          Add Ingredient
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalItems || 0}</div>
            <p className="text-xs text-muted-foreground">Unique ingredients tracked</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats?.lowStockItems || 0}</div>
            <p className="text-xs text-muted-foreground">Need restocking soon</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Items</CardTitle>
            <TrendingDown className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats?.criticalItems || 0}</div>
            <p className="text-xs text-muted-foreground">Immediate attention required</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${(stats?.totalValue || 0).toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Current inventory worth</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="add-ingredient">Add Ingredient</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Search and Filter Controls */}
          <Card>
            <CardHeader>
              <CardTitle>Inventory Items</CardTitle>
              <CardDescription>Manage your ingredient inventory and stock levels</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search ingredients..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="low-stock"
                    checked={showLowStockOnly}
                    onCheckedChange={setShowLowStockOnly}
                  />
                  <Label htmlFor="low-stock">Low stock only</Label>
                </div>
              </div>
            </CardContent>
          </Card>

          <InventoryList searchTerm={searchTerm} showLowStockOnly={showLowStockOnly} />

          {/* Recent Transactions */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Transactions</CardTitle>
              <CardDescription>Latest inventory movements and updates</CardDescription>
            </CardHeader>
            <CardContent>
              {recentTransactions && recentTransactions.length > 0 ? (
                <div className="space-y-2">
                  {recentTransactions.map((transaction: StockTransaction) => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 border rounded-md">
                      <div>
                        <p className="font-medium">Ingredient ID: {transaction.ingredient_id}</p>
                        <p className="text-sm text-muted-foreground">
                          {transaction.quantity_change > 0 ? '+' : ''}{transaction.quantity_change} units
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">
                          {transaction.profiles?.first_name} {transaction.profiles?.last_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(transaction.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-4">No recent transactions</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="add-ingredient">
          <Card>
            <CardHeader>
              <CardTitle>Add New Ingredient</CardTitle>
              <CardDescription>Add a new ingredient to your inventory system</CardDescription>
            </CardHeader>
            <CardContent>
              <IngredientForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle>Record Stock Transaction</CardTitle>
              <CardDescription>Add or remove stock quantities</CardDescription>
            </CardHeader>
            <CardContent>
              <StockTransactionForm />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports">
          <InventoryReports />
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>Inventory Settings</CardTitle>
              <CardDescription>Configure inventory management preferences</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Settings coming soon...</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
