const STORAGE_KEY = 'dian_dispatch_data'

export function saveToStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      ...data,
      timestamp: Date.now()
    }))
    return true
  } catch (e) {
    console.error('保存数据失败:', e)
    return false
  }
}

export function loadFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      return JSON.parse(stored)
    }
  } catch (e) {
    console.error('读取数据失败:', e)
  }
  return null
}

export function clearStorage() {
  try {
    localStorage.removeItem(STORAGE_KEY)
    return true
  } catch (e) {
    console.error('清除数据失败:', e)
    return false
  }
}
