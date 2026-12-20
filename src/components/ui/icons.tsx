/**
 * Hand-written inline SVG icons — small, consistent 2px-stroke set drawn for
 * this store (not a stock icon pack). All decorative; buttons carry labels.
 */

type IconProps = { size?: number };

function base(size = 22) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
  };
}

export function BagIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M5.5 8h13l-1.1 12.2a1.8 1.8 0 0 1-1.8 1.6H8.4a1.8 1.8 0 0 1-1.8-1.6L5.5 8Z" />
      <path d="M8.5 11V6.8a3.5 3.5 0 0 1 7 0V11" />
      <path d="M9.5 14.5h5" />
    </svg>
  );
}

export function HeartIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 20.4 4.8 13.6a4.9 4.9 0 0 1 0-7.1 5.2 5.2 0 0 1 7.2 0l.5.5.5-.5a5.2 5.2 0 0 1 7.2 0 4.9 4.9 0 0 1 0 7.1L12 20.4Z" />
    </svg>
  );
}

export function SearchIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.6 15.6 5 5" />
    </svg>
  );
}

export function CloseIcon({ size = 16 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M5 5l14 14M19 5L5 19" />
    </svg>
  );
}

export function CheckIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="m4.5 12.5 5 5L19.5 7" />
    </svg>
  );
}

export function LockIcon({ size = 16 }: IconProps) {
  return (
    <svg {...base(size)}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="1.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <circle cx="12" cy="15.2" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ChevronIcon({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="m5.5 9.5 6.5 6.5 6.5-6.5" />
    </svg>
  );
}

export function ArrowRightIcon({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M4 12h15M14.5 6.5 20 12l-5.5 5.5" />
    </svg>
  );
}

export function CopyIcon({ size = 16 }: IconProps) {
  return (
    <svg {...base(size)}>
      <rect x="8.5" y="8.5" width="11" height="11" rx="1.5" />
      <path d="M15.5 8.5v-3a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5.5v8A1.5 1.5 0 0 0 6 15h2.5" />
    </svg>
  );
}

export function StarIcon({ size = 14 }: IconProps) {
  return (
    <svg {...base(size)} fill="currentColor" stroke="none">
      <path d="M12 2.8l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2L12 16.9l-5.6 2.9 1.2-6.2L3 9.3l6.3-.8L12 2.8Z" />
    </svg>
  );
}

export function AlertIcon({ size = 18 }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 3.5 21 20H3L12 3.5Z" />
      <path d="M12 10v4.2" />
      <circle cx="12" cy="17.2" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function TruckIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M2.5 6.5h12v10h-12zM14.5 10h4l3 3.2v3.3h-7" />
      <circle cx="7" cy="18.2" r="1.9" />
      <circle cx="17.2" cy="18.2" r="1.9" />
    </svg>
  );
}

export function ShieldIcon({ size }: IconProps) {
  return (
    <svg {...base(size)}>
      <path d="M12 2.8 5 5.4v5.9c0 4.5 3 7.8 7 9.4 4-1.6 7-4.9 7-9.4V5.4L12 2.8Z" />
      <path d="m8.8 11.8 2.2 2.2 4.2-4.4" />
    </svg>
  );
}
