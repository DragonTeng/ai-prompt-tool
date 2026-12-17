<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div class="absolute inset-0 bg-black/40 backdrop-blur-sm" @click="$emit('close')" />

    <div class="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-800">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500 to-indigo-500 flex items-center justify-center">
            <Layers class="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 class="font-bold text-[16px] text-gray-800 dark:text-gray-100">风格组件库</h2>
            <p class="text-[11px] text-gray-400">从 {{ store.imagePrompts.length }} 条图像提示词中提取组件，跨提示词混搭</p>
          </div>
        </div>
        <button @click="$emit('close')" class="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400 hover:text-gray-600 transition">
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Category tabs -->
      <div class="px-6 pt-3 flex flex-wrap gap-1.5 border-b border-gray-100 dark:border-gray-800 pb-3">
        <button
          v-for="cat in CATS"
          :key="cat.key"
          @click="activeCat = cat.key"
          :class="[
            'px-3 py-1.5 rounded-lg text-[12px] font-medium transition inline-flex items-center gap-1.5',
            activeCat === cat.key
              ? 'bg-indigo-500 text-white shadow-sm'
              : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
          ]"
        >
          {{ cat.label }}
          <span
            :class="[
              'px-1 rounded text-[10px]',
              activeCat === cat.key ? 'bg-white/20' : 'bg-white dark:bg-gray-700'
            ]"
          >{{ (selected[cat.key] || []).length }}</span>
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-100 dark:divide-gray-800">
        <!-- Options -->
        <div class="flex flex-col min-h-0">
          <div class="px-5 pt-3">
            <div class="relative">
              <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                v-model="query"
                placeholder="筛选当前分类组件..."
                class="w-full pl-9 pr-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200"
              />
            </div>
          </div>
          <div class="flex-1 overflow-y-auto px-5 py-3 space-y-1.5 max-h-[50vh]">
            <button
              v-for="opt in filteredOptions"
              :key="opt.text"
              @click="toggle(activeCat, opt.text)"
              :class="[
                'w-full text-left px-3 py-2 rounded-lg border transition flex items-start gap-2',
                isSelected(activeCat, opt.text)
                  ? 'border-indigo-300 bg-indigo-50 dark:border-indigo-500/40 dark:bg-indigo-500/10'
                  : 'border-gray-100 dark:border-gray-800 hover:border-indigo-200 dark:hover:border-indigo-500/30'
              ]"
            >
              <span
                :class="[
                  'mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0',
                  isSelected(activeCat, opt.text)
                    ? 'bg-indigo-500 border-indigo-500 text-white'
                    : 'border-gray-300 dark:border-gray-600'
                ]"
              >
                <Check v-if="isSelected(activeCat, opt.text)" class="w-3 h-3" />
              </span>
              <span class="flex-1 min-w-0">
                <span class="block text-[12px] text-gray-700 dark:text-gray-200 leading-snug break-words">{{ opt.text }}</span>
                <span class="block text-[10px] text-gray-400 mt-0.5">
                  {{ opt.count }} 次 · 来自「{{ opt.sources[0] }}」{{ opt.sources.length > 1 ? ` 等 ${opt.sources.length} 条` : '' }}
                </span>
              </span>
            </button>

            <div v-if="!filteredOptions.length" class="text-center text-[12px] text-gray-400 py-8">
              该分类下暂无组件
            </div>
          </div>
        </div>

        <!-- Preview -->
        <div class="flex flex-col min-h-0 px-5 py-3">
          <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">混搭稿</div>
          <input
            v-model="subject"
            placeholder="主体，如：a lone traveler with a paper lantern"
            class="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] focus:outline-none focus:border-indigo-400 mb-2 dark:text-gray-200"
          />
          <div class="flex-1 min-h-[160px] rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3 text-[12px] font-mono leading-relaxed text-gray-700 dark:text-gray-200 overflow-y-auto whitespace-pre-wrap break-words">
            {{ assembled || '在上方选择组件，这里会实时拼装…' }}
          </div>

          <div class="flex items-center justify-between mt-3">
            <button @click="clearAll" class="text-[11px] text-gray-400 hover:text-gray-600 inline-flex items-center gap-1">
              <RotateCcw class="w-3 h-3" /> 清空
            </button>
            <div class="flex gap-2">
              <button
                @click="copy"
                :disabled="!assembled"
                class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-800 transition disabled:opacity-50"
              >
                <Check v-if="copied" class="w-3.5 h-3.5" /><Copy v-else class="w-3.5 h-3.5" />
                {{ copied ? '已复制' : '复制' }}
              </button>
              <button
                @click="saveAsPrompt"
                :disabled="!assembled"
                class="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm disabled:opacity-50"
              >
                <Plus class="w-3.5 h-3.5" /> 存为新提示词
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { Layers, X, Search, Check, Copy, Plus, RotateCcw } from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { parseImagePrompt, composeStyledPrompt } from '@/data/factory.js'

