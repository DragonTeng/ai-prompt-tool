<template>
  <LoginScreen v-if="!store.user" @authenticated="onAuthenticated" />
  <div v-else class="h-screen flex bg-[#f6f8fb] text-[#1a2233] overflow-hidden">
    <!-- ==================== LEFT SIDEBAR ==================== -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-40 w-[260px] bg-white border-r border-gray-200 flex flex-col shadow-xl transition-transform duration-200',
        mobileSidebar ? 'translate-x-0' : '-translate-x-full',
        'lg:static lg:z-auto lg:w-[240px] lg:shadow-none lg:translate-x-0 lg:flex-shrink-0'
      ]"
    >
      <!-- Logo + Header -->
      <div class="px-5 py-5 border-b border-gray-100">
        <div class="flex items-center gap-2">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm">
            P
          </div>
          <div>
            <div class="font-bold text-[15px]">Promptool</div>
            <div class="text-[11px] text-gray-400">AI 提示词工作台</div>
          </div>
          <button
            @click="mobileSidebar = false"
            class="lg:hidden p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition ml-auto"
            title="关闭菜单"
          >
            <X class="w-4 h-4" />
          </button>
          <button
            @click="toggleDark"
            class="hidden lg:flex ml-auto p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
            :title="darkMode ? '切换浅色模式' : '切换深色模式'"
          >
            <Sun v-if="darkMode" class="w-4 h-4" />
            <Moon v-else class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Global Search (Ctrl+K) -->
      <div class="px-4 pt-3">
        <div class="relative">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            v-model="store.searchQuery"
            @input="store.setSearch($event.target.value)"
            placeholder="搜索提示词...  Ctrl+K"
            class="w-full pl-9 pr-8 py-2 bg-gray-50 border border-gray-200 rounded-lg text-[13px] focus:outline-none focus:border-indigo-400 focus:bg-white transition"
          />
          <span class="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-gray-400 bg-white px-1 border border-gray-200 rounded">⌘K</span>
        </div>
      </div>

      <!-- Navigation -->
      <div class="flex-1 overflow-y-auto py-3 px-3">
        <!-- 快捷入口 -->
        <div class="space-y-1 mb-4">
          <button
            @click="store.resetFilters()"
            :class="navBtnClass(!store.activeCategoryId && !store.activeTag && !store.searchQuery)"
          >
            <Inbox class="w-4 h-4" />
            <span>全部提示词</span>
            <span class="ml-auto text-[11px] text-gray-400">{{ store.prompts.length }}</span>
          </button>
          <button
            @click="store.setCategoryFilter('__favorites__')"
            :class="navBtnClass(false)"
            v-if="store.favoritePrompts.length"
          >
            <Star class="w-4 h-4 text-amber-500" />
            <span>收藏夹</span>
            <span class="ml-auto text-[11px] text-gray-400">{{ store.favoritePrompts.length }}</span>
          </button>
        </div>

        <!-- 工具（紧凑双列） -->
        <div class="mt-4">
          <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">工具</div>
          <div class="grid grid-cols-2 gap-1.5 px-1">
            <button
              @click="styleLibOpen = true"
              class="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[12px] text-gray-600 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/60 dark:hover:bg-gray-800 dark:text-gray-300 transition"
            >
              <Layers class="w-3.5 h-3.5 text-cyan-500 flex-shrink-0" />
              <span class="truncate">风格库</span>
            </button>
            <button
              @click="generatorOpen = true"
              class="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-[12px] text-gray-600 bg-gray-50 hover:bg-gray-100 dark:bg-gray-800/60 dark:hover:bg-gray-800 dark:text-gray-300 transition"
            >
              <Sparkles class="w-3.5 h-3.5 text-indigo-500 flex-shrink-0" />
              <span class="truncate">AI 生成</span>
            </button>
          </div>
        </div>

        <!-- 分类树（子分类折叠） -->
        <div class="mt-4 text-[11px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">分类</div>
        <div class="space-y-0.5">
          <div v-for="cat in store.topCategories" :key="cat.id">
            <div class="flex items-center">
              <button
                @click="store.setCategoryFilter(cat.id)"
                :class="[...navBtnClass(store.activeCategoryId === cat.id), 'flex-1 min-w-0']"
              >
                <component :is="iconFor(cat.icon)" class="w-4 h-4 flex-shrink-0" />
                <span class="truncate">{{ cat.name }}</span>
                <span class="ml-auto text-[11px] text-gray-400">{{ countInCategory(cat.id) }}</span>
              </button>
              <button
                v-if="store.getChildrenCategories(cat.id).length"
                @click="toggleCatExpand(cat.id)"
                class="p-1 mr-0.5 rounded text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                :title="isCatExpanded(cat.id) ? '收起子分类' : '展开子分类'"
              >
                <ChevronRight
                  :class="['w-3.5 h-3.5 transition-transform', isCatExpanded(cat.id) ? 'rotate-90' : '']"
                />
              </button>
            </div>
            <!-- 子分类（仅展开时渲染） -->
            <div
              v-if="store.getChildrenCategories(cat.id).length && isCatExpanded(cat.id)"
              class="pl-4 ml-3 mt-0.5 space-y-0.5 border-l border-gray-100 dark:border-gray-800"
            >
              <button
                v-for="sub in store.getChildrenCategories(cat.id)"
                :key="sub.id"
                @click="store.setCategoryFilter(sub.id)"
                :class="navBtnClass(store.activeCategoryId === sub.id)"
              >
                <component :is="iconFor(sub.icon)" class="w-3.5 h-3.5 flex-shrink-0" />
                <span class="truncate text-[12px]">{{ sub.name }}</span>
                <span class="ml-auto text-[11px] text-gray-400">{{ countInCategory(sub.id) }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 标签云（默认收起为 8 个） -->
        <div v-if="store.allTags.length" class="mt-4">
          <div class="flex items-center justify-between px-3 mb-2">
            <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider">热门标签</div>
            <button
              v-if="store.allTags.length > 8"
              @click="tagsExpanded = !tagsExpanded"
              class="text-[10.5px] text-gray-400 hover:text-indigo-500 transition"
            >
              {{ tagsExpanded ? '收起' : `更多 ${store.allTags.length}` }}
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5 px-3">
            <button
              v-for="t in (tagsExpanded ? store.allTags : store.allTags.slice(0, 8))"
              :key="t.tag"
              @click="store.setTagFilter(t.tag)"
              :class="[
                'px-2 py-0.5 rounded-full text-[11px] transition',
                store.activeTag === t.tag
                  ? 'bg-indigo-500 text-white'
                  : 'bg-gray-100 text-gray-500 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
              ]"
            >
              {{ t.tag }}
            </button>
          </div>
        </div>
      </div>

      <!-- Footer actions -->
      <div class="border-t border-gray-100 p-3 space-y-1.5">
        <!-- Current account -->
        <div class="flex items-center gap-2 px-1 pb-2 mb-1 border-b border-gray-100 dark:border-gray-800">
          <div class="w-7 h-7 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-[11px] font-bold flex-shrink-0">
            {{ avatarLetter }}
          </div>
          <div class="min-w-0 flex-1">
            <div class="text-[12px] font-medium text-gray-700 dark:text-gray-200 truncate">{{ store.user.displayName || store.user.username }}</div>
            <div class="text-[10px] text-gray-400 truncate">@{{ store.user.username }}</div>
          </div>
          <button
            @click="handleLogout"
            class="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition"
            title="退出登录"
          >
            <LogOut class="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          @click="openEditor()"
          class="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm"
        >
          <Plus class="w-4 h-4" />
          <span>新建提示词</span>
        </button>
        <div class="flex gap-1.5">
          <button
            @click="handleImport()"
            class="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] text-gray-600 hover:bg-gray-100 transition"
            title="从 JSON 导入"
          >
            <Upload class="w-3.5 h-3.5" />
            <span>导入</span>
          </button>
          <button
            @click="handleExport()"
            class="flex-1 flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] text-gray-600 hover:bg-gray-100 transition"
            title="导出为 JSON"
          >
            <Download class="w-3.5 h-3.5" />
            <span>导出</span>
          </button>
          <button
            @click="handleReset()"
            class="flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] text-gray-400 hover:bg-red-50 hover:text-red-500 transition"
            title="重置为种子数据"
          >
            <RotateCcw class="w-3.5 h-3.5" />
          </button>
        </div>
        <button
          @click="handleExport"
          class="w-full flex items-center justify-center gap-1 text-[10.5px] text-gray-400 hover:text-indigo-500 px-2 pt-1 transition"
          title="导出 JSON 备份（数据仅存于本机浏览器）"
        >
          <Download class="w-3 h-3" /> 数据仅存本机，建议定期导出备份
        </button>
        <div class="text-[10px] text-gray-400 px-2 pt-1 text-center">
          存储占用 {{ storageSizeKB }} KB · v1.0
        </div>
      </div>
    </aside>

    <!-- 移动端左侧抽屉遮罩 -->
    <div
      v-if="mobileSidebar"
      class="fixed inset-0 bg-black/40 z-30 lg:hidden"
      @click="mobileSidebar = false"
    />

    <!-- ==================== CENTER LIST ==================== -->
    <main class="flex-1 flex flex-col min-w-0">
      <!-- List header -->
      <div class="px-4 py-3 lg:px-6 lg:py-4 border-b border-gray-200 bg-white flex items-center gap-2 justify-between">
        <div class="flex items-center gap-2 min-w-0">
          <button
            @click="mobileSidebar = true"
            class="lg:hidden p-1.5 -ml-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500"
            title="打开菜单"
          >
            <Menu class="w-5 h-5" />
          </button>
          <div class="min-w-0">
            <h2 class="font-bold text-[17px] text-gray-800 truncate">{{ currentSectionTitle }}</h2>
            <p class="text-[12px] text-gray-400 mt-0.5 truncate">
              共 {{ store.filteredPrompts.length }} 条
              <template v-if="store.searchQuery"> · 搜索: "{{ store.searchQuery }}"</template>
              <template v-if="store.activeTag"> · 标签: #{{ store.activeTag }}</template>
            </p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <!-- Type filter -->
          <div class="flex bg-gray-100 rounded-lg p-0.5">
            <button
              @click="activeType = null"
              :class="typeFilterClass(activeType === null)"
            >
              全部
            </button>
            <button
              :class="typeFilterClass(activeType === 'text')"
              @click="activeType = activeType === 'text' ? null : 'text'"
            >
              文本
            </button>
            <button
              :class="typeFilterClass(activeType === 'image')"
              @click="activeType = activeType === 'image' ? null : 'image'"
            >
              <span class="inline-flex items-center gap-1">图像</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Cards grid -->
      <div class="flex-1 overflow-y-auto p-4 lg:p-6">
        <!-- Empty state -->
        <div
          v-if="store.filteredPrompts.length === 0"
          class="h-full flex flex-col items-center justify-center text-center"
        >
          <div class="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-100 to-cyan-100 flex items-center justify-center mb-4">
            <FileQuestion class="w-10 h-10 text-indigo-400" />
          </div>
          <h3 class="font-bold text-[16px] text-gray-700 mb-1">这里空空如也</h3>
          <p class="text-[13px] text-gray-400 mb-5 max-w-xs">
            {{ emptyStateHint }}
          </p>
          <button
            @click="openEditor()"
            class="px-5 py-2 bg-indigo-500 text-white rounded-lg text-[13px] font-medium hover:bg-indigo-600 transition"
          >
            创建第一条提示词
          </button>
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div
            v-for="p in filteredByType"
            :key="p.id"
            @click="store.selectPrompt(p.id)"
            :class="[
              'group bg-white rounded-xl border cursor-pointer transition-all p-4',
              store.selectedPromptId === p.id
                ? 'border-indigo-400 shadow-md ring-2 ring-indigo-100'
                : 'border-gray-200 hover:border-indigo-200 hover:shadow-md'
            ]"
          >
            <div class="flex items-start gap-2 mb-2">
              <span
                :class="[
                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide flex-shrink-0',
                  p.prompt_type === 'image'
                    ? 'bg-cyan-50 text-cyan-600'
                    : p.prompt_type === 'code'
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-indigo-50 text-indigo-600'
                ]"
              >
                <Image v-if="p.prompt_type === 'image'" class="w-2.5 h-2.5" />
                <Code2 v-else-if="p.prompt_type === 'code'" class="w-2.5 h-2.5" />
                <FileText v-else class="w-2.5 h-2.5" />
                {{ p.prompt_type }}
              </span>
              <h3 class="font-semibold text-[14px] text-gray-800 leading-snug flex-1 truncate">
                {{ p.title }}
              </h3>
              <button
                @click.stop="store.toggleFavorite(p.id)"
                class="opacity-0 group-hover:opacity-100 transition p-1"
              >
                <Star
                  :class="['w-4 h-4', p.is_favorite ? 'text-amber-400 fill-amber-400 opacity-100' : 'text-gray-300']"
                />
              </button>
            </div>
            <p class="text-[12.5px] text-gray-500 leading-relaxed line-clamp-3 mb-3 min-h-[3.5em]">
              {{ p.content.slice(0, 140) }}{{ p.content.length > 140 ? '…' : '' }}
            </p>
            <div class="flex flex-wrap gap-1 mb-2">
              <span
                v-for="t in p.tags.slice(0, 4)"
                :key="t"
                class="px-1.5 py-0.5 rounded bg-gray-50 text-[10.5px] text-gray-500 border border-gray-100"
              >
                #{{ t }}
              </span>
              <span v-if="p.tags.length > 4" class="text-[10px] text-gray-400">+{{ p.tags.length - 4 }}</span>
            </div>
            <div class="flex items-center justify-between text-[11px] text-gray-400 pt-2 border-t border-gray-50">
              <span class="inline-flex items-center gap-1">
                <History class="w-3 h-3" />
                {{ relativeTime(p.updated_at) }}
              </span>
              <span class="inline-flex items-center gap-1">
                <Copy class="w-3 h-3" />
                {{ p.use_count }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- ==================== RIGHT DETAIL PANEL ==================== -->
    <aside
      :class="[
        'bg-white border-l border-gray-200 flex flex-col transition-transform duration-200',
        'fixed inset-y-0 right-0 z-40 w-full max-w-[440px] shadow-xl',
        'lg:static lg:z-auto lg:w-[420px] lg:max-w-none lg:shadow-none lg:flex-shrink-0 lg:translate-x-0',
        store.selectedPrompt ? 'translate-x-0' : 'translate-x-full'
      ]"
    >
      <div v-if="store.selectedPrompt" class="flex-1 flex flex-col">
        <!-- Detail header -->
        <div class="p-5 border-b border-gray-100">
          <div class="flex items-start gap-3">
            <button
              @click="store.selectPrompt(null)"
              class="lg:hidden p-1.5 -ml-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400"
              title="返回列表"
            >
              <X class="w-5 h-5" />
            </button>
            <div class="flex-1 min-w-0">
              <h2 class="font-bold text-[17px] text-gray-800 leading-snug">
                {{ store.selectedPrompt.title }}
              </h2>
              <div class="flex items-center gap-2 mt-2">
                <span
                  :class="[
                    'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase',
                    store.selectedPrompt.prompt_type === 'image'
                      ? 'bg-cyan-50 text-cyan-600'
                      : 'bg-indigo-50 text-indigo-600'
                  ]"
                >
                  {{ store.selectedPrompt.prompt_type }}
                </span>
                <span class="text-[11px] text-gray-400">v{{ store.selectedPrompt.version || 1 }}</span>
                <button
                  @click="store.toggleFavorite(store.selectedPrompt.id)"
                  class="ml-auto p-1 hover:bg-amber-50 rounded transition"
                >
                  <Star
                    :class="['w-4 h-4', store.selectedPrompt.is_favorite ? 'text-amber-400 fill-amber-400' : 'text-gray-300']"
                  />
                </button>
              </div>
            </div>
          </div>

          <!-- Action buttons -->
          <div class="flex gap-2 mt-4">
            <button
              @click="copyCurrent"
              :disabled="copying"
              class="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-[13px] font-medium bg-gradient-to-r from-indigo-500 to-indigo-600 text-white hover:from-indigo-600 hover:to-indigo-700 transition shadow-sm disabled:opacity-50"
            >
              <Check v-if="copied" class="w-4 h-4" />
              <Copy v-else class="w-4 h-4" />
              {{ copied ? '已复制！' : '一键复制' }}
            </button>
            <button
              @click="openEditor(store.selectedPrompt)"
              class="px-3 py-2 rounded-lg text-[13px] text-gray-600 border border-gray-200 hover:bg-gray-50 transition inline-flex items-center gap-1.5"
            >
              <Pencil class="w-4 h-4" />
              编辑
            </button>
            <button
              @click="rewriteOpen = true"
              class="px-3 py-2 rounded-lg text-[13px] text-indigo-600 border border-indigo-200 bg-indigo-50/60 hover:bg-indigo-100 transition inline-flex items-center gap-1.5 dark:text-indigo-300 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:hover:bg-indigo-500/20"
              title="二次创作：锁定 + 定向改写"
            >
              <Wand2 class="w-4 h-4" />
              二次创作
            </button>
            <button
              @click="duplicateCurrent"
              class="px-3 py-2 rounded-lg text-[13px] text-gray-600 border border-gray-200 hover:bg-gray-50 transition inline-flex items-center gap-1.5"
              title="基于此创建副本"
            >
              <CopyPlus class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Tab strip -->
        <div class="flex items-center gap-1 px-5 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900">
          <button
            v-for="tab in detailTabs"
            :key="tab.key"
            @click="activeDetailTab = tab.key"
            :class="tabClass(activeDetailTab === tab.key)"
          >
            <component :is="tab.icon" class="w-3.5 h-3.5" />
            {{ tab.label }}
          </button>
        </div>

        <!-- Variable input panel -->
        <div
          v-if="activeDetailTab === 'detail' && store.selectedPrompt.variables && store.selectedPrompt.variables.length"
          class="p-4 bg-indigo-50/50 border-b border-indigo-100 dark:bg-indigo-500/10 dark:border-indigo-500/20"
        >
          <div class="text-[11px] font-bold text-indigo-600 uppercase tracking-wider mb-2">变量填充</div>
          <div class="space-y-2">
            <div v-for="v in store.selectedPrompt.variables" :key="v.name" class="flex items-center gap-2">
              <label class="text-[12px] text-gray-600 min-w-[90px] font-mono">{{ v.name }}</label>
              <input
                v-model="varInputs[v.name]"
                :placeholder="v.default || '留空使用默认值'"
                class="flex-1 px-2.5 py-1.5 bg-white border border-indigo-100 rounded-md text-[12px] focus:outline-none focus:border-indigo-400"
                @keydown.enter="copyCurrent"
              />
            </div>
          </div>
        </div>

        <!-- Content -->
        <div v-if="activeDetailTab === 'detail'" class="flex-1 overflow-y-auto p-5">
          <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">提示词正文</div>
          <div class="code-block">{{ renderedContent }}</div>

          <!-- Image prompt extra info -->
          <template v-if="store.selectedPrompt.prompt_type === 'image' && store.selectedPrompt.model_hints">
            <div class="mt-6">
              <div class="text-[11px] font-bold text-cyan-600 uppercase tracking-wider mb-2">模型参数</div>
              <div class="bg-cyan-50 border border-cyan-100 rounded-lg p-3 text-[12px] space-y-1.5">
                <div class="flex justify-between"><span class="text-gray-500">目标模型</span><span class="font-medium">{{ store.selectedPrompt.model_hints.primary }}</span></div>
                <div class="flex justify-between"><span class="text-gray-500">宽高比</span><span class="font-medium">{{ store.selectedPrompt.model_hints.aspect_ratio }}</span></div>
                <div class="flex justify-between"><span class="text-gray-500">风格种子</span><span class="font-medium">{{ store.selectedPrompt.model_hints.style_seed }}</span></div>
                <div v-if="store.selectedPrompt.model_hints.negative_prompt" class="pt-2 border-t border-cyan-100">
                  <div class="text-gray-500 text-[11px] mb-1">负面提示词</div>
                  <div class="text-cyan-700 font-mono text-[11px]">{{ store.selectedPrompt.model_hints.negative_prompt }}</div>
                </div>
              </div>
            </div>
            <!-- Platform versions -->
            <div v-if="store.selectedPrompt.platform_versions" class="mt-5">
              <div class="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">各平台语法版本</div>
              <div class="space-y-2">
                <div
                  v-for="(ver, platform) in store.selectedPrompt.platform_versions"
                  :key="platform"
                  class="border border-gray-100 rounded-lg p-2.5 hover:border-indigo-200 transition"
                >
                  <div class="flex items-center justify-between mb-1">
                    <span class="text-[11px] font-bold uppercase text-gray-500">{{ platform }}</span>
                    <button
                      @click="store.copyToClipboard(ver, store.selectedPrompt.id)"
                      class="text-[11px] text-indigo-500 hover:text-indigo-700"
                    >复制</button>
                  </div>
                  <div class="text-[11px] text-gray-600 font-mono break-all">{{ (typeof ver === 'string') ? ver : JSON.stringify(ver) }}</div>
                </div>
              </div>
            </div>
          </template>

          <!-- Tags -->
          <div class="mt-6">
            <div class="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">标签</div>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="t in store.selectedPrompt.tags"
                :key="t"
                class="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-[11px] border border-gray-200"
              >#{{ t }}</span>
            </div>
          </div>
        </div>

        <!-- Secondary panels -->
        <VersionPanel
          v-if="activeDetailTab === 'versions'"
          :prompt="store.selectedPrompt"
        />
        <VariantPanel
          v-else-if="activeDetailTab === 'variants'"
          :prompt="store.selectedPrompt"
        />
        <ConverterPanel
          v-else-if="activeDetailTab === 'convert'"
          :prompt="store.selectedPrompt"
        />

        <!-- Footer meta -->
        <div class="px-5 py-3 border-t border-gray-100 text-[11px] text-gray-400 flex items-center justify-between">
          <span>创建于 {{ relativeTime(store.selectedPrompt.created_at) }}</span>
          <button
            @click="deleteCurrent"
            class="text-red-400 hover:text-red-600 transition inline-flex items-center gap-1"
          >
            <Trash2 class="w-3.5 h-3.5" />
            删除
          </button>
        </div>
      </div>

      <!-- No selection -->
      <div v-else class="flex-1 flex flex-col items-center justify-center text-center p-8">
        <div class="w-16 h-16 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center mb-4">
          <MousePointerClick class="w-8 h-8 text-gray-400" />
        </div>
        <p class="text-[13px] text-gray-400">
          从左侧列表选择一条提示词查看详情
        </p>
      </div>
    </aside>

    <!-- ==================== EDITOR MODAL ==================== -->
    <PromptEditor
      v-if="editorOpen"
      :prompt="editingPrompt"
      @close="closeEditor"
      @save="saveEditor"
    />

    <!-- ==================== REWRITE MODAL ==================== -->
    <RewriteModal
      v-if="rewriteOpen && store.selectedPrompt"
      :prompt="store.selectedPrompt"
      @close="rewriteOpen = false"
    />

    <!-- ==================== STYLE LIBRARY ==================== -->
    <StyleLibraryModal
      v-if="styleLibOpen"
      @close="styleLibOpen = false"
    />

    <!-- ==================== PROMPT GENERATOR ==================== -->
    <PromptGeneratorModal
      v-if="generatorOpen"
      @close="generatorOpen = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import {
  Search, Plus, Upload, Download, RotateCcw, Star, Inbox,
  FileText, Image, Code2, History, Copy, Check, CopyPlus,
  Pencil, Trash2, MousePointerClick, Folder, MoreHorizontal,
  PenLine, BarChart3, Megaphone, Palette, Brush, Camera,
  GraduationCap, Sparkles, Code, FileQuestion, Wand2, Shuffle,
  Repeat, Sun, Moon, Layers, LogOut, Menu, X, ChevronRight
} from 'lucide-vue-next'
import { usePromptStore } from '@/stores/promptStore.js'
import { Storage } from '@/utils/storage.js'
import PromptEditor from './components/PromptEditor.vue'
import LoginScreen from './components/LoginScreen.vue'
import VersionPanel from './components/VersionPanel.vue'
import VariantPanel from './components/VariantPanel.vue'
import ConverterPanel from './components/ConverterPanel.vue'
import RewriteModal from './components/RewriteModal.vue'
import StyleLibraryModal from './components/StyleLibraryModal.vue'
import PromptGeneratorModal from './components/PromptGeneratorModal.vue'

