import React, { useState, useRef } from 'react';
import { UploadCloud, FileJson, FileCode, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from './Toast';

interface UploadAreaProps {
  onFileLoaded: (content: string, filename: string, fileType: 'yaml' | 'json') => void;
  selectedFilename: string | null;
}

export const UploadArea: React.FC<UploadAreaProps> = ({ onFileLoaded, selectedFilename }) => {
  const { toast } = useToast();
  const [isDragActive, setIsDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file) return;

    const filename = file.name;
    const extension = filename.split('.').pop()?.toLowerCase();
    
    if (extension !== 'json' && extension !== 'yaml' && extension !== 'yml') {
      toast('Invalid file type. Only .json, .yaml, and .yml extensions are supported.', 'error');
      return;
    }

    const type = extension === 'json' ? 'json' : 'yaml';

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      if (!content || !content.trim()) {
        toast('Selected file is empty.', 'error');
        return;
      }
      onFileLoaded(content, filename, type);
      toast(`File "${filename}" loaded successfully!`, 'success');
    };
    reader.onerror = () => {
      toast('Failed to read file content.', 'error');
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const isYaml = selectedFilename?.endsWith('.yaml') || selectedFilename?.endsWith('.yml');

  return (
    <div
      onDragEnter={handleDrag}
      onDragOver={handleDrag}
      onDragLeave={handleDrag}
      onDrop={handleDrop}
      onClick={triggerFileInput}
      className={`w-full p-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center text-center cursor-pointer transition-all-300 ${
        isDragActive
          ? 'border-brand-500 bg-brand-50/50 shadow-sm scale-[1.01]'
          : selectedFilename
          ? 'border-emerald-200 bg-emerald-50/20 hover:bg-slate-50/60'
          : 'border-slate-200 hover:border-brand-400 hover:bg-slate-50/60'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.yaml,.yml"
        className="hidden"
        onChange={handleFileChange}
      />

      {selectedFilename ? (
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-sm">
            {isYaml ? <FileCode className="h-6 w-6" /> : <FileJson className="h-6 w-6" />}
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold text-slate-800 flex items-center gap-1.5 justify-center">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
              {selectedFilename}
            </p>
            <p className="text-xs text-slate-400">Click or drag another file to replace</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-slate-50 text-slate-400 border border-slate-100 flex items-center justify-center shadow-sm">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div className="flex flex-col gap-1">
            <p className="text-sm font-bold text-slate-700">
              Drag & Drop your OpenAPI spec or <span className="text-brand-600 hover:underline">browse files</span>
            </p>
            <p className="text-xs text-slate-400">Supports .yaml, .yml, or .json files</p>
          </div>
        </div>
      )}
    </div>
  );
};
