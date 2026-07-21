import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ArrowLeft, KeyRound, CheckCircle2 } from 'lucide-react';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import api from '../services/api';

const forgotFormSchema = z.object({
  email: z.string().email('Invalid email address'),
});

type ForgotFormValues = z.infer<typeof forgotFormSchema>;

export const ForgotPasswordPage: React.FC = () => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotFormSchema),
  });

  const onSubmit = async (data: ForgotFormValues) => {
    setIsLoading(true);
    try {
      const response = await api.post('/auth/forgot-password', data);
      toast(response.data.message, 'success');
      setSubmittedEmail(data.email);
      setIsSubmitted(true);
    } catch (error: any) {
      console.error('Forgot password submission error:', error);
      const errorMsg = error.response?.data?.message || 'Something went wrong';
      toast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="bg-white p-8 rounded-2xl shadow-premium border border-slate-100/80 max-w-md w-full relative z-10 flex flex-col gap-6">
        {!isSubmitted ? (
          <>
            <div className="flex flex-col gap-1.5 text-center">
              <div className="h-11 w-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shadow-sm mx-auto mb-2">
                <KeyRound className="h-5 w-5" />
              </div>
              <h2 className="text-2xl font-extrabold text-slate-800 tracking-tight">Forgot Password?</h2>
              <p className="text-sm text-slate-400">Enter your email to receive a password reset link.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
              <div className="relative">
                <Mail className="absolute left-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="jane.doe@company.com"
                  className="pl-11"
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>

              <Button type="submit" className="w-full mt-2" isLoading={isLoading}>
                Send Reset Link
              </Button>
            </form>
          </>
        ) : (
          <div className="flex flex-col gap-4 text-center">
            <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shadow-sm mx-auto">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            
            <div className="flex flex-col gap-1">
              <h2 className="text-xl font-extrabold text-slate-800 tracking-tight">Check Your Email</h2>
              <p className="text-xs text-slate-500 leading-relaxed mt-1">
                We have sent a password reset link to <strong className="text-slate-800">{submittedEmail}</strong>. Please check your inbox and follow the instructions to create a new password.
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-[11px] text-slate-500 text-left leading-relaxed">
              💡 Didn't receive the email? Check your spam folder or verify that you entered the correct email address.
            </div>

            <Button
              variant="secondary"
              onClick={() => {
                setIsSubmitted(false);
                setSubmittedEmail('');
              }}
              className="w-full mt-1"
            >
              Resend / Enter Another Email
            </Button>
          </div>
        )}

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
