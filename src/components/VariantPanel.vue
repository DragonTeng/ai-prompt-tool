<template>
  <div class="flex flex-col min-h-0 flex-1">
    <div class="px-5 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between gap-2">
      <div>
        <div class="text-[13px] font-bold text-gray-700 dark:text-gray-200">变体 / A/B 对比</div>
        <div class="text-[11px] text-gray-400">
          共 {{ variants.length }} 个
          <template v-if="winnerIndex > -1"> · 当前优胜 <span class="text-amber-500 font-medium">#{{ variants[winnerIndex].seed }}</span></template>
        </div>
      </div>
      <button
        @click="toggleCompare"
        :class="[
          'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium transition',
          compareMode
            ? 'bg-indigo-500 text-white'
            : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25'
        ]"
      >
        <GitCompare class="w-3.5 h-3.5" /> {{ compareMode ? '退出对比' : '对比' }}
      </button>
    </div>

    <!-- Add form -->
    <div class="px-5 py-3 border-b border-gray-100 dark:border-gray-800 space-y-2">
      <div class="flex gap-2">
        <input
          v-model="seedInput"
          type="number"
          placeholder="Seed（留空随机）"
          class="w-[140px] px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200"
        />
        <input
          v-model="noteInput"
          placeholder="备注，如：光影更好"
          class="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200"
          @keydown.enter="add"
        />
      </div>
      <div class="flex gap-2">
        <input
          v-model="imageUrlInput"
          placeholder="生成图 URL（可选）"
          class="flex-1 px-3 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-[12px] focus:outline-none focus:border-indigo-400 dark:text-gray-200"
          @keydown.enter="add"
        />
        <button
          @click="add"
          class="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-[12px] font-medium bg-indigo-50 text-indigo-600 hover:bg-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:hover:bg-indigo-500/25 transition"
        >
          <Plus class="w-3.5 h-3.5" /> 添加
        </button>
      </div>
    </div>

    <!-- Compare board -->
    <div v-if="compareMode" class="px-5 py-3 border-b border-gray-100 dark:border-gray-800">
      <div class="text-[11px] text-gray-400 mb-2">
        勾选 2-3 个变体并排对比（已选 {{ selected.length }}）
      </div>
      <div v-if="selectedVariants.length >= 2" class="grid grid-cols-2 gap-2">
        <div
          v-for="item in selectedVariants"
          :key="item.index"
          :class="[
            'rounded-lg border p-2.5',
            item.variant.is_winner
              ? 'border-amber-300 bg-amber-50/60 dark:border-amber-500/40 dark:bg-amber-500/10'
              : 'border-gray-200 dark:border-gray-700'
          ]"
        >
          <div class="flex items-center justify-between mb-1.5">
            <span class="font-mono text-[12px] font-semibold text-gray-700 dark:text-gray-200">#{{ item.variant.seed }}</span>
            <button
              @click="store.setVariantWinner(prompt.id, item.index)"
              :class="[
                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium transition',
                item.variant.is_winner
                  ? 'bg-amber-400 text-white'
                  : 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10'
              ]"
            >
              <Trophy class="w-3 h-3" /> {{ item.variant.is_winner ? '优胜' : '选它' }}
            </button>
          </div>
          <div v-if="item.variant.image_url" class="mb-1.5 rounded overflow-hidden bg-gray-100 dark:bg-gray-800">
            <img :src="item.variant.image_url" class="w-full h-28 object-cover" alt="variant" />
          </div>
          <div v-else class="mb-1.5 h-16 rounded bg-gray-50 dark:bg-gray-800 flex items-center justify-center">
            <Image class="w-5 h-5 text-gray-300 dark:text-gray-600" />
          </div>
          <div class="text-[11px] text-gray-500 dark:text-gray-400 mb-1 line-clamp-2">{{ item.variant.note || '无备注' }}</div>
          <textarea
            :value="item.variant.result_note || ''"
            @change="e => store.updateVariant(prompt.id, item.index, { result_note: e.target.value })"
            rows="2"
            placeholder="测试结论…"
            class="w-full px-2 py-1 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded text-[10.5px] focus:outline-none focus:border-indigo-400 resize-none dark:text-gray-200"
          />
        </div>
      </div>
      <div v-else class="text-[11px] text-gray-400 py-3 text-center border border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
        至少选择 2 个变体开始对比
      </div>
    </div>

    <!-- List -->
    <div class="flex-1 overflow-y-auto px-5 py-3 space-y-2">
      <div
        v-for="(v, i) in variants"
        :key="i"
        :class="[
          'border rounded-lg p-3 flex items-start gap-3 transition',
          v.is_winner
            ? 'border-amber-300 dark:border-amber-500/40'
            : 'border-gray-100 dark:border-gray-800 hover:border-cyan-200 dark:hover:border-cyan-500/40'
        ]"
      >
        <button
          v-if="compareMode"
          @click="toggleSelect(i)"
          :class="[
            'mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition',
            selected.includes(i)
              ? 'bg-indigo-500 border-indigo-500 text-white'
              : 'border-gray-300 dark:border-gray-600'
          ]"
        >
          <Check v-if="selected.includes(i)" class="w-3 h-3" />
        </button>
        <div class="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-500/15 flex items-center justify-center flex-shrink-0 overflow-hidden">
          <img v-if="v.image_url" :src="v.image_url" class="w-full h-full object-cover" alt="variant" />
          <Shuffle v-else class="w-4 h-4 text-cyan-500" />
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2">
            <span class="font-mono text-[12px] font-semibold text-gray-700 dark:text-gray-200">#{{ v.seed }}</span>
            <span v-if="v.is_winner" class="inline-flex items-center gap-0.5 text-[10px] text-amber-500 font-medium">
              <Trophy class="w-3 h-3" /> 优胜
            </span>
            <button @click="copySeed(v.seed)" class="text-[10.5px] text-indigo-500 hover:text-indigo-700 inline-flex items-center gap-0.5">
              <Copy class="w-3 h-3" /> 复制
            </button>
          </div>
          <div v-if="v.note" class="text-[11.5px] text-gray-500 dark:text-gray-400 mt-0.5">{{ v.note }}</div>
          <div v-else class="text-[11px] text-gray-300 dark:text-gray-600 mt-0.5">无备注</div>
          <div v-if="v.result_note" class="text-[11px] text-amber-600 dark:text-amber-400 mt-1">结论：{{ v.result_note }}</div>
        </div>
        <div class="flex flex-col items-center gap-1">
          <button
            @click="store.setVariantWinner(prompt.id, i)"
            :class="['p-1 transition', v.is_winner ? 'text-amber-400' : 'text-gray-300 hover:text-amber-400']"
            title="标记优胜"
          >
            <Trophy class="w-3.5 h-3.5" />
          </button>
          <button @click="remove(i)" class="p-1 text-gray-300 hover:text-red-500 transition" title="删除变体">
            <Trash2 class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div v-if="!variants.length" class="text-center text-[12px] text-gray-400 py-10">
        还没有变体记录。固定 seed 可复现同一构图，再对比选出优胜版本。
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Plus, Shuffle, Copy, Trash2, Trophy, GitCompare, Check, Image } from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'

