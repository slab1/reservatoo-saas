import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ExternalLink, Copy, Code, Shield, Zap, BookOpen } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DeveloperPortal: React.FC = () => {
  const { toast } = useToast();
  const apiBaseUrl = "https://reewcfpjlnufktvahtii.supabase.co/functions/v1/external-api";

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "Code snippet copied successfully.",
    });
  };

  const curlExample = `curl -X GET "${apiBaseUrl}/v1/health" \\
  -H "X-API-KEY: your_api_key_here"`;

  const jsExample = `const response = await fetch("${apiBaseUrl}/v1/health", {
  headers: {
    "X-API-KEY": "your_api_key_here"
  }
});
const data = await response.json();
console.log(data);`;

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight">Developer Portal</h1>
        <p className="text-xl text-muted-foreground">
          Build powerful integrations with our robust and secure External API.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <Shield className="w-8 h-8 text-primary mb-2" />
            <CardTitle>Secure Auth</CardTitle>
            <CardDescription>Industry standard API key authentication</CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <Zap className="w-8 h-8 text-primary mb-2" />
            <CardTitle>High Performance</CardTitle>
            <CardDescription>Edge-optimized response times globally</CardDescription>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <BookOpen className="w-8 h-8 text-primary mb-2" />
            <CardTitle>Full Docs</CardTitle>
            <CardDescription>Interactive Swagger/OpenAPI documentation</CardDescription>
          </CardHeader>
        </Card>
      </div>

      <Tabs defaultValue="getting-started" className="w-full">
        <TabsList className="grid w-full grid-cols-1 md:w-[600px] md:grid-cols-3">
          <TabsTrigger value="getting-started">Getting Started</TabsTrigger>
          <TabsTrigger value="authentication">Authentication</TabsTrigger>
          <TabsTrigger value="endpoints">Endpoints</TabsTrigger>
        </TabsList>

        <TabsContent value="getting-started" className="mt-6 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Start Guide</CardTitle>
              <CardDescription>Get up and running in minutes</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">1. Generate an API Key</h3>
                <p className="text-muted-foreground">
                  Head to the <strong>Admin Dashboard &gt; Developer</strong> section to generate your first API key.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold text-lg">2. Base URL</h3>
                <p className="text-muted-foreground">All API requests should be made to the following base URL:</p>
                <div className="bg-muted p-3 rounded-md flex justify-between items-center font-mono text-sm">
                  <span>{apiBaseUrl}</span>
                  <Button variant="ghost" size="sm" onClick={() => copyToClipboard(apiBaseUrl)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="pt-4">
                <Button onClick={() => window.open(`${apiBaseUrl}/swagger-ui`, '_blank')}>
                  View Interactive API Docs (Swagger)
                  <ExternalLink className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="authentication" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Authentication</CardTitle>
              <CardDescription>How to authenticate your requests</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p>
                Our API uses custom API keys to authenticate requests. You can view and manage your API keys in the 
                <strong> Developer Settings</strong> page.
              </p>
              <div className="bg-amber-50 border-l-4 border-amber-400 p-4 dark:bg-amber-900/20">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <Shield className="h-5 w-5 text-amber-400" />
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-amber-700 dark:text-amber-200">
                      <strong>Security Tip:</strong> Your API keys carry significant privileges. Keep them secure and never share them in client-side code or public repositories.
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="font-semibold">Request Header</h3>
                <p className="text-muted-foreground">Include your API key in the <code>X-API-KEY</code> header of every request.</p>
                <div className="bg-muted p-3 rounded-md font-mono text-sm">
                  X-API-KEY: rt_your_secret_key_here
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="endpoints" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle>Example Endpoints</CardTitle>
              <CardDescription>Try your first API call</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Code className="h-5 w-5" /> Curl Example
                  </h3>
                  <Button variant="ghost" size="sm" onClick={() => copyToClipboard(curlExample)}>
                    <Copy className="h-4 w-4 mr-2" /> Copy
                  </Button>
                </div>
                <pre className="bg-slate-950 text-slate-50 p-4 rounded-md overflow-x-auto font-mono text-sm">
                  {curlExample}
                </pre>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold flex items-center gap-2">
                    <Code className="h-5 w-5" /> JavaScript Fetch
                  </h3>
                  <Button variant="ghost" size="sm" onClick={() => copyToClipboard(jsExample)}>
                    <Copy className="h-4 w-4 mr-2" /> Copy
                  </Button>
                </div>
                <pre className="bg-slate-950 text-slate-50 p-4 rounded-md overflow-x-auto font-mono text-sm">
                  {jsExample}
                </pre>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DeveloperPortal;
