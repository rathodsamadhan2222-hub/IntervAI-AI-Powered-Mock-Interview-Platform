export default function GreetingHeader({ variant = 'full', className = '' }) {
  const compact = variant === 'compact';
  return (
    <div className={`${compact ? 'space-y-0.5' : 'space-y-2'} ${className}`}>
      <p className="font-mono text-xs text-slate-500">INTERVAI WORKSPACE</p>
      <h1 className={`${compact ? 'text-lg' : 'text-3xl'} font-semibold tracking-tight text-slate-900`}>
        {compact ? 'Your account' : 'Interview setup'}
      </h1>
    </div>
  );
}