const store = usePromptStore()
// 同步恢复登录态（localStorage 读取均为同步），避免首屏闪烁登录页
store.init()

// ====== UI state ======
const activeType = ref(null)
const mobileSidebar = ref(false)   // 移动端左侧抽屉
const expandedCats = ref([])       // 已展开子分类的父级 id
const tagsExpanded = ref(false)    // 标签云是否展开全部
const editorOpen = ref(false)
const editingPrompt = ref(null)
const varInputs = ref({})
const copied = ref(false)
const copying = ref(false)
const storageSizeKB = ref(0)
const activeDetailTab = ref('detail')
const rewriteOpen = ref(false)
const styleLibOpen = ref(false)
const generatorOpen = ref(false)
const darkMode = ref(false)

const detailTabs = [
  { key: 'detail', label: '详情', icon: FileText },
  { key: 'versions', label: '版本', icon: History },
  { key: 'variants', label: '变体', icon: Shuffle },
  { key: 'convert', label: '转换', icon: Repeat }
]

function tabClass(active) {
  return [
    'inline-flex items-center gap-1 px-2.5 py-2 text-[12px] font-medium border-b-2 -mb-px transition',
    active
      ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
      : 'border-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'
  ]
}

function toggleDark() {
  darkMode.value = !darkMode.value
  applyDark()
}
function applyDark() {
  document.documentElement.classList.toggle('dark', darkMode.value)
  localStorage.setItem('promptool.theme', darkMode.value ? 'dark' : 'light')
}

