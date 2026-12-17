/**
 * Prompt 对象的工厂函数 + Schema 校验
 */
import { uuid, nowIso } from '@/utils/id.js'

export function createPrompt(data = {}) {
  const now = nowIso()
  const p = {
    id: data.id || uuid(),
    title: data.title || '未命名提示词',
    prompt_type: data.prompt_type || 'text',  // 'text' | 'image'
    content: data.content || '',
    category_id: data.category_id || 'cat-other',
    tags: Array.isArray(data.tags) ? data.tags : [],
    variables: Array.isArray(data.variables) ? data.variables : [],
    is_favorite: !!data.is_favorite,
    use_count: data.use_count || 0,
    created_at: data.created_at || now,
    updated_at: data.updated_at || now,
    version: data.version || 1,
    // 图像提示词扩展字段
    model_hints: data.model_hints || null,
    variants: Array.isArray(data.variants) ? data.variants : [],
    platform_versions: data.platform_versions || null
  }
  return p
}

export function validatePrompt(p) {
  const errors = []
  if (!p.title || !p.title.trim()) errors.push('标题不能为空')
  if (!p.content || !p.content.trim()) errors.push('提示词内容不能为空')
  if (!['text', 'image', 'code'].includes(p.prompt_type)) errors.push('prompt_type 必须是 text/image/code')
  return { valid: errors.length === 0, errors }
}

export function updateTimestamp(prompt) {
  prompt.updated_at = nowIso()
  return prompt
}

/**
 * 提取 {{变量名}} 占位符 → 自动填充 variables 数组
 */
export function extractVariables(content) {
  const seen = new Set()
  const result = []
  const re = /\{\{\s*(\w+)\s*\}\}/g
  let m
  while ((m = re.exec(content)) !== null) {
    const name = m[1]
    if (!seen.has(name)) {
      seen.add(name)
      result.push({ name, default: '' })
    }
  }
  return result
}

/**
 * 替换模板变量 → 返回最终可复制的内容
 * inputs: { 变量名: 值 }
 */
export function renderTemplate(content, variables, inputs = {}) {
  let result = content
  const defaults = {}
  for (const v of variables || []) {
    defaults[v.name] = inputs[v.name] ?? v.default ?? `[${v.name}]`
  }
  for (const [name, value] of Object.entries(defaults)) {
    const re = new RegExp(`\\{\\{\\s*${name}\\s*\\}\\}`, 'g')
    result = result.replace(re, String(value))
  }
  return result
}

/* ============================================================
 * Phase 2 — 版本历史 / diff / 图像结构化 / 本地定向改写 / 平台转换
 * 全部为纯函数，无副作用，可独立测试
 * ============================================================ */

/**
 * 生成一份版本快照（深拷贝当前可回溯字段）
 */
export function createVersionSnapshot(prompt, note = '') {
  return {
    version: prompt.version || 1,
    title: prompt.title,
    content: prompt.content || '',
    tags: Array.isArray(prompt.tags) ? [...prompt.tags] : [],
    variables: JSON.parse(JSON.stringify(prompt.variables || [])),
    model_hints: prompt.model_hints ? JSON.parse(JSON.stringify(prompt.model_hints)) : null,
    platform_versions: prompt.platform_versions ? JSON.parse(JSON.stringify(prompt.platform_versions)) : null,
    saved_at: nowIso(),
    note: note || ''
  }
}

/**
 * 基于 LCS 的逐行文本 diff
 * 返回 [{ type: 'equal' | 'add' | 'del', text }]
 */
export function diffText(oldText = '', newText = '') {
  const a = String(oldText).split('\n')
  const b = String(newText).split('\n')
  const n = a.length
  const m = b.length

  // dp[i][j] = LCS(a[i:], b[j:])
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j]
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }

  const ops = []
  let i = 0
  let j = 0
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      ops.push({ type: 'equal', text: a[i] })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push({ type: 'del', text: a[i] })
      i++
    } else {
      ops.push({ type: 'add', text: b[j] })
      j++
    }
  }
  while (i < n) ops.push({ type: 'del', text: a[i++] })
  while (j < m) ops.push({ type: 'add', text: b[j++] })
  return ops
}

/* ---------- 图像提示词结构化拆解 ---------- */

export const PROMPT_CATEGORIES = [
  { key: 'subject', label: '主体' },
  { key: 'style', label: '风格' },
  { key: 'composition', label: '构图/视角' },
  { key: 'lighting', label: '光影' },
  { key: 'color', label: '色彩' },
  { key: 'mood', label: '氛围' },
  { key: 'quality', label: '质量' }
]

