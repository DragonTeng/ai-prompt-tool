<template>
  <div class="flex flex-col min-h-0 flex-1">
    <div class="px-5 py-3 border-b border-gray-100 dark:border-gray-800">
      <div class="text-[13px] font-bold text-gray-700 dark:text-gray-200">多平台语法转换</div>
      <div class="text-[11px] text-gray-400">把标准化提示词转换为各平台可用的语法</div>
    </div>

    <!-- Platform tabs -->
    <div class="px-5 py-3 flex flex-wrap gap-1.5 border-b border-gray-100 dark:border-gray-800">
      <button
        v-for="p in platforms"
        :key="p.key"
        @click="platform = p.key"
        :class="[
          'px-3 py-1.5 rounded-lg text-[12px] font-medium transition',
          platform === p.key
            ? 'bg-indigo-500 text-white shadow-sm'
            : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:hover:bg-gray-700'
        ]"
      >
        {{ p.label }}
      </button>
    </div>

    <!-- Preview -->
    <div class="flex-1 overflow-y-auto px-5 py-3">
      <div class="flex items-center justify-between mb-2">
        <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">转换结果（可编辑）</div>
        <button @click="regenerate" class="text-[11px] text-indigo-500 hover:text-indigo-700 inline-flex items-center gap-1">
          <RefreshCw class="w-3 h-3" /> 重新生成
        </button>
      </div>
      <textarea
        v-model="generated"
        rows="12"
        class="w-full px-3 py-2.5 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] font-mono leading-relaxed focus:outline-none focus:border-indigo-400 resize-none dark:text-gray-200"
      />

      <div class="flex gap-2 mt-3">
        <button
          @click="copy"
          class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm"
        >
          <Check v-if="copied" class="w-3.5 h-3.5" /><Copy v-else class="w-3.5 h-3.5" />
          {{ copied ? '已复制' : '复制' }}
        </button>
        <button
          @click="save"
          class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium text-gray-600 border border-gray-200 hover:bg-gray-50 dark:text-gray-300 dark:border-gray-700 dark:hover:bg-gray-800 transition"
        >
          <Save class="w-3.5 h-3.5" /> {{ saved ? '已保存' : '保存到平台版本' }}
        </button>
      </div>

      <div class="mt-4 text-[11px] text-gray-400 leading-relaxed">
        转换基于提示词结构化结果与模型参数（宽高比 / 负面词 / 版本 / stylize）。生成后可手动微调再保存。
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { RefreshCw, Copy, Check, Save } from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'

const props = defineProps({
  prompt: { type: Object, required: true }
})

const store = usePromptStore()
const platform = ref('midjourney')
const generated = ref('')
const copied = ref(false)
const saved = ref(false)

const platforms = [
  { key: 'midjourney', label: 'Midjourney' },
  { key: 'sdxl', label: 'SDXL' },
  { key: 'dalle3', label: 'DALL·E 3' },
  { key: 'kolors', label: 'Kolors' }
]

function regenerate() {
  generated.value = store.convertPlatform(props.prompt.id, platform.value)
  saved.value = false
}

function currentLabel() {
  return platforms.find(p => p.key === platform.value)?.label || platform.value
}

async function copy() {
  try {
    await navigator.clipboard.writeText(generated.value)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = generated.value
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy') } catch { /* ignore */ }
    document.body.removeChild(ta)
  }
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

function save() {
  store.savePlatformVersion(props.prompt.id, platform.value, generated.value)
  saved.value = true
  setTimeout(() => (saved.value = false), 1500)
}

watch(platform, regenerate)
watch(() => props.prompt.content, regenerate)
onMounted(regenerate)
</script>
