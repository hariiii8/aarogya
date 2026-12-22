import React from 'react';

export interface BrandLogoProps {
  variant?: 'horizontal' | 'icon';
  theme?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<'horizontal' | 'icon', Record<'sm' | 'md' | 'lg' | 'xl', string>> = {
  horizontal: {
    sm: 'h-6 w-auto',
    md: 'h-8 w-auto',
    lg: 'h-10 w-auto',
    xl: 'h-12 w-auto',
  },
  icon: {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
    xl: 'h-12 w-12',
  },
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'horizontal',
  theme = 'light',
  size = 'md',
  className = '',
  alt = 'AAROGYA',
}) => {
  const src =
    variant === 'horizontal'
      ? '/brand/aarogya-logo-horizontal.png'
      : theme === 'dark'
        ? '/brand/aarogya-icon-dark.png'
        : '/brand/aarogya-icon.png';

  return (
    <img
      src={src}
      alt={alt}
      className={`object-contain select-none ${SIZE_CLASSES[variant][size]} ${className}`.trim()}
    />
  );
};
