import React from 'react';

interface BrandMarkProps {
  size?: number;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 28 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="25"
        height="25"
        rx="6"
        fill="var(--color-cotton)"
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />
      <path
        d="M7.5 19.5L13.5 8.5L19.5 19.5"
        stroke="var(--color-ink)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="13.5" cy="16" r="2" fill="var(--color-paid)" />
    </svg>
  );
};