const emit = defineEmits(['close'])
const store = usePromptStore()

const CATS = [
  { key: 'style', label: '风格' },
  { key: 'composition', label: '构图/镜头' },
  { key: 'lighting', label: '光影' },
  { key: 'color', label: '色彩' },
  { key: 'mood', label: '氛围' },
  { key: 'quality', label: '质量' }
]

const activeCat = ref('style')
const query = ref('')
const subject = ref('')
const copied = ref(false)

const selected = reactive({
  style: [], composition: [], lighting: [], color: [], mood: [], quality: []
})

const library = computed(() => {
  const maps = {}
  for (const c of CATS) maps[c.key] = new Map()

  for (const p of store.imagePrompts) {
    const { groups } = parseImagePrompt(p.content)
    for (const c of CATS) {
      for (const seg of groups[c.key] || []) {
        const text = seg.trim()
        const norm = text.toLowerCase()
        if (!norm || norm.length > 120) continue
        const entry = maps[c.key].get(norm) || { text, count: 0, sources: new Set() }
        entry.count++
        entry.sources.add(p.title)
        maps[c.key].set(norm, entry)
      }
    }
  }

  const res = {}
  for (const c of CATS) {
    res[c.key] = [...maps[c.key].values()]
      .map(e => ({ text: e.text, count: e.count, sources: [...e.sources] }))
      .sort((a, b) => b.count - a.count)
  }
  return res
})

const filteredOptions = computed(() => {
  const list = library.value[activeCat.value] || []
  const q = query.value.trim().toLowerCase()
  if (!q) return list
  return list.filter(o => o.text.toLowerCase().includes(q))
})

const assembled = computed(() => composeStyledPrompt(subject.value, selected))

function isSelected(cat, text) {
  return selected[cat].includes(text)
}
function toggle(cat, text) {
  if (isSelected(cat, text)) {
    selected[cat] = selected[cat].filter(t => t !== text)
  } else {
    selected[cat] = [...selected[cat], text]
  }
}
function clearAll() {
  subject.value = ''
  for (const c of CATS) selected[c.key] = []
  query.value = ''
}

async function copy() {
  if (!assembled.value) return
  try {
    await navigator.clipboard.writeText(assembled.value)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = assembled.value
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy') } catch { /* ignore */ }
    document.body.removeChild(ta)
  }
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

function saveAsPrompt() {
  if (!assembled.value) return
  const title = subject.value.trim()
    ? subject.value.trim().slice(0, 24) + ' 混搭'
    : '风格混搭 ' + new Date().toLocaleDateString()
  const p = store.addPrompt({
    title,
    prompt_type: 'image',
    content: assembled.value,
    category_id: 'cat-design-art',
    tags: ['风格混搭', '图像'],
    variables: []
  })
  store.selectPrompt(p.id)
  emit('close')
}
</script>
