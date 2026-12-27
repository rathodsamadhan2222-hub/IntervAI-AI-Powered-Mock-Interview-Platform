export default function GlassPanel({
  children,
  className = '',
  variant = 'default',
  animate = true,
  ...props
}) {
  const variants = {
    default: 'bg-white border border-slate-200 rounded-2xl',
    spatial: 'bg-white border border-slate-200 rounded-2xl',
    accent: 'bg-white border border-primary/20 rounded-2xl',
    flat: 'bg-white border border-slate-200 rounded-2xl',
  };

  // Prevent component-only props from reaching the HTML element.
  const domProps = Object.fromEntries(
    Object.entries(props).filter(
      ([key]) => key !== 'hoverEffect' && key !== 'delay'
    )
  );

  return (
    <div
      data-panel-variant={variant}
      data-animate={animate ? 'subtle' : 'none'}
      className={`${variants[variant] || variants.default} shadow-sm ${className}`}
      {...domProps}
    >
      {children}
    </div>
  );
}