const props = defineProps({
  prompt: { type: Object, required: true }
})

const store = usePromptStore()
const seedInput = ref('')
const noteInput = ref('')
const imageUrlInput = ref('')
const compareMode = ref(false)
const selected = ref([])

const variants = computed(() => props.prompt.variants || [])
const winnerIndex = computed(() => variants.value.findIndex(v => v.is_winner))

const selectedVariants = computed(() =>
  selected.value
    .filter(i => variants.value[i])
    .map(i => ({ index: i, variant: variants.value[i] }))
)

watch(() => props.prompt.id, () => {
  compareMode.value = false
  selected.value = []
})

function toggleCompare() {
  compareMode.value = !compareMode.value
  if (!compareMode.value) selected.value = []
}

function toggleSelect(index) {
  if (selected.value.includes(index)) {
    selected.value = selected.value.filter(i => i !== index)
  } else {
    if (selected.value.length >= 3) return
    selected.value = [...selected.value, index]
  }
}

function add() {
  store.addVariant(props.prompt.id, {
    seed: seedInput.value,
    note: noteInput.value.trim(),
    image_url: imageUrlInput.value.trim()
  })
  seedInput.value = ''
  noteInput.value = ''
  imageUrlInput.value = ''
}

function remove(index) {
  store.removeVariant(props.prompt.id, index)
  selected.value = selected.value.filter(i => i !== index)
}

async function copySeed(seed) {
  try {
    await navigator.clipboard.writeText(String(seed))
  } catch {
    const ta = document.createElement('textarea')
    ta.value = String(seed)
    document.body.appendChild(ta)
    ta.select()
    try { document.execCommand('copy') } catch { /* ignore */ }
    document.body.removeChild(ta)
  }
}
</script>
