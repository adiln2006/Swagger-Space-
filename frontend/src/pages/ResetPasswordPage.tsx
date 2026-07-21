import React, { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ArrowLeft, KeyRound } from 'lucide-react';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import api from '../services/api';

const resetFormSchema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type ResetFormValues = z.infer<typeof resetFormSchema>;

export const ResetPasswordPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetFormSchema),
  });

  const onSubmit = async (data: ResetFormValues) => {
    if (!token) {
      toast('Invalid or missing password reset token', 'error');
      return;
    }

    setIsLoading(true);
    try {
      await api.post(`/auth/reset-password/${token}`, { password: data.password });
      toast('Password updated successfully! Please log in with your new credentials.', 'success');
      navigate('/login');
    } catch (error: any) {
      console.error('Password reset submit error:', error);
      const errorMsg = error.response?.data?.message || 'Token is invalid or has expired';
      toast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100/80 max-w-md w-full relative z-10 flex flex-col gap-6">
        <div className="flex flex-col gap-1.5 text-center">
          <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shadow-sm mx-auto mb-2">
            <KeyRound className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Set New Password</h2>
          <p className="text-sm text-slate-400">Choose a secure, strong password for your account.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="relative">
            <Lock className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="New Password"
              type="password"
              placeholder="••••••••"
              className="pl-11"
              error={errors.password?.message}
              {...register('password')}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Confirm Password"
              type="password"
              placeholder="••••••••"
              className="pl-11"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
          </div>

          <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
            Reset Password
          </Button>
        </form>

        <div className="text-center pt-2 border-t border-slate-50">
          <Link
            to="/login"
            className="inline-flex items-center justify-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
