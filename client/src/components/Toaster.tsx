import { createContext, use, useCallback, useRef, useState, type ReactNode } from 'react';

type Tone = 'success' | 'warning' | 'danger';
type ShowToast = (message: string, tone?: Tone) => void;

const DURATION_MS: Record<Tone, number> = { success: 3500, warning: 8000, danger: 8000 };
const ToastContext = createContext<ShowToast>(() => {});

export const useToast = () => use(ToastContext);

export function Toaster({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; message: string; tone: Tone }[]>([]);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((message, tone = 'success') => {
    const id = nextId.current++;
    setToasts((current) => [...current, { id, message, tone }]);
    setTimeout(() => setToasts((current) => current.filter((toast) => toast.id !== id)), DURATION_MS[tone]);
  }, []);

  return (
    <ToastContext value={show}>
      {children}
      <div className="toasts" role="status">
        {toasts.map(({ id, message, tone }) => (
          <p key={id} className={`toast toast--${tone}`}>
            {message}
          </p>
        ))}
      </div>
    </ToastContext>
  );
}
