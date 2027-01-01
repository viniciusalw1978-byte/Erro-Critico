import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { getCustomPortrait } from '../lib/portraitStorage';

interface CharacterAvatarProps {
  portraitId: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES = {
  sm: 'w-11 h-11 rounded-xl',
  md: 'w-14 h-14 rounded-2xl',
  lg: 'w-20 h-20 rounded-2xl',
};

const ICON_SIZES = {
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
  lg: 'w-9 h-9',
};

export function CharacterAvatar({ portraitId, name, size = 'md' }: CharacterAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [portraitId]);

  const customSrc = portraitId.startsWith('upload_') ? getCustomPortrait(portraitId) : null;
  const showImage = Boolean(customSrc) && !imgFailed && portraitId !== 'none';

  if (showImage && customSrc) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} shrink-0 overflow-hidden bg-[#ECEEF2] border border-[#E2E5EB]`}
      >
        <img
          src={customSrc}
          alt={`Retrato de ${name || 'personagem'}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 flex items-center justify-center bg-[#ECEEF2] border border-[#DCE0E8] text-[#8A93A5] select-none`}
      aria-label={`Sem foto de perfil para ${name || 'personagem'}`}
    >
      <User className={ICON_SIZES[size]} strokeWidth={1.75} />
    </div>
  );
}
