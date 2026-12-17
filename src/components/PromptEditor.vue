<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div
      class="absolute inset-0 bg-black/40 backdrop-blur-sm"
      @click="$emit('close')"
    />

    <!-- Modal -->
    <div class="relative bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div>
          <h2 class="font-bold text-[18px] text-gray-800">
            {{ isNew ? '新建提示词' : '编辑提示词' }}
          </h2>
          <p class="text-[12px] text-gray-400 mt-0.5">
            {{ isNew ? '从零创建一条新提示词' : (prompt?.title || '') }}
          </p>
        </div>
        <button
          @click="$emit('close')"
          class="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Body -->
      <div class="flex-1 overflow-y-auto px-6 py-5">
        <form @submit.prevent="handleSave" class="space-y-4">
          <!-- Row 1: Title + Type -->
          <div class="flex gap-4">
            <div class="flex-1">
              <label class="block text-[12px] font-semibold text-gray-500 mb-1.5">标题 *</label>
              <input
                v-model="form.title"
                placeholder="给这条提示词起个好记的名字"
                class="w-full px-3 py-2 border border-gray-200 rounded-lg text-[14px] focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                autofocus
              />
            </div>
            <div class="w-[180px]">
              <label class="block text-[12px] font-semibold text-gray-500 mb-1.5">类型</label>
              <div class="flex bg-gray-100 rounded-lg p-1">
                <button
                  type="button"
                  @click="form.prompt_type = 'text'"
                  :class="typeBtn(form.prompt_type === 'text')"
                >
                  <FileText class="w-3.5 h-3.5" /> 文本
                </button>
                <button
                  type="button"
                  @click="form.prompt_type = 'image'"
                  :class="typeBtn(form.prompt_type === 'image')"
                >
                  <Image class="w-3.5 h-3.5" /> 图像
                </button>
                <button
                  type="button"
                  @click="form.prompt_type = 'code'"
                  :class="typeBtn(form.prompt_type === 'code')"
                >
                  <Code2 class="w-3.5 h-3.5" /> 代码
                </button>
              </div>
            </div>
          </div>

          <!-- Row 2: Category + Tags -->
          <div class="flex gap-4">
            <div class="w-[220px]">
              <label class="block text-[12px] font-semibold text-gray-500 mb-1.5">分类</label>
              <select
                v-model="form.category_id"
                class="w-full px-3 py-2 border border-gray-200 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400 bg-white"
              >
                <optgroup v-for="parent in topCategories" :key="parent.id" :label="parent.name">
                  <option :value="parent.id">{{ parent.name }}</option>
                  <option
                    v-for="sub in getChildren(parent.id)"
                    :key="sub.id"
                    :value="sub.id"
                    class="pl-4"
                  >
                    &nbsp;&nbsp;└ {{ sub.name }}
                  </option>
                </optgroup>
              </select>
            </div>
            <div class="flex-1">
              <label class="block text-[12px] font-semibold text-gray-500 mb-1.5">标签（逗号分隔）</label>
              <input
                v-model="tagsInput"
                @blur="syncTags"
                placeholder="如：产品方案, 结构化, 专业写作"
                class="w-full px-3 py-2 border border-gray-200 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400"
              />
            </div>
          </div>

          <!-- Row 3: Content -->
          <div>
            <label class="block text-[12px] font-semibold text-gray-500 mb-1.5">
              提示词正文 *
              <span class="font-normal text-gray-400 ml-2">
                使用 <code class="px-1 py-0.5 bg-gray-100 rounded text-[11px] font-mono text-indigo-600">{{变量名}}</code> 标记可替换变量
              </span>
            </label>
            <textarea
              v-model="form.content"
              @input="autoExtractVars"
              :placeholder="contentPlaceholder"
              class="w-full h-[220px] px-3 py-2.5 border border-gray-200 rounded-lg text-[13px] font-mono leading-relaxed focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 resize-y"
            />
          </div>

          <!-- Row 4: Variables (auto-detected) -->
          <div v-if="autoVars.length">
            <div class="text-[12px] font-semibold text-gray-500 mb-2 flex items-center gap-2">
              <Wand2 class="w-3.5 h-3.5 text-indigo-400" />
              自动识别到 {{ autoVars.length }} 个变量
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div v-for="v in autoVars" :key="v.name" class="flex items-center gap-2 bg-indigo-50/50 border border-indigo-100 rounded-lg px-3 py-2">
                <span class="font-mono text-[12px] text-indigo-700 font-semibold min-w-[80px]">{{ v.name }}</span>
                <input
                  v-model="v.default"
                  placeholder="默认值"
                  class="flex-1 px-2 py-1 bg-white border border-indigo-100 rounded text-[12px] focus:outline-none focus:border-indigo-400"
                />
                <button
                  type="button"
                  @click="removeVar(v.name)"
                  class="text-gray-300 hover:text-red-400 transition"
                >
                  <X class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <!-- IMAGE-ONLY: model_hints -->
          <template v-if="form.prompt_type === 'image'">
            <div class="bg-cyan-50/60 border border-cyan-100 rounded-xl p-4 space-y-3">
              <div class="text-[12px] font-bold text-cyan-600 uppercase tracking-wide flex items-center gap-2">
                <Image class="w-3.5 h-3.5" />
                图像提示词 — 模型参数（可选）
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-[11px] text-cyan-700 mb-1">目标模型</label>
                  <select v-model="modelHints.primary" class="w-full px-2 py-1.5 border border-cyan-200 rounded-md text-[12px] bg-white">
                    <option value="midjourney">Midjourney</option>
                    <option value="sdxl">SDXL / Flux</option>
                    <option value="dalle3">DALL-E 3 / Kolors</option>
                    <option value="kolors">即梦 / 可灵</option>
                    <option value="other">其他</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] text-cyan-700 mb-1">宽高比</label>
                  <select v-model="modelHints.aspect_ratio" class="w-full px-2 py-1.5 border border-cyan-200 rounded-md text-[12px] bg-white">
                    <option value="1:1">1:1 方形</option>
                    <option value="16:9">16:9 横屏</option>
                    <option value="9:16">9:16 竖屏</option>
                    <option value="3:2">3:2 经典</option>
                    <option value="21:9">21:9 宽屏</option>
                    <option value="4:3">4:3</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] text-cyan-700 mb-1">风格种子</label>
                  <input v-model="modelHints.style_seed" placeholder="如：cyberpunk, neon" class="w-full px-2 py-1.5 border border-cyan-200 rounded-md text-[12px]" />
                </div>
              </div>
              <div>
                <label class="block text-[11px] text-cyan-700 mb-1">负面提示词</label>
                <input v-model="modelHints.negative_prompt" placeholder="如：blurry, deformed" class="w-full px-2 py-1.5 border border-cyan-200 rounded-md text-[12px]" />
              </div>
            </div>
          </template>

          <!-- Error -->
          <div v-if="errors.length" class="bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
            <div v-for="e in errors" :key="e" class="text-[12px] text-red-600 flex items-center gap-1.5">
              <AlertCircle class="w-3.5 h-3.5" /> {{ e }}
            </div>
          </div>
        </form>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100">
        <button
          @click="$emit('close')"
          class="px-4 py-2 rounded-lg text-[13px] text-gray-600 hover:bg-gray-100 transition"
        >
          取消
        </button>
        <button
          @click="handleSave"
          :disabled="!canSave"
          class="px-5 py-2 rounded-lg text-[13px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {{ isNew ? '创建提示词' : '保存修改' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, reactive } from 'vue'
