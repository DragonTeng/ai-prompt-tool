/**
 * 预置分类 + 种子提示词数据
 * 设计：prompt_type 字段双类型（text / image）
 *       图像类型带 model_hints 扩展字段
 */

export const defaultCategories = [
  { id: 'cat-writing',     name: '写作',       icon: 'PenLine',   parent_id: null,  sort_order: 1 },
  { id: 'cat-coding',      name: '编程',       icon: 'Code2',     parent_id: null,  sort_order: 2 },
  { id: 'cat-analysis',    name: '分析',       icon: 'BarChart3', parent_id: null,  sort_order: 3 },
  { id: 'cat-marketing',   name: '营销',       icon: 'Megaphone', parent_id: null,  sort_order: 4 },
  { id: 'cat-design',      name: '设计',       icon: 'Palette',   parent_id: null,  sort_order: 5 },
  { id: 'cat-design-art',  name: '插画/概念',   icon: 'Brush',     parent_id: 'cat-design', sort_order: 1 },
  { id: 'cat-design-cover',name: '封面/海报',   icon: 'Image',     parent_id: 'cat-design', sort_order: 2 },
  { id: 'cat-design-photo',name: '摄影风格',   icon: 'Camera',    parent_id: 'cat-design', sort_order: 3 },
  { id: 'cat-education',   name: '教育',       icon: 'GraduationCap', parent_id: null, sort_order: 6 },
  { id: 'cat-life',        name: '生活',       icon: 'Sparkles',  parent_id: null,  sort_order: 7 },
  { id: 'cat-other',       name: '其他',       icon: 'MoreHorizontal', parent_id: null, sort_order: 99 }
]

/**
 * 生成时间戳递减的伪 ISO 时间，让种子数据看起来有"历史"
 */
function daysAgo(d) {
  const t = new Date()
  t.setDate(t.getDate() - d)
  return t.toISOString()
}

