import React, { useState } from 'react';
import { Orbit } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackTitle,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0e1726] via-[#0a121a] to-[#061814] text-slate-400 p-6 ${className}`}
      >
        <Orbit className="w-8 h-8 text-emerald-500/70 mb-2" aria-hidden="true" />
        <span className="font-display text-sm text-slate-300 text-center">
          {fallbackTitle}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