import {
  X, FileText, Image, Code2, Wand2, AlertCircle
} from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { validatePrompt, extractVariables } from '@/data/factory.js'

const props = defineProps({
  prompt: { type: Object, default: null } // null = create new
})
const emit = defineEmits(['close', 'save'])

const store = usePromptStore()

const isNew = computed(() => !props.prompt)

// Form state (reactive copy we mutate)
const form = reactive({
  id: props.prompt?.id || null,
  title: props.prompt?.title || '',
  prompt_type: props.prompt?.prompt_type || 'text',
  content: props.prompt?.content || '',
  category_id: props.prompt?.category_id || 'cat-other',
  tags: [...(props.prompt?.tags || [])],
  variables: [...(props.prompt?.variables || [])]
})

const modelHints = reactive({
  primary: props.prompt?.model_hints?.primary || 'midjourney',
  aspect_ratio: props.prompt?.model_hints?.aspect_ratio || '16:9',
  style_seed: props.prompt?.model_hints?.style_seed || '',
  negative_prompt: props.prompt?.model_hints?.negative_prompt || ''
})

const tagsInput = ref(form.tags.join(', '))
const autoVars = ref([...form.variables])

const contentPlaceholder = computed(() => {
  if (form.prompt_type === 'image') {
    return 'a photorealistic cat astronaut floating in nebula, cinematic lighting, 8k...'
  }
  if (form.prompt_type === 'code') {
    return '# 你是一个代码助手...\n请帮我重构 {{target_file}} 的 {{module}} 模块...'
  }
  return '你是一位资深的 {{role}}，请帮我 {{task}}...\n\n上下文：{{context}}'
})

function topCategories() {
  return store.topCategories
}
function getChildren(pid) {
  return store.getChildrenCategories(pid)
}

function typeBtn(active) {
  return [
    'flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium transition',
    active
      ? 'bg-white text-indigo-600 shadow-sm'
      : 'text-gray-500 hover:text-gray-700'
  ]
}

// Variable auto-detect
function autoExtractVars() {
  const found = extractVariables(form.content)
  // 合并：保留已有变量的 default 值
  const existing = new Map(autoVars.value.map(v => [v.name, v.default]))
  autoVars.value = found.map(v => ({ name: v.name, default: existing.get(v.name) || '' }))
}

function removeVar(name) {
  autoVars.value = autoVars.value.filter(v => v.name !== name)
}

function syncTags() {
  form.tags = tagsInput.value
    .split(/[,，]/)
    .map(t => t.trim())
    .filter(t => t.length)
}

const errors = computed(() => {
  const fake = { ...form, variables: autoVars.value }
  return validatePrompt(fake).errors
})
const canSave = computed(() => form.title.trim() && form.content.trim() && !errors.value.length)

function handleSave() {
  if (!canSave.value) return

  const data = {
    id: form.id || undefined,
    title: form.title.trim(),
    prompt_type: form.prompt_type,
    content: form.content.trim(),
    category_id: form.category_id,
    tags: form.tags,
    variables: autoVars.value,
    is_favorite: props.prompt?.is_favorite || false,
    use_count: props.prompt?.use_count || 0,
    model_hints: form.prompt_type === 'image' && (modelHints.primary || modelHints.style_seed)
      ? { ...modelHints, params: props.prompt?.model_hints?.params || null }
      : null,
    platform_versions: props.prompt?.platform_versions || null,
    variants: props.prompt?.variants || []
  }

  emit('save', data)
}
</script>
