interface UnesLogoProps {
  variant?: 'dark' | 'light' | 'icon';
  className?: string;
}

export function UnesLogo({ variant = 'dark', className = '' }: UnesLogoProps) {
  const strokeMain = variant === 'light' ? '#FFFFFF' : '#17274F';
  const accentFill = variant === 'light' ? '#FFFFFF' : '#233B78';
  const textColor = variant === 'light' ? 'text-white' : 'text-[#17274F]';
  const subColor = variant === 'light' ? 'text-slate-300' : 'text-[#52739E]';

  const shieldMark = (
    <svg
      viewBox="0 0 56 64"
      fill="none"
      aria-hidden="true"
      className={variant === 'icon' ? 'h-9 w-9 shrink-0' : 'h-10 w-9 shrink-0'}
    >
      {/* Escudo com abertura superior para os circuitos */}
      <path
        d="M9 17v21.5c0 5.4 2.9 10.4 7.6 13.1L28 58l11.4-6.4c4.7-2.7 7.6-7.7 7.6-13.1V17"
        stroke={strokeMain}
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Preenchimento sutil da base do escudo */}
      <path
        d="M14.5 39.5c0 3.3 1.8 6.4 4.7 8l8.8 5 8.8-5c2.9-1.6 4.7-4.7 4.7-8v-4.5H14.5v4.5z"
        fill={accentFill}
        fillOpacity={variant === 'light' ? 0.16 : 0.12}
      />
      {/* Trilhas de circuito */}
      <path
        d="M19 14v17.5l4.5 4.5v7.5"
        stroke={strokeMain}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 9v24.5l-2.5 2.5"
        stroke={strokeMain}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M37 14v17.5l-4.5 4.5v7.5"
        stroke={strokeMain}
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Nós circulares */}
      <circle cx="19" cy="11.5" r="3.2" stroke={strokeMain} strokeWidth="2.6" fill={variant === 'light' ? '#101C39' : '#FFFFFF'} />
      <circle cx="28" cy="6.5" r="3.2" stroke={strokeMain} strokeWidth="2.6" fill={variant === 'light' ? '#101C39' : '#FFFFFF'} />
      <circle cx="37" cy="11.5" r="3.2" stroke={strokeMain} strokeWidth="2.6" fill={variant === 'light' ? '#101C39' : '#FFFFFF'} />
    </svg>
  );

  if (variant === 'icon') {
    return <span className={`inline-flex items-center ${className}`}>{shieldMark}</span>;
  }

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {shieldMark}
      <span className="flex flex-col leading-none">
        <span className={`text-[24px] font-bold tracking-tight lowercase ${textColor}`}>
          unes
        </span>
        <span className={`text-[11px] font-medium tracking-[0.04em] lowercase mt-0.5 ${subColor}`}>
          universidade
        </span>
      </span>
    </span>
  );
}
