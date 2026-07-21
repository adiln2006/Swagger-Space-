import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Edit, FileCode, Plus, X, AlertTriangle } from 'lucide-react';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CardSkeleton } from '../components/ui/Skeleton';
import api from '../services/api';

const updateApiFormSchema = z.object({
  name: z.string().min(2, 'API name must be at least 2 characters'),
  description: z.string().optional(),
  version: z.string().min(1, 'Version is required'),
  status: z.enum(['Active', 'Draft', 'Deprecated']),
  specification: z.string().min(1, 'Specification content is required'),
  specificationType: z.enum(['yaml', 'json']),
});

type UpdateApiFormValues = z.infer<typeof updateApiFormSchema>;

export const EditApiPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Tags State
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  
  // Backend validation errors
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<UpdateApiFormValues>({
    resolver: zodResolver(updateApiFormSchema),
  });

  const specContent = watch('specification');
  const specType = watch('specificationType');

  // Load existing API spec details
  useEffect(() => {
    const fetchApiDetail = async () => {
      if (!id) return;
      try {
        setIsLoading(true);
        const response = await api.get(`/apis/${id}`);
        const apiItem = response.data.api;
        
        reset({
          name: apiItem.name,
          description: apiItem.description || '',
          version: apiItem.version,
          status: apiItem.status,
          specification: apiItem.specification,
          specificationType: apiItem.specificationType,
        });
        setTags(apiItem.tags || []);
      } catch (error) {
        console.error('Fetch API details error:', error);
        toast('Failed to load API details', 'error');
        navigate('/dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    fetchApiDetail();
  }, [id, reset]);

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

  const onSubmit = async (data: UpdateApiFormValues) => {
    if (!id) return;
    setActionLoading(true);
    setValidationError(null);

    try {
      await api.put(`/apis/${id}`, {
        ...data,
        tags,
      });

      toast('API Specification updated successfully!', 'success');
      navigate(`/apis/${id}`);
    } catch (error: any) {
      console.error('API update error:', error);
      if (error.response && error.response.status === 400 && error.response.data.validationError) {
        setValidationError(error.response.data.validationError);
        toast('Specification validation failed. Review the errors.', 'error');
      } else {
        const errorMsg = error.response?.data?.message || 'Failed to update API specification';
        toast(errorMsg, 'error');
      }
    } finally {
      setActionLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-4xl mx-auto">
        <CardSkeleton />
        <div className="lg:col-span-2">
          <CardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      {/* Title Header */}
      <div className="flex items-center gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-soft">
        <Button
          variant="ghost"
          size="sm"
          className="h-9 w-9 !p-0 border border-slate-100 hover:bg-slate-50 rounded-xl"
          onClick={() => navigate(`/apis/${id}`)}
        >
          <ArrowLeft className="h-4.5 w-4.5 text-slate-500" />
        </Button>
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-extrabold text-slate-800 tracking-tight">Edit API Specification</h1>
          <p className="text-xs text-slate-400 font-medium">
            Update specification file and metadata details.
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

        {/* Right Side: Specification Editor */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft lg:col-span-2 flex flex-col gap-5">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Specification Schema
            </h3>

            {/* JSON / YAML Selector */}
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

          {/* Validation Fail Display */}
          {validationError && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex gap-3 text-red-800">
              <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1 text-xs">
                <span className="font-bold">Specification Validation Error</span>
                <p className="leading-relaxed opacity-90">{validationError}</p>
              </div>
            </div>
          )}

          {/* Editor Textarea */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Edit specification content
            </label>
            <textarea
              className="w-full min-h-[400px] p-4 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 leading-normal"
              onChange={(e) => {
                setValue('specification', e.target.value);
                setValidationError(null);
              }}
              value={specContent}
            />
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 mt-4 border-t border-slate-50 pt-4">
            <Button variant="secondary" type="button" onClick={() => navigate(`/apis/${id}`)} disabled={actionLoading}>
              Cancel
            </Button>
            <Button type="submit" isLoading={actionLoading} className="font-semibold px-6 shadow-sm">
              Save Specification Changes
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
};