const avatarLetter = computed(() => {
  const name = store.user?.displayName || store.user?.username || '?'
  return name.charAt(0).toUpperCase()
})

function onAuthenticated() {
  storageSizeKB.value = Math.round(Storage.estimateSize() / 1024)
}

function handleLogout() {
  if (!store.user) return
  if (!confirm('退出当前账号？数据已保存在本机，重新登录后可继续使用。')) return
  store.logout()
}

// ====== Icon mapping ======
const ICON_MAP = {
  PenLine, Code2, BarChart3, Megaphone, Palette, Brush, Image,
  Camera, GraduationCap, Sparkles, Folder, MoreHorizontal
}
function iconFor(name) {
  return ICON_MAP[name] || Folder
}

// ====== Helpers ======
function navBtnClass(active) {
  return [
    'flex items-center gap-2 px-3 py-2 rounded-lg text-[13px] transition group',
    active
      ? 'bg-indigo-50 text-indigo-700 font-medium'
      : 'text-gray-600 hover:bg-gray-50'
  ]
}

function typeFilterClass(active) {
  return [
    'px-3 py-1 rounded-md text-[12px] font-medium transition',
    active
      ? 'bg-white text-indigo-600 shadow-sm'
      : 'text-gray-500 hover:text-gray-700'
  ]
}

