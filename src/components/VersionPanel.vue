<template>
  <div class="flex flex-col min-h-0 flex-1">
    <!-- Toolbar -->
    <div class="px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
      <div>
        <div class="text-[13px] font-bold text-gray-700 dark:text-gray-200">版本历史</div>
        <div class="text-[11px] text-gray-400">当前 v{{ prompt.version || 1 }} · 共 {{ versions.length }} 份快照</div>
      </div>
      <button
        @click="snapshot"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition"
      >
        <Camera class="w-3.5 h-3.5" /> 存快照
      </button>
    </div>

    <!-- Note input -->
    <div class="px-5 pt-3">
      <input
        v-model="note"
        placeholder="快照备注（可选），如：改配色前"
        class="w-full px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200"
        @keydown.enter="snapshot"
      />
    </div>

    <!-- Diff view -->
    <div v-if="diffTarget" class="px-5 pt-3">
      <div class="flex items-center justify-between mb-2">
        <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
          对比 v{{ diffTarget.version }} → 当前
        </div>
        <button @click="diffTarget = null" class="text-[11px] text-gray-400 hover:text-gray-600 inline-flex items-center gap-1">
          <X class="w-3 h-3" /> 关闭
        </button>
      </div>
      <div class="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden max-h-[240px] overflow-y-auto font-mono text-[11.5px] leading-relaxed">
        <div
          v-for="(op, i) in diffOps"
          :key="i"
          :class="[
            'px-3 py-0.5 whitespace-pre-wrap break-all',
            op.type === 'add' ? 'bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-300'
              : op.type === 'del' ? 'bg-red-50 text-red-600 line-through dark:bg-red-500/10 dark:text-red-300'
                : 'text-gray-600 dark:text-gray-400'
          ]"
        >
          <span class="select-none opacity-60 mr-1">{{ op.type === 'add' ? '+' : op.type === 'del' ? '-' : ' ' }}</span>{{ op.text || ' ' }}
        </div>
      </div>
    </div>

    <!-- Version list -->
    <div class="flex-1 overflow-y-auto px-5 py-3 space-y-2">
      <div
        v-for="(v, i) in versions"
        :key="i"
        class="border border-gray-100 dark:border-gray-800 rounded-lg p-3 hover:border-indigo-200 dark:hover:border-indigo-500/40 transition"
      >
        <div class="flex items-center gap-2 mb-1">
          <span class="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-bold">v{{ v.version }}</span>
          <span class="text-[11px] text-gray-400">{{ relativeTime(v.saved_at) }}</span>
          <span class="ml-auto flex gap-2">
            <button @click="diffTarget = v" class="text-[11px] text-indigo-500 hover:text-indigo-700 inline-flex items-center gap-0.5">
              <GitCompare class="w-3 h-3" /> 对比
            </button>
            <button @click="rollback(v)" class="text-[11px] text-amber-500 hover:text-amber-600 inline-flex items-center gap-0.5">
              <RotateCcw class="w-3 h-3" /> 回滚
            </button>
          </span>
        </div>
        <div v-if="v.note" class="text-[11.5px] text-gray-500 dark:text-gray-400 mb-1">{{ v.note }}</div>
        <div class="text-[11px] text-gray-400 line-clamp-2 font-mono">{{ v.content.slice(0, 120) }}{{ v.content.length > 120 ? '…' : '' }}</div>
      </div>

      <div v-if="!versions.length" class="text-center text-[12px] text-gray-400 py-10">
        还没有历史版本，编辑或点击「存快照」后出现。
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { Camera, X, GitCompare, RotateCcw } from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { diffText } from '@/data/factory.js'

const props = defineProps({
  prompt: { type: Object, required: true }
})

const store = usePromptStore()
const note = ref('')
const diffTarget = ref(null)

const versions = computed(() => (props.prompt.versions || []).slice())

const diffOps = computed(() => {
  if (!diffTarget.value) return []
  return diffText(diffTarget.value.content || '', props.prompt.content || '')
})

function snapshot() {
  store.snapshotVersion(props.prompt.id, note.value.trim() || '手动快照')
  note.value = ''
}

function rollback(v) {
  if (!confirm(`回滚到 v${v.version}（${relativeTime(v.saved_at)}）？\n当前内容会先自动备份。`)) return
  store.rollbackVersion(props.prompt.id, v)
  diffTarget.value = null
}

function relativeTime(iso) {
  if (!iso) return ''
  const diff = (Date.now() - new Date(iso).getTime()) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前'
  if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前'
  return Math.floor(diff / 86400) + ' 天前'
}
</script>
