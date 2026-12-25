'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { readSavedLanguage, readSavedTheme, subscribeToPreferenceChanges, type Language, type Theme } from '../lib/i18n';

type ToastKind = 'success' | 'error' | 'info' | 'warning';

type ToastItem = {
  id: number;
  kind: ToastKind;
  message: string;
  duration: number;
};

type ToastApi = {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
  warning: (message: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const toastTitles: Record<Language, Record<ToastKind, string>> = {
  th: {
    success: 'สำเร็จ',
    error: 'เกิดข้อผิดพลาด',
    info: 'แจ้งให้ทราบ',
    warning: 'โปรดตรวจสอบ',
  },
  en: {
    success: 'Success',
    error: 'Something went wrong',
    info: 'Information',
    warning: 'Please note',
  },
};

const toastIcons: Record<ToastKind, string> = {
  success: '✓',
  error: '!',
  info: 'i',
  warning: '!',
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, number>());
  const nextId = useRef(0);
  const language = useSyncExternalStore<Language>(subscribeToPreferenceChanges, readSavedLanguage, () => 'th');
  const theme = useSyncExternalStore<Theme>(subscribeToPreferenceChanges, readSavedTheme, () => 'dark');

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback((kind: ToastKind, message: string) => {
    const cleanMessage = message.trim();
    if (!cleanMessage) return;
    const id = ++nextId.current;
    const duration = kind === 'error' ? 7000 : 4500;
    setToasts((current) => [...current, { id, kind, message: cleanMessage, duration }].slice(-4));
    timers.current.set(id, window.setTimeout(() => dismiss(id), duration));
  }, [dismiss]);

  const success = useCallback((message: string) => pushToast('success', message), [pushToast]);
  const error = useCallback((message: string) => pushToast('error', message), [pushToast]);
  const info = useCallback((message: string) => pushToast('info', message), [pushToast]);
  const warning = useCallback((message: string) => pushToast('warning', message), [pushToast]);
  const api = useMemo(() => ({ success, error, info, warning }), [success, error, info, warning]);

  useEffect(() => () => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.clear();
  }, []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className={`toast-viewport theme-${theme}`} aria-label={language === 'th' ? 'การแจ้งเตือน' : 'Notifications'}>
        {toasts.map((toast) => (
          <section
            className={`toast-card toast-${toast.kind}`}
            key={toast.id}
            role={toast.kind === 'error' ? 'alert' : 'status'}
            aria-live={toast.kind === 'error' ? 'assertive' : 'polite'}
            aria-atomic="true"
            style={{ '--toast-duration': `${toast.duration}ms` } as CSSProperties}
          >
            <span className="toast-icon" aria-hidden="true">{toastIcons[toast.kind]}</span>
            <span className="toast-copy">
              <strong>{toastTitles[language][toast.kind]}</strong>
              <span>{toast.message}</span>
            </span>
            <button
              className="toast-close"
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label={language === 'th' ? 'ปิดการแจ้งเตือน' : 'Dismiss notification'}
            >
              ×
            </button>
            <span className="toast-progress" aria-hidden="true" />
          </section>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error('useToast must be used within ToastProvider.');
  return toast;
}