function countInCategory(catId) {
  const direct = store.prompts.filter(p => p.category_id === catId).length
  const subIds = store.categories.filter(c => c.parent_id === catId).map(c => c.id)
  const sub = store.prompts.filter(p => subIds.includes(p.category_id)).length
  return direct + sub
}

// ====== 侧栏分类折叠 ======
function isCatExpanded(id) {
  return expandedCats.value.includes(id)
}
function toggleCatExpand(id) {
  expandedCats.value = isCatExpanded(id)
    ? expandedCats.value.filter(x => x !== id)
    : [...expandedCats.value, id]
}
// 选中子分类时自动展开父级，避免"筛选已生效但看不见选中项"
watch(() => store.activeCategoryId, (id) => {
  if (!id) return
  const cat = store.categories.find(c => c.id === id)
  if (cat && cat.parent_id && !isCatExpanded(cat.parent_id)) {
    expandedCats.value = [...expandedCats.value, cat.parent_id]
  }
})

function relativeTime(iso) {
  const t = new Date(iso).getTime()
  const now = Date.now()
  const diff = (now - t) / 1000
  if (diff < 60) return '刚刚'
  if (diff < 3600) return Math.floor(diff / 60) + ' 分钟前'
  if (diff < 86400) return Math.floor(diff / 3600) + ' 小时前'
  if (diff < 86400 * 30) return Math.floor(diff / 86400) + ' 天前'
  return new Date(iso).toLocaleDateString()
}

