import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { useToast } from "../../context/ToastContext";

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();

  const styleMap = {
    success: {
      box: "border-emerald-200 bg-emerald-50 text-emerald-900",
      Icon: CheckCircle2,
    },
    error: {
      box: "border-rose-200 bg-rose-50 text-rose-900",
      Icon: AlertCircle,
    },
    info: {
      box: "border-cyan-200 bg-white text-navy-900",
      Icon: Info,
    },
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => {
          const cfg = styleMap[toast.type] || styleMap.info;
          const Icon = cfg.Icon;
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 shadow-lg ${cfg.box}`}
            >
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="flex-1 text-xs font-medium leading-relaxed">
                {toast.message}
              </p>
              <button
                onClick={() => removeToast(toast.id)}
                className="rounded-lg p-0.5 opacity-60 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
