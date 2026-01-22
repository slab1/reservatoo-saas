import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Database, Table, Code, Share2, History, Shield } from 'lucide-react';
import { SchemaBrowser } from './SchemaBrowser';
import { DataExplorer } from './DataExplorer';
import { SqlEditor } from './SqlEditor';
import { VisualRelationship } from './VisualRelationship';
import { AuditLogsTable } from '../AuditLogsTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function DatabaseManager() {
  const [activeTab, setActiveTab] = useState('schema');

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h2 className="text-3xl font-bold tracking-tight">Database Management System</h2>
        <p className="text-muted-foreground">
          Comprehensive tools for schema management, data operations, and database auditing.
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid grid-cols-2 md:grid-cols-5 lg:grid-cols-6 gap-2 bg-transparent h-auto p-0">
          <TabsTrigger value="schema" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Table className="h-4 w-4 mr-2" />
            Schema
          </TabsTrigger>
          <TabsTrigger value="data" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Database className="h-4 w-4 mr-2" />
            Data
          </TabsTrigger>
          <TabsTrigger value="sql" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Code className="h-4 w-4 mr-2" />
            SQL Editor
          </TabsTrigger>
          <TabsTrigger value="design" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Share2 className="h-4 w-4 mr-2" />
            Design
          </TabsTrigger>
          <TabsTrigger value="audit" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <History className="h-4 w-4 mr-2" />
            Audit
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schema" className="space-y-4">
          <SchemaBrowser />
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <DataExplorer />
        </TabsContent>

        <TabsContent value="sql" className="space-y-4">
          <SqlEditor />
        </TabsContent>

        <TabsContent value="design" className="space-y-4">
          <VisualRelationship />
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Audit Logs</CardTitle>
              <CardDescription>Monitor all changes and operations performed on the database.</CardDescription>
            </CardHeader>
            <CardContent>
              <AuditLogsTable />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