// ====== Getters used in template ======
const filteredByType = computed(() => {
  if (!activeType.value) return store.filteredPrompts
  return store.filteredPrompts.filter(p => p.prompt_type === activeType.value)
})

const currentSectionTitle = computed(() => {
  if (store.activeTag) return `#${store.activeTag}`
  const cat = store.categories.find(c => c.id === store.activeCategoryId)
  if (cat) return cat.name
  return '全部提示词'
})

const emptyStateHint = computed(() => {
  if (store.searchQuery) return `没有找到包含「${store.searchQuery}」的提示词`
  if (store.activeTag) return `没有带 #${store.activeTag} 标签的提示词`
  return '当前分类下还没有提示词'
})

// ====== Detail panel ======
const renderedContent = computed(() => {
  if (!store.selectedPrompt) return ''
  return store.renderPromptContent(store.selectedPrompt.id, varInputs.value)
})

watch(() => store.selectedPrompt?.id, () => {
  activeDetailTab.value = 'detail'
  rewriteOpen.value = false
  mobileSidebar.value = false // 选中后收起移动端抽屉
  if (store.selectedPrompt?.variables) {
    varInputs.value = {}
    for (const v of store.selectedPrompt.variables) {
      varInputs.value[v.name] = v.default || ''
    }
  }
})

