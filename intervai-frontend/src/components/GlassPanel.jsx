import React from 'react';
import { motion } from 'framer-motion';

export default function GlassPanel({ 
  children, 
  className = "", 
  variant = "default", // "default", "spatial", "accent", "flat"
  hoverEffect = true,
  animate = true,
  delay = 0,
  ...props 
}) {
  const baseVariants = {
    default: "glass rounded-premium-md",
    spatial: "glass-spatial",
    accent: "glass border-primary/20 shadow-glow-primary rounded-premium-lg",
    flat: "bg-white border border-border-subtle shadow-premium-sm rounded-premium-md"
  };

  const animationProps = animate ? {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true },
    transition: { duration: 0.6, delay, ease: [0.65, 0, 0.35, 1] }
  } : {};

  return (
    <motion.div
      {...animationProps}
      whileHover={hoverEffect ? { y: -4, shadow: "0 20px 40px rgba(0,0,0,0.1)" } : {}}
      className={`${baseVariants[variant]} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
