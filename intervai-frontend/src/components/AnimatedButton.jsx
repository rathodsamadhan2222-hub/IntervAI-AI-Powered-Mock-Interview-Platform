/**
 * AnimatedButton.jsx
 * Premium button with gradient shimmer, hover glow, and ripple effect.
 */
import { useState } from 'react';
import { motion } from 'framer-motion';

export default function AnimatedButton({
  children,
  variant = 'primary',  // 'primary' | 'glass' | 'outline' | 'danger'
  size = 'md',          // 'sm' | 'md' | 'lg'
  className = '',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  ...rest
}) {
  const [ripples, setRipples] = useState([]);

  const handleClick = (e) => {
    if (disabled || loading) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const id = Date.now();
    setRipples(prev => [...prev, { x, y, id }]);
    setTimeout(() => setRipples(prev => prev.filter(r => r.id !== id)), 600);
    onClick?.(e);
  };

  const variants = {
    primary: 'bg-gradient-primary text-white hover:shadow-glow-primary border border-transparent',
    glass:   'glass text-gray-800 hover:shadow-glass-hover border border-white/60',
    outline: 'bg-transparent text-primary border border-primary/40 hover:bg-primary/5',
    danger:  'bg-gradient-to-r from-red-500 to-red-600 text-white hover:shadow-lg border border-transparent',
  };

  const sizes = {
    sm: 'px-4  py-2    text-sm   rounded-xl  gap-1.5',
    md: 'px-6  py-3    text-sm   rounded-2xl gap-2',
    lg: 'px-8  py-3.5  text-base rounded-2xl gap-2',
  };

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      onClick={handleClick}
      className={`
        relative inline-flex items-center justify-center font-semibold
        transition-all duration-300 overflow-hidden select-none
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]} ${sizes[size]} ${className}
      `}
      whileHover={!disabled && !loading ? { scale: 1.03, y: -2 } : {}}
      whileTap={!disabled  && !loading ? { scale: 0.97 } : {}}
      {...rest}
    >
      {/* Shimmer overlay */}
      {variant === 'primary' && (
        <span
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)',
            backgroundSize: '200% auto',
            animation: 'shimmer 3s linear infinite',
          }}
        />
      )}

      {/* Ripple effects */}
      {ripples.map(({ x, y, id }) => (
        <span
          key={id}
          className="absolute rounded-full bg-white/30 pointer-events-none"
          style={{
            left: x, top: y,
            width: 4, height: 4,
            transform: 'translate(-50%, -50%)',
            animation: 'ripple 0.6s ease-out forwards',
          }}
        />
      ))}

      {/* Content */}
      <span className="relative z-10 flex items-center gap-inherit">
        {loading ? (
          <>
            <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Loading…
          </>
        ) : children}
      </span>
    </motion.button>
  );
}
