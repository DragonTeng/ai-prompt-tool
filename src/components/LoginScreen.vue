<template>
  <div class="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-indigo-50 via-white to-cyan-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
    <div class="w-full max-w-[400px]">
      <!-- Brand -->
      <div class="flex flex-col items-center mb-6">
        <div class="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-indigo-200/60 dark:shadow-none">
          P
        </div>
        <h1 class="mt-3 text-[20px] font-bold text-gray-800 dark:text-gray-100">Promptool</h1>
        <p class="text-[12px] text-gray-400">AI 提示词工作台 · 本地账号</p>
      </div>

      <!-- Card -->
      <div class="bg-white dark:bg-gray-900 rounded-2xl shadow-xl shadow-gray-200/60 dark:shadow-none border border-gray-100 dark:border-gray-800 p-6">
        <!-- Tabs -->
        <div class="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 mb-5">
          <button
            @click="switchMode('login')"
            :class="tabClass(mode === 'login')"
          >登录</button>
          <button
            @click="switchMode('register')"
            :class="tabClass(mode === 'register')"
          >注册</button>
        </div>

        <!-- Demo accounts -->
        <div v-if="demoAccounts.length" class="mb-4">
          <div class="text-[11px] font-semibold text-gray-500 dark:text-gray-400 mb-2">演示账号 · 点击直接登录</div>
          <div class="space-y-2">
            <button
              v-for="d in demoAccounts"
              :key="d.username"
              type="button"
              @click="quickLogin(d)"
              :disabled="loading"
              class="w-full flex items-center gap-3 p-2.5 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-indigo-300 hover:bg-indigo-50/50 dark:hover:bg-indigo-500/10 transition disabled:opacity-50 text-left"
            >
              <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white text-[12px] font-bold flex-shrink-0">
                {{ d.displayName.charAt(0) }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="text-[12.5px] font-medium text-gray-700 dark:text-gray-200">
                  {{ d.displayName }}
                  <span class="ml-1 text-[10px] text-gray-400 font-normal">@{{ d.username }}</span>
                </div>
                <div class="text-[10.5px] text-gray-400 truncate">{{ d.note }}</div>
              </div>
              <ChevronRight class="w-4 h-4 text-gray-300 flex-shrink-0" />
            </button>
          </div>
        </div>

        <form @submit.prevent="submit" class="space-y-3.5">
          <!-- Username -->
          <div>
            <label class="block text-[12px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">用户名</label>
            <div class="relative">
              <User class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                v-model="username"
                autocomplete="username"
                placeholder="2-20 位字母 / 数字 / 中文"
                class="w-full pl-9 pr-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20 dark:text-gray-100"
              />
            </div>
          </div>

          <!-- Display name (register only) -->
          <div v-if="mode === 'register'">
            <label class="block text-[12px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">昵称（可选）</label>
            <input
              v-model="displayName"
              placeholder="显示名称"
              class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20 dark:text-gray-100"
            />
          </div>

          <!-- Password -->
          <div>
            <label class="block text-[12px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">密码</label>
            <div class="relative">
              <Lock class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                v-model="password"
                :type="showPwd ? 'text' : 'password'"
                :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
                placeholder="至少 4 位"
                class="w-full pl-9 pr-10 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20 dark:text-gray-100"
              />
              <button
                type="button"
                @click="showPwd = !showPwd"
                class="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
              >
                <EyeOff v-if="showPwd" class="w-4 h-4" />
                <Eye v-else class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Confirm (register only) -->
          <div v-if="mode === 'register'">
            <label class="block text-[12px] font-semibold text-gray-500 dark:text-gray-400 mb-1.5">确认密码</label>
            <input
              v-model="confirmPwd"
              :type="showPwd ? 'text' : 'password'"
              autocomplete="new-password"
              placeholder="再次输入密码"
              class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20 dark:text-gray-100"
            />
          </div>

          <!-- Error -->
          <div v-if="error" class="flex items-start gap-1.5 text-[11.5px] text-red-500 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 rounded-lg px-3 py-2">
            <AlertCircle class="w-3.5 h-3.5 mt-0.5 flex-shrink-0" /> {{ error }}
          </div>

          <!-- Submit -->
          <button
            type="submit"
            :disabled="loading"
            class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[13px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm disabled:opacity-50"
          >
            <component :is="mode === 'login' ? LogIn : UserPlus" class="w-4 h-4" />
            {{ loading ? '处理中…' : (mode === 'login' ? '登录' : '注册并登录') }}
          </button>
        </form>

        <!-- Social login placeholder -->
        <div class="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
          <div class="text-[11px] text-gray-400 text-center mb-2.5">第三方登录（即将支持）</div>
          <div class="flex gap-2">
            <button
              type="button"
              @click="showSocialTip('微信')"
              class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 border border-gray-200 dark:border-gray-700 dark:text-gray-400 hover:text-indigo-500 hover:border-indigo-200 dark:hover:text-indigo-300 dark:hover:border-indigo-500/30 transition"
              title="即将支持"
            >
              <MessageCircle class="w-3.5 h-3.5" /> 微信
            </button>
            <button
              type="button"
              @click="showSocialTip('抖音')"
              class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-500 border border-gray-200 dark:border-gray-700 dark:text-gray-400 hover:text-indigo-500 hover:border-indigo-200 dark:hover:text-indigo-300 dark:hover:border-indigo-500/30 transition"
              title="即将支持"
            >
              <Play class="w-3.5 h-3.5" /> 抖音
            </button>
          </div>
          <div v-if="socialTip" class="text-[11px] text-indigo-500 dark:text-indigo-300 text-center mt-2">{{ socialTip }}</div>
        </div>

        <!-- Existing local accounts -->
        <div v-if="existingUsers.length" class="mt-5 pt-4 border-t border-gray-100 dark:border-gray-800">
          <div class="text-[11px] text-gray-400 mb-2">本机已有账号</div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="u in existingUsers"
              :key="u.id"
              @click="fillUser(u.username)"
              class="px-2.5 py-1 rounded-full text-[11px] bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300 transition"
            >@{{ u.username }}</button>
          </div>
        </div>
      </div>

      <!-- Notice -->
      <div class="mt-4 flex items-start gap-2 px-2 text-[11px] text-gray-400 leading-relaxed">
        <ShieldCheck class="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-indigo-400" />
        <span>本地账号仅用于在同一浏览器内隔离各账号的提示词数据；密码加盐哈希存储，但不会上传服务器，数据也不跨设备同步。</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import {
  User, Lock, Eye, EyeOff, LogIn, UserPlus, AlertCircle, ShieldCheck,
  ChevronRight, MessageCircle, Play
} from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { Auth } from '@/utils/auth.js'

const emit = defineEmits(['authenticated'])
const store = usePromptStore()

const mode = ref('login')
const username = ref('')
const displayName = ref('')
const password = ref('')
const confirmPwd = ref('')
const showPwd = ref(false)
const error = ref('')
const loading = ref(false)
const users = ref([])
const demoAccounts = ref([])
const socialTip = ref('')

const existingUsers = computed(() => users.value)

function tabClass(active) {
  return [
    'flex-1 py-1.5 rounded-md text-[12.5px] font-medium transition',
    active
      ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
      : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
  ]
}

function switchMode(next) {
  mode.value = next
  error.value = ''
  password.value = ''
  confirmPwd.value = ''
}

function fillUser(name) {
  username.value = name
  password.value = ''
  error.value = ''
  socialTip.value = ''
}

async function quickLogin(demo) {
  error.value = ''
  socialTip.value = ''
  loading.value = true
  try {
    await store.login({ username: demo.username, password: demo.password })
    emit('authenticated')
  } catch (e) {
    error.value = e.message || '登录失败'
  } finally {
    loading.value = false
  }
}

function showSocialTip(name) {
  socialTip.value = `${name} 登录正在接入，敬请期待`
  error.value = ''
}

async function submit() {
  error.value = ''
  if (!username.value.trim()) { error.value = '请输入用户名'; return }
  if (!password.value) { error.value = '请输入密码'; return }
  if (mode.value === 'register' && password.value !== confirmPwd.value) {
    error.value = '两次输入的密码不一致'
    return
  }
  loading.value = true
  try {
    if (mode.value === 'login') {
      await store.login({ username: username.value, password: password.value })
    } else {
      await store.register({
        username: username.value,
        password: password.value,
        displayName: displayName.value
      })
    }
    emit('authenticated')
  } catch (e) {
    error.value = e.message || '操作失败'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await Auth.ensureDemoAccounts()
  demoAccounts.value = Auth.listDemoAccounts()
  users.value = Auth.listUsers()
})
</script>
