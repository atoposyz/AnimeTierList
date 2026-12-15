import { reactive } from 'vue'

export const posterTooltipState = reactive({
  visible: false,
  text: '',
  note: '',
  x: 0,
  y: 0,
  target: null,
})

export function showPosterTooltip(target, text, clientX, clientY, note = '') {
  posterTooltipState.target = target
  posterTooltipState.x = clientX
  posterTooltipState.y = clientY
  posterTooltipState.note = typeof note === 'string' ? note.trim() : ''
  if (text || posterTooltipState.note) {
    posterTooltipState.text = text || ''
    posterTooltipState.visible = true
  } else {
    posterTooltipState.visible = false
  }
}

export function updatePosterTooltipPosition(target, text, clientX, clientY, note = '') {
  if (posterTooltipState.target !== target) {
    showPosterTooltip(target, text, clientX, clientY, note)
    return
  }
  posterTooltipState.x = clientX
  posterTooltipState.y = clientY
  posterTooltipState.note = typeof note === 'string' ? note.trim() : ''
  if (text || posterTooltipState.note) {
    posterTooltipState.text = text || ''
    posterTooltipState.visible = true
  }
}

export function updatePosterTooltipText(target, text) {
  if (posterTooltipState.target === target && text) {
    posterTooltipState.text = text
    posterTooltipState.visible = true
  }
}

export function hidePosterTooltip(target) {
  if (!target || posterTooltipState.target === target) {
    posterTooltipState.visible = false
    posterTooltipState.target = null
    posterTooltipState.note = ''
  }
}
