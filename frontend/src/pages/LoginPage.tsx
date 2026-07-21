import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, Lock } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import api from '../services/api';

const loginFormSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginFormSchema>;

export const LoginPage: React.FC = () => {
  const { setAuth } = useAuthStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  const onSubmit = async (data: LoginFormValues) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/login', data);
      const { token, user, organization, workspace } = response.data;
      
      setAuth(token, user, organization, workspace);
      toast(`Welcome back, ${user.name}!`, 'success');
      navigate('/dashboard');
    } catch (error: any) {
      console.error('Login submission error:', error);
      const errorMsg = error.response?.data?.message || 'Invalid email or password';
      toast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background visual element */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Main Login Card */}
      <div className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100/80 max-w-md w-full relative z-10 flex flex-col gap-6">
        <div className="text-center flex flex-col gap-1.5">
          <div className="h-11 w-11 rounded-xl bg-brand-600 flex items-center justify-center text-white font-bold text-xl shadow-sm mx-auto mb-2">
            S
          </div>
          <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Enterprise Login</h2>
          <p className="text-sm text-slate-400">Sign in to your organization workspace dashboard.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="relative">
            <Mail className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Email Address"
              type="email"
              placeholder="name@company.com"
              className="pl-11"
              error={errors.email?.message}
              {...register('email')}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              className="pl-11"
              error={errors.password?.message}
              {...register('password')}
            />
          </div>

          <div className="flex items-center justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-bold text-brand-600 hover:text-brand-700 transition-colors"
            >
              Forgot Password?
            </Link>
          </div>

          <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
            Sign In
          </Button>
        </form>

        <div className="text-center text-sm text-slate-500 pt-2 border-t border-slate-50">
          New to the platform?{' '}
          <Link to="/register" className="text-brand-600 hover:text-brand-700 font-bold hover:underline transition-all">
            Create Space
          </Link>
        </div>
      </div>
    </div>
  );
};
