<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="$emit('close')" />

    <div class="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center">
            <Sparkles class="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 class="font-bold text-[16px] text-gray-800 dark:text-gray-100">AI 生成提示词</h2>
            <p class="text-[11px] text-gray-400">描述场景或任务，生成提示词初稿后可继续编辑</p>
          </div>
        </div>
        <button @click="$emit('close')" class="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        <!-- Type -->
        <div class="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
          <button
            v-for="t in types"
            :key="t.key"
            @click="type = t.key"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[12px] font-medium transition',
              type === t.key
                ? 'bg-white text-indigo-600 shadow-sm dark:bg-gray-700 dark:text-indigo-300'
                : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'
            ]"
          >
            <component :is="t.icon" class="w-3.5 h-3.5" /> {{ t.label }}
          </button>
        </div>

        <!-- Description -->
        <div>
          <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">描述</div>
          <textarea
            v-model="description"
            rows="3"
            :placeholder="placeholder"
            class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12.5px] focus:outline-none focus:border-indigo-400 resize-none dark:text-gray-200"
          />
        </div>

        <!-- Actions -->
        <div class="flex flex-wrap gap-2">
          <button
            @click="generateLocal"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition"
          >
            <RefreshCw class="w-3.5 h-3.5" /> 本地生成
          </button>
          <button
            @click="generateAI"
            :disabled="aiLoading"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[12.5px] font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-800 transition disabled:opacity-50"
          >
            <Sparkles class="w-3.5 h-3.5" /> {{ aiLoading ? '生成中…' : 'AI 生成（可选）' }}
          </button>
        </div>

        <!-- AI config -->
        <div class="rounded-lg border border-gray-200 dark:border-gray-700">
          <button @click="showConfig = !showConfig" class="w-full flex items-center gap-2 px-3 py-2 text-left">
            <Cpu class="w-3.5 h-3.5 text-gray-400" />
            <span class="text-[12px] font-medium text-gray-600 dark:text-gray-300">AI 端点配置（OpenAI 兼容，保存在本地）</span>
            <ChevronDown :class="['w-4 h-4 ml-auto text-gray-400 transition', showConfig ? 'rotate-180' : '']" />
          </button>
          <div v-if="showConfig" class="px-3 pb-3 space-y-2 border-t border-gray-100 dark:border-gray-800 pt-2">
            <input v-model="aiConfig.baseUrl" placeholder="Base URL，如 https://api.openai.com/v1" class="w-full px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200" />
            <div class="flex gap-2">
              <input v-model="aiConfig.model" placeholder="模型，如 gpt-4o-mini" class="flex-1 px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200" />
              <input v-model="aiConfig.apiKey" type="password" placeholder="API Key" class="flex-1 px-2.5 py-1.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200" />
            </div>
            <button @click="saveAiConfig" class="text-[11px] text-indigo-500 hover:text-indigo-700">保存配置</button>
            <span v-if="configSaved" class="text-[11px] text-green-500 ml-2">已保存</span>
          </div>
        </div>

        <!-- Result -->
        <div v-if="content">
          <div class="flex items-center justify-between mb-2">
            <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              初稿 <span class="text-gray-300">· {{ sourceLabel }}</span>
            </div>
            <span class="text-[10.5px] text-gray-400">可继续编辑后保存</span>
          </div>
          <input
            v-model="title"
            placeholder="标题"
            class="w-full mb-2 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[13px] font-medium focus:outline-none focus:border-indigo-400 dark:text-gray-200"
          />
          <textarea
            v-model="content"
            rows="7"
            class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] font-mono leading-relaxed focus:outline-none focus:border-indigo-400 resize-none dark:text-gray-200"
          />
        </div>

        <div v-if="error" class="text-[11.5px] text-red-500 flex items-center gap-1.5">
          <AlertCircle class="w-3.5 h-3.5" /> {{ error }}
        </div>
      </div>

      <!-- Footer -->
      <div class="px-6 py-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
        <button @click="$emit('close')" class="px-4 py-2 rounded-lg text-[12.5px] text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 transition">取消</button>
        <button
          @click="save"
          :disabled="!content"
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12.5px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm disabled:opacity-50"
        >
          <Save class="w-3.5 h-3.5" /> 保存为新提示词
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import {
  Sparkles, X, Cpu, ChevronDown, RefreshCw, Save, AlertCircle,
  FileText, Image as ImageIcon, Code2
} from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { generateDraft } from '@/data/factory.js'

