import { reactive } from 'vue'

let nextId = 1

export const toasts = reactive([])

export function showToast(message, type = 'info', duration = 2800) {
  const id = nextId++
  toasts.push({ id, message, type })
  if (duration > 0) {
    setTimeout(() => removeToast(id), duration)
  }
  return id
}

export function removeToast(id) {
  const index = toasts.findIndex(item => item.id === id)
  if (index !== -1) toasts.splice(index, 1)
}
