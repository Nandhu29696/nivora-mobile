import { create } from 'zustand';

/** Short-lived messages after an action ("Task added", "Couldn't save"). Shown by components/toaster.tsx. */

export type ToastTone = 'success' | 'error' | 'info';
export type Toast = { id: number; message: string; tone: ToastTone };

type ToastState = {
  toasts: Toast[];
  show: (message: string, tone?: ToastTone) => void;
  dismiss: (id: number) => void;
};

let nextId = 1;
const SHOWN_FOR_MS = { success: 3500, info: 3500, error: 6000 } as const;

export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  show: (message, tone = 'success') => {
    const id = nextId++;
    // Newest last; keep at most four on screen.
    set({ toasts: [...get().toasts.filter((t) => t.message !== message), { id, message, tone }].slice(-4) });
    setTimeout(() => get().dismiss(id), SHOWN_FOR_MS[tone]);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = {
  success: (message: string) => useToasts.getState().show(message, 'success'),
  error: (message: string) => useToasts.getState().show(message, 'error'),
  info: (message: string) => useToasts.getState().show(message, 'info'),
};

/**
 * What a mutation announces when it finishes. Set as `meta` on useMutation:
 * success is a message or a function of the variables and result; `silent` skips the
 * error toast for actions that show their own error inline.
 */
export type MutationToastMeta = {
  success?: string | ((variables: never, data: never) => string | null);
  silent?: boolean;
};

declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: MutationToastMeta;
  }
}