// 桌面端首次加载 / 登录后自动选中第一条；移动端保持列表优先，不自动滑出详情
function maybeAutoSelectFirst() {
  if (window.innerWidth < 1024) return
  if (store.selectedPromptId) return
  const list = store.filteredPrompts
  if (list.length) store.selectPrompt(list[0].id)
}
watch(() => store.user?.id, () => nextTick(maybeAutoSelectFirst))

async function copyCurrent() {
  if (!store.selectedPrompt) return
  copying.value = true
  const text = renderedContent.value
  const ok = await store.copyToClipboard(text, store.selectedPrompt.id)
  copying.value = false
  if (ok) {
    copied.value = true
    setTimeout(() => copied.value = false, 1500)
  }
}

function duplicateCurrent() {
  if (!store.selectedPrompt) return
  const copy = store.duplicatePrompt(store.selectedPrompt.id)
  if (copy) {
    store.selectPrompt(copy.id)
    editingPrompt.value = copy
    editorOpen.value = true
  }
}

function deleteCurrent() {
  if (!store.selectedPrompt) return
  if (!confirm(`确定删除「${store.selectedPrompt.title}」吗？此操作不可恢复。`)) return
  store.deletePrompt(store.selectedPrompt.id)
}

// ====== Editor ======
function openEditor(prompt = null) {
  editingPrompt.value = prompt ? JSON.parse(JSON.stringify(prompt)) : null
  editorOpen.value = true
}

