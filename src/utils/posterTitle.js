function isFullWidth(char) {
  const code = char.charCodeAt(0)
  return (
    (code >= 0x1100 && code <= 0x115f) ||
    (code >= 0x2e80 && code <= 0xa4cf) ||
    (code >= 0xac00 && code <= 0xd7a3) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xfe10 && code <= 0xfe6f) ||
    (code >= 0xff00 && code <= 0xff60) ||
    (code >= 0xffe0 && code <= 0xffe6)
  )
}

export function visualLength(text) {
  if (!text) return 0
  let total = 0
  for (const ch of String(text)) {
    if (/\s/.test(ch)) {
      total += 0.35
    } else if (isFullWidth(ch)) {
      total += 1
    } else {
      total += 0.58
    }
  }
  return total
}

export function getPosterLabelSize(title) {
  const len = visualLength(title)
  if (len <= 8) return 'lg'
  if (len <= 15) return 'md'
  if (len <= 24) return 'sm'
  return 'xs'
}
