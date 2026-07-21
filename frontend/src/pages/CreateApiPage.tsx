import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Upload, FileCode, Plus, X, AlertTriangle, HelpCircle } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { UploadArea } from '../components/ui/UploadArea';
import api from '../services/api';

const createApiFormSchema = z.object({
  name: z.string().min(2, 'API name must be at least 2 characters'),
  description: z.string().optional(),
  version: z.string().min(1, 'Version is required'),
  status: z.enum(['Active', 'Draft', 'Deprecated']),
  specification: z.string().min(1, 'Specification content is required'),
  specificationType: z.enum(['yaml', 'json']),
});

type CreateApiFormValues = z.infer<typeof createApiFormSchema>;

export const CreateApiPage: React.FC = () => {
  const { workspace } = useAuthStore();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(false);
  const [sourceTab, setSourceTab] = useState<'upload' | 'paste'>('upload');
  const [filename, setFilename] = useState<string | null>(null);
  
  // Tags State
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  
  // Backend validation warning display
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateApiFormValues>({
    resolver: zodResolver(createApiFormSchema),
    defaultValues: {
      status: 'Draft',
      version: '1.0.0',
      specification: '',
      specificationType: 'yaml',
    },
  });

  const specContent = watch('specification');
  const specType = watch('specificationType');

  // Handle file loaded from UploadArea
  const handleFileLoaded = (content: string, name: string, type: 'yaml' | 'json') => {
    setFilename(name);
    setValue('specification', content);
    setValue('specificationType', type);
    setValidationError(null); // Clear errors
    
    // Auto-fill API name from filename if empty
    const guessedName = name.replace(/\.[^/.]+$/, "").replace(/[_-]/g, " ");
    setValue('name', guessedName.charAt(0).toUpperCase() + guessedName.slice(1));
  };

  // Add Tag Pill
  const addTag = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanTag = tagInput.trim();
    if (cleanTag && !tags.includes(cleanTag)) {
      setTags([...tags, cleanTag]);
      setTagInput('');
    }
  };

  // Remove Tag Pill
  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const onSubmit = async (data: CreateApiFormValues) => {
    if (!workspace) {
      toast('No active workspace selected. Session invalid.', 'error');
      return;
    }

    if (!data.specification.trim()) {
      toast('Please supply a valid specification file or paste content.', 'error');
      return;
    }

    setIsLoading(true);
    setValidationError(null);

    try {
      await api.post('/apis', {
        ...data,
        tags,
        workspaceId: workspace.id,
      });

      toast('API Specification registered successfully!', 'success');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('API creation error:', error);
      if (error.response && error.response.status === 400 && error.response.data.validationError) {
        // Capture specific OpenAPI schema validation errors
        setValidationError(error.response.data.validationError);
        toast('Specification validation failed. Review the errors.', 'error');
      } else {
        const errorMsg = error.response?.data?.message || 'Failed to register API specification';
        toast(errorMsg, 'error');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      {/* Title Header */}
      <div className="flex items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-soft">
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9 !p-0 border border-slate-100 hover:bg-slate-50 rounded-xl"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft className="h-4.5 w-4.5 text-slate-500" />
        </Button>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">Create API Specification</h1>
          <p className="text-xs text-slate-400 font-medium">
            Register and validate a new Swagger specification in {workspace?.name}.
          </p>
        </div>
      </div>

      {/* Form Area */}
      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Side: Metadata Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft flex flex-col gap-4 self-start">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider border-b border-slate-50 pb-2">
            Metadata Details
          </h3>

          <Input
            label="API Card Name"
            placeholder="e.g. Identity Services API"
            error={errors.name?.message}
            {...register('name')}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Description
            </label>
            <textarea
              placeholder="e.g. Endpoints and services catalog for user credentials management..."
              className="w-full min-h-[90px] px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all duration-200"
              {...register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Version"
              placeholder="e.g. 1.0.0"
              error={errors.version?.message}
              {...register('version')}
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
                Status
              </label>
              <select
                className="w-full px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 cursor-pointer"
                {...register('status')}
              >
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Deprecated">Deprecated</option>
              </select>
            </div>
          </div>

          {/* Tags Pills Section */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
              Tags
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Add tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
              />
              <Button type="button" variant="secondary" onClick={() => addTag()} className="px-3 py-2 font-semibold">
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {/* Render tag list */}
            {tags.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap mt-2 p-2 bg-slate-50 rounded-xl border border-slate-100">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 text-xs bg-brand-50 text-brand-700 font-bold px-2.5 py-1 rounded-full border border-brand-100/50"
                  >
                    <span>{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className="text-brand-500 hover:text-brand-700 p-0.5 rounded-full hover:bg-brand-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Specification Upload/Editor */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft lg:col-span-2 flex flex-col gap-5">
          {/* Tabs header */}
          <div className="flex border-b border-slate-100 pb-2 justify-between items-center">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Specification Schema
            </h3>

            <div className="flex border border-slate-200/60 rounded-xl p-0.5 bg-slate-50 select-none text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSourceTab('upload')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  sourceTab === 'upload' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                Upload File
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('paste')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors ${
                  sourceTab === 'paste' ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <FileCode className="h-3.5 w-3.5" />
                Paste raw spec
              </button>
            </div>
          </div>

          {/* Validation Fail Display */}
          {validationError && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex gap-3 text-red-800">
              <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1 text-xs">
                <span className="font-bold">OpenAPI Schema Validation Error</span>
                <p className="leading-relaxed opacity-90">{validationError}</p>
              </div>
            </div>
          )}

          {/* Tab 1: Upload */}
          {sourceTab === 'upload' && (
            <div className="flex flex-col gap-4">
              <UploadArea onFileLoaded={handleFileLoaded} selectedFilename={filename} />
              
              {specContent && (
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex flex-col gap-2">
                  <div className="flex justify-between items-center text-xs font-bold text-slate-500 uppercase">
                    <span>Parsed Content Preview ({specType})</span>
                    <span className="text-[10px] text-brand-600">{specContent.length} bytes loaded</span>
                  </div>
                  <pre className="text-xs font-mono bg-white border border-slate-200/50 p-3 rounded-lg overflow-x-auto max-h-[220px] text-slate-600 leading-normal">
                    {specContent.slice(0, 800)}
                    {specContent.length > 800 ? '\n... (truncated preview)' : ''}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Paste Content */}
          {sourceTab === 'paste' && (
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Paste JSON or YAML specification
                </label>
                <div className="flex gap-2 text-xs font-bold bg-slate-100 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setValue('specificationType', 'yaml')}
                    className={`px-2.5 py-1 rounded ${
                      specType === 'yaml' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    YAML
                  </button>
                  <button
                    type="button"
                    onClick={() => setValue('specificationType', 'json')}
                    className={`px-2.5 py-1 rounded ${
                      specType === 'json' ? 'bg-white text-slate-700 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    JSON
                  </button>
                </div>
              </div>

              <textarea
                placeholder={
                  specType === 'yaml'
                    ? 'openapi: 3.0.0\ninfo:\n  title: My Service\n  version: 1.0.0\npaths:\n  /users:\n    get:\n      responses:\n        200:\n          description: Success'
                    : '{\n  "openapi": "3.0.0",\n  "info": {\n    "title": "My Service",\n    "version": "1.0.0"\n  },\n  "paths": {}\n}'
                }
                className="w-full min-h-[300px] p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 leading-normal"
                onChange={(e) => {
                  setValue('specification', e.target.value);
                  setValidationError(null);
                }}
                value={specContent}
              />
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 mt-4 border-t border-slate-50 pt-4">
            <Button variant="secondary" type="button" onClick={() => navigate('/dashboard')} disabled={isLoading}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isLoading} className="font-semibold px-6 shadow-sm">
              Save API Specification
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
