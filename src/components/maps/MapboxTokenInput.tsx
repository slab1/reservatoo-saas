
import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ExternalLink } from 'lucide-react';

interface MapboxTokenInputProps {
  onTokenSet: (token: string) => void;
}

export function MapboxTokenInput({ onTokenSet }: MapboxTokenInputProps) {
  const [token, setToken] = useState('');
  const [savedToken, setSavedToken] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('mapbox_token');
    if (stored) {
      setSavedToken(stored);
      onTokenSet(stored);
    }
  }, [onTokenSet]);

  const handleSaveToken = () => {
    if (token.trim()) {
      localStorage.setItem('mapbox_token', token.trim());
      setSavedToken(token.trim());
      onTokenSet(token.trim());
    }
  };

  const handleClearToken = () => {
    localStorage.removeItem('mapbox_token');
    setSavedToken(null);
    setToken('');
  };

  if (savedToken) {
    return (
      <Alert>
        <AlertDescription className="flex items-center justify-between">
          <span>Mapbox token is configured</span>
          <Button variant="outline" size="sm" onClick={handleClearToken}>
            Clear Token
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle>Mapbox Configuration Required</CardTitle>
        <CardDescription>
          To display maps, please enter your Mapbox public token. 
          <a 
            href="https://mapbox.com/" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center ml-1 text-blue-600 hover:text-blue-800"
          >
            Get your token here <ExternalLink className="h-3 w-3 ml-1" />
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2">
          <Input
            placeholder="pk.eyJ1IjoieW91cnVzZXJuYW1lIiwiYSI6ImNsaWkuLi4"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="flex-1"
          />
          <Button onClick={handleSaveToken} disabled={!token.trim()}>
            Save Token
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
