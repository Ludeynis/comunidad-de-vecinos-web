import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';
import clsx from 'clsx';

export type ToastType = 'success' | 'error' | 'info';

export interface Toast {
    id: string;
    message: string;
    type: ToastType;
}

interface ToastProps {
    toast: Toast;
    onClose: (id: string) => void;
}

export const ToastItem: React.FC<ToastProps> = ({ toast, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(() => {
            onClose(toast.id);
        }, 5000);
        return () => clearTimeout(timer);
    }, [toast.id, onClose]);

    const icons = {
        success: <CheckCircle className="w-5 h-5 text-emerald-500" />,
        error: <AlertCircle className="w-5 h-5 text-red-500" />,
        info: <Info className="w-5 h-5 text-blue-500" />
    };

    const bgColors = {
        success: 'bg-white border-emerald-100',
        error: 'bg-white border-red-100',
        info: 'bg-white border-blue-100'
    };

    return (
        <div className={clsx(
            "flex items-center w-full max-w-sm p-4 mb-4 rounded-lg shadow-lg border transition-all animate-in fade-in slide-in-from-right-5",
            bgColors[toast.type]
        )}>
            <div className="flex-shrink-0 mr-3">
                {icons[toast.type]}
            </div>
            <div className="flex-1 text-sm font-medium text-slate-800">
                {toast.message}
            </div>
            <button
                onClick={() => onClose(toast.id)}
                className="ml-auto -mx-1.5 -my-1.5 rounded-lg p-1.5 text-slate-400 hover:text-slate-900 focus:ring-2 focus:ring-slate-300 transition-colors"
            >
                <X className="w-4 h-4" />
            </button>
        </div>
    );
};