const CATEGORY_KEYWORDS = {
  lighting: ['light', 'lighting', 'glow', 'shadow', 'neon', 'sunlight', 'sun', 'volumetric', 'god ray', 'ray', 'backlit', 'rim light', 'illuminat', '光', '阴影', '霓虹', '逆光', '柔光'],
  composition: ['shot', 'angle', 'close-up', 'closeup', 'wide', 'panoramic', 'landscape', 'portrait', 'view', 'composition', 'centered', 'perspective', 'framing', 'macro', 'full body', '俯视', '特写', '构图', '视角', '广角'],
  color: ['color', 'palette', 'pastel', 'vibrant', 'monochrome', 'hue', 'tone', 'saturated', 'pink', 'cyan', 'blue', 'warm', 'cool', 'magenta', '色', '色调', '饱和', '冷色', '暖色'],
  style: ['style', 'painting', 'watercolor', 'ghibli', 'cyberpunk', 'realistic', 'anime', 'render', 'oil', 'sketch', 'illustration', 'surreal', 'minimalist', 'cinematic', '赛博', '水彩', '写实', '动漫', '风格', '极简', '油画', '水墨'],
  mood: ['mood', 'atmosphere', 'dramatic', 'serene', 'whimsical', 'epic', 'mysterious', 'dreamy', 'tense', 'calm', 'cozy', '氛围', '情绪', '宁静', '神秘', '梦幻'],
  quality: ['8k', '4k', 'masterpiece', 'highly detailed', 'detailed', 'sharp', 'resolution', 'uhd', 'high quality', '高清', '细节', '精细']
}

/**
 * 将一段图像提示词拆成结构化分组
 * 返回 { groups: { subject, style, ... }, segments: [{ text, category }] }
 */
export function parseImagePrompt(content = '') {
  const raw = String(content)
    .replace(/--\w+(\s+[\w:.-]+)?/g, ' ')   // 去掉 Midjourney 参数
    .replace(/negative\s*:.*$/i, '')        // 去掉负面提示词尾巴
    .trim()

  const parts = raw
    .split(/[,，、;；\n]/)
    .map(s => s.trim())
    .filter(Boolean)

  const groups = {}
  for (const c of PROMPT_CATEGORIES) groups[c.key] = []

  const strongCats = new Set(['style', 'composition', 'lighting', 'quality'])

  for (const part of parts) {
    const lower = part.toLowerCase()
    let cat = 'subject'
    let weakCat = null
    for (const c of PROMPT_CATEGORIES) {
      if (c.key === 'subject') continue
      const kws = CATEGORY_KEYWORDS[c.key] || []
      if (kws.some(k => lower.includes(k))) {
        if (strongCats.has(c.key)) { cat = c.key; weakCat = null; break }
        if (!weakCat) weakCat = c.key
      }
    }
    // 色彩/氛围等弱信号只在短片段上生效，避免长主体句被误分类
    const hasCJK = /[\u4e00-\u9fa5]/.test(part)
    const weakLimit = hasCJK ? 12 : 40
    if (cat === 'subject' && weakCat && part.length <= weakLimit) cat = weakCat
    groups[cat].push(part)
  }

  const segments = []
  for (const c of PROMPT_CATEGORIES) {
    for (const text of groups[c.key]) segments.push({ text, category: c.key })
  }
  return { groups, segments }
}

/* ---------- 本地确定性定向改写 ---------- */

