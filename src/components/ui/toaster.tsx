import { useState, useEffect } from 'react';
import { Toast, ToastProvider, ToastTitle, ToastDescription, ToastClose, ToastViewport } from './toast';

type ToastOptions = { title?: string; description?: string; variant?: 'default' | 'success' | 'warning' | 'danger' };

export function toast(options: ToastOptions) {
  window.dispatchEvent(new CustomEvent('toast', { detail: options }));
}

export function useToast() {
  return { toast };
}

interface ToastItem {
  id: string;
  title?: string;
  description?: string;
  variant?: string;
}

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<ToastOptions>;
      const t: ToastItem = { ...custom.detail, id: Date.now().toString() };
      setToasts(prev => [...prev, t]);
      setTimeout(() => setToasts(prev => prev.filter(x => x.id !== t.id)), 5000);
    };
    window.addEventListener('toast', handler);
    return () => window.removeEventListener('toast', handler);
  }, []);

  return (
    <ToastProvider>
      {toasts.map(t => (
        <Toast key={t.id} variant={t.variant as any}>
          {t.title && <ToastTitle>{t.title}</ToastTitle>}
          {t.description && <ToastDescription>{t.description}</ToastDescription>}
          <ToastClose />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  );
}
