import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  ChevronLeft, 
  ChevronRight,
  Filter,
  Download,
  RefreshCw,
  MoreVertical,
  Table as TableIcon
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { RecordForm } from './RecordForm';

export function DataExplorer() {
  const queryClient = useQueryClient();
  const [selectedTable, setSelectedTable] = useState('restaurants');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);

  // Tables list - dynamic discovery
  const { data: discoveredTables } = useQuery({
    queryKey: ['discovered-tables'],
    queryFn: async () => {
      try {
        const { data, error } = await (supabase as any).rpc('exec_sql', { 
          sql_query: "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name;" 
        });
        if (error) throw error;
        return (data as any[]).map(t => t.table_name);
      } catch (e) {
        // Fallback to core tables if RPC fails
        return ['restaurants', 'menu_items', 'menu_categories', 'users', 'reservations', 'audit_logs'];
      }
    }
  });

  const tables = discoveredTables || ['restaurants', 'menu_items', 'menu_categories', 'users', 'reservations', 'audit_logs'];

  // Fetch data from the selected table - use type assertion for dynamic table names
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['table-data', selectedTable, page, pageSize],
    queryFn: async () => {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data, count, error } = await (supabase
        .from(selectedTable as any)
        .select('*', { count: 'exact' })
        .range(from, to)
        .order('id', { ascending: false }) as any);

      if (error) throw error;
      return { rows: data || [], count: count || 0 };
    }
  });

  // Delete record mutation - use type assertion for dynamic table names
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;

      // Get old data for logging
      const { data: oldData } = await (supabase
        .from(selectedTable as any)
        .select('*')
        .eq('id', id)
        .single() as any);

      const { error } = await (supabase
        .from(selectedTable as any)
        .delete()
        .eq('id', id) as any);
      
      if (error) throw error;

      await supabase.from('audit_logs').insert([{
        table_name: selectedTable,
        action: 'DELETE',
        record_id: id,
        old_data: oldData,
        user_id: userId
      }]);
    },
    onSuccess: () => {
      toast.success('Record deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['table-data', selectedTable] });
    },
    onError: (error: any) => {
      toast.error(`Failed to delete record: ${error.message}`);
    }
  });

  // Save record mutation - use type assertion for dynamic table names
  const saveMutation = useMutation({
    mutationFn: async (formData: any) => {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;

      if (editingRecord) {
        // Update
        const { error } = await (supabase
          .from(selectedTable as any)
          .update(formData)
          .eq('id', editingRecord.id) as any);
        
        if (error) throw error;

        // Log action manually since RLS/Triggers might not be setup for all tables
        await supabase.from('audit_logs').insert([{
          table_name: selectedTable,
          action: 'UPDATE',
          record_id: editingRecord.id,
          old_data: editingRecord,
          new_data: formData,
          user_id: userId
        }]);
      } else {
        // Insert
        const { data, error } = await (supabase
          .from(selectedTable as any)
          .insert(formData)
          .select()
          .single() as any);
        
        if (error) throw error;

        await supabase.from('audit_logs').insert([{
          table_name: selectedTable,
          action: 'INSERT',
          record_id: data?.id,
          new_data: data,
          user_id: userId
        }]);
      }
    },
    onSuccess: () => {
      toast.success(editingRecord ? 'Record updated' : 'Record created');
      setIsFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ['table-data', selectedTable] });
    },
    onError: (error: any) => {
      toast.error(`Failed to save record: ${error.message}`);
    }
  });

  const columns = data?.rows.length ? Object.keys(data.rows[0]) : [];

  const handleAdd = () => {
    setEditingRecord(null);
    setIsFormOpen(true);
  };

  const handleEdit = (record: any) => {
    setEditingRecord(record);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this record? This action cannot be undone.')) {
      deleteMutation.mutate(id);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl flex items-center">
                <TableIcon className="h-5 w-5 mr-2" />
                Data Explorer
              </CardTitle>
              <CardDescription>Browse and manage records in any database table.</CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Select value={selectedTable} onValueChange={setSelectedTable}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Select table" />
                </SelectTrigger>
                <SelectContent>
                  {tables.map(table => (
                    <SelectItem key={table} value={table}>{table}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" onClick={() => refetch()} disabled={isLoading}>
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              </Button>
              <Button size="sm" onClick={handleAdd}>
                <Plus className="h-4 w-4 mr-2" />
                Add Record
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder={`Search in ${selectedTable}...`} 
                className="pl-8 h-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4 mr-2" />
              Filters
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

          <div className="rounded-md border overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    {columns.map(col => (
                      <TableHead key={col} className="font-mono text-xs font-bold uppercase tracking-wider">
                        {col}
                      </TableHead>
                    ))}
                    <TableHead className="w-[80px] text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={columns.length + 1} className="h-24 text-center">
                        <RefreshCw className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">Loading records...</p>
                      </TableCell>
                    </TableRow>
                  ) : data?.rows.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={columns.length + 1} className="h-24 text-center">
                        <p className="text-muted-foreground italic">No records found in this table.</p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    data?.rows.map((row: any, i: number) => (
                      <TableRow key={row.id || i} className="hover:bg-accent/50 transition-colors">
                        {columns.map(col => (
                          <TableCell key={col} className="max-w-[200px] truncate font-mono text-xs">
                            {typeof row[col] === 'object' ? JSON.stringify(row[col]) : String(row[col])}
                          </TableCell>
                        ))}
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => handleEdit(row)}>
                                <Edit2 className="h-4 w-4 mr-2" /> Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                className="text-destructive"
                                onClick={() => handleDelete(row.id)}
                              >
                                <Trash2 className="h-4 w-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex items-center justify-between mt-4">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-medium">{(page - 1) * pageSize + 1}</span> to <span className="font-medium">{Math.min(page * pageSize, data?.count || 0)}</span> of <span className="font-medium">{data?.count || 0}</span> results
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-1" /> Previous
              </Button>
              <div className="text-sm font-medium px-4">Page {page}</div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setPage(p => p + 1)}
                disabled={page * pageSize >= (data?.count || 0)}
              >
                Next <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <RecordForm
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        tableName={selectedTable}
        record={editingRecord}
        columns={columns}
        onSave={(data) => saveMutation.mutate(data)}
        isSaving={saveMutation.isPending}
      />
    </div>
  );
}
