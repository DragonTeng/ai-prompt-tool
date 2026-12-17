/**
 * 本地账号系统
 *
 * 说明：这是纯前端实现的「本地账号」，用于在一台设备的同一浏览器里
 * 区分不同用户的数据命名空间。密码以 随机盐 + SHA-256 存储，但
 * localStorage 本身可被开发者工具读取，因此这不等同于服务端认证，
 * 数据也不会跨设备/跨浏览器同步。
 */

const USERS_KEY = 'promptool.auth.users'
const SESSION_KEY = 'promptool.auth.session'

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function writeUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

function toPublic(u) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName || u.username,
    createdAt: u.createdAt
  }
}

function randomSalt() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('')
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('')
}

function ensureCrypto() {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error('当前浏览器环境不支持安全登录（需要 HTTPS 或 localhost）')
  }
}

function normalizeUsername(username) {
  return String(username || '').trim()
}

/** 演示账号（本地预置，便于快速体验；密码随账号公开，仅用于演示） */
export const DEMO_ACCOUNTS = [
  { username: 'demo', password: 'demo1234', displayName: '演示账号', note: '通用体验：文本 / 图像示例齐全' },
  { username: 'design', password: 'design1234', displayName: '设计素材库', note: '体验图像提示词、风格组件库与变体对比' }
]

async function createUser({ username, password, displayName }) {
  const salt = randomSalt()
  const passwordHash = await hashPassword(password, salt)
  const user = {
    id: 'u_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    username,
    displayName: displayName || username,
    salt,
    passwordHash,
    createdAt: new Date().toISOString()
  }
  const users = readUsers()
  users.push(user)
  writeUsers(users)
  return user
}

export const Auth = {
  /** 当前是否具备可用的加密能力 */
  isAvailable() {
    return typeof crypto !== 'undefined' && !!crypto.subtle
  },

  /** 已注册账号（脱敏） */
  listUsers() {
    return readUsers().map(toPublic)
  },

  /** 可展示的演示账号列表（含默认密码，仅用于一键体验） */
  listDemoAccounts() {
    return DEMO_ACCOUNTS.map(d => ({ ...d }))
  },

  /** 确保演示账号已创建（幂等）。首次访问登录页时调用。 */
  async ensureDemoAccounts() {
    if (!Auth.isAvailable()) return
    for (const d of DEMO_ACCOUNTS) {
      const users = readUsers()
      if (users.some(u => u.username.toLowerCase() === d.username.toLowerCase())) continue
      try {
        await createUser({ username: d.username, password: d.password, displayName: d.displayName })
      } catch { /* 并发已创建 */ }
    }
  },

  /** 当前会话用户；无会话返回 null */
  currentUser() {
    const sid = localStorage.getItem(SESSION_KEY)
    if (!sid) return null
    const u = readUsers().find(x => x.id === sid)
    return u ? toPublic(u) : null
  },

  async register({ username, password, displayName } = {}) {
    ensureCrypto()
    const name = normalizeUsername(username)
    if (!/^[\w\u4e00-\u9fa5-]{2,20}$/.test(name)) {
      throw new Error('用户名需为 2-20 位字母、数字、下划线或中文')
    }
    if (!password || password.length < 4) {
      throw new Error('密码至少 4 位')
    }
    const existing = readUsers().some(u => u.username.toLowerCase() === name.toLowerCase())
    if (existing) throw new Error('该用户名已被注册')

    const user = await createUser({
      username: name,
      password,
      displayName: String(displayName || '').trim() || name
    })
    localStorage.setItem(SESSION_KEY, user.id)
    return toPublic(user)
  },

  async login({ username, password } = {}) {
    ensureCrypto()
    const name = normalizeUsername(username)
    const users = readUsers()
    const user = users.find(u => u.username.toLowerCase() === name.toLowerCase())
    if (!user) throw new Error('账号不存在')
    const hash = await hashPassword(password || '', user.salt)
    if (hash !== user.passwordHash) throw new Error('密码不正确')
    localStorage.setItem(SESSION_KEY, user.id)
    return toPublic(user)
  },

  logout() {
    localStorage.removeItem(SESSION_KEY)
  }
}
