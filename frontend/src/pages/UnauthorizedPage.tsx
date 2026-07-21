import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const UnauthorizedPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden text-center">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-red-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100/80 max-w-md w-full relative z-10 flex flex-col items-center gap-6">
        <div className="h-16 w-16 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center shadow-sm">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-extrabold text-slate-800 tracking-tight leading-normal">Access Restricted</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Your workspace role does not have authorization rights for this administration view. Contact your admin to change your credentials.
          </p>
        </div>

        <Button onClick={() => navigate('/dashboard')} className="w-full flex items-center gap-2 shadow-sm font-semibold justify-center">
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Dashboard</span>
        </Button>
      </div>
    </div>
  );
};