const REWRITE_DICT = {
  style: [
    { k: ['赛博朋克', 'cyberpunk'], v: 'cyberpunk style, futuristic' },
    { k: ['水彩', 'watercolor'], v: 'watercolor painting, soft brush strokes' },
    { k: ['极简', 'minimalist'], v: 'minimalist, clean composition' },
    { k: ['写实', '照片', 'photoreal', 'realistic'], v: 'photorealistic, ultra realistic' },
    { k: ['动漫', '二次元', 'anime'], v: 'anime style, vibrant' },
    { k: ['电影感', 'cinematic'], v: 'cinematic film still' },
    { k: ['油画', 'oil painting'], v: 'oil painting, rich texture' },
    { k: ['水墨', 'ink wash'], v: 'chinese ink wash painting' }
  ],
  color: [
    { k: ['冷色', '冷调', '蓝色', '青色', 'cool'], v: 'cool color palette, blue and cyan tones' },
    { k: ['暖色', '暖调', '橙色', '红色', 'warm'], v: 'warm color palette, orange and red tones' },
    { k: ['黑白', '单色', 'monochrome'], v: 'monochrome, black and white' },
    { k: ['高饱和', '鲜艳', 'vibrant'], v: 'vibrant saturated colors' },
    { k: ['低饱和', 'pastel', '淡色'], v: 'soft pastel colors' },
    { k: ['紫色', '紫', 'purple'], v: 'purple and magenta tones' }
  ],
  lighting: [
    { k: ['柔和光', '柔光', 'soft light'], v: 'soft diffused lighting' },
    { k: ['逆光', 'backlit'], v: 'backlighting, rim light' },
    { k: ['霓虹', 'neon'], v: 'neon lighting, glowing' },
    { k: ['黄金时刻', 'golden hour'], v: 'golden hour lighting' },
    { k: ['体积光', '丁达尔', 'volumetric'], v: 'volumetric god rays' },
    { k: ['高对比', '硬光', 'dramatic'], v: 'dramatic high contrast lighting' }
  ],
  mood: [
    { k: ['神秘', 'mysterious'], v: 'mysterious atmosphere' },
    { k: ['梦幻', 'dreamy'], v: 'dreamy ethereal mood' },
    { k: ['宁静', '平静', 'serene', 'calm'], v: 'serene calm mood' },
    { k: ['史诗', '宏大', 'epic'], v: 'epic grand atmosphere' },
    { k: ['紧张', 'tense'], v: 'tense dramatic mood' },
    { k: ['治愈', '温暖', 'cozy'], v: 'cozy healing mood' }
  ],
  composition: [
    { k: ['特写', 'close'], v: 'close-up shot' },
    { k: ['广角', '全景', 'wide'], v: 'wide angle shot, panoramic' },
    { k: ['俯视', 'top view'], v: 'top-down view' },
    { k: ['低角度', '仰视', 'low angle'], v: 'low angle shot' },
    { k: ['居中', '中心', 'centered'], v: 'centered composition' }
  ]
}

/**
 * 从自然语言「修改方向」推断目标修饰词（确定性关键词映射）
 */
export function inferModifiers(instruction = '') {
  const text = String(instruction).toLowerCase()
  const out = { style: [], color: [], lighting: [], mood: [], composition: [], quality: [] }
  for (const [cat, rules] of Object.entries(REWRITE_DICT)) {
    for (const r of rules) {
      if (r.k.some(k => text.includes(k))) out[cat].push(r.v)
    }
  }
  if (/(更精细|更清晰|高质量|细节|quality|detailed)/.test(text)) {
    out.quality.push('highly detailed, 8k')
  }
  return out
}

/**
 * 本地确定性改写：锁定字段保持原样，未锁定字段按修改方向替换
 * 返回 { content, applied: { [category]: 'kept' | 'rewritten' } }
 */
export function localRewrite(content = '', locks = [], instruction = '') {
  const { groups } = parseImagePrompt(content)
  const inferred = inferModifiers(instruction)
  const lockSet = new Set(locks)
  const result = {}
  const applied = {}

  // 没有识别到任何修改方向 → 原样返回（保留平台参数 / 负面词）
  const hasAnyInference = Object.values(inferred).some(arr => arr.length > 0)
  if (!hasAnyInference) {
    for (const c of PROMPT_CATEGORIES) applied[c.key] = 'kept'
    return { content: String(content).trim(), applied }
  }

  for (const c of PROMPT_CATEGORIES) {
    const key = c.key
    const original = groups[key] || []
    const hasTarget = Array.isArray(inferred[key]) && inferred[key].length > 0
    // subject 不参与自动替换；锁定或无可推断词时保持原样
    if (key === 'subject' || lockSet.has(key) || !hasTarget) {
      result[key] = original
      applied[key] = 'kept'
    } else {
      result[key] = inferred[key]
      applied[key] = 'rewritten'
    }
  }

  // 按固定顺序拼接并去重
  const seen = new Set()
  const parts = []
  for (const c of PROMPT_CATEGORIES) {
    for (const t of result[c.key]) {
      const norm = t.trim().toLowerCase()
      if (!norm || seen.has(norm)) continue
      seen.add(norm)
      parts.push(t.trim())
    }
  }

  return { content: parts.join(', '), applied }
}

/* ---------- 多平台语法转换 ---------- */

function titleCase(s) {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s
}

/**
 * 将标准化图像提示词转换为目标平台语法
 * platform: 'midjourney' | 'sdxl' | 'dalle3' | 'kolors'
 */
