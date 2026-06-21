import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  glow?: boolean;
  style?: React.CSSProperties;
}

export function Card({ children, className, hover = false, onClick, glow = false, style }: CardProps) {
  const base =
    'card transition-all duration-300';

  if (typeof onClick === 'function') {
    return (
      <motion.div
        whileHover={hover ? { scale: 1.01, y: -2 } : undefined}
        whileTap={typeof onClick === 'function' ? { scale: 0.99 } : undefined}
        className={cn(base, 'cursor-pointer', glow && 'hover:glow-purple', className)}
        onClick={onClick}
        style={style}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={hover ? { scale: 1.01, y: -2 } : undefined}
      className={cn(base, glow && 'hover:glow-purple', className)}
      style={style}
    >
      {children}
    </motion.div>
  );
}

// Stat Card for dashboard
interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
  change?: string;
  changePositive?: boolean;
  color?: string;
}

export function StatCard({ label, value, icon, change, changePositive, color = 'purple' }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card relative overflow-hidden"
    >
      {/* Background glow */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          background: `radial-gradient(circle at top right, ${color === 'gold' ? '#f59e0b' : '#a855f7'} 0%, transparent 70%)`,
        }}
      />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-purple-300/70 uppercase tracking-wider mb-1">
            {label}
          </p>
          <p className="text-3xl font-bold font-display gradient-text-white">{value}</p>
          {change && (
            <p className={cn('text-xs mt-1', changePositive ? 'text-emerald-400' : 'text-red-400')}>
              {change}
            </p>
          )}
        </div>
        {icon && (
          <div className="p-3 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
            {icon}
          </div>
        )}
      </div>
    </motion.div>
  );
}
