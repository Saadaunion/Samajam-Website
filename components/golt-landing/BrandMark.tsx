type BrandMarkProps = {
  className?: string;
  title?: string;
};

/**
 * The five-block constellation mark used in the header, footer and phone UI.
 */
export function BrandMark({ className = "h-8 w-8", title }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="currentColor"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      className={className}
    >
      {title ? <title>{title}</title> : null}
      <rect x="2.5" y="6.5" width="9.2" height="9.2" rx="2.6" />
      <rect x="14.6" y="6.5" width="9.2" height="9.2" rx="2.6" />
      <rect x="14.6" y="18.8" width="13" height="13" rx="3.6" />
      <rect x="4.8" y="24.3" width="12" height="12" rx="3.3" />
      <rect x="21.2" y="30.7" width="5.4" height="5.4" rx="1.9" />
    </svg>
  );
}
