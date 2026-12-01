import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table as TableIcon, Users, Settings, Plus, RefreshCw, Eye, Edit, Trash2 } from 'lucide-react';
import { Table, TableCombination, RestaurantLocation, RestaurantLocationAddress } from '@/api/types';
import { tableApi } from '@/api/table';
import { tableCombinationsApi } from '@/api/tableCombinations';
import { locationApi } from '@/api/location';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface TableManagementDashboardProps {
  restaurantId: string;
  locationId?: string;
  locations?: RestaurantLocation[];
  showLocationSelector?: boolean;
}

export function TableManagementDashboard({ restaurantId, locationId: propLocationId, locations: propLocations, showLocationSelector = false }: TableManagementDashboardProps) {
  const [tables, setTables] = useState<Table[]>([]);
  const [combinations, setCombinations] = useState<TableCombination[]>([]);
  const [realtimeStatus, setRealtimeStatus] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTable, setSelectedTable] = useState<Table | null>(null);
  const [selectedCombination, setSelectedCombination] = useState<TableCombination | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTable, setNewTable] = useState({ table_number: '', capacity: 4, section: '', is_available: true });
  
  // Location selection state
  const [locations, setLocations] = useState<RestaurantLocation[]>(propLocations || []);
  const [selectedLocationId, setSelectedLocationId] = useState<string>(propLocationId || '');
  
  // Load locations if not provided
  useEffect(() => {
    if (!propLocations && showLocationSelector) {
      locationApi.getByRestaurant(restaurantId).then(data => {
          if (!Array.isArray(data)) return;
          setLocations(data);
          if (data.length > 0 && !propLocationId) {
            setSelectedLocationId(data[0].id);
        }
      });
    }
  }, [restaurantId, propLocations, showLocationSelector, propLocationId]);

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
      if (!selectedLocationId) {
      toast.error('No restaurant location resolved for this staff account');
      return;
    }
    const tableNumber = newTable.table_number.trim();
    const capacity = Number(newTable.capacity);
    if (!tableNumber) {
      toast.error('Table number is required');
      return;
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      toast.error('Capacity must be a positive whole number');
      return;
    }
    setCreating(true);
    try {
      const created = await tableApi.create({
        restaurant_id: restaurantId,
          restaurant_location_id: selectedLocationId,
        table_number: tableNumber,
        capacity,
        section: newTable.section.trim() || null,
        is_available: newTable.is_available,
      } as any);
      if (created) {
        toast.success(`Table ${tableNumber} added`);
        setAddDialogOpen(false);
        setNewTable({ table_number: '', capacity: 4, section: '', is_available: true });
        loadData();
      } else {
          toast.error('Failed to add table. Please try again.');
        }
      } catch (error: any) {
        // Check for timeout errors
        if (error?.message?.includes('timeout') || error?.message?.includes('canceling statement')) {
          toast.error('Database operation timed out. Please try again or contact support if the problem persists.');
        } else {
          toast.error('Failed to add table. Please try again.');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleToggleAvailability = async (table: Table) => {
    try {
      const updated = await tableApi.update(table.id, { is_available: !table.is_available });
      if (updated) {
        toast.success(`Table ${table.table_number} ${updated.is_available ? 'marked available' : 'marked out of order'}`);
        loadData();
      } else {
        toast.error('Failed to update table');
      }
    } catch (error) {
      toast.error('Failed to update table');
    }
  };

  const loadDataCallback = useCallback(async () => {
    setLoading(true);
    try {
      const [tablesData, combinationsData, statusData] = await Promise.all([
          tableApi.getByLocationId(selectedLocationId),
          tableCombinationsApi.getByLocationId(selectedLocationId),
          tableApi.getRealtimeStatus(selectedLocationId)
      ]);

      setTables(tablesData);
      setCombinations(combinationsData);
      setRealtimeStatus(statusData);
    } catch (error) {
      console.error('Error loading table data:', error);
      toast.error('Failed to load table data');
    } finally {
      setLoading(false);
    }
    }, [selectedLocationId]);

  // Load data on mount
  useEffect(() => {
    loadDataCallback();
  }, [loadDataCallback]);

    // Reload data when location changes
    useEffect(() => {
      if (selectedLocationId) {
        loadData();
      }
    }, [selectedLocationId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [tablesData, combinationsData, statusData] = await Promise.all([
          tableApi.getByLocationId(selectedLocationId),
          tableCombinationsApi.getByLocationId(selectedLocationId),
          tableApi.getRealtimeStatus(selectedLocationId)
      ]);

      setTables(tablesData);
      setCombinations(combinationsData);
      setRealtimeStatus(statusData);
      } catch (error: any) {
      console.error('Error loading table data:', error);
        // Check for timeout errors
        if (error?.message?.includes('timeout') || error?.message?.includes('canceling statement')) {
          toast.error('Database query timed out. Please refresh the page or try again later.');
        } else {
          toast.error('Failed to load table data. Please try again.');
        }
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (tableId: string, status: string, reservationDate?: string, reservationTime?: string) => {
    try {
      const success = await tableApi.updateStatus(tableId, status, reservationDate, reservationTime);
      if (success) {
        toast.success('Table status updated');
        loadData(); // Refresh data
      }
    } catch (error) {
      toast.error('Failed to update table status');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      available: { variant: 'default' as const, label: 'Available' },
      reserved: { variant: 'secondary' as const, label: 'Reserved' },
      occupied: { variant: 'destructive' as const, label: 'Occupied' },
      maintenance: { variant: 'outline' as const, label: 'Maintenance' },
      out_of_order: { variant: 'outline' as const, label: 'Out of Order' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.available;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Table Management</h2>
          <p className="text-muted-foreground">Manage tables, combinations, and real-time status</p>
        </div>
        <Button onClick={loadData} variant="outline">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="tables">Tables</TabsTrigger>
          <TabsTrigger value="combinations">Combinations</TabsTrigger>
          <TabsTrigger value="status">Real-time Status</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Tables</CardTitle>
                <TableIcon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{tables.length}</div>
                <p className="text-xs text-muted-foreground">
                  Across all sections
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Table Combinations</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{combinations.length}</div>
                <p className="text-xs text-muted-foreground">
                  Active combinations
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Available Now</CardTitle>
                <Settings className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {realtimeStatus.filter(s => s.current_status === 'available').length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Tables ready for reservations
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
                        {showLocationSelector && locations.length > 1 && (
                          <div className="mb-4">
                            <Label htmlFor="location-selector" className="text-sm font-medium mb-2 block">
                              Select Location
                            </Label>
                            <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                              <SelectTrigger id="location-selector" className="w-full">
                                <SelectValue placeholder="Select a location" />
                              </SelectTrigger>
                              <SelectContent>
                                {locations.map((loc) => (
                                  <SelectItem key={loc.id} value={loc.id}>
                                    {loc.address && typeof loc.address === 'object' && !Array.isArray(loc.address) && 'city' in loc.address 
                                                                          ? (loc.address as RestaurantLocationAddress).city || loc.id 
                                      : loc.id}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
              <div className="flex flex-wrap gap-3">
                <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline">
                      <Plus className="h-4 w-4 mr-2" />
                      Add Table
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add New Table</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateTable} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="new-table-number">Table Number *</Label>
                        <Input
                          id="new-table-number"
                          value={newTable.table_number}
                          onChange={(e) => setNewTable({ ...newTable, table_number: e.target.value })}
                          placeholder="e.g. T-01"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="new-table-capacity">Capacity (seats) *</Label>
                        <Input
                          id="new-table-capacity"
                          type="number"
                          min={1}
                          step={1}
                          value={newTable.capacity}
                          onChange={(e) => setNewTable({ ...newTable, capacity: Number(e.target.value) })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="new-table-section">Section / Floor</Label>
                        <Input
                          id="new-table-section"
                          value={newTable.section}
                          onChange={(e) => setNewTable({ ...newTable, section: e.target.value })}
                          placeholder="e.g. Patio, Main Hall"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <Label htmlFor="new-table-available">Available for booking</Label>
                        <Switch
                          id="new-table-available"
                          checked={newTable.is_available}
                          onCheckedChange={(checked) => setNewTable({ ...newTable, is_available: checked })}
                        />
                      </div>
                      <DialogFooter>
                        <Button type="submit" disabled={creating}>
                          {creating ? 'Adding…' : 'Add Table'}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>

                <Button
                  variant="outline"
                  onClick={() => toast.info('Table combination creation form coming soon!')}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Combination
                </Button>

                <Button variant="outline" onClick={loadData}>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Status
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tables" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>All Tables</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {tables.length === 0 && (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    No tables yet — use “Add Table” in the Overview tab to create your first table.
                  </p>
                )}
                {tables.map((table) => {
                  const live = realtimeStatus.find(s => s.table_id === table.id);
                  const status = live?.current_status ?? (table.is_available ? 'available' : 'out_of_order');
                  return (
                  <div key={table.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2">
                        <TableIcon className="h-5 w-5" />
                        <div>
                          <p className="font-medium">Table {table.table_number}</p>
                          <p className="text-sm text-muted-foreground">
                            {table.section || 'No section'} • Seats {table.capacity}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {getStatusBadge(status)}

                      <Button
                        variant="outline"
                        size="sm"
                        title={table.is_available ? 'Mark out of order' : 'Mark available'}
                        onClick={() => handleToggleAvailability(table)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="combinations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Table Combinations</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {combinations.length === 0 && (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    No active table combinations for this location yet.
                  </p>
                )}
                {combinations.map((combo) => (
                  <div key={combo.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <Users className="h-5 w-5" />
                      <div>
                        <p className="font-medium">{combo.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {combo.min_party_size}-{combo.max_party_size} people •
                          {combo.table_ids?.length || 0} tables
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {combo.is_preferred && <Badge variant="secondary">Preferred</Badge>}

                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Combination Details</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <h4 className="font-medium">Tables Included:</h4>
                              <div className="mt-2 space-y-1">
                                {combo.tables?.map((table: any) => (
                                  <div key={table.id} className="text-sm">
                                    Table {table.table_number} ({table.section}) - Seats {table.capacity}
                                  </div>
                                )) || 'Loading...'}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => tableCombinationsApi.toggleActive(combo.id).then(() => {
                          loadData();
                          toast.success('Combination status updated');
                        })}
                      >
                        {combo.is_active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="status" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Real-time Table Status</CardTitle>
            </CardHeader>
            <CardContent>
              {realtimeStatus.length === 0 && (
                <p className="text-sm text-muted-foreground py-6 text-center">
                  No table status data for this location yet.
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {realtimeStatus.map((status) => (
                  <div key={status.table_id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">Table {status.table_number}</h4>
                      {getStatusBadge(status.current_status)}
                    </div>

                    <div className="text-sm text-muted-foreground space-y-1">
                      <p>Section: {status.section}</p>
                      <p>Capacity: {status.capacity} seats</p>

                      {status.reservation_id && (
                        <div className="mt-2 p-2 bg-muted rounded">
                          <p className="font-medium">{status.customer_name}</p>
                          <p>Party of {status.party_size}</p>
                          {status.reservation_time && (
                            <p>Time: {status.reservation_time}</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
