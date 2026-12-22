'use client';

import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

interface ToastProps {
  message: string;
  type: ToastType;
  onClose: () => void;
}

const ACCENT = {
  success: 'border-l-emerald-500',
  error: 'border-l-destructive',
  info: 'border-l-primary',
};

export const Toast = ({ message, type, onClose }: ToastProps) => {
  const icons = {
    success: <CheckCircle2 className="size-[18px] text-emerald-500" />,
    error: <XCircle className="size-[18px] text-destructive" />,
    info: <Info className="size-[18px] text-primary" />,
  };

  return (
    <div
      className={`pointer-events-auto flex max-w-[350px] animate-in items-center gap-3 rounded-lg border border-l-4 bg-popover px-4 py-3 text-popover-foreground shadow-lg slide-in-from-right-full ${ACCENT[type]}`}
    >
      {icons[type]}
      <span className="flex-1 text-sm font-medium">{message}</span>
      <button
        type="button"
        onClick={onClose}
        className="text-muted-foreground transition-colors hover:text-foreground"
        tabIndex={-1}
        aria-label="Закрыть"
      >
        <X size={16} />
      </button>
    </div>
  );
};
