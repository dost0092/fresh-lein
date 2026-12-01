// Stripe-style hover arrow. At rest it's a chevron (›); when the closest link or button
// is hovered or keyboard-focused, the shaft fades in and the head slides 3px (→).
// The motion lives in globals.css (.arrow-icon), so this stays a server component.
export function ArrowIcon({ size = 10, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      className={`arrow-icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 10 10"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path className="arrow-shaft" d="M0 5h7" />
      <path className="arrow-head" d="M1 1l4 4-4 4" />
    </svg>
  );
}
