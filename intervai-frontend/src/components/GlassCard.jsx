/** A neutral, accessible card. Interactive behaviour is provided by onClick when supplied. */
export default function GlassCard({
  children,
  className = '',
  onClick,
  ...rest
}) {
  const Component = onClick ? 'button' : 'div';

  return (
    <Component
      type={onClick ? 'button' : undefined}
      className={`w-full text-left rounded-2xl border border-slate-200 bg-white shadow-sm transition-colors hover:border-slate-300 ${className}`}
      onClick={onClick}
      {...rest}
    >
      {children}
    </Component>
  );
}
