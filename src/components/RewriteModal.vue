<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="$emit('close')" />

    <div class="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
            <Wand2 class="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 class="font-bold text-[16px] text-gray-800 dark:text-gray-100">二次创作</h2>
            <p class="text-[11px] text-gray-400">锁定要保留的部分，只改写未锁定的字段</p>
          </div>
        </div>
        <button @click="$emit('close')" class="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 overflow-y-auto px-6 py-4 space-y-5">
        <!-- Hint for non-image -->
        <div v-if="prompt.prompt_type !== 'image'" class="text-[11.5px] text-amber-600 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-300 border border-amber-100 dark:border-amber-500/20 rounded-lg px-3 py-2">
          该提示词不是图像类型，结构化拆解可能不准确；请直接在下方输入修改方向，结果将基于逗号分隔的片段重写。
        </div>

        <!-- Structured breakdown -->
        <div>
          <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">结构化拆解 · 勾选锁定</div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div
              v-for="cat in categories"
              :key="cat.key"
              :class="[
                'rounded-lg border p-2.5 transition',
                isLocked(cat.key)
                  ? 'border-indigo-300 bg-indigo-50/60 dark:border-indigo-500/40 dark:bg-indigo-500/10'
                  : 'border-gray-200 dark:border-gray-700'
              ]"
            >
              <button
                @click="toggleLock(cat.key)"
                class="flex items-center gap-1.5 w-full text-left"
              >
                <Lock v-if="isLocked(cat.key)" class="w-3.5 h-3.5 text-indigo-500" />
                <Unlock v-else class="w-3.5 h-3.5 text-gray-400" />
                <span class="text-[12px] font-semibold text-gray-700 dark:text-gray-200">{{ cat.label }}</span>
                <span class="ml-auto text-[10px] text-gray-400">{{ lockLabel(cat.key) }}</span>
              </button>
              <div class="flex flex-wrap gap-1 mt-1.5">
                <span
                  v-for="(t, i) in (parsed.groups[cat.key] || [])"
                  :key="i"
                  class="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[10.5px] text-gray-600 dark:text-gray-300"
                >{{ t }}</span>
                <span v-if="!(parsed.groups[cat.key] || []).length" class="text-[10.5px] text-gray-300 dark:text-gray-600">（空）</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Instruction -->
        <div>
          <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">修改方向</div>
          <textarea
            v-model="instruction"
            rows="3"
            placeholder="例如：保持主体不变，换成冷色调、增加电影感、柔和光线"
            class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12.5px] focus:outline-none focus:border-indigo-400 resize-none dark:text-gray-200"
          />
          <div class="flex flex-wrap gap-1.5 mt-2">
            <button
              v-for="chip in quickChips"
              :key="chip"
              @click="appendChip(chip)"
              class="px-2 py-0.5 rounded-full text-[11px] bg-gray-100 text-gray-500 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-indigo-500/20 dark:hover:text-indigo-300 transition"
            >+ {{ chip }}</button>
          </div>
        </div>

        <!-- AI config -->
        <div class="rounded-lg border border-gray-200 dark:border-gray-700">
          <button @click="showConfig = !showConfig" class="w-full flex items-center gap-2 px-3 py-2 text-left">
            <Cpu class="w-3.5 h-3.5 text-gray-400" />
            <span class="text-[12px] font-medium text-gray-600 dark:text-gray-300">AI 改写端点（可选，OpenAI 兼容）</span>
            <ChevronDown :class="['w-4 h-4 ml-auto text-gray-400 transition', showConfig ? 'rotate-180' : '']" />
          </button>
          <div v-if="showConfig" class="px-3 pb-3 space-y-2 border-t border-gray-100 dark:border-gray-800 pt-2">
            <input v-model="aiConfig.baseUrl" placeholder="Base URL，如 https://api.openai.com/v1" class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200" />
            <div class="flex gap-2">
              <input v-model="aiConfig.model" placeholder="模型，如 gpt-4o-mini" class="flex-1 px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200" />
              <input v-model="aiConfig.apiKey" type="password" placeholder="API Key" class="flex-1 px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200" />
            </div>
            <button @click="saveAiConfig" class="text-[11px] text-indigo-500 hover:text-indigo-700">保存配置</button>
            <span v-if="configSaved" class="text-[11px] text-green-500 ml-2">已保存到本地</span>
          </div>
        </div>

        <!-- Candidate -->
        <div v-if="candidate">
          <div class="flex items-center justify-between mb-2">
            <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              改写结果 <span class="text-gray-300">· {{ candidateSource }}</span>
            </div>
            <button @click="candidate = ''" class="text-[11px] text-gray-400 hover:text-gray-600">清空</button>
          </div>
          <textarea
            v-model="candidate"
            rows="5"
            class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] font-mono leading-relaxed focus:outline-none focus:border-indigo-400 resize-none dark:text-gray-200"
          />
        </div>

        <div v-if="aiError" class="text-[11.5px] text-red-500 flex items-center gap-1.5">
          <AlertCircle class="w-3.5 h-3.5" /> {{ aiError }}
        </div>
      </div>

      <!-- Footer -->
      <div class="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
        <div class="flex gap-2">
          <button
            @click="localGenerate"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition"
          >
            <RefreshCw class="w-3.5 h-3.5" /> 本地规则改写
          </button>
          <button
            @click="aiGenerate"
            :disabled="aiLoading"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-800 transition disabled:opacity-50"
          >
            <Sparkles class="w-3.5 h-3.5" /> {{ aiLoading ? '调用中…' : 'AI 改写' }}
          </button>
        </div>
        <div class="flex gap-2">
          <button @click="$emit('close')" class="px-4 py-2 rounded-lg text-[12.5px] text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 transition">取消</button>
          <button
            @click="apply"
            :disabled="!candidate"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm disabled:opacity-50"
          >
            <Check class="w-3.5 h-3.5" /> 应用为新版本
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import {
  Wand2, X, Lock, Unlock, Cpu, ChevronDown, Sparkles,
  RefreshCw, Check, AlertCircle
} from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { parseImagePrompt, localRewrite, PROMPT_CATEGORIES } from '@/data/factory.js'

