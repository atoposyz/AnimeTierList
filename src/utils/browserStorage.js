import { computed, readonly, ref } from 'vue'

const choiceKey = 'animetierlist:storage-choice:v1'

function readLocal(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

function readChoice() {
  const value = readLocal(choiceKey)
  return value === 'allow' || value === 'deny' ? value : null
}

const choice = ref(readChoice())
const settingsOpen = ref(choice.value === null)

export const storageChoice = readonly(choice)
export const storageAllowed = computed(() => choice.value === 'allow')
export const storageSettingsOpen = readonly(settingsOpen)

export function openStorageSettings() {
  settingsOpen.value = true
}

export function closeStorageSettings() {
  if (choice.value !== null) settingsOpen.value = false
}

export function chooseStorage(allow) {
  const next = allow ? 'allow' : 'deny'
  writeLocal(choiceKey, next)
  choice.value = next
  settingsOpen.value = false
}

window.addEventListener('storage', event => {
  if (event.key === choiceKey || event.key === null) {
    choice.value = readChoice()
    settingsOpen.value = choice.value === null
  }
})

export function readBrowserData(key) {
  return storageAllowed.value ? readLocal(key) : null
}

export function saveBrowserData(key, value) {
  return storageAllowed.value && writeLocal(key, value)
}

export function removeBrowserData(key) {
  try {
    localStorage.removeItem(key)
  } catch {
    // 浏览器限制存储时，应用仍可在当前页面运行。
  }
}