export function buildPlatformVersion(content = '', platform = 'midjourney', hints = {}) {
  const { groups } = parseImagePrompt(content)
  const subject = groups.subject.join(', ')
  const style = groups.style.join(', ')
  const composition = groups.composition.join(', ')
  const lighting = groups.lighting.join(', ')
  const color = groups.color.join(', ')
  const mood = groups.mood.join(', ')
  const quality = groups.quality.join(', ')
  const ar = hints.aspect_ratio || '1:1'
  const neg = hints.negative_prompt || ''
  const params = hints.params || {}
  const base = [subject, style, composition, lighting, color, mood, quality]
    .filter(Boolean)
    .join(', ')

  switch (platform) {
    case 'midjourney': {
      const flags = [`--ar ${ar}`, `--v ${params.version || '6'}`, `--stylize ${params.stylize || 100}`]
      if (neg) flags.push(`--no ${neg}`)
      return `${base || content} ${flags.join(' ')}`.trim()
    }
    case 'sdxl': {
      const q = quality ? `${quality}, ` : ''
      return `${q}${base || content}${neg ? `, negative: ${neg}` : ''}`
    }
    case 'dalle3': {
      const seg = []
      if (subject) seg.push(`A detailed image of ${subject}`)
      if (style) {
        seg.push(/style|风格$/i.test(style) ? `in ${style}` : `in ${style} style`)
      }
      let sentence = seg.join(' ')
      if (lighting) sentence += `. Lighting: ${lighting}.`
      if (color) sentence += ` Color palette: ${color}.`
      if (mood) sentence += ` Mood: ${mood}.`
      if (composition) sentence += ` Composition: ${composition}.`
      sentence += quality ? ` ${quality}.` : ' High quality, highly detailed.'
      return titleCase(sentence.trim().replace(/\s+/g, ' '))
    }
    case 'kolors': {
      const parts = [subject, style, composition, lighting, color, mood, quality].filter(Boolean)
      let out = parts.join('，')
      if (neg) out += `，负面提示词：${neg}`
      return out
    }
    default:
      return base || content
  }
}

/* ============================================================
 * Phase 3 — 跨提示词风格混搭 / 初稿生成（本地确定性）
 * ============================================================ */

/**
 * 按固定顺序拼装混搭提示词
 * subject: 主体文本；selected: { style:[], lighting:[], ... }
 */
export function composeStyledPrompt(subject = '', selected = {}) {
  const order = ['style', 'composition', 'lighting', 'color', 'mood', 'quality']
  const parts = []
  const seen = new Set()
  const push = (t) => {
    const s = String(t || '').trim()
    if (!s) return
    const k = s.toLowerCase()
    if (seen.has(k)) return
    seen.add(k)
    parts.push(s)
  }

  push(subject)
  for (const t of selected.subject || []) push(t)
  for (const key of order) {
    for (const t of selected[key] || []) push(t)
  }
  return parts.join(', ')
}

/**
 * 本地确定性生成提示词初稿
 * 返回 { title, content, prompt_type, category_id, tags }
 */
export function generateDraft({ description = '', promptType = 'image' } = {}) {
  const desc = String(description).trim()
  if (!desc) return null
  const title = desc.length > 24 ? desc.slice(0, 24) + '…' : desc

  if (promptType === 'image') {
    const { groups } = parseImagePrompt(desc)
    const inferred = inferModifiers(desc)
    const selected = {}
    for (const c of PROMPT_CATEGORIES) {
      selected[c.key] = [...(groups[c.key] || [])]
    }
    for (const [key, arr] of Object.entries(inferred)) {
      if (arr.length) selected[key] = [...(selected[key] || []), ...arr]
    }
    if (!selected.quality.length) selected.quality = ['highly detailed, 8k']
    const content = composeStyledPrompt('', selected)
    return {
      title,
      content,
      prompt_type: 'image',
      category_id: 'cat-design-art',
      tags: ['AI 初稿', '图像']
    }
  }

  if (promptType === 'code') {
    return {
      title,
      prompt_type: 'code',
      category_id: 'cat-coding',
      tags: ['AI 初稿', '代码'],
      content: `你是一名资深工程师。请完成以下开发任务：

任务目标：${desc}

要求：
1. 先说明实现思路与技术选型
2. 给出关键代码（含必要注释）
3. 指出潜在边界条件与异常处理
4. 最后给出测试建议`
    }
  }

  return {
    title,
    prompt_type: 'text',
    category_id: 'cat-writing',
    tags: ['AI 初稿', '文本'],
    content: `你是一位资深的内容专家。请完成以下任务：

任务目标：${desc}

输出要求：
1. 先给出核心结论
2. 再分点展开说明（3-5 点，逻辑清晰）
3. 最后给出可执行的下一步建议
4. 语言简洁专业，避免空话`
  }
}
