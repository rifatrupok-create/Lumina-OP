export function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      className={className}
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="50" cy="50" r="42" stroke="currentColor" strokeWidth="8"/>
      <path 
        d="M32 38 Q50 55 68 38" 
        stroke="currentColor" 
        strokeWidth="7" 
        strokeLinecap="round"
      />
      <circle cx="50" cy="50" r="8" fill="currentColor"/>
    </svg>
  );
}
