
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { File, Upload, X, FileText, Loader2 } from 'lucide-react';

interface FileUploadProps {
  onFileUrlChange: (url: string | null, metadata?: { name: string, size: number, type: string }) => void;
  storageBucket: string;
  storagePath: string;
  fileTypes?: string; // e.g., "image/*", "application/pdf", etc.
  className?: string;
  buttonText?: string;
}

export function FileUpload({ 
  onFileUrlChange, 
  storageBucket, 
  storagePath,
  fileTypes = "*",
  className = '',
  buttonText = 'Upload File'
}: FileUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return;
      
      const file = e.target.files[0];
      setIsUploading(true);
      setFileName(file.name);
      
      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${storagePath}/${fileName}`;
      
      const { error: uploadError } = await supabase.storage
        .from(storageBucket)
        .upload(filePath, file);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from(storageBucket)
        .getPublicUrl(filePath);
      
      onFileUrlChange(publicUrl, {
        name: file.name,
        size: file.size,
        type: file.type
      });
      toast.success('File uploaded successfully');
      
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Failed to upload file');
      setFileName(null);
    } finally {
      setIsUploading(false);
    }
  };

  const handleClear = () => {
    setFileName(null);
    onFileUrlChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Button 
        variant="outline" 
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading}
        className="flex-1"
      >
        {isUploading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Uploading...
          </>
        ) : (
          <>
            <Upload className="mr-2 h-4 w-4" />
            {buttonText}
          </>
        )}
      </Button>
      
      <Input
        ref={fileInputRef}
        type="file"
        accept={fileTypes}
        onChange={handleFileChange}
        className="hidden"
        disabled={isUploading}
      />
      
      {fileName && (
        <div className="flex items-center gap-2 border rounded-md px-3 py-1.5 flex-1 bg-muted/30">
          <FileText className="h-4 w-4 flex-shrink-0" />
          <span className="text-sm truncate">{fileName}</span>
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6 ml-auto flex-shrink-0"
            onClick={handleClear}
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  );
}
