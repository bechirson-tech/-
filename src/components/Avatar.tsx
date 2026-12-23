import { useState } from 'react';
import { getAvatarInitials } from '../lib/utils';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-20 h-20 text-2xl',
};

const PALETTES = [
  'bg-[#E8F3EC] text-[#006B38]',
  'bg-[#FCEBEF] text-[#CF1435]',
  'bg-amber-50 text-amber-800',
  'bg-slate-100 text-slate-700',
  'bg-emerald-50 text-emerald-800',
];

function pickPalette(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

export function Avatar({ name, src, size = 'md', className = '' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 border border-[#E3E7E4] ${className}`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${pickPalette(
        name,
      )} rounded-full shrink-0 flex items-center justify-center font-heading font-bold select-none border border-black/5 ${className}`}
      aria-label={name}
    >
      {getAvatarInitials(name)}
    </div>
  );
}