const props = defineProps({
  prompt: { type: Object, required: true }
})
const emit = defineEmits(['close'])

const store = usePromptStore()
const AI_CONFIG_KEY = 'promptool.aiConfig'

const categories = PROMPT_CATEGORIES
const locks = ref([])
const instruction = ref('')
const candidate = ref('')
const candidateSource = ref('本地规则')
const aiLoading = ref(false)
const aiError = ref('')
const showConfig = ref(false)
const configSaved = ref(false)

const aiConfig = reactive({ baseUrl: '', apiKey: '', model: '' })

const quickChips = ['换成冷色调', '改成水彩风格', '增加电影感', '柔和光线', '更精细']

const parsed = computed(() => parseImagePrompt(props.prompt.content || ''))

function isLocked(key) { return locks.value.includes(key) }
function lockLabel(key) { return isLocked(key) ? '已锁定' : '可改写' }
function toggleLock(key) {
  if (isLocked(key)) locks.value = locks.value.filter(k => k !== key)
  else locks.value = [...locks.value, key]
}
function appendChip(chip) {
  instruction.value = instruction.value
    ? instruction.value.replace(/[，,、\s]*$/, '') + '，' + chip
    : chip
}

function localGenerate() {
  aiError.value = ''
  const { content } = localRewrite(props.prompt.content || '', locks.value, instruction.value)
  if (!content) {
    aiError.value = '没有可改写的片段，请检查提示词内容'
    return
  }
  candidate.value = content
  candidateSource.value = '本地确定性规则'
}

async function aiGenerate() {
  if (!aiConfig.baseUrl || !aiConfig.model) {
    showConfig.value = true
    aiError.value = '请先在下方配置 Base URL 和模型名称'
    return
  }
  if (!instruction.value.trim()) {
    aiError.value = '请先填写修改方向'
    return
  }
  aiLoading.value = true
  aiError.value = ''
  try {
    const lockedNames = locks.value.map(k => categories.find(c => c.key === k)?.label || k)
    const systemPrompt = '你是图像提示词改写助手。只输出改写后的提示词文本，不要解释。'
    const userPrompt = [
      `原始提示词：${props.prompt.content}`,
      lockedNames.length ? `以下部分必须原样保留：${lockedNames.join('、')}` : '没有强制锁定的部分。',
      `修改方向：${instruction.value}`,
      '请输出一条完整的、逗号分隔的英文图像提示词。'
    ].join('\n')

    const res = await fetch(`${aiConfig.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(aiConfig.apiKey ? { Authorization: `Bearer ${aiConfig.apiKey}` } : {})
      },
      body: JSON.stringify({
        model: aiConfig.model,
        temperature: 0.8,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content?.trim()
    if (!text) throw new Error('返回内容为空')
    candidate.value = text
    candidateSource.value = 'AI 改写'
  } catch (e) {
    aiError.value = `AI 调用失败：${e.message}，已回退本地规则改写`
    localGenerate()
  } finally {
    aiLoading.value = false
  }
}

function saveAiConfig() {
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify({ ...aiConfig }))
  configSaved.value = true
  setTimeout(() => (configSaved.value = false), 1500)
}

function apply() {
  if (!candidate.value) return
  store.applyRewriteContent(props.prompt.id, candidate.value, '二次创作')
  emit('close')
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY)
    if (raw) Object.assign(aiConfig, JSON.parse(raw))
  } catch { /* ignore */ }
})
</script>
