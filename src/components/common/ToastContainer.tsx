import React from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useToast } from '../../hooks/useToast';
import { ToastVariant } from '../../types';
import { cn } from '../../utils/cn';

const VARIANT_STYLES: Record<ToastVariant, { container: string; icon: React.ReactNode }> = {
  success: {
    container: 'border-[#BBF7D0] bg-[#F0FDF4] text-[#14532D]',
    icon: <CheckCircle2 className="h-5 w-5 text-[#16A34A]" />,
  },
  error: {
    container: 'border-rose-200 bg-rose-50 text-rose-900',
    icon: <AlertCircle className="h-5 w-5 text-rose-600" />,
  },
  warning: {
    container: 'border-amber-200 bg-amber-50 text-amber-900',
    icon: <AlertTriangle className="h-5 w-5 text-amber-600" />,
  },
  info: {
    container: 'border-[#E2E8F0] bg-white text-[#1E293B]',
    icon: <Info className="h-5 w-5 text-[#16A34A]" />,
  },
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5"
    >
      {toasts.map((toast) => {
        const style = VARIANT_STYLES[toast.variant];
        return (
          <div
            key={toast.id}
            className={cn(
              'flex items-start gap-3 rounded-xl border p-4 shadow-lg transition-all',
              style.container
            )}
          >
            <div className="shrink-0 pt-0.5">{style.icon}</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs opacity-85">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 opacity-60 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
