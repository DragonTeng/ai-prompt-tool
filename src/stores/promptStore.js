/**
 * Pinia store — PromptStore
 *
 * 全局状态 + actions，所有组件通过 usePromptStore() 访问
 */
import { defineStore } from 'pinia'
import { Storage } from '@/utils/storage.js'
import { Auth } from '@/utils/auth.js'
import { defaultCategories, seedPrompts, designSeedPrompts } from '@/data/seed.js'
import {
  createPrompt, updateTimestamp, renderTemplate, extractVariables,
  createVersionSnapshot, localRewrite, buildPlatformVersion
} from '@/data/factory.js'
import { nowIso } from '@/utils/id.js'

// 配额已满时只提示一次，避免每次编辑都弹框
let quotaNotifiedThisSession = false
const QUOTA_HINT = '本地存储空间已满，最近一次修改未能保存。建议导出备份后，删除部分旧版本快照或变体以释放空间。'

export const usePromptStore = defineStore('prompts', {
  state: () => ({
    user: null,
    prompts: [],
    categories: [],
    // UI 状态
    activeCategoryId: null,   // null = 全部
    activeTag: null,
    searchQuery: '',
    selectedPromptId: null,
    // 版本: schema version for future migrations
    schemaVersion: Storage.currentVersion
  }),

  getters: {
    isAuthenticated: (s) => !!s.user,
    allPrompts: (s) => s.prompts,

    filteredPrompts(s) {
      let list = s.prompts

      // 分类过滤（含子分类）
      if (s.activeCategoryId) {
        const cat = s.categories.find(c => c.id === s.activeCategoryId)
        let allowed = [s.activeCategoryId]
        if (cat) {
          // 包含所有子分类
          const children = s.categories.filter(c => c.parent_id === s.activeCategoryId)
          allowed = [...allowed, ...children.map(c => c.id)]
        }
        list = list.filter(p => allowed.includes(p.category_id))
      }

      // 标签过滤
      if (s.activeTag) {
        list = list.filter(p => p.tags.includes(s.activeTag))
      }

      // 搜索
      if (s.searchQuery.trim()) {
        const q = s.searchQuery.trim().toLowerCase()
        list = list.filter(p =>
          p.title.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q) ||
          p.tags.some(t => t.toLowerCase().includes(q))
        )
      }

      // 按更新时间倒序（拷贝后排序，避免突变 state 数组触发递归更新）
      return [...list].sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
    },

    selectedPrompt(s) {
      return s.prompts.find(p => p.id === s.selectedPromptId) || null
    },

    favoritePrompts(s) {
      return s.prompts.filter(p => p.is_favorite)
    },

    imagePrompts(s) {
      return s.prompts.filter(p => p.prompt_type === 'image')
    },

    // 顶层分类（不含子分类）
    topCategories(s) {
      return s.categories
        .filter(c => c.parent_id === null)
        .sort((a, b) => a.sort_order - b.sort_order)
    },

    // 子分类
    getChildrenCategories: (s) => (parentId) =>
      s.categories.filter(c => c.parent_id === parentId).sort((a, b) => a.sort_order - b.sort_order),

    // 所有标签（去重，按使用次数排序）
    allTags(s) {
      const counts = {}
      for (const p of s.prompts) {
        for (const t of p.tags) counts[t] = (counts[t] || 0) + 1
      }
      return Object.entries(counts)
        .map(([tag, count]) => ({ tag, count }))
        .sort((a, b) => b.count - a.count)
    },

    stats(s) {
      const total = s.prompts.length
      const byType = {
        text: s.prompts.filter(p => p.prompt_type === 'text').length,
        image: s.prompts.filter(p => p.prompt_type === 'image').length,
        code: s.prompts.filter(p => p.prompt_type === 'code').length
      }
      const favorites = s.prompts.filter(p => p.is_favorite).length
      return { total, byType, favorites, categories: s.categories.length }
    }
  },

  actions: {
    // ====== 账号与初始化 ======
    init() {
      const u = Auth.currentUser()
      if (!u) return false
      this.setUser(u)
      return true
    },

    setUser(user) {
      this.user = user
      Storage.setUser(user.id)
      Storage.migrateLegacyData(user.id)
      this.loadData()
    },

    loadData() {
      this.resetFilters()
      this.selectedPromptId = null
      if (Storage.getVersion() < Storage.currentVersion) {
        // 首次启动 → 写入种子数据（演示账号 design 载入图像向专属种子）
        const seed = this.user?.username === 'design' ? designSeedPrompts : seedPrompts
        this.prompts = seed.map(createPrompt)
        this.categories = defaultCategories.map(c => ({ ...c }))
        Storage.savePrompts(this.prompts)
        Storage.saveCategories(this.categories)
        Storage.setVersion(Storage.currentVersion)
      } else {
        this.prompts = Storage.loadPrompts()
        this.categories = Storage.loadCategories()
        // 补全可能缺失的分类
        this.ensureDefaultCategories()
      }
    },

    async login(credentials) {
      const user = await Auth.login(credentials)
      this.setUser(user)
      return user
    },

    async register(payload) {
      const user = await Auth.register(payload)
      this.setUser(user)
      return user
    },

    logout() {
      Auth.logout()
      Storage.setUser(null)
      this.user = null
      this.prompts = []
      this.categories = []
      this.selectedPromptId = null
      this.resetFilters()
    },

    ensureDefaultCategories() {
      const existingIds = new Set(this.categories.map(c => c.id))
      let changed = false
      for (const def of defaultCategories) {
        if (!existingIds.has(def.id)) {
          this.categories.push({ ...def })
          changed = true
        }
      }
      if (changed) this.saveCategoriesSafe()
    },

    persist() {
      if (!Storage.savePrompts(this.prompts) && !quotaNotifiedThisSession) {
        quotaNotifiedThisSession = true
        alert(QUOTA_HINT)
      }
    },

    saveCategoriesSafe() {
      if (!Storage.saveCategories(this.categories) && !quotaNotifiedThisSession) {
        quotaNotifiedThisSession = true
        alert(QUOTA_HINT)
      }
    },

    // ====== CRUD ======
    addPrompt(data) {
      const p = createPrompt(data)
      // 自动提取 {{变量}} 占位符
      if (!p.variables || p.variables.length === 0) {
        const autoVars = extractVariables(p.content)
        if (autoVars.length > 0) p.variables = autoVars
      }
      this.prompts.unshift(p)
      this.persist()
      return p
    },

    updatePrompt(id, patch) {
      const idx = this.prompts.findIndex(p => p.id === id)
      if (idx === -1) return null
      const prev = this.prompts[idx]
      const contentChanged = patch.content !== undefined && patch.content !== prev.content
      const merged = { ...prev, ...patch }
      updateTimestamp(merged)

      // 内容变化 → 自动记录旧版本快照并递增版本号
      if (contentChanged) {
        merged.versions = Array.isArray(prev.versions) ? [...prev.versions] : []
        merged.versions.unshift(createVersionSnapshot(prev, '编辑前自动快照'))
        if (merged.versions.length > 30) merged.versions.length = 30
        merged.version = (prev.version || 1) + 1
      }

      // 同步自动提取变量
      if (patch.content !== undefined) {
        const autoVars = extractVariables(merged.content)
        if (autoVars.length > 0) merged.variables = autoVars
      }
      this.prompts[idx] = merged
      this.persist()
      return merged
    },

    deletePrompt(id) {
      this.prompts = this.prompts.filter(p => p.id !== id)
      if (this.selectedPromptId === id) this.selectedPromptId = null
      this.persist()
    },

    duplicatePrompt(id, newTitleSuffix = '(副本)') {
      const src = this.prompts.find(p => p.id === id)
      if (!src) return null
      const copy = createPrompt({
        ...JSON.parse(JSON.stringify(src)),  // deep clone
        id: undefined,                       // 让 createPrompt 生成新 id
        title: src.title + ' ' + newTitleSuffix,
        is_favorite: false,
        use_count: 0,
        created_at: nowIso(),
        updated_at: nowIso(),
        version: 1
      })
      this.prompts.unshift(copy)
      this.persist()
      return copy
    },

    toggleFavorite(id) {
      const p = this.prompts.find(p => p.id === id)
      if (!p) return
      p.is_favorite = !p.is_favorite
      updateTimestamp(p)
      this.persist()
    },

    incrementUseCount(id) {
      const p = this.prompts.find(p => p.id === id)
      if (!p) return
      p.use_count = (p.use_count || 0) + 1
      this.persist()
    },

    // ====== 选择与过滤 ======
    selectPrompt(id) { this.selectedPromptId = id },
    setCategoryFilter(id) {
      this.activeCategoryId = (this.activeCategoryId === id) ? null : id
      this.activeTag = null
    },
    setTagFilter(tag) {
      this.activeTag = (this.activeTag === tag) ? null : tag
      this.activeCategoryId = null
    },
    setSearch(q) { this.searchQuery = q },

    resetFilters() {
      this.activeCategoryId = null
      this.activeTag = null
      this.searchQuery = ''
    },

    // ====== 复制渲染 ======
    renderPromptContent(promptId, inputs = {}) {
      const p = this.prompts.find(p => p.id === promptId)
      if (!p) return ''
      return renderTemplate(p.content, p.variables, inputs)
    },

    async copyToClipboard(text, promptId = null) {
      try {
        await navigator.clipboard.writeText(text)
        if (promptId) this.incrementUseCount(promptId)
        return true
      } catch {
        // Fallback
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        try { document.execCommand('copy') } catch { return false }
        document.body.removeChild(ta)
        if (promptId) this.incrementUseCount(promptId)
        return true
      }
    },

    // ====== 版本历史 ======
    snapshotVersion(id, note = '手动快照') {
      const p = this.prompts.find(x => x.id === id)
      if (!p) return null
      if (!Array.isArray(p.versions)) p.versions = []
      const snap = createVersionSnapshot(p, note)
      p.versions.unshift(snap)
      if (p.versions.length > 30) p.versions.length = 30
      this.persist()
      return snap
    },

    /**
     * 回滚到某个快照（snapshot 对象或索引）
     * 回滚前会先把当前状态存为一份新快照，保证可反悔
     */
    rollbackVersion(id, snapshotOrIndex) {
      const p = this.prompts.find(x => x.id === id)
      if (!p || !Array.isArray(p.versions) || !p.versions.length) return null
      const snap = typeof snapshotOrIndex === 'number'
        ? p.versions[snapshotOrIndex]
        : snapshotOrIndex
      if (!snap) return null

      // 先备份当前
      p.versions.unshift(createVersionSnapshot(p, `回滚到 v${snap.version} 前`))
      if (p.versions.length > 30) p.versions.length = 30

      // 应用快照字段
      p.title = snap.title
      p.content = snap.content
      p.tags = Array.isArray(snap.tags) ? [...snap.tags] : []
      p.variables = JSON.parse(JSON.stringify(snap.variables || []))
      if (snap.model_hints !== undefined) {
        p.model_hints = snap.model_hints ? JSON.parse(JSON.stringify(snap.model_hints)) : null
      }
      if (snap.platform_versions !== undefined) {
        p.platform_versions = snap.platform_versions ? JSON.parse(JSON.stringify(snap.platform_versions)) : null
      }
      p.version = (p.version || 1) + 1
      updateTimestamp(p)
      this.persist()
      return p
    },

    // ====== 二次创作（本地确定性改写） ======
    applyLocalRewrite(id, locks = [], instruction = '') {
      const p = this.prompts.find(x => x.id === id)
      if (!p) return null
      const { content, applied } = localRewrite(p.content, locks, instruction)
      if (!content) return null
      // 记录旧版本
      if (!Array.isArray(p.versions)) p.versions = []
      p.versions.unshift(createVersionSnapshot(p, '二次创作前自动快照'))
      if (p.versions.length > 30) p.versions.length = 30
      p.content = content
      p.version = (p.version || 1) + 1
      updateTimestamp(p)
      this.persist()
      return { content, applied }
    },

    /** 直接应用改写结果（AI 改写走这里） */
    applyRewriteContent(id, content, note = '改写') {
      const p = this.prompts.find(x => x.id === id)
      if (!p || !content) return null
      if (!Array.isArray(p.versions)) p.versions = []
      p.versions.unshift(createVersionSnapshot(p, note + '前自动快照'))
      if (p.versions.length > 30) p.versions.length = 30
      p.content = content
      p.version = (p.version || 1) + 1
      updateTimestamp(p)
      this.persist()
      return p
    },

    // ====== 变体管理 ======
    addVariant(id, variant = {}) {
      const p = this.prompts.find(x => x.id === id)
      if (!p) return null
      if (!Array.isArray(p.variants)) p.variants = []
      const v = {
        seed: Number(variant.seed) || Math.floor(Math.random() * 1000000),
        note: variant.note || '',
        image_url: variant.image_url || '',
        is_winner: !!variant.is_winner,
        result_note: variant.result_note || ''
      }
      p.variants.push(v)
      updateTimestamp(p)
      this.persist()
      return v
    },

    removeVariant(id, index) {
      const p = this.prompts.find(x => x.id === id)
      if (!p || !Array.isArray(p.variants)) return
      p.variants.splice(index, 1)
      updateTimestamp(p)
      this.persist()
    },

    updateVariant(id, index, patch) {
      const p = this.prompts.find(x => x.id === id)
      if (!p || !Array.isArray(p.variants) || !p.variants[index]) return null
      p.variants[index] = { ...p.variants[index], ...patch }
      updateTimestamp(p)
      this.persist()
      return p.variants[index]
    },

    /** 设为唯一优胜变体；再次点击同一变体则取消 */
    setVariantWinner(id, index) {
      const p = this.prompts.find(x => x.id === id)
      if (!p || !Array.isArray(p.variants)) return
      const isAlready = !!p.variants[index]?.is_winner
      p.variants.forEach((v, i) => { v.is_winner = !isAlready && i === index })
      updateTimestamp(p)
      this.persist()
    },

    // ====== 多平台语法转换 ======
    convertPlatform(id, platform) {
      const p = this.prompts.find(x => x.id === id)
      if (!p) return ''
      return buildPlatformVersion(p.content, platform, p.model_hints || {})
    },

    savePlatformVersion(id, platform, text) {
      const p = this.prompts.find(x => x.id === id)
      if (!p) return
      if (!p.platform_versions) p.platform_versions = {}
      p.platform_versions[platform] = text
      updateTimestamp(p)
      this.persist()
    },

    // ====== 分类管理 ======
    addCategory(data) {
      const cat = {
        id: data.id || 'cat-custom-' + Date.now(),
        name: data.name,
        icon: data.icon || 'Folder',
        parent_id: data.parent_id || null,
        sort_order: data.sort_order || 50
      }
      this.categories.push(cat)
      this.saveCategoriesSafe()
      return cat
    },

    // ====== 导入导出 ======
    exportAll() {
      const data = {
        exported_at: nowIso(),
        version: Storage.currentVersion,
        prompts: this.prompts,
        categories: this.categories
      }
      return JSON.stringify(data, null, 2)
    },

    importAll(jsonString, { merge = false } = {}) {
      let data
      try { data = JSON.parse(jsonString) }
      catch { throw new Error('JSON 格式不正确') }

      const incomingPrompts = Array.isArray(data.prompts) ? data.prompts : []
      const incomingCats = Array.isArray(data.categories) ? data.categories : []

      if (merge) {
        // 合并：按 id 去重
        const existingIds = new Set(this.prompts.map(p => p.id))
        for (const p of incomingPrompts) {
          if (!existingIds.has(p.id)) this.prompts.push(createPrompt(p))
        }
        const existingCatIds = new Set(this.categories.map(c => c.id))
        for (const c of incomingCats) {
          if (!existingCatIds.has(c.id)) this.categories.push(c)
        }
      } else {
        this.prompts = incomingPrompts.map(createPrompt)
        this.categories = incomingCats.length ? incomingCats : defaultCategories.map(c => ({ ...c }))
      }

      this.persist()
      this.saveCategoriesSafe()
      Storage.setVersion(Storage.currentVersion)
      return { prompts: incomingPrompts.length, categories: incomingCats.length }
    },

    resetAll() {
      Storage.clearAll()
      this.prompts = []
      this.categories = []
      this.init()
    }
  }
})