function closeEditor() {
  editorOpen.value = false
  editingPrompt.value = null
}

function saveEditor(data) {
  if (data.id) {
    store.updatePrompt(data.id, data)
  } else {
    const p = store.addPrompt(data)
    store.selectPrompt(p.id)
  }
  closeEditor()
}

// ====== Import / Export ======
function handleImport() {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = 'application/json'
  input.onchange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const result = store.importAll(reader.result, { merge: confirm('合并导入？\n\n确定 = 合并（不覆盖已有）\n取消 = 替换全部') })
        alert(`导入成功！\n\n${result.prompts} 条提示词\n${result.categories} 个分类`)
      } catch (err) {
        alert('导入失败：' + err.message)
      }
    }
    reader.readAsText(file)
  }
  input.click()
}

function handleExport() {
  const blob = new Blob([store.exportAll()], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `promptool-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

function handleReset() {
  if (!confirm('重置将清除所有数据并恢复为种子示例。\n\n确定继续吗？')) return
  store.resetAll()
  alert('已重置为种子示例数据')
}

// ====== Keyboard shortcut ======
function onKeydown(e) {
  // ESC → 关闭最上层模态框 / 移动端抽屉
  if (e.key === 'Escape') {
    if (editorOpen.value) { closeEditor(); return }
    if (rewriteOpen.value) { rewriteOpen.value = false; return }
    if (styleLibOpen.value) { styleLibOpen.value = false; return }
    if (generatorOpen.value) { generatorOpen.value = false; return }
    if (store.selectedPromptId && window.innerWidth < 1024) { store.selectPrompt(null); return }
    if (mobileSidebar.value) { mobileSidebar.value = false; return }
  }
  if (!store.user) return
  // Ctrl/Cmd + K → focus search
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    const el = document.querySelector('input[placeholder*="搜索提示词"]')
    if (el) el.focus()
  }
  // Ctrl/Cmd + N → new prompt
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
    e.preventDefault()
    openEditor()
  }
}

// ====== Lifecycle ======
onMounted(() => {
  darkMode.value = localStorage.getItem('promptool.theme') === 'dark'
  applyDark()
  storageSizeKB.value = Math.round(Storage.estimateSize() / 1024)
  nextTick(maybeAutoSelectFirst)
  window.addEventListener('keydown', onKeydown)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>