export const seedPrompts = [
  // ============ 写作类 ============
  {
    id: 'seed-001',
    title: '产品方案撰写助手',
    prompt_type: 'text',
    content:
`你是一位资深的产品经理，正在撰写一份专业的产品方案。请按照以下结构输出：

1. 背景与问题陈述（2-3 个要点，用数据支撑）
2. 目标用户画像（2-3 个 persona）
3. 核心方案描述（功能列表 + 交互简述）
4. 竞品分析对比表
5. 实施计划（里程碑 + 风险）
6. 预期收益（量化指标）

方案主题：{{topic}}
目标受众：{{audience}}
关键约束：{{constraints}}`,
    category_id: 'cat-writing',
    tags: ['产品方案', '结构化', '专业写作'],
    variables: [
      { name: 'topic',      default: 'AI 提示词管理工具' },
      { name: 'audience',   default: '公司决策者和技术团队' },
      { name: 'constraints',default: '预算有限、需 1 个月内 MVP 交付' }
    ],
    is_favorite: true,
    use_count: 12,
    created_at: daysAgo(30), updated_at: daysAgo(3)
  },
  {
    id: 'seed-002',
    title: '小红书爆款标题生成器',
    prompt_type: 'text',
    content:
`你是小红书爆款标题专家。根据以下信息，生成 10 条爆款标题：

主题：{{topic}}
风格：{{style}}（如：干货分享 / 避坑指南 / 测评对比 / 种草推荐）
目标读者：{{audience}}

要求：
- 每条 20 字以内，口语化、有情绪
- 适当使用 emoji 和数字增强吸引力
- 包含痛点 + 利益点结构
- 避免"震惊""太绝了"等过度夸张词`,
    category_id: 'cat-writing',
    tags: ['小红书', '标题党', '营销文案'],
    variables: [
      { name: 'topic',    default: '前端工程化工具选型' },
      { name: 'style',    default: '干货分享' },
      { name: 'audience', default: '初级前端开发者' }
    ],
    is_favorite: false, use_count: 8,
    created_at: daysAgo(20), updated_at: daysAgo(5)
  },

  // ============ 编程类 ============
  {
    id: 'seed-003',
    title: '代码审查助手（Python）',
    prompt_type: 'text',
    content:
`你是一名资深 Python 代码审查员。请审查以下代码片段，聚焦：
1. 安全问题（SQL 注入、路径穿越、类型混淆等）
2. 性能隐患（不必要的循环、N+1 查询、内存泄漏）
3. 可读性与 PEP 8 规范
4. 潜在的边界条件 bug
5. 改进建议（给出具体的优化后代码）

审查目标文件：{{file_name}}
重点关注方向：{{focus_area}}

代码：
\`\`\`python
{{code_snippet}}
\`\`\``,
    category_id: 'cat-coding',
    tags: ['代码审查', 'Python', '最佳实践'],
    variables: [
      { name: 'file_name',    default: 'main.py' },
      { name: 'focus_area',   default: '安全与性能' },
      { name: 'code_snippet', default: '(粘贴你的代码)' }
    ],
    is_favorite: true, use_count: 24,
    created_at: daysAgo(45), updated_at: daysAgo(1)
  },
  {
    id: 'seed-004',
    title: 'Vue 组件生成脚手架',
    prompt_type: 'text',
    content:
`帮我生成一个 Vue 3 Composition API 组件，要求：

组件名称：{{component_name}}
Props：{{props}}
功能描述：{{description}}

规范要求：
- 使用 <script setup lang="ts">
- Props 定义有 TypeScript 类型 + 默认值
- 包含 template + style scoped 部分
- 适当添加注释说明关键逻辑
- 遵循 Composition API 习惯（ref / reactive / computed / watch 的合理使用）`,
    category_id: 'cat-coding',
    tags: ['Vue 3', '组件', 'TypeScript', '脚手架'],
    variables: [
      { name: 'component_name', default: 'DataTable' },
      { name: 'props',          default: 'data: Row[], columns: Column[], loading: boolean' },
      { name: 'description',    default: '带分页和排序的数据表格' }
    ],
    is_favorite: false, use_count: 15,
    created_at: daysAgo(15), updated_at: daysAgo(2)
  },

  // ============ 分析类 ============
  {
    id: 'seed-005',
    title: '竞品功能对比分析',
    prompt_type: 'text',
    content:
`请对以下产品进行系统性的竞品分析：

分析对象：{{products}}
对比维度（请覆盖所有）：
1. 核心功能矩阵（表格形式，每行一个功能点，每列一个产品）
2. 定价策略与商业模式
3. 目标用户画像差异
4. 独特卖点（USP）识别
5. 明显短板与可能的改进方向

输出格式：
- 先用一句话总结各产品定位
- 然后给出功能对比表（支持 Markdown）
- 最后给出 3-5 条对你自己产品的启示`,
    category_id: 'cat-analysis',
    tags: ['竞品分析', '产品对比', '市场调研'],
    variables: [
      { name: 'products', default: 'Cursor / Windsurf / Cline / Continue' }
    ],
    is_favorite: true, use_count: 6,
    created_at: daysAgo(12), updated_at: daysAgo(7)
  },

  // ============ 🎨 图像提示词 ============
  {
    id: 'seed-010',
    title: '赛博朋克城市夜景',
    prompt_type: 'image',
    content:
`a sprawling cyberpunk megacity at night, towering skyscrapers with neon signs in Japanese and Chinese characters, rain-soaked streets reflecting pink and cyan lights, flying cars as blurs in the sky, dense crowds in raincoats and futuristic clothing, cinematic wide shot, hyper detailed, 8k, masterpiece`,
    category_id: 'cat-design-art',
    tags: ['赛博朋克', '夜景', '科幻', '概念艺术'],
    variables: [],
    is_favorite: true, use_count: 31,
    created_at: daysAgo(28), updated_at: daysAgo(4),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '16:9',
      style_seed: 'cyberpunk, neon, futuristic',
      negative_prompt: 'blurry, low quality, deformed, extra limbs',
      params: { stylize: 250, version: '6' }
    },
    variants: [
      { seed: 12345, note: '第一张构图好' },
      { seed: 12346, note: '色彩饱和度过高，调低点' }
    ],
    platform_versions: {
      midjourney: 'a sprawling cyberpunk megacity at night, towering skyscrapers with neon signs, rain-soaked streets reflecting pink and cyan lights --ar 16:9 --v 6 --stylize 250',
      sdxl: 'cyberpunk megacity, neon signs, rainy streets, flying cars, cinematic wide shot, masterpiece, 8k, highly detailed, negative: blurry, deformed, (bad anatomy:1.2)',
      dalle3: 'A wide cinematic shot of a sprawling cyberpunk megacity at night, towering skyscrapers adorned with glowing neon signs, rain-soaked streets reflecting pink and cyan lights...'
    }
  },
  {
    id: 'seed-011',
    title: '吉卜力风格东方山水',
    prompt_type: 'image',
    content:
`a lone traveler with a paper lantern walking on a misty stone bridge, towering bamboo valley below, distant mountains layered in blue haze, ghibli-inspired watercolor illustration, soft brush strokes, warm golden-hour light filtering through fog, volumetric god rays, wide shot, shallow depth of field, 8k, masterpiece`,
    category_id: 'cat-design-art',
    tags: ['吉卜力', '东方', '水彩', '治愈'],
    variables: [],
    is_favorite: true, use_count: 18,
    created_at: daysAgo(35), updated_at: daysAgo(10),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '3:2',
      style_seed: 'ghibli, watercolor, peaceful',
      negative_prompt: 'photorealistic, 3d render, harsh shadows',
      params: { stylize: 500, version: '6' }
    },
    variants: [
      { seed: 55001, note: '构图最平衡' },
      { seed: 55002, note: '光影好但人物偏小' }
    ],
    platform_versions: {
      midjourney: 'ghibli style watercolor, traveler with lantern on misty bridge, bamboo valley, layered mountains --ar 3:2 --v 6 --stylize 500',
      sdxl: 'ghibli-inspired watercolor, traveler, lantern, misty stone bridge, bamboo valley, volumetric god rays, soft brush strokes'
    }
  },
  {
    id: 'seed-012',
    title: '科技产品封面（简洁风）',
    prompt_type: 'image',
    content:
`minimalist tech product cover, a sleek black smartphone standing on a pure white studio surface, subtle soft shadow, faint blue light glow around the edges, isometric 3/4 angle shot, studio lighting, ultra sharp, commercial product photography style, clean composition, no text`,
    category_id: 'cat-design-cover',
    tags: ['产品封面', '极简', '商业摄影'],
    variables: [],
    is_favorite: false, use_count: 9,
    created_at: daysAgo(8), updated_at: daysAgo(2),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '1:1',
      style_seed: 'minimalist, product photography, clean',
      negative_prompt: 'cluttered, text, watermark, noisy',
      params: { stylize: 100, version: '6' }
    },
    variants: [],
    platform_versions: {
      midjourney: 'minimalist product photo, sleek black smartphone on white studio, soft shadow, blue edge glow --ar 1:1 --v 6 --stylize 100'
    }
  },
  {
    id: 'seed-013',
    title: '宇航员猫漂浮星云（创意概念）',
    prompt_type: 'image',
    content:
`a cute fluffy orange cat wearing a white astronaut suit with a transparent helmet, floating serenely through a vividly colored nebula of purple and pink cosmic dust, stars scattered in the background, cinematic lighting, whimsical but cinematic tone, highly detailed fur and suit textures, 8k render, trending on artstation`,
    category_id: 'cat-design-art',
    tags: ['创意', '动物', '科幻', '萌'],
    variables: [],
    is_favorite: false, use_count: 14,
    created_at: daysAgo(18), updated_at: daysAgo(6),
    model_hints: {
      primary: 'sdxl',
      aspect_ratio: '16:9',
      style_seed: 'whimsical, cinematic, cute',
      negative_prompt: 'ugly, deformed, extra limbs, scary',
      params: { steps: 30, cfg: 7, sampler: 'DPM++' }
    },
    variants: [
      { seed: 77100, note: '最萌版本' }
    ],
    platform_versions: {
      sdxl: 'orange cat astronaut, floating nebula, purple pink cosmic dust, cinematic lighting, masterpiece, 8k'
    }
  },

  // ============ 其他 ============
  {
    id: 'seed-020',
    title: '会议纪要结构化整理',
    prompt_type: 'text',
    content:
`请将以下会议记录整理为结构化的会议纪要：

原始记录：
{{raw_notes}}

输出要求：
- 会议主题 / 时间 / 参会人（如果原始记录中有）
- 讨论要点（用 3-5 个 bullet 总结核心议题）
- 决议事项（明确谁、做什么、截止时间）
- 待讨论 / 待确认事项（悬而未决的问题）
- 行动项清单（Markdown 复选框格式）`,
    category_id: 'cat-life',
    tags: ['会议', '整理', '结构化'],
    variables: [
      { name: 'raw_notes', default: '(粘贴你的录音转写稿或手写笔记)' }
    ],
    is_favorite: false, use_count: 5,
    created_at: daysAgo(5), updated_at: daysAgo(1)
  },
  {
    id: 'seed-021',
    title: '学习计划定制（按目标倒推）',
    prompt_type: 'text',
    content:
`帮我制定一份可执行的学习计划。

我的学习目标：{{goal}}
当前水平：{{current_level}}
可用时间：{{time_per_week}}（如：每周 10 小时 / 每天 30 分钟）
期望达成时间：{{deadline}}

要求：
- 按周拆解，每周有明确的里程碑和交付物
- 包含具体的学习资源推荐（书籍/课程/项目）
- 安排 10-15% 的时间做复习和实践
- 标注难度变化曲线（哪几周最有挑战）
- 给出 2-3 个备选路径（如果中途时间不够怎么压缩）`,
    category_id: 'cat-education',
    tags: ['学习计划', '自我提升', '时间管理'],
    variables: [
      { name: 'goal',          default: '3 个月内从零掌握 React 并做出一个上线项目' },
      { name: 'current_level', default: '会 HTML/CSS/JS 基础，无框架经验' },
      { name: 'time_per_week', default: '每周 10 小时' },
      { name: 'deadline',      default: '12 周' }
    ],
    is_favorite: true, use_count: 3,
    created_at: daysAgo(2), updated_at: daysAgo(2)
  }
]

