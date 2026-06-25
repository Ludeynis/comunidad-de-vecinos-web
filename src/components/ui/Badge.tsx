import React from 'react';
import clsx from 'clsx';

interface BadgeProps {
    children: React.ReactNode;
    variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
    className?: string;
}

const VARIANTS = {
    default: 'bg-slate-100 text-slate-700',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    warning: 'bg-amber-50 text-amber-700 border-amber-100',
    danger: 'bg-red-50 text-red-700 border-red-100',
    info: 'bg-blue-50 text-blue-700 border-blue-100',
};

export const Badge: React.FC<BadgeProps> = ({ children, variant = 'default', className }) => {
    return (
        <span className={clsx(
            "px-2.5 py-0.5 rounded-full text-xs font-medium border",
            VARIANTS[variant],
            className
        )}>
            {children}
        </span>
    );
};
