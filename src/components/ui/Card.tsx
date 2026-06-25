import React from 'react';
import clsx from 'clsx';

interface CardProps {
    children: React.ReactNode;
    className?: string;
    title?: string;
    action?: React.ReactNode;
    onClick?: () => void;
}

export const Card: React.FC<CardProps> = ({ children, className, title, action, onClick }) => {
    return (
        <div
            onClick={onClick}
            className={clsx(
                "bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden",
                onClick && "cursor-pointer",
                className
            )}
        >
            {(title || action) && (
                <div className="px-6 py-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
                    {title && <h3 className="font-semibold text-slate-800">{title}</h3>}
                    {action && <div>{action}</div>}
                </div>
            )}
            <div className="p-6">{children}</div>
        </div>
    );
};