/**
 * 演示账号 design 的专属种子：以图像提示词为主，
 * 刻意展示变体对比（含优胜变体）、多平台语法版本、模型参数等能力
 */
export const designSeedPrompts = [
  {
    id: 'dseed-01',
    title: '赛博朋克城市夜景',
    prompt_type: 'image',
    content:
`a sprawling cyberpunk megacity at night, towering skyscrapers with neon signs in Japanese and Chinese characters, rain-soaked streets reflecting pink and cyan lights, flying cars as blurs in the sky, dense crowds in raincoats, cinematic wide shot, hyper detailed, 8k, masterpiece`,
    category_id: 'cat-design-art',
    tags: ['赛博朋克', '夜景', '科幻', '概念艺术'],
    variables: [],
    is_favorite: true, use_count: 31,
    created_at: daysAgo(28), updated_at: daysAgo(4),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '16:9',
      style_seed: 'cyberpunk, neon, futuristic',
      negative_prompt: 'blurry, low quality, deformed, extra limbs',
      params: { stylize: 250, version: '6' }
    },
    variants: [
      { seed: 12345, note: '构图最稳' },
      { seed: 12346, note: '色彩饱和度过高，调低点' },
      { seed: 12347, note: '最终采用', is_winner: true, result_note: '霓虹反射层次最丰富，街道纵深感好' }
    ],
    platform_versions: {
      midjourney: 'a sprawling cyberpunk megacity at night, towering skyscrapers with neon signs, rain-soaked streets reflecting pink and cyan lights --ar 16:9 --v 6 --stylize 250',
      sdxl: 'cyberpunk megacity, neon signs, rainy streets, flying cars, cinematic wide shot, masterpiece, 8k, highly detailed, negative: blurry, deformed, (bad anatomy:1.2)',
      dalle3: 'A wide cinematic shot of a sprawling cyberpunk megacity at night, towering skyscrapers with glowing neon signs, rain-soaked streets reflecting pink and cyan lights.',
      kolors: '赛博朋克超级城市，夜景，霓虹灯牌，雨后街道反射粉青色灯光，飞行汽车，电影感广角，8k 杰作，负面提示词：模糊，低质量，畸形'
    }
  },
  {
    id: 'dseed-02',
    title: '电影感人物肖像',
    prompt_type: 'image',
    content:
`a cinematic portrait of a young woman with short silver hair, soft rim lighting from a window, shallow depth of field, bokeh background in warm amber tones, subtle film grain, 35mm lens, kodak portra 400 look, natural skin texture, moody and intimate, highly detailed`,
    category_id: 'cat-design-photo',
    tags: ['人像', '电影感', '摄影', '胶片'],
    variables: [],
    is_favorite: true, use_count: 22,
    created_at: daysAgo(25), updated_at: daysAgo(6),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '3:4',
      style_seed: 'cinematic portrait, film grain, moody',
      negative_prompt: 'plastic skin, overexposed, cartoon, 3d render',
      params: { stylize: 100, version: '6' }
    },
    variants: [
      { seed: 33010, note: '表情自然' },
      { seed: 33012, note: '光影最佳', is_winner: true, result_note: '轮廓光勾勒头发丝，背景虚化干净' }
    ],
    platform_versions: {
      midjourney: 'cinematic portrait of a young woman with short silver hair, soft rim lighting, shallow depth of field, kodak portra 400 --ar 3:4 --v 6 --stylize 100',
      sdxl: 'cinematic portrait, silver hair, rim lighting, bokeh, film grain, 35mm, moody, natural skin texture, negative: plastic skin, overexposed'
    }
  },
  {
    id: 'dseed-03',
    title: '国风插画 · 山海经神兽',
    prompt_type: 'image',
    content:
`a majestic mythical beast from Chinese mythology, flowing mane like ink wash, standing on a misty mountain peak at dawn, traditional chinese painting style with gold accents, delicate line work, red seal stamp in corner, ethereal atmosphere, 8k, masterpiece`,
    category_id: 'cat-design-art',
    tags: ['国风', '山海经', '水墨', '插画'],
    variables: [],
    is_favorite: true, use_count: 17,
    created_at: daysAgo(33), updated_at: daysAgo(9),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '1:1',
      style_seed: 'chinese ink painting, traditional, ethereal',
      negative_prompt: 'photorealistic, western style, text, watermark',
      params: { stylize: 400, version: '6' }
    },
    variants: [
      { seed: 91001, note: '线条太散' },
      { seed: 91003, note: '构图平衡' },
      { seed: 91005, note: '金边和印章位置最好' }
    ],
    platform_versions: {
      midjourney: 'mythical beast, chinese ink painting style, misty mountain peak, gold accents, red seal stamp --ar 1:1 --v 6 --stylize 400',
      kolors: '山海经神兽，水墨线条，金箔点缀，晨曦山巅，传统中国画，飘逸氛围，8k 杰作，负面提示词：写实，西方风格，文字'
    }
  },
  {
    id: 'dseed-04',
    title: '极简科技产品封面',
    prompt_type: 'image',
    content:
`minimalist tech product cover, a sleek wireless earbud case in matte white standing on a pure pastel gradient background, soft long shadow, isometric 3/4 angle, studio lighting, ultra sharp, commercial product photography, clean negative space, no text`,
    category_id: 'cat-design-cover',
    tags: ['产品封面', '极简', '商业摄影'],
    variables: [],
    is_favorite: false, use_count: 11,
    created_at: daysAgo(8), updated_at: daysAgo(2),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '1:1',
      style_seed: 'minimalist, product photography, clean',
      negative_prompt: 'cluttered, text, watermark, noisy, busy background',
      params: { stylize: 100, version: '6' }
    },
    variants: [
      { seed: 41001, note: '阴影角度可再调' }
    ],
    platform_versions: {
      midjourney: 'minimalist product photo, matte white earbud case on pastel gradient, soft long shadow, studio lighting --ar 1:1 --v 6 --stylize 100'
    }
  },
  {
    id: 'dseed-05',
    title: '吉卜力风格东方山水',
    prompt_type: 'image',
    content:
`a lone traveler with a paper lantern walking on a misty stone bridge, towering bamboo valley below, distant mountains layered in blue haze, ghibli-inspired watercolor illustration, soft brush strokes, warm golden-hour light, volumetric god rays, wide shot, shallow depth of field, 8k, masterpiece`,
    category_id: 'cat-design-art',
    tags: ['吉卜力', '东方', '水彩', '治愈'],
    variables: [],
    is_favorite: false, use_count: 18,
    created_at: daysAgo(35), updated_at: daysAgo(10),
    model_hints: {
      primary: 'midjourney',
      aspect_ratio: '3:2',
      style_seed: 'ghibli, watercolor, peaceful',
      negative_prompt: 'photorealistic, 3d render, harsh shadows',
      params: { stylize: 500, version: '6' }
    },
    variants: [
      { seed: 55001, note: '构图最平衡', is_winner: true, result_note: '体积光和雾气层次最舒服' },
      { seed: 55002, note: '人物偏小' }
    ],
    platform_versions: {
      midjourney: 'ghibli style watercolor, traveler with lantern on misty bridge, bamboo valley, layered mountains --ar 3:2 --v 6 --stylize 500',
      sdxl: 'ghibli-inspired watercolor, traveler, lantern, misty stone bridge, bamboo valley, volumetric god rays, soft brush strokes'
    }
  },
  {
    id: 'dseed-06',
    title: '宇航员猫漂浮星云',
    prompt_type: 'image',
    content:
`a cute fluffy orange cat wearing a white astronaut suit with a transparent helmet, floating serenely through a vividly colored nebula of purple and pink cosmic dust, stars scattered, cinematic lighting, whimsical but cinematic tone, highly detailed fur and suit textures, 8k render`,
    category_id: 'cat-design-art',
    tags: ['创意', '动物', '科幻', '萌'],
    variables: [],
    is_favorite: false, use_count: 14,
    created_at: daysAgo(18), updated_at: daysAgo(6),
    model_hints: {
      primary: 'sdxl',
      aspect_ratio: '16:9',
      style_seed: 'whimsical, cinematic, cute',
      negative_prompt: 'ugly, deformed, extra limbs, scary',
      params: { steps: 30, cfg: 7, sampler: 'DPM++' }
    },
    variants: [
      { seed: 77100, note: '最萌版本' }
    ],
    platform_versions: {
      sdxl: 'orange cat astronaut, floating nebula, purple pink cosmic dust, cinematic lighting, masterpiece, 8k'
    }
  },
  {
    id: 'dseed-07',
    title: '设计需求 Brief 拆解',
    prompt_type: 'text',
    content:
`你是一位资深设计总监。请把下面的设计需求拆解为可执行的设计 brief：

原始需求：{{requirement}}
交付物类型：{{deliverable}}（如：海报 / App 首页 / Logo / 插画）
目标受众：{{audience}}
品牌调性：{{tone}}

输出要求：
1. 一句话设计目标
2. 3-5 个关键视觉方向（每个方向给出参考关键词 + 色彩建议）
3. 必须避免的设计雷区
4. 验收标准（可量化）
5. 可直接用于 AI 绘图的图像提示词（英文，含风格/构图/光影/质量）`,
    category_id: 'cat-design',
    tags: ['设计 brief', '需求拆解', '工作流'],
    variables: [
      { name: 'requirement', default: '为一款冥想 App 设计启动页插画' },
      { name: 'deliverable', default: 'App 启动页插画' },
      { name: 'audience', default: '25-40 岁都市白领' },
      { name: 'tone', default: '宁静、治愈、高级感' }
    ],
    is_favorite: true, use_count: 9,
    created_at: daysAgo(3), updated_at: daysAgo(1)
  }
]
