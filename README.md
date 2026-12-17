# Promptool · AI 提示词工作台

> 本地优先的 AI 提示词管理工具。统一管理文本 / 图像 / 代码提示词，内置版本历史、A/B 变体对比、多平台语法转换与风格组件库。纯前端实现，数据只保存在你自己的浏览器里。

**[在线体验](https://37oopk7itj97jn0bbv2.traesite.cn)** · [功能特性](#功能特性) · [快速开始](#快速开始)

<p align="center">
  <img src="docs/screenshots/login_page.jpg" width="460" alt="登录页" />
</p>

## 界面预览

| 三栏工作台 | A/B 变体对比 |
| :---: | :---: |
| ![三栏工作台](docs/screenshots/workspace_three_columns.jpg) | ![A/B 变体对比](docs/screenshots/variant_tab.jpg) |

左栏分类与工具导航、中栏提示词卡片、右栏详情与变量填充；图像提示词还可记录多个 seed 做变体对比并标记优胜版本。

## 在线体验

| 演示账号 | 密码 | 内容 |
| --- | --- | --- |
| `demo` | `demo1234` | 通用示例：文本、图像、代码提示词齐全 |
| `design` | `design1234` | 图像向示例：变体对比、多平台语法版本、模型参数 |

也可以直接注册新账号，数据按账号在本机隔离。

## 功能特性

### 提示词管理
- 文本 / 图像 / 代码三种类型，支持按类型筛选
- 两级分类树（子分类可折叠）、热门标签、收藏夹、全文搜索
- 卡片网格 + 右侧详情面板，桌面端与移动端自适应

### 版本历史
- 编辑保存时自动生成快照，单条最多保留 30 个版本
- 基于 LCS 的逐行 diff 对比
- 一键回滚；回滚前自动把当前状态存为新快照，可反悔

### A/B 变体对比
- 为同一条图像提示词记录多个 seed、结果备注与生成图链接
- 标记唯一优胜变体并填写结果评价

### 变量与渲染
- 自动识别 `{{变量}}` 占位符
- 详情页实时填写变量、即时渲染最终提示词，一键复制

### 二次创作（本地规则改写）
- 锁定不希望改动的字段（风格 / 光影 / 构图 / 色彩…）
- 输入修改方向，按关键词映射定向重写其余字段

### 多平台语法转换
- 支持 Midjourney / SDXL / DALL·E 3 / 可图
- 基于图像提示词的结构化拆解拼装，可单独保存各平台版本

### 图像提示词结构化
- 自动拆分为主体、风格、构图、光影、色彩、氛围、质量七个维度，便于逐项调整

### 风格组件库与初稿生成
- 跨提示词挑选风格片段，拼装成新的提示词
- 输入一句描述，按本地模板生成初稿

### 本地账号与数据
- 本地账号注册 / 登录，数据按账号命名隔离
- 密码使用随机盐 + SHA-256 存储
- 一键导入 / 导出 JSON 备份，支持合并或整体替换

### 体验细节
- 深色模式
- 快捷键：`Ctrl/Cmd + K` 聚焦搜索、`Ctrl/Cmd + N` 新建、`Esc` 关闭弹层
- 移动端：左栏抽屉、详情面板滑出

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 框架 | Vue 3（`<script setup>` 单文件组件） |
| 构建 | Vite 8 |
| 状态管理 | Pinia 4 |
| 样式 | Tailwind CSS 4 |
| 图标 | lucide-vue-next |

无后端、无数据库、无第三方接口调用。

## 快速开始

```bash
npm install
npm run dev      # 本地开发
npm run build    # 构建到 dist/
npm run preview  # 预览构建产物
```

Node.js 18+ 即可运行。

## 目录结构

```
src/
├── App.vue                  # 三栏主界面、快捷键与交互编排
├── main.js
├── style.css                # Tailwind 入口与深色模式覆盖
├── components/
│   ├── LoginScreen.vue      # 登录 / 注册
│   ├── PromptEditor.vue     # 提示词编辑器
│   ├── VersionPanel.vue     # 版本历史与 diff
│   ├── VariantPanel.vue     # A/B 变体对比
│   ├── ConverterPanel.vue   # 多平台语法转换
│   ├── RewriteModal.vue     # 二次创作
│   ├── StyleLibraryModal.vue# 风格组件库
│   └── PromptGeneratorModal.vue
├── data/
│   ├── factory.js           # 工厂函数、diff、结构化拆解、本地改写、平台转换
│   └── seed.js              # 预置分类与示例数据
├── stores/
│   └── promptStore.js       # Pinia 全局状态与业务动作
└── utils/
    ├── auth.js              # 本地账号（加盐 SHA-256）
    ├── storage.js           # 按账号命名空间持久化
    └── id.js
```

## 数据与隐私

- 所有数据保存在浏览器 `localStorage`，不上传服务器，也不跨设备同步
- 清除浏览器数据、更换浏览器或设备后会丢失，建议定期使用「导出」备份
- 二次创作、初稿生成、平台转换均为**本地确定性规则**，不会调用任何大模型接口

## 部署

构建产物为纯静态文件，将 `dist/` 目录部署到任意静态托管即可（Nginx、对象存储、Vercel、Netlify、GitHub Pages 等）。

```bash
npm run build
```