const emit = defineEmits(['close'])
const store = usePromptStore()
const AI_CONFIG_KEY = 'promptool.aiConfig'

const types = [
  { key: 'image', label: '图像', icon: ImageIcon },
  { key: 'text', label: '文本', icon: FileText },
  { key: 'code', label: '代码', icon: Code2 }
]

const type = ref('image')
const description = ref('')
const title = ref('')
const content = ref('')
const source = ref('本地')
const error = ref('')
const showConfig = ref(false)
const configSaved = ref(false)
const aiLoading = ref(false)

const aiConfig = reactive({ baseUrl: '', apiKey: '', model: '' })

const typeLabel = computed(() => types.find(t => t.key === type.value)?.label || '文本')
const sourceLabel = computed(() => source.value)
const placeholder = computed(() => {
  if (type.value === 'image') return '例如：一只戴宇航头盔的橘猫漂浮在紫色星云中，电影感光影'
  if (type.value === 'code') return '例如：用 Python 写一个支持断点续传的文件下载器'
  return '例如：给一款 AI 笔记应用写一篇 500 字的产品介绍'
})

const CATEGORY_BY_TYPE = {
  image: 'cat-design-art',
  text: 'cat-writing',
  code: 'cat-coding'
}

function generateLocal() {
  error.value = ''
  const draft = generateDraft({ description: description.value, promptType: type.value })
  if (!draft) {
    error.value = '请先填写描述'
    return
  }
  title.value = draft.title
  content.value = draft.content
  source.value = '本地模板'
}

async function generateAI() {
  if (!description.value.trim()) {
    error.value = '请先填写描述'
    return
  }
  if (!aiConfig.baseUrl || !aiConfig.model) {
    showConfig.value = true
    error.value = '请先配置 Base URL 和模型名称'
    return
  }
  aiLoading.value = true
  error.value = ''
  try {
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
          { role: 'system', content: `你是提示词工程师。根据用户描述生成一条高质量的${typeLabel.value}提示词。只输出提示词正文，不要解释。` },
          { role: 'user', content: description.value }
        ]
      })
    })
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const data = await res.json()
    const text = data?.choices?.[0]?.message?.content?.trim()
    if (!text) throw new Error('返回内容为空')
    const desc = description.value.trim()
    title.value = desc.length > 24 ? desc.slice(0, 24) + '…' : desc
    content.value = text
    source.value = 'AI 生成'
  } catch (e) {
    error.value = `AI 生成失败：${e.message}，已回退本地模板`
    generateLocal()
  } finally {
    aiLoading.value = false
  }
}

function saveAiConfig() {
  localStorage.setItem(AI_CONFIG_KEY, JSON.stringify({ ...aiConfig }))
  configSaved.value = true
  setTimeout(() => (configSaved.value = false), 1500)
}

function save() {
  if (!content.value.trim()) return
  const p = store.addPrompt({
    title: title.value.trim() || '未命名初稿',
    prompt_type: type.value,
    content: content.value,
    category_id: CATEGORY_BY_TYPE[type.value] || 'cat-other',
    tags: ['AI 初稿', typeLabel.value]
  })
  store.selectPrompt(p.id)
  emit('close')
}

onMounted(() => {
  try {
    const raw = localStorage.getItem(AI_CONFIG_KEY)
    if (raw) Object.assign(aiConfig, JSON.parse(raw))
  } catch { /* ignore */ }
})
</script>
