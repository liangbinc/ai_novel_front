import { ref } from 'vue'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

const toasts = ref<ToastItem[]>([])
let nextId = 1

function dismissToast(id: number): void {
  toasts.value = toasts.value.filter((item) => item.id !== id)
}

function pushToast(message: string, tone: ToastTone = 'info'): void {
  const item: ToastItem = { id: nextId++, message, tone }
  toasts.value = [...toasts.value.slice(-3), item]
  window.setTimeout(() => dismissToast(item.id), 4200)
}

export function useToast() {
  return { toasts, pushToast, dismissToast }
}
