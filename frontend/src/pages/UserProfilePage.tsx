import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Briefcase, Mail, Shield, CheckCircle, Camera } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useToast } from '../components/ui/Toast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Avatar } from '../components/ui/Avatar';
import api from '../services/api';

const profileFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  jobTitle: z.string().optional(),
  profilePicture: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export const UserProfilePage: React.FC = () => {
  const { user, organization, updateUser } = useAuthStore();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Prest options for simulated avatars to allow interactive visual modifications
  const presetAvatars = [
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&h=150&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&h=150&q=80',
  ];

  const [selectedAvatar, setSelectedAvatar] = useState<string>(user?.profilePicture || '');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name || '',
      jobTitle: user?.jobTitle || '',
      profilePicture: user?.profilePicture || '',
    },
  });

  const handleAvatarSelect = (avatarUrl: string) => {
    setSelectedAvatar(avatarUrl);
    setValue('profilePicture', avatarUrl);
  };

  const onSubmit = async (data: ProfileFormValues) => {
    setIsLoading(true);
    try {
      const response = await api.put('/users/profile', data);
      updateUser(response.data.user);
      toast('Profile updated successfully!', 'success');
    } catch (error: any) {
      console.error('Update profile error:', error);
      const errorMsg = error.response?.data?.message || 'Failed to update profile details';
      toast(errorMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      {/* Title Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft">
        <h1 className="text-2xl font-extrabold text-slate-800 tracking-tight">Account Profile</h1>
        <p className="text-sm text-slate-400 font-medium">
          Modify your identification parameters, job description, and avatar layouts.
        </p>
      </div>

      {/* Main Profile Editor Box */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Card: Summary Details & Preset Avatar Selector */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft flex flex-col items-center text-center gap-4">
          <div className="relative">
            <Avatar name={user.name} src={selectedAvatar} size="lg" className="shadow-md" />
            <div className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-brand-600 text-white flex items-center justify-center border border-white">
              <Camera className="h-3 w-3" />
            </div>
          </div>

          <div className="flex flex-col gap-1 mt-1">
            <h3 className="text-base font-bold text-slate-800 leading-normal">{user.name}</h3>
            <p className="text-xs font-semibold text-slate-400 leading-none">{user.jobTitle || 'Team Member'}</p>
            <span className="text-[10px] font-extrabold text-brand-700 bg-brand-50 border border-brand-100 px-2 py-0.5 rounded-md inline-block mx-auto mt-2 uppercase tracking-wide">
              {user.role}
            </span>
          </div>

          {/* Presets Selectors */}
          <div className="w-full pt-4 border-t border-slate-50 flex flex-col gap-3">
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Choose Avatar Preset</p>
            <div className="flex justify-center gap-2 flex-wrap">
              {presetAvatars.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleAvatarSelect(url)}
                  className={`h-11 w-11 rounded-full overflow-hidden border-2 transition-all p-0.5 ${
                    selectedAvatar === url ? 'border-brand-600 scale-105 shadow-sm' : 'border-transparent opacity-85 hover:opacity-100'
                  }`}
                >
                  <img src={url} alt={`Preset ${i}`} className="h-full w-full object-cover rounded-full" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleAvatarSelect('')}
                className={`h-11 w-11 rounded-full border bg-slate-100 flex items-center justify-center text-slate-500 transition-all font-mono text-[10px] uppercase font-bold p-0.5 ${
                  selectedAvatar === '' ? 'border-brand-600 scale-105' : 'border-transparent'
                }`}
              >
                None
              </button>
            </div>
          </div>
        </div>

        {/* Right Card: Account Forms */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft md:col-span-2">
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="relative">
              <User className="absolute right-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
              <Input
                label="Full Name"
                placeholder="e.g. Jane Doe"
                error={errors.name?.message}
                {...register('name')}
              />
            </div>

            <div className="relative">
              <Briefcase className="absolute right-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
              <Input
                label="Job Title"
                placeholder="e.g. Director of API Engineering"
                error={errors.jobTitle?.message}
                {...register('jobTitle')}
              />
            </div>

            <div className="relative">
              <Mail className="absolute right-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
              <Input
                label="Email Address (read-only)"
                type="email"
                value={user.email}
                disabled
                className="bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200"
              />
            </div>

            <div className="relative">
              <Shield className="absolute right-4 top-[38px] h-4 w-4 text-slate-400 pointer-events-none" />
              <Input
                label="Organization (read-only)"
                value={organization?.name || 'N/A'}
                disabled
                className="bg-slate-50 text-slate-400 cursor-not-allowed border-slate-200"
              />
            </div>

            <input type="hidden" {...register('profilePicture')} />

            <div className="flex justify-end gap-3 mt-4 border-t border-slate-50 pt-4">
              <Button type="submit" isLoading={isLoading} className="font-semibold px-6 shadow-sm">
                Save Account Profile
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
