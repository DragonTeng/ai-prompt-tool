/**
 * StorageAdapter — 抽象存储层（按登录账号隔离）
 *
 * 存储结构：
 *   promptool.data.<userId>.prompts    → Prompt[]
 *   promptool.data.<userId>.categories → Category[]
 *   promptool.data.<userId>.version    → schema version
 *
 * 未登录时使用 anon 命名空间（仅用于旧数据迁移兜底）。
 * 旧的全局 key（promptool.prompts 等）会在首次登录时迁移到该账号。
 */

const CURRENT_VERSION = 1
const LEGACY_NAMES = ['prompts', 'categories', 'version']

let activeUserId = null

function namespaceKey(name, userId = activeUserId) {
  return `promptool.data.${userId || 'anon'}.${name}`
}

function safeParse(raw, fallback) {
  if (!raw) return fallback
  try { return JSON.parse(raw) } catch { return fallback }
}

export const Storage = {
  currentVersion: CURRENT_VERSION,

  /** 切换当前数据命名空间 */
  setUser(userId) {
    activeUserId = userId || null
  },

  getActiveUser() {
    return activeUserId
  },

  /**
   * 将旧版全局数据迁移到指定账号（仅在目标为空时执行一次）
   * 返回是否发生迁移
   */
  migrateLegacyData(userId) {
    if (!userId) return false
    const targetPromptsKey = namespaceKey('prompts', userId)
    if (localStorage.getItem(targetPromptsKey)) return false
    const legacyPrompts = localStorage.getItem('promptool.prompts')
    if (!legacyPrompts) return false

    for (const name of LEGACY_NAMES) {
      const value = localStorage.getItem(`promptool.${name}`)
      if (value !== null) localStorage.setItem(namespaceKey(name, userId), value)
    }
    // 迁移后移除旧 key，避免复制到其他账号
    for (const name of LEGACY_NAMES) localStorage.removeItem(`promptool.${name}`)
    return true
  },

  // ------- Prompts -------
  loadPrompts() {
    return safeParse(localStorage.getItem(namespaceKey('prompts')), [])
  },

  /** 返回是否写入成功（配额满时返回 false，避免抛异常打断应用） */
  savePrompts(prompts) {
    try {
      localStorage.setItem(namespaceKey('prompts'), JSON.stringify(prompts))
      return true
    } catch (e) {
      console.warn('[Promptool] 保存提示词失败（可能存储空间已满）', e)
      return false
    }
  },

  // ------- Categories -------
  loadCategories() {
    return safeParse(localStorage.getItem(namespaceKey('categories')), [])
  },

  saveCategories(categories) {
    try {
      localStorage.setItem(namespaceKey('categories'), JSON.stringify(categories))
      return true
    } catch (e) {
      console.warn('[Promptool] 保存分类失败（可能存储空间已满）', e)
      return false
    }
  },

  // ------- Schema version check -------
  getVersion() {
    return parseInt(localStorage.getItem(namespaceKey('version')) || '0', 10)
  },

  setVersion(v) {
    try {
      localStorage.setItem(namespaceKey('version'), String(v))
      return true
    } catch {
      return false
    }
  },

  // ------- Wipe current user's data -------
  clearAll() {
    for (const name of LEGACY_NAMES) {
      localStorage.removeItem(namespaceKey(name))
    }
  },

  // ------- Check storage availability -------
  isAvailable() {
    try {
      localStorage.setItem('__test__', '1')
      localStorage.removeItem('__test__')
      return true
    } catch {
      return false
    }
  },

  // ------- Estimate used bytes -------
  estimateSize() {
    try {
      const all = Object.keys(localStorage).filter(k => k.startsWith('promptool.'))
      let total = 0
      for (const k of all) {
        total += k.length + (localStorage.getItem(k)?.length || 0)
      }
      return Math.round(total * 0.5) // UTF-16 → bytes 近似
    } catch { return 0 }
  }
}
