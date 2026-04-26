import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const typeConfig = {
  success: {
    icon: CheckCircle,
    border: 'border-success/30',
    iconColor: 'text-success',
    bg: 'bg-success/10',
  },
  error: {
    icon: AlertCircle,
    border: 'border-danger/30',
    iconColor: 'text-danger',
    bg: 'bg-danger/10',
  },
  warning: {
    icon: AlertTriangle,
    border: 'border-warning/30',
    iconColor: 'text-warning',
    bg: 'bg-warning/10',
  },
  info: {
    icon: Info,
    border: 'border-info/30',
    iconColor: 'text-info',
    bg: 'bg-info/10',
  },
};

const AUTO_DISMISS_MS = 4000;

function ToastItem({ toast, onRemove }) {
  const config = typeConfig[toast.type] || typeConfig.info;
  const Icon = config.icon;

  useEffect(() => {
    const timer = setTimeout(() => onRemove(toast.id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast.id, onRemove]);

  return (
    <motion.div
      layout
      initial={{ x: 80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 80, opacity: 0, height: 0, marginBottom: 0 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className={`flex items-start gap-3 min-w-[280px] max-w-sm px-4 py-3 rounded-xl border shadow-2xl ${config.bg} ${config.border} bg-surface backdrop-blur-sm`}
    >
      <Icon size={17} className={`${config.iconColor} mt-0.5 flex-shrink-0`} />
      <p className="flex-1 text-sm text-text-primary leading-snug">{toast.message}</p>
      <button
        onClick={() => onRemove(toast.id)}
        className="p-0.5 text-text-muted hover:text-text-primary transition-colors flex-shrink-0 rounded"
        aria-label="Dismiss"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

export default function Toast({ toasts = [], removeToast }) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-5 right-5 z-[99999] flex flex-col gap-2 items-end"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
