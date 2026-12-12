import { reactive } from 'vue'

export const posterTooltipState = reactive({
  visible: false,
  text: '',
  x: 0,
  y: 0,
  target: null,
})

export function showPosterTooltip(target, text, clientX, clientY) {
  posterTooltipState.target = target
  posterTooltipState.x = clientX
  posterTooltipState.y = clientY
  if (text) {
    posterTooltipState.text = text
    posterTooltipState.visible = true
  } else {
    posterTooltipState.visible = false
  }
}

export function updatePosterTooltipPosition(target, text, clientX, clientY) {
  if (posterTooltipState.target !== target) {
    showPosterTooltip(target, text, clientX, clientY)
    return
  }
  posterTooltipState.x = clientX
  posterTooltipState.y = clientY
  if (text) {
    posterTooltipState.text = text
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
  }
}
