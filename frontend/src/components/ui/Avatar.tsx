import React from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  className = '',
}) => {
  const getInitials = (userName: string) => {
    const parts = userName.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return userName.slice(0, 2).toUpperCase();
  };

  const getGradient = (userName: string) => {
    const colors = [
      'from-purple-500 to-indigo-600',
      'from-pink-500 to-rose-600',
      'from-blue-500 to-violet-600',
      'from-fuchsia-500 to-purple-700',
    ];
    let sum = 0;
    for (let i = 0; i < userName.length; i++) {
      sum += userName.charCodeAt(i);
    }
    return colors[sum % colors.length];
  };

  const sizeClasses = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-10 w-10 text-sm',
    lg: 'h-16 w-16 text-lg font-semibold',
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden text-white select-none ${
        sizeClasses[size]
      } ${src ? 'bg-slate-100' : `bg-gradient-to-tr ${getGradient(name)}`} ${className}`}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          className="h-full w-full object-cover"
          onError={(e) => {
            // Remove src if image fails to load
            (e.target as HTMLImageElement).style.display = 'none';
          }}
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}
    </div>
  );
};
