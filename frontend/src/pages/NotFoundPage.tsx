import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden text-center">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100/80 max-w-md w-full relative z-10 flex flex-col items-center gap-6">
        <div className="h-16 w-16 bg-brand-50 text-brand-600 rounded-2xl flex items-center justify-center shadow-sm">
          <HelpCircle className="h-8 w-8" />
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-extrabold text-slate-800 tracking-tight leading-none">404</h2>
          <h3 className="text-lg font-bold text-slate-700 leading-normal">Page Not Found</h3>
          <p className="text-sm text-slate-400 leading-normal">
            The page you are looking for does not exist, was removed, or had its URL altered.
          </p>
        </div>

        <Button onClick={() => navigate('/dashboard')} className="w-full flex items-center gap-2 shadow-sm font-semibold justify-center">
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Space</span>
        </Button>
      </div>
    </div>
  );
};
