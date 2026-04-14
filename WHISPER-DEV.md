# WHISPER-DEV — 开发文档

> 这是 WHISPER 的**开发规范**,对应 [`WHISPER.md`](./WHISPER.md) 这一份设计文档,以及 [`WHISPER-DESIGN.md`](./WHISPER-DESIGN.md) 这一份视觉设计文档。
>
> **边界**:设计文档(`WHISPER.md`)回答「测试是什么」——题目、文案、结果页结构、语言基调、类型体系。视觉设计文档(`WHISPER-DESIGN.md`)回答「测试长什么样、为什么拒绝别的样子」——调色板、字体、尺度、间距、动效、可访问性底线。本文档回答「测试怎么被实现」——数据结构、编码算法、冻结常量、工程清单、监测信号。三份文档冲突时,**设计文档是意图,视觉设计文档是视觉契约,本文档是实现当前的草稿**。意图先改,视觉契约再跟上,实现最后跟上。
>
> 本文档所有章节编号独立。跨文档引用时,`WHISPER.md` 里的章节用 `设计文档 §X.Y` 的写法,`WHISPER-DESIGN.md` 里的章节用 `DESIGN §X.Y` 的写法,本文档里的章节用 `开发文档 §X.Y`。

---

## 一、工程底座

### 1.1 技术栈

| 层 | 选型 | 备注 |
| -- | ---- | ---- |
| UI 框架 | **React 19** | 函数组件 + Hooks,不用 class |
| 构建 | **Vite 8** | 开发 dev server + 生产 build |
| 路由 | **React Router v7 · Framework mode** | 用官方 Vite 插件(`@react-router/dev`),走 file-based routing(`app/routes/*.tsx`),开启 prerender |
| 状态管理 | **Zustand** | 多 store 按领域拆分,见 §1.3。prior 存档走 `zustand/middleware` 的 `persist` |
| 类型 | **TypeScript strict** | 无单独 lint / formatter,类型检查靠 `tsc --noEmit` 和 `vite build` |
| 样式 | **vanilla-extract** | 零运行时 CSS-in-TS(<https://vanilla-extract.style/>)。所有样式写在 `*.css.ts` 里,build 时产出真正的 CSS 文件,运行时一行 JS 都不跑。**design token 单独一层**,见 §1.5。不引 Tailwind / UnoCSS / Emotion / styled-components |
| 包管理器 | **pnpm** | 和 fwti 一致 |
| 部署 | **Vercel** | `build/client` 为静态产物(RR7 默认输出目录),`vercel.json` 写 rewrite(见 §1.4) |

### 1.2 渲染策略 —— "两静一动"

WHISPER 一共三条路由,渲染方式故意分两档:

| 路由 | 渲染方式 | 说明 |
| ---- | -------- | ---- |
| `/` | **SSG 预渲染** | 首屏就是一个极简散文式开场,适合预渲染。hydrate 之后可以点"开始"跳 `/quiz` |
| `/quiz` | **SSG 预渲染** | 壳是静态的(标题、进度条骨架、主题变量),题目和选项交互全部在 hydrate 之后激活。虽然题库数据打进 bundle,但页面结构可以 prerender |
| `/result/:hash` | **纯 SPA,客户端渲染** | **不参与 SSG**。原因:hash 内容千差万别(16+16=32 种类型 × 维度分数微调),不可能为每个 hash 预渲染一个 HTML;而且 prior 存档只存在客户端,SSR 也拿不到。Vercel 通过 rewrite 把这条路径导到一个静态壳,壳 hydrate 后读 URL → 解码 → 渲染 |

这种"两静一动"的选型效果:首页和答题页首屏**没有空白**(SSG 产出完整 HTML),结果页首屏**短暂空白**(rewrite 到壳,壳里是主题底色 + 极简 loading 占位,hydrate 后才显形),这个短暂空白是换来"每个结果都是新鲜生成"的可接受代价。

### 1.3 状态管理 —— 多 store 按领域拆分

所有全局可变状态都放在 Zustand store 里。**按领域拆,不共用一个根 store**——调试时每个 store 的 subscribe 日志独立,读写边界也清晰。

```ts
// app/stores/useQuizStore.ts
//   - 答题进行时的当前状态:routing、已作答的 answers、已触发的分支 id 列表、游标
//   - 只在 /quiz 页面里被读写,进入 /result 时 consume 一次然后 reset
//   - 不写 localStorage —— 中间态只镜像到 /quiz 的 query,用于刷新恢复
//   - 关闭标签或主动回到首页时不额外存档,仍符合设计文档 §6.5.1 的"中途退出不写"

interface QuizState {
  routing: Routing | null;              // 前置题答完之前是 null
  answers: Record<number, AnswerCell>;  // key = question.id (主线用数字 id,分支用字符串 id 时存另一张表,见 §二)
  branchAnswers: Record<string, AnswerCell>;
  triggeredBranchIds: string[];         // 按触发顺序
  cursor: number;                       // 当前显示到第几题(主线 + 已触发分支的总和下标)
  setRouting(r: Routing): void;
  answerTrunk(questionId: number, cell: AnswerCell): void;
  answerBranch(branchId: string, cell: AnswerCell): void;
  advance(): void;                      // cursor++;必要时把新触发的分支压进 triggeredBranchIds
  reset(): void;
}

// app/stores/useThemeStore.ts
//   - light / dark / auto
//   - 通过 zustand persist 写 localStorage(键名 'whisper-theme')
//   - 订阅 store 把值同步到 <html data-theme="...">
//   - 防闪烁:见 §1.4.3

interface ThemeState {
  theme: 'light' | 'dark' | 'auto';
  setTheme(t: 'light' | 'dark' | 'auto'): void;
}

// app/stores/usePriorStore.ts
//   - 只存上一次测试的 ciphertext + savedAt(开发文档 §四)
//   - 通过 zustand persist 写 localStorage(键名 'whisper-prior-result')
//   - savePrior(current) 在 /result 页 mount 完成后调用一次
//   - 当前设计没有 /settings,"清空历史"入口放在结果页底部一行克制的文字链

interface PriorState {
  prior: PriorRecord | null;   // 见 §二 的 PriorRecord
  savePrior(ciphertext: string): void;
  clearPrior(): void;
}
```

**store 之间不互相 import**。如果某个组件需要组合两个 store 的状态,在**组件层**同时调用两个 hook,不要做 store → store 的引用。这条规则避免循环依赖,也让每个 store 都能单独 unit-test。

**持久化的边界要守住**。只有 `useThemeStore` 和 `usePriorStore` 走 `persist` 中间件,`useQuizStore` 绝对不落 localStorage。答题过程里的中间状态只允许镜像到 `/quiz?state=...` 这一段 URL query:它服务于**刷新恢复**,但不形成额外的浏览器本地档案,也不会污染结果页的 prior 机制。设计文档 §6.5.1 里"中途退出不写"针对的是**存档层**,不是这种可随页面地址一起消失的瞬时恢复态。

这段 query 镜像在实现上属于**同页内状态同步**,不是一次"新页面导航"。因此 `setSearchParams` 必须带 `preventScrollReset: true`,否则每次作答更新 `state` 参数时浏览器都会把滚动位置弹回页顶,破坏设计文档 §5.1 的连续滚动观感。

`persist` 中间件使用要点:

- **每个 persist store 独立 key**,不要共用 `whisper-state` 这种笼统键名。
- **`partialize` 明确白名单**。例如 `usePriorStore` 只写 `{ prior }` 字段,不写 setter 或派生值。
- **`version` 字段**写定,升级结构时写 `migrate` 函数优雅降级(不然旧数据反序列化失败,`prior` 直接 `null`,用户丢失时间线)。
- **SSR 安全**。RR7 的 `/` 和 `/quiz` 会在构建时预渲染,persist 的 `createJSONStorage(() => localStorage)` 必须被包在 `typeof window !== 'undefined'` 的判断里,或者直接用 `createJSONStorage` 的默认参数(它会自动 fallback 到 noop storage)。

### 1.4 路由 —— React Router v7 Framework mode

用官方 Vite 插件 `@react-router/dev`。文件结构:

```
app/
  root.tsx                 ← 根布局,类似 fwti 的 +Layout.tsx。<html>/<head>/<body>、
                             主题 bootstrap 脚本(防闪烁)、全局 reset + theme contract、<Outlet />
  routes.ts                ← 路由表,显式枚举三条路由 + result-shell 壳
  routes/
    _index.tsx             ← /                SSG 预渲染,首页
    quiz.tsx               ← /quiz             SSG 预渲染,答题
    result.$hash.tsx       ← /result/:hash     客户端渲染,不 prerender
    result-shell.tsx       ← /result-shell     SSG 预渲染的静态壳,见 §1.4.2
  styles/
    tokens.css.ts          ← vanilla-extract design token 契约 + light/dark theme,见 §1.5
    reset.css.ts           ← 极简 reset + 全局 body/html 样式(globalStyle)
  lib/                     ← 数据层 / 逻辑层,见 §1.7
  stores/                  ← §1.3 的三个 store
  components/              ← UI 组件(每个组件自带 *.css.ts)
  assets/
    portraits/             ← 32 张 webp 头图,文件名严格等于类型代号
```

#### 1.4.1 预渲染配置

`react-router.config.ts`:

```ts
import type { Config } from '@react-router/dev/config';

export default {
  ssr: false,            // 不跑服务器,只要 SSG 静态产物
  prerender: [
    '/',
    '/quiz',
    '/result-shell',     // 注意:不预渲染具体的 /result/:hash
  ],
} satisfies Config;
```

`/result/:hash` **不出现在 `prerender` 列表里**——它的数据依赖 URL + localStorage,预渲染会产出 32 种类型里的哪一种都讲不通,索性整条路径在构建产物里不生成任何 HTML,由 §1.4.2 的 rewrite 兜底。

#### 1.4.2 `/result/:hash` 的静态壳 —— rewrite 方案

静态托管(Vercel 静态输出)不认识 `/result/<任意>`,默认会 404。解决方案和 fwti 完全一致:

1. **构建时产出一个 `/result-shell` 的静态页**。壳里有主题变量、背景、克制的加载占位(不是 spinner,是一行比主独白字号小一号的灰字,例如"……")。**不包含任何结果数据**。

2. **`vercel.json` 里配 rewrite**:

   ```json
   {
     "rewrites": [
       { "source": "/result/:hash*", "destination": "/result-shell" }
     ]
   }
   ```

3. **静态壳 hydrate 时读 `window.location.pathname`**,如果命中形如 `/result/<字符串>`,调用 `navigate(window.location.pathname, { replace: true })` 把 React Router 的 URL 状态切到真正的 `result.$hash.tsx` 路由组件;如果直接到了 `/result-shell` 本身(没有 hash),`navigate('/', { replace: true })` 退回首页。

   这段 navigate 写在 `app/routes/result-shell.tsx` 的 `useEffect(() => { ... }, [])` 里,只在 `typeof window !== 'undefined'` 时执行,避免 prerender 阶段误跑。RR7 的 Framework mode 在 hydrate 完成之前不会跑 useEffect,等价于 fwti 的 `+onHydrationEnd.ts` 时机。

4. **`result.$hash.tsx` 本身**只做三件事:从 `useParams()` 拿到 `hash`,调 `decode(hash)`,渲染结果页。如果 `decode` 返回 `{ retired: true }`,就在当前页**原地渲染**温柔提示(开发文档 §3.3 的文案),**不跳转** —— 跳转会让用户的 URL 历史栈变脏。

这条路径的观感:用户点了一个分享链接 → Vercel 返回 `/result-shell` 的 HTML(极小,主题底色 + 一行"……")→ 浏览器 parse + 执行 JS → hydrate → `useEffect` 触发 → `navigate('/result/kZa...')` → React 挂载 `result.$hash.tsx` → decode → 画出结果。从点击到看到类型名大约 100–300ms,这段时间屏幕不是白的,是主题色 + 一行省略号。

#### 1.4.3 `<head>` 和防闪烁

RR7 的 `app/root.tsx` 是全站的 `<html>` 包裹。WHISPER 的主题防闪烁做法是:把一段**同步内联脚本**注入 `<head>`,在任何 CSS 加载前就读 `localStorage('whisper-theme')` 决定挂哪个主题——和 fwti 的 `+Head.tsx` 内联脚本思路一致,但实现细节和样式系统耦合。

因为样式走 **vanilla-extract**(见 §1.5),主题不是靠 `data-theme` 属性做 CSS 选择器切换的,而是靠给 `<html>` 加 `lightTheme` / `darkTheme` 两个 class name(它们是 vanilla-extract 的 `createTheme` 编译后产生的字面量)。所以内联脚本要做的事也不是 `setAttribute('data-theme', ...)`,而是 `classList.add(L)` 或 `classList.add(D)`。

**完整的 bootstrap 脚本实现在 §1.5.4**,那里需要同时讨论 vanilla-extract 的 class 字面量怎么被塞进脚本、React 怎么在 hydrate 阶段不和脚本冲突。这里只记录产品层面的要求:

1. 脚本**同步内联**在 `<head>` 里所有 CSS 之前。
2. 脚本读 `localStorage.getItem('whisper-theme')` 反序列化 `zustand/middleware` 的 persist 格式(`{"state":{"theme":"..."},"version":0}`),取出 `state.theme`。
3. `theme === 'auto'` 时 `matchMedia('(prefers-color-scheme: dark)').matches` 决定,否则按 `light` / `dark` 字面量走。
4. 永远给 `<html>` 挂上正确的主题 class,**不依赖 React 首屏渲染**——这是不出现 FOUC 的前提。

#### 1.4.4 公开抓取场景下的 metadata / OG / favicon

WHISPER 是静态托管 + 客户端结果页,所以公开抓取(搜索引擎 / 社交平台预览 / 聊天工具 unfurl)看到的并不总是 hydrate 之后的 DOM。尤其 `/result/:hash` 这条分享路径,服务器真正返回的是 `/result-shell` 的静态 HTML。因此,**公开预览所需的 metadata 不能依赖客户端运行后再补**。

实现约束如下:

- **SEO 描述符集中在 `app/lib/seo.ts`**。每条路由各自调用同一个 builder 产出 `title` / `description` / `robots` / `og:*` / `twitter:*`。不要把这些字段塞到 root route 的 `meta()` 里指望被子路由继承——RR7 取的是**最后命中的 route meta**。
- **`app/root.tsx` 只放不会随路由变化的 `<head>` 元素**: favicon links、apple touch icon、`site.webmanifest`、`theme-color`、`color-scheme`。这些值不需要 route 级覆盖。
- **首页(`/`)可索引,流程页与结果页不可索引**。`/quiz`、`/result-shell`、`/result/:hash` 一律 `noindex,nofollow`。结果链接的传播依靠 Open Graph 预览和页面正文,不依靠搜索收录。
- **OG 图与 favicon 走静态公有资源**: `public/og-image.png`、`public/favicon.ico`、`public/favicon-16x16.png`、`public/favicon-32x32.png`、`public/apple-touch-icon.png`、`public/android-chrome-*.png`、`public/site.webmanifest`。结果页即使在 rewrite 壳阶段也能立刻给出可抓取的图片地址。
- **不要在代码里硬编码正式域名**。如果部署时已经知道 canonical origin,通过 `VITE_SITE_URL` 注入,由 builder 产出 `canonical` / `og:url` / 绝对 `og:image`。如果没给,就只输出站内绝对路径(`/og-image.png` 这类),让浏览器或抓取器按当前 origin 解析。

### 1.5 样式系统 —— vanilla-extract + design token

> 本节只回答「vanilla-extract 的工程侧怎么布线」。**具体的 token 值、字体选型、尺度梯度、调色板、动效与可访问性底线,全部在 [`WHISPER-DESIGN.md`](./WHISPER-DESIGN.md) 里**。本节写到 `TODO ui` 的地方,就是等 DESIGN 文档里对应章节的值直接拷进来——结构(契约层)在本节定,值(主题层)在 DESIGN 文档定,两边不交叉。
>
> 对应关系:本节 §1.5.2 的 `vars` 契约 ↔ DESIGN §2–§6 的七大域(color / typography / space / layout / radius / motion);本节 §1.5.4 的主题切换机制 ↔ DESIGN §2.5 的「跟随系统,不给切换」决策;本节 §1.5.5(下面新增)的 lint 约束 ↔ DESIGN §10 的 enforcement。

WHISPER 的样式走 [**vanilla-extract**](https://vanilla-extract.style/),不用 CSS Modules、不用 Tailwind、不用 Emotion、不用 styled-components。选这个方案的三条理由:

1. **零运行时**。vanilla-extract 在 build 时把所有 `*.css.ts` 编译成真正的 CSS 文件,打到 `<link rel="stylesheet">` 里。运行时没有注入 `<style>` 标签、没有 className hash 生成、没有 FOUC。这对 WHISPER 的首屏观感很重要——SSG 预渲染的 HTML 里样式已经是"静的",不需要等 JS 挂载后再刷一次。
2. **类型安全的 token**。design token 定义一次,所有组件里引用都是 TS 变量(`vars.color.ink` 而不是 `var(--color-ink)` 字符串),token 改名会直接报编译错误,避免"改了半天发现还有三处漏了"。
3. **主题切换不靠 data attribute hack**。用 `createTheme` / `createThemeContract` 把 light/dark 做成两个互斥的 class,React 层只负责给 `<html>` 挂一个 className,不需要为每条 token 写 `@media` 或 `[data-theme]` 选择器。防闪烁脚本仍然是 §1.4.3 的内联脚本,但加的是 class 而不是 attribute,见下面的具体 API。

#### 1.5.1 Vite 插件安装

```
pnpm add -D @vanilla-extract/vite-plugin @vanilla-extract/css
```

`vite.config.ts` 里注册:

```ts
import { defineConfig } from 'vite';
import { vanillaExtractPlugin } from '@vanilla-extract/vite-plugin';
import { reactRouter } from '@react-router/dev/vite';

export default defineConfig({
  plugins: [
    reactRouter(),
    vanillaExtractPlugin(),
  ],
});
```

**插件顺序不可颠倒**。`reactRouter()` 要在 `vanillaExtractPlugin()` 前面,否则 RR7 的 prerender 阶段处理不了 `*.css.ts` 的转换(RR7 的编译管线需要先看到 React 组件依赖图,再把 vanilla-extract 的 CSS 产物注进去)。

#### 1.5.2 Design token 一层 —— `app/styles/tokens.css.ts`

这份文件是 WHISPER 所有视觉设计的**契约层**。契约结构(哪些 token 存在、是什么形状)在本节定;每一档的具体值(颜色十六进制、字号像素、行高倍数、间距像素)由 [`WHISPER-DESIGN.md`](./WHISPER-DESIGN.md) 给出,实现时按 DESIGN 文档的表格直接拷进下面的 `lightTheme` / `darkTheme` 填充。

契约层的写法用 `createThemeContract` 和 `createTheme`——前者定义结构,后者定义具体的 day / night 主题把结构填满。DESIGN §2.5 已经定了 night face 只通过 `prefers-color-scheme` 跟随系统,**不提供切换入口**;这让本节下面原本准备的 `useThemeStore` + bootstrap 脚本都可以省掉,vanilla-extract 的两个 theme class 只需要一个被挂到 `<html>` 上,另一个通过 `@media (prefers-color-scheme: dark)` 由 CSS 直接覆盖(具体写法见 §1.5.4 的简化版)。

```ts
// app/styles/tokens.css.ts
import { createThemeContract, createTheme } from '@vanilla-extract/css';

// ═══ 契约层:结构定义。一旦写定,不轻易改动 ═══
// 后续 UI 设计阶段往这张骨架里填具体值。
export const vars = createThemeContract({
  color: {
    // 纸底 / 墨线 / 主文字 / 次文字 / 细线分割 / 选中高亮 / 禁用文字
    paper:       null,
    ink:         null,
    inkSoft:     null,
    inkFaint:    null,
    line:        null,
    highlight:   null,
    muted:       null,
    // 四大维度的墨线不使用彩色(设计文档 §6.4.2 禁忌),留 null 不出现在契约里
  },
  font: {
    // 正文 / 标题 / 类型代号(等宽感)
    body:    null,
    display: null,
    mono:    null,
  },
  size: {
    // 文字尺度,从小到大:注脚 / 正文 / 主独白 / 类型名 / 头版
    xs:  null,
    sm:  null,
    md:  null,
    lg:  null,
    xl:  null,
    xxl: null,
  },
  space: {
    // 间距尺度,从紧到松
    xs: null,
    sm: null,
    md: null,
    lg: null,
    xl: null,
  },
  radius: {
    // WHISPER 的语法倾向直角,radius 大概只有 1–2 档
    none: null,
    sm:   null,
  },
  line: {
    // §6.4 四条墨线专用:线高、实线粗细、虚线粗细
    height:    null,
    weightHi:  null,
    weightLo:  null,
  },
});

// ═══ 两个具体主题 ═══
// 具体色值留空占位(TODO 进 UI 设计阶段填)。编译通过即可,
// 实际跑起来会是一套全 transparent / 空字符串的"灰样",用来验通管线。

export const lightTheme = createTheme(vars, {
  color: {
    paper:     '#FAFAF7',  // TODO ui
    ink:       '#1A1A1A',  // TODO ui
    inkSoft:   '#555',     // TODO ui
    inkFaint:  '#999',     // TODO ui
    line:      '#E5E5E0',  // TODO ui
    highlight: '#000',     // TODO ui
    muted:     '#BBB',     // TODO ui
  },
  font: {
    body:    '"Source Han Serif", "Noto Serif SC", serif', // TODO ui
    display: '"Source Han Serif", "Noto Serif SC", serif', // TODO ui
    mono:    'ui-monospace, SFMono-Regular, monospace',    // TODO ui
  },
  size:  { xs: '12px', sm: '14px', md: '16px', lg: '20px', xl: '28px', xxl: '40px' }, // TODO ui
  space: { xs: '4px',  sm: '8px',  md: '16px', lg: '24px', xl: '40px' },              // TODO ui
  radius: { none: '0px', sm: '2px' },                                                 // TODO ui
  line:  { height: '1px', weightHi: '2px', weightLo: '1px' },                         // TODO ui
});

export const darkTheme = createTheme(vars, {
  color: {
    paper:     '#121212',  // TODO ui
    ink:       '#E8E8E0',  // TODO ui
    inkSoft:   '#AAA',     // TODO ui
    inkFaint:  '#666',     // TODO ui
    line:      '#2A2A28',  // TODO ui
    highlight: '#FFF',     // TODO ui
    muted:     '#444',     // TODO ui
  },
  // font/size/space/radius/line 与 light 共享,不必重复定义
  // 实际写法是给 createTheme 第二个参数传 object, dark 里只覆盖 color 域
  // —— 下面这行是占位,真实实现里再拆细
  font:   { body: '', display: '', mono: '' },
  size:   { xs: '', sm: '', md: '', lg: '', xl: '', xxl: '' },
  space:  { xs: '', sm: '', md: '', lg: '', xl: '' },
  radius: { none: '', sm: '' },
  line:   { height: '', weightHi: '', weightLo: '' },
});
```

> ⚠️ 上面所有带 `TODO ui` 的值都是**实现占位**,不要直接以代码里的数值为准——它们只够让 vanilla-extract 管线先跑通。**真正的值读 [`WHISPER-DESIGN.md`](./WHISPER-DESIGN.md)**:
>
> 1. `color.paper` / `color.ink` / `color.inkSoft` / `color.inkFaint` / `color.line` / `color.highlight` / `color.muted` 对应 DESIGN §2.2 的七个墨/纸 token(`--paper`, `--ink-100`, `--ink-80`, `--ink-60`, `--ink-20`, `--ink-100`, `--ink-40`)。`night` 版见 DESIGN §2.3。
> 2. `font.body` / `font.display` 对应 DESIGN §3.1 的 `--font-prose` / `--font-mark`;`font.mono` **不使用**,WHISPER 不存在等宽场景,这一档实际上可以从契约里删掉,保留是为了兼容 vanilla-extract 的 `createThemeContract` 初版写法(见下面 §1.5.5 的 lint 一节,mono 会被拉黑名单)。
> 3. `size.xs` ~ `size.xxl` 对应 DESIGN §3.2 的 `--text-xs` 到 `--text-3xl`。注意 DESIGN 只有六档(12/14/16/18/24/36),没有 `--text-xl`——本节契约里的 `lg / xl / xxl` 对应 DESIGN 的 `--text-lg / --text-2xl / --text-3xl`,中间没有"介于 18 和 24"的值。
> 4. `space.xs` ~ `space.xl` 对应 DESIGN §4.1 的八档间距。DESIGN 实际给了 8 档(`--space-1/2/3/4/6/8/12/16`),本节契约只占位了 5 档——**实现时需要把契约扩到 8 档**,字段名建议直接用 DESIGN 的数字后缀(`space1, space2, space3, space4, space6, space8, space12, space16`),不要再用 `xs/sm/md/lg/xl` 这种模糊命名,避免两份文档词汇不统一。
> 5. `radius.none / radius.sm` 对应 DESIGN §6.1 的 `--radius-none` 和 `--radius-nib`(2 px)。字段名 `sm` 改成 `nib` 更贴 DESIGN 的命名。
> 6. `line.height / line.weightHi / line.weightLo` 是 §6.4 四条墨线的专用参数,DESIGN §11 的「Open questions · Ink-line geometry」还没定稿,暂时保留占位。
> 7. **契约里需要补三个域**:`motion`(DESIGN §7,`fadeDuration: '400ms'`, `fadeEasing: 'ease-out'`)、`measure`(DESIGN §5.1,`prose: '36em'`, `tight: '28em'`, `pageMax: '680px'`)、`lineHeight`(DESIGN §3.3,`tight: 1.35`, `normal: 1.7`, `prose: 1.85`)。这三个域目前不在 `createThemeContract` 里,实现时需要扩,扩的同时 day 和 night 共享同一份值(不随 face 变)。
>
> 夜面 token 不要机械重复 day 的全部字段——`createTheme` 的第二参数允许只覆盖需要变的域,所以 `nightTheme` 里只写 `color`,其它域由运行时从 `dayTheme` 继承。真实写法是 TS 的 spread,本节上面的代码块是**简化占位**,不代表产出形状。
>
> 在 DESIGN 文档定稿之前,契约层结构可以破坏性变动;DESIGN 定稿之后,契约结构只能**增加**新字段,**不能重命名或删除**——重命名会让所有 `*.css.ts` 的 import 断掉,删除会让曾经依赖这个 token 的组件报类型错。这不是冻结条款(§3.5 的冻结条款只约束编码格式和题库顺序,和样式 token 无关),只是一条"DESIGN 是契约上游,契约是组件上游"的常识。

#### 1.5.3 组件样式的写法

每个组件自带一份同名的 `*.css.ts`,在组件文件里直接 `import` 拿 class:

```ts
// app/components/QuestionCard.css.ts
import { style } from '@vanilla-extract/css';
import { vars } from '~/styles/tokens.css';

export const card = style({
  padding: vars.space.lg,
  color: vars.color.ink,
  fontFamily: vars.font.body,
  fontSize: vars.size.md,
  lineHeight: 1.8,
});

export const prompt = style({
  fontSize: vars.size.lg,
  marginBottom: vars.space.md,
});

export const optionList = style({
  display: 'flex',
  flexDirection: 'column',
  gap: vars.space.sm,
});
```

```tsx
// app/components/QuestionCard.tsx
import * as styles from './QuestionCard.css';

export function QuestionCard(/* ... */) {
  return (
    <div className={styles.card}>
      <p className={styles.prompt}>{/* prompt */}</p>
      <ul className={styles.optionList}>{/* options */}</ul>
    </div>
  );
}
```

`import * as styles` 的写法配合 vanilla-extract 的 `style` 导出,让组件里所有 className 都通过 `styles.xxx` 访问——加一条样式先写 `*.css.ts` 再用,**没有散落在 tsx 文件里的 inline style 字符串**。唯一允许的例外是头图的 `backgroundImage` 这种需要运行时 URL 的情况。

#### 1.5.4 Day / night 切换 —— 纯 CSS,跟随系统

> DESIGN §2.5 决定:WHISPER 的 night face **跟随系统 `prefers-color-scheme`,不提供任何切换入口**。这让本节变得比原来简单得多——没有 `useThemeStore`,没有 `localStorage`,没有 bootstrap 脚本,没有 hydration mismatch 需要处理。

`createTheme` 返回一个 class name。`dayTheme` 作为默认类被静态地挂到 `<html>` 上;`nightTheme` 的 class 不被挂,而是通过一条 `globalStyle` 让 `@media (prefers-color-scheme: dark)` 把 `nightTheme` 的变量**穿透覆盖**到 `<html>`——这利用 vanilla-extract 允许 `createTheme(vars, ...)` 的两个 theme class 直接把变量定义到任意选择器上的机制。

```ts
// app/styles/tokens.css.ts (节选 —— §1.5.2 之后追加)
import { createTheme, globalStyle } from '@vanilla-extract/css';

// day / night 两套 class,各自是一份完整的 var 赋值
export const dayTheme   = createTheme(vars, { /* DESIGN §2.2 的七个值 */ });
export const nightTheme = createTheme(vars, { /* DESIGN §2.3 的七个值 */ });

// 关键一步:让 nightTheme 在系统暗色偏好下自动"覆盖" dayTheme
// 等价于:`@media (prefers-color-scheme: dark) { .dayTheme { ...nightTheme vars... } }`
// 但用 globalStyle 包一层,避免 className 字面量散落在 TS 里
globalStyle(`.${dayTheme}`, {
  '@media': {
    '(prefers-color-scheme: dark)': {
      // vanilla-extract 允许在 @media 里重新赋值 vars.* ——
      // 写的时候从 DESIGN §2.3 的 night face 表格把七个值拷进来
      vars: {
        [vars.color.paper]:      '#14120E',
        [vars.color.ink]:        '#E8E2D4',
        // ...其余 5 个
      },
    },
  },
});
```

```tsx
// app/root.tsx (节选)
import { dayTheme } from '~/styles/tokens.css';

export default function Root() {
  return (
    <html lang="zh-CN" className={dayTheme}>
      {/* ... */}
    </html>
  );
}
```

这段代码的几个关键点——

- `<html>` 永远挂 `dayTheme` 这一个 class,**SSG 时渲染的 HTML 里写死 `className={dayTheme}`**,不需要感知用户偏好。浏览器的 `@media (prefers-color-scheme: dark)` 在首次样式计算时就生效,首帧颜色正确,没有 FOUC。
- **不存在 hydration mismatch**。prerender 和 hydrate 两端算出来的 `<html>` class 都是 `dayTheme`。React 和 SSG 一致,浏览器 media query 负责颜色穿透。
- **不需要 §1.4.3 的 theme bootstrap 内联脚本**。§1.4.3 原本为"防 theme class FOUC"而存在的那段脚本现在可以删掉——但 §1.4.3 里的其他 bootstrap 内容(如果未来有的话,比如 prior 存档预读)仍然保留这段脚本的壳。具体见 §1.4.3 自身的修订。
- **`useThemeStore` 不存在**。§1.3 的 store 列表里不需要再加一个 theme store。用户通过操作系统级别的 dark mode 切换控制 WHISPER 的 face,产品侧没有任何 UI 或 API 承认这件事在发生——这正是 DESIGN §2.5 的意图:WHISPER 不拥有"设置"这个概念。

如果未来 DESIGN 文档的决策发生变化(例如用户反馈确实需要手动切换),回退路径是重新引入一个 `useThemeStore` + `dayTheme` / `nightTheme` 的显式 class 切换,加一个 bootstrap 脚本读 localStorage——这是原本就可以实现的形态,只不过现阶段刻意不实现。把这条回退路径写在这里是为了让后人知道"跟随系统"不是技术限制,是产品决策。

#### 1.5.5 Token 一致性的 lint 约束

DESIGN §10 列了一份 enforcement 清单,本节给出它在 vanilla-extract 工程里的具体落地方式。

WHISPER 不引 Stylelint——vanilla-extract 的 `*.css.ts` 不是传统 CSS 文件,Stylelint 对它的支持是通过 `stylelint-config-vanilla-extract` 这类第三方包实现的,和我们 §1.1 "无单独 lint / formatter" 的原则不一致。替代方案是**让 TS 编译本身就拦住违规**:

1. **所有 `*.css.ts` 里的 `color / backgroundColor / borderColor / outlineColor / fill / stroke / fontFamily` 属性,只允许从 `vars.*` 读取**。这一步无法被 TS 强制(vanilla-extract 的 style 函数接受任意 string),但可以被一个 `scripts/lint-tokens.ts` 脚本在 `pnpm build` 前跑一次 —— 读取 `app/**/*.css.ts`,用 TS 的 AST 遍历 style 调用,检查这 8 个属性的值是否都是 `vars.color.*` 形式的 PropertyAccessExpression,不是就报错。大约 80 行代码,写一次不用再维护。
2. **`box-shadow` 在全项目里字面量禁用**。lint 脚本同时扫 `boxShadow: '...'`,只允许 `boxShadow: 'none'` 或空字符串。对应 DESIGN §6.2。
3. **`borderRadius` 只允许 `vars.radius.none` 或 `vars.radius.nib`**。对应 DESIGN §6.1。
4. **`transition` / `transitionProperty` 必须是 `opacity` 或被全局规则覆盖**。对应 DESIGN §7.1。实际实现是在 `app/styles/globals.css.ts` 里用一条 `globalStyle('*', { transitionProperty: 'opacity', ... })` 把规则打到通配选择器上——任何组件里写的 `transition: background 200ms` 会被这条全局规则的 `transitionProperty: opacity` 覆盖,背景色就不会过渡。这个"软约束"比 lint 更可靠,因为它不依赖开发者记得跑脚本。
5. **`font.mono` 从 `vars` 契约里删除**。DESIGN §3.1 只允许两个字体家族,保留 `mono` 会被误用。真实实现时从 §1.5.2 的 `createThemeContract({ font: { body, display } })` 只写两项。

这几条加起来可以让 DESIGN 文档里的大部分禁令在 PR 阶段就被拦住,不依赖 code review。

#### 1.5.6 字体资源策略

字体不走自定义 subset 脚本。**npm 包本身就是最终字体源**:

| 包 | 用途 |
| --- | --- |
| `@fontsource/noto-serif-sc` | prose 家族,使用 `400` / `500` |
| `@fontsource/cormorant-garamond` | mark 家族,使用 `400` |

实现方式:

1. 在 `app/root.tsx` 里直接 import 对应包的 CSS 文件。
2. 让 Vite 按普通静态资源规则把这些包内的 `woff` / `woff2` 一起打进产物。
3. `tokens.css.ts` 只保留字体 family 名称,不再自己声明 `@font-face`。

这样做的结果是:

- 没有 `build:fonts`
- 没有字体源环境变量
- 没有生成态二进制文件写入仓库
- Vercel 只执行普通 `pnpm build`

### 1.6 资源打包

头图资源(设计文档 §6.1 的方形插画/照片,共 32 张)用 Vite 的 `import.meta.glob` 一次性收齐:

```ts
// app/lib/portraits.ts
const modules = import.meta.glob('../assets/portraits/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const portraits = Object.fromEntries(
  Object.entries(modules).flatMap(([path, url]) => {
    const filename = path.split('/').pop();
    if (!filename) return [];
    return [[filename.replace(/\.webp$/u, ''), url]];
  }),
) as Partial<Record<TypeCode, string>>;

export function getPortrait(code: TypeCode): string | undefined {
  return portraits[code];
}
```

这样只要资源文件名严格匹配类型代号(显面 4 字母坐标 / 隐面独立代号),Vite 会在 build 时把用到的 webp 打进 bundle,未命名的会被 tree-shake 掉。missing asset 静默渲染占位块而不是报错——和 fwti 一致。

### 1.7 数据层和逻辑层

**只实现语义层**,工程底座全部靠 React + RR7 + Vite 的默认能力:

```
app/lib/data/
  dimensions.ts      ← 四大维度定义(设计文档 §2)
  questions.ts       ← 20 道主线题(设计文档 §7.5.1 / §8)
  branches.ts        ← 最多 35 道分支池(设计文档 §7.5,当前 33 道)
  personalities.ts   ← 32 种类型的独白和小板块(设计文档 §5 / §6)

app/lib/logic/
  scoring.ts         ← 四维打分、tie-break、显隐判定(设计文档 §4.1–§4.5)
  codec.ts           ← 编码管线(开发文档 §三)
  branching.ts       ← 根据主线题 + 已答 answer 计算"下一题是什么",
                       命中分支的 trigger 就把分支插进序列,否则顺位下一道主线
  transitions.ts     ← 连线文案词典(开发文档 §四)
```

**本地存档 `archive.ts` 被 `usePriorStore` 的 persist 中间件自然覆盖,所以不另外建文件**——store 本身就是存档 API。写入靠 `usePriorStore.getState().savePrior(ciphertext)`,读取靠组件里的 `usePriorStore((s) => s.prior)` selector,清空靠 `clearPrior()`,**不存在独立的 `loadPrior()` 函数**——读 store 就是读 prior。

工程底座是共享的,产品语义是独立的——这条边界要守住。

---

## 二、数据结构

未来写代码时的类型定义。不强制,但如果偏离了请在这里更新。类型按"静态(题库)→ 运行时(答题过程)→ 派生(结果)→ 持久化(存档)"四层组织。

```ts
// ═══════ 第一层 · 题库静态类型 ═══════

// 维度字符
type Dimension = 'L' | 'S' | 'N' | 'F' | 'M' | 'Q' | 'W' | 'C';

// 选项种类 —— 和设计文档 §3 的三种被动机制一一对应
// 'score' = 常规打分选项
// 'skip'  = 「这个问题我暂时答不出来」(藏)
// 'see'   = 「什么也没做,只是看到了」(放) —— 仍然真实打分
// 'drift' = 「都可以,我也不知道」(晃)
type OptionKind = 'score' | 'skip' | 'see' | 'drift';

type QuestionKind = 'situation' | 'imagery' | 'completion';
type Routing = 'sunday' | 'latenight' | 'morning' | 'afterdinner';

interface Option {
  label: string;
  kind: OptionKind;
  // 只在 kind === 'score' 或 'see' 时有(设计文档 §3.2 "放"也要打分)
  scores?: Partial<Record<Dimension, number>>;
  hiddenBias?: boolean; // 文档用途,不影响运行时行为
}

// —— 主线题 ——
interface Question {
  id: number;
  kind: QuestionKind;
  prompt: string;
  options: Option[]; // 打分选项在前,非典型选项在后;顺序稳定
  variants?: Partial<Record<Routing, {
    prompt?: string;
    options?: Option[];
  }>>;
  branchIds?: string[]; // 挂在这道主线题下的分支 id 列表;分支题本身不能再挂分支
}

// —— 分支题 ——
// 见设计文档 §7.5
interface Branch {
  id: string;               // 分支池内唯一;编码时按字典序排映射到分支槽
  parentId: number;         // 主线题 id
  trigger: number[];        // 触发的选项下标(0 起);只有 kind === 'score' 可出现
  kind: QuestionKind;
  prompt: string;
  options: Option[];        // 分支不挂分支
  variants?: Partial<Record<Routing, {
    prompt?: string;
    options?: Option[];
  }>>;
}

// ═══════ 第二层 · 答题运行时类型 ═══════

// 单个回答的最小原子。用判别联合,保证"非典型答法没有 optionIndex"这件事在类型层面成立
type AnswerCell =
  | { kind: 'score'; optionIndex: number }  // 0..9
  | { kind: 'see';   optionIndex: number }  // 0..9 —— 'see' 也是真实打分(设计文档 §3.2)
  | { kind: 'skip'  }                        // 藏
  | { kind: 'drift' };                       // 晃

// useQuizStore 持有的答题中间态;进入 /result 时 consume 一次然后 reset
// 不写 localStorage;可编码到 /quiz query 里做刷新恢复(见 §1.3 持久化边界)
interface QuizRuntime {
  routing: Routing | null;
  trunkAnswers: Record<number, AnswerCell>;     // key = Question.id
  branchAnswers: Record<string, AnswerCell>;    // key = Branch.id
  triggeredBranchIds: string[];                  // 按触发顺序,稳定
  cursor: number;                                // 主线 + 已触发分支的线性下标
}

// 把 QuizRuntime 扁平化成编码器入口格式
// 编码器不关心题目对象,只关心"第 i 道主线是什么答案"和"第 j 个分支槽是什么答案"
interface RawAnswers {
  version: 1;                                    // 当前常量 1
  routing: Routing;
  trunk: Record<number, AnswerCell>;             // 必须覆盖全部 20 道主线
  branches: Record<string, AnswerCell>;          // 仅包含已触发的分支;未触发的槽在编码时填 '-'
}

// ═══════ 第三层 · 类型代号和结果 ═══════

// 显面 16 种: 直接用 4 字母坐标
type VisibleCode =
  | 'LNMW' | 'LNMC' | 'LNQW' | 'LNQC'
  | 'LFMW' | 'LFMC' | 'LFQW' | 'LFQC'
  | 'SNMW' | 'SNMC' | 'SNQW' | 'SNQC'
  | 'SFMW' | 'SFMC' | 'SFQW' | 'SFQC';

// 隐面 16 种: 独立代号,脱离 LNMW 体系
type HiddenCode =
  | 'LAMP' | 'LOAN' | 'SEAL' | 'FOLD'
  | 'KITE' | 'DRAF' | 'HUSK' | 'FRAM'
  | 'VENT' | 'EMBR' | 'MOSS' | 'LEAF'
  | 'MOTH' | 'CRAT' | 'RUST' | 'FOUR';

type TypeCode = VisibleCode | HiddenCode;

// 隐面代号 → 显面坐标 (数据层内部映射,不对用户暴露)
// 用于设计文档 §6.5 的重测偏移文案
const HIDDEN_ORIGIN: Record<HiddenCode, VisibleCode> = {
  LAMP: 'LNMW', LOAN: 'LNMC', SEAL: 'LNQW', FOLD: 'LNQC',
  KITE: 'LFMW', DRAF: 'LFMC', HUSK: 'LFQW', FRAM: 'LFQC',
  VENT: 'SNMW', EMBR: 'SNMC', MOSS: 'SNQW', LEAF: 'SNQC',
  MOTH: 'SFMW', CRAT: 'SFMC', RUST: 'SFQW', FOUR: 'SFQC',
};

interface Result {
  code: TypeCode;              // 显面 → VisibleCode, 隐面 → HiddenCode
  isHidden: boolean;           // true = 用户进入了隐面空间
  visibleOrigin: VisibleCode;  // 始终是显面坐标(隐面时 = HIDDEN_ORIGIN[code])
  dimensions: {
    lightShadow: number;       // >0 = L, <0 = S, =0 默认 S
    nearFar:     number;       // >0 = N, <0 = F, =0 默认 F
    motionQuiet: number;       // >0 = M, <0 = Q, =0 默认 Q
    warmCool:    number;       // >0 = W, <0 = C, =0 默认 C
  };
  skipCount: number;           // 进入隐面的判据 (>= 3 即进入);只数主线 + 分支里的 'x'
  driftCount: number;          // 触发漂浮注脚的判据 (>= 5 即追加)
  branchesTriggered: string[]; // 本次实际触发的分支 id(按主线顺序)
  routing: Routing;
  ciphertext: string;          // 59 字符 ciphertext,写入 prior 存档时直接带上
}

// ═══════ 第四层 · 持久化类型 ═══════

// usePriorStore 的 state,通过 zustand persist 中间件写到 localStorage
interface PriorRecord {
  ciphertext: string;  // 上一次结果的 59 字符
  savedAt: string;     // ISO 8601 时间戳
}

interface PriorState {
  prior: PriorRecord | null;
  savePrior(ciphertext: string): void;   // 覆盖写入,顺带更新 savedAt
  clearPrior(): void;                    // 清空历史入口调用
}

// useThemeStore 的 state,通过 zustand persist 中间件写到 localStorage
// 键名 'whisper-theme',序列化结构 {"state":{"theme":"..."},"version":0}
interface ThemeState {
  theme: 'light' | 'dark' | 'auto';
  setTheme(t: 'light' | 'dark' | 'auto'): void;
}

// ═══════ 辅助函数签名 ═══════

// 连线文案生成,查 EXACT 字典 → 家族兜底 → 空串(调用方据此决定是否渲染)
function buildTransitionLine(prior: Result, current: Result): string;

// 从 PriorRecord 还原成 Result(内部就是一次 decode + derive)
// prior 本身不存 Result,只存 59 字符 —— 避免两套派生路径
function resolvePrior(record: PriorRecord | null): Result | null;
```

### 2.1 类型边界的三条约束

1. **`AnswerCell` 是判别联合,不是 optional 字段**。旧版本里曾考虑 `{ optionIndex: number | null; kind: OptionKind }`,后来否了——那种写法会让 `scoring.ts` 到处写 `if (cell.kind === 'score' && cell.optionIndex != null)`,而判别联合让 TypeScript 直接在 `switch (cell.kind)` 里窄化类型。
2. **`RawAnswers` 是编码器的唯一入口**,`encode(rawAnswers: RawAnswers): string`。任何把 `QuizRuntime` 传给 `encode` 的写法都是错的——`QuizRuntime` 里 `routing` 可能是 `null`(前置题还没答),那种状态根本不该被编码。
3. **`Result` 里不存 `QuizRuntime`**。`Result` 是 decode 的产物,和答题过程里走过的 UI 交互已经解耦。加一个"本次按时间顺序答了哪些题"的字段是诱人的,但那会让 `Result` 变成一个日志对象,结果页只要从维度分数 + 类型代号就能渲染,不需要知道用户点击顺序。

---

## 三、编码管线

设计文档 §4.6 给出了编码的**产品层目标**(可复原 / 不可肉眼反推 / 确定性 / 无密钥)。本节给出算法实现。

### 3.1 明文格式

编码器先在内部构造一份**明文序列**(plaintext),长度**固定 57 字符** = 1 版本位 + 1 前置题位 + 20 主线答案位 + 35 分支槽位:

```
plaintext = <version><routing><q1><q2>...<q20><b1><b2>...<b35>
```

- `q1..q20`:主线 20 道题的答案,顺序固定,每题一个字符。
- `b1..b35`:**分支槽**,按分支池 id 字典序固定映射——触发的分支填该分支的答案字符,未触发的分支槽填 `-`。

这样任何一次作答都产生同样长度的 57 字符明文,不因触发多少分支而变化。分支池大小固定为 35 道(见设计文档 §7.5.4),这是一个硬上限:如果以后题库扩到 36 道以上分支,就必须做一次明文格式升级,这是目前设计中唯一允许动编码格式的理由。

密文长度为 **59 字符**(57 明文 + 2 校验位),见 §3.2。

- `version`:1 位字符,当前 `1`。
- `routing`:1 位字符,前置题选项,`0` = sunday / `1` = latenight / `2` = morning / `3` = afterdinner。
- `q1..qN` / `b1..bN`:每位字符表示该题的答案,取值集:

  | 字符 | 含义 |
  | ---- | ---- |
  | `0`–`9` | 打分选项索引 0–9(打分题至少 1 个,最多 10 个) |
  | `x` | 选了「这个问题我暂时答不出来」(藏 · skip) |
  | `s` | 选了「什么也没做,只是看到了」(放 · see) |
  | `d` | 选了「都可以,我也不知道」(晃 · drift) |
  | `-` | 未作答(正常完成的测试不应出现在主线位,只会出现在未触发的分支槽位) |

`x` / `s` / `d` 是三种非典型答法的专属符号,占用独立的字符空间,便于扫描器在不查题库的情况下分辨"这题是打分答案还是非典型答法"。

明文的所有派生值都从这里算:维度分数、跳过计数(数 `x`)、漂浮度(数 `d`)、显/隐(skip 计数 ≥ 3 则隐面)、类型代码。明文**不直接进 URL**——它在进入 URL 之前要通过下面的混淆管线。

### 3.2 混淆管线(固定算法,可逆)

明文 → 链接字符串的变换由三个纯函数组成,全部 deterministic 且可逆:

**步骤 1 · 校验位注入(integrity)**

在明文尾部追加一个 2 字符的校验位:

```
checksum = base36( fnv1a32(plaintext) mod (36*36) ).padStart(2, '0')
augmented = plaintext + checksum
```

校验位的作用不是防篡改——混淆算法的任何人都能重算校验位——它的作用是让**手动改 URL 的用户**(比如想把别人的链接改两个字符看看会变成什么)得到一个"这个链接格式不对"的错误,而不是一个有效但莫名其妙的结果。同时也顺便提供一个 one-pass 的坏链接检测。

**步骤 2 · 位置置换(shuffle)**

用一个**版本专属的固定置换表** `PERM_V1` 对 `augmented` 做重新排序:

```ts
const PERM_V1: readonly number[] = [ /* 固定 59 长整数数组,示例略 */ ];
// (长度 = 59 = 57 明文 + 2 校验)
```

`PERM_V1` 是**冻结**的固定常量,不是随机生成的——它一旦写死就必须保持不变,否则所有旧链接失效。生成这张表的方式:用一个固定种子(如 `whisper-shuffle-seed`)喂给 xorshift 之类的简单 PRNG,跑 Fisher-Yates 洗牌,把结果抄进常量文件。这个过程只做一次。后缀 `_V1` 只是字典里一个冻结标签,不代表"还会有下一个版本"——见 §3.5 的冻结条款。

置换让原本相邻的题目答案散布到字符串各处,这样"第 3 位是 version、第 4 位是 routing、第 5 位是 q1"这种结构规律被打散。

**步骤 3 · 字符替换(substitution)**

对置换后的每个字符,用一个**版本专属的字符映射表** `CHARMAP_V1` 做替换:

```ts
// 原字符 = 明文 14 种答案字符 + checksum 可能出现的 base36 字母
// 下面先列核心的 14 种,其余 checksum 字母继续映到未占用的 URL-safe 字符
const CHARMAP_V1 = {
  '0': 'k', '1': '3', '2': 'q', '3': 'Z', '4': 'm',
  '5': '7', '6': 'W', '7': 'a', '8': 'x', '9': 'n',
  'x': 'R', 's': '2', 'd': 'F', '-': 'o',
  'a': 'A', 'b': 'B', 'c': 'C', 'e': 'D', 'f': 'E',
  'g': 'G', 'h': 'H', 'i': 'I', 'j': 'J', 'k': 'K',
  'l': 'L', 'm': 'M', 'n': 'N', 'o': 'O', 'p': 'P',
  'q': 'Q', 'r': 'S', 't': 'T', 'u': 'U', 'v': 'V',
  'w': 'X', 'y': 'Y', 'z': '0',
};
```

注意这不是 Base36 编码——只是把 `plaintext + checksum` 里实际可能出现的字符做一张**固定双射替换表**。由于 checksum 用的是两位 base36,映射表必须覆盖那 23 个额外字母,否则会在编码阶段静默丢字符。映射目标字符故意选得"看起来像乱码":大小写混合、数字字母混杂、无规律。**映射必须双射**(每个源字符对应唯一目标字符,且任意两个源字符不映射到同一个目标字符),否则解码无法还原。

这里有一个微妙的点: `'2' → 'q'`、`'x' → 'R'`、`'s' → '2'`——这是**有意的**,让明文里的 `2` 变成 `q`,而明文里的 `s` 变成 `2`。于是看到 `q` 的人猜不到那原本是 `2`,看到 `2` 的人猜不到那原本是 `s`。但因为映射全局双射,解码器反查表就能 100% 还原。

**最终**:

```
ciphertext = CHARMAP_V1.apply( PERM_V1.apply( plaintext + checksum ) )
```

ciphertext 是 59 字符长,完全由 `CHARMAP_V1` 的目标字符集组成。URL 形如 `/result/<ciphertext>`,不需要额外的分隔符或前缀(版本号也被置换/替换了,解码器无法从第 0 位直接读 version——见下)。

### 3.3 解码管线

解码是编码的逆过程:

1. 反查 `CHARMAP_V1` 把 ciphertext 还原成置换后的明文 + 校验
2. 反查 `PERM_V1` 还原成原始顺序的 `plaintext + checksum`
3. 检查长度是否等于 59
4. 取前 57 位作为 plaintext,最后 2 位作为 checksum
5. 对 plaintext 重算 `fnv1a32` 的 base36 校验,和 checksum 对比
6. 如果校验通过、版本号字段(plaintext[0])等于预期值、routing 字段合法、每题字符都在允许取值集内——**解码成功**,返回结果
7. 否则路由到温柔提示页:

> 这个链接好像不是一个 WHISPER 结果。也许是复制的时候掉了一两个字符。要不要重新测一次?

即使 `V1` 后缀是冻结的单一版本标签,解码器里保留版本号字段和校验位检查的意义是:**任何一个字符被手动改过的 URL 都会在这一步被干净拒绝**,得到的不是一个扭曲的错误结果,而是一个明确的"这个链接不是 WHISPER"。这比"宽容解码到一个奇怪的类型上"要体面得多。

### 3.4 派生值(从明文重算)

解码得到 plaintext 之后,所有运行时信号都靠一次 O(N) 扫描派生出来,**不单独编码**:

| 派生值 | 计算方式 |
| ------ | -------- |
| 维度分数 | 遍历 q1..q20 + b1..b35,对每个 `0-9` 和 `s` 类答案查 `question.options[i].scores` 累加 |
| 显面 4 字母坐标 | 四个维度的 tie-break 规则(设计文档 §4.2)得出 `LNMW` / `LFQC` / ... |
| 跳过计数 | 数 q1..q20 和 b1..b35 里 `x` 的个数(分支槽填 `-` 的不算跳过) |
| 漂浮度 | 数 q1..q20 和 b1..b35 里 `d` 的个数 |
| 显 / 隐 | 跳过计数 ≥ 3 → 隐面,否则显面 |
| 最终类型代码 | 显面 → 4 字母坐标本身(如 `LFMW`);隐面 → 根据显面坐标查 `HIDDEN_ORIGIN` 反向表得到独立代号(如 `MOTH`) |
| 触发的分支集合 | 扫描 b1..b35,非 `-` 的槽位对应的分支 id |
| routing | plaintext[1] 查表 |

### 3.5 冻结条款(必须遵守,动任何一条都会使所有旧链接失效)

1. **主线题目顺序不可重排**,位置 `q1..q20` 的题目固定。
2. **主线题目不可插入中间**,已冻结的 20 道就是 20 道。
3. **分支 id 一旦写进分支池就不可重命名**——分支槽按 id 字典序映射,改 id 就会错位。
4. **分支池大小固定为 35 道**。要新增分支就必须先退休一个,保持总数 35。
5. **单题的打分选项(`0-9`)顺序和分数不可调整**,`q7 = 3` 的语义永远不变。
6. **单题的 `x` / `s` / `d` 选项的存在性不可变更**,因为 `x` 在 q7 里是否合法决定了校验结果。
7. `PERM_V1`、`CHARMAP_V1`、checksum 算法、明文 57 / 密文 59 长度**全部冻结**。
8. 如果以后真的需要动上面任何一条,那就是一次**格式迁移**,不是"版本升级"——迁移意味着老链接全部作废,换上一份新的 `/retired` 说明页,不要假装能兼容。

### 3.6 非典型答法在编码中的可见性

因为 `x` / `s` / `d` 被映射成了 `R` / `2` / `F`,而且位置被 `PERM_V1` 打散,所以即使用户把链接分享给朋友,朋友也**无法通过肉眼**看出原用户在第几题选了"说不出"。整个答题行为被**整体封装**成一串乱码字符,要嘛完整解码(看到一个类型和独白),要嘛根本解不开。

这保留了"分享 = 完整暴露"的产品语法——朋友看到的结果会如实呈现隐面及其独白——但同时也让**逐题级别的反推**在肉眼层面不可行。用户不会担心"朋友会发现我在第 14 题选了说不出",因为朋友拿到的是 `kZa3qWnR...`,不是 `1 2 ... x ...`。

### 3.7 推荐的文件组织

```ts
// app/lib/logic/codec.ts ——— 编码常量和函数

export const TRUNK_COUNT = 20;
export const BRANCH_SLOT_COUNT = 35;
export const PLAINTEXT_LENGTH = 57;   // 1 version + 1 routing + 20 trunk + 35 branch slots
export const CIPHERTEXT_LENGTH = 59;  // + 2 checksum

export const PERM_V1: readonly number[] = [/* 固定 59 长数组 */];
export const CHARMAP_V1: Readonly<Record<string, string>> = {/* 完整双射,覆盖 plaintext + checksum 可能字符 */};
export const UNCHARMAP_V1: Readonly<Record<string, string>> = {/* 反向双射 */};

export function fnv1a32(s: string): number { /* 标准 FNV-1a */ }

// 给定一次作答,生成明文(57 字符)。主线答案按题号顺序填 q1..q20,
// 分支答案按分支池 id 的字典序填 b1..b35,未触发的分支槽填 '-'。
function buildPlaintext(answers: RawAnswers): string;

// 明文 → ciphertext
export function encode(answers: RawAnswers): string;

// ciphertext → Result 或 { retired: true }
// 失败条件: 字符集不匹配 / 长度不匹配 / 校验位不符 / version 字符不等于预期值
export function decode(cipher: string): Result | { retired: true };
```

`decode()` 解码成功之后调用 `derive()` 把 plaintext 映射成 `Result`——包括查 `HIDDEN_ORIGIN` 把坐标映射成隐面代号(如果 `skipCount ≥ 3`)。

**切不可**:

1. 把 `PERM_V1` / `CHARMAP_V1` / checksum 算法改动或覆盖(见 §3.5 冻结条款)
2. 把随机性引入编码过程(加盐、时间戳等)——编码必须是 pure function
3. 在公开结果页的 `decode()` 失败时尝试"部分修复"(比如宽容一位校验错误)——失败就是 retired。仅 `decodeQuizState()` 可以为了兼容旧的坏 query state 做定点恢复,而且恢复范围只限历史 bug 造成的 checksum 位丢失。

---

## 四、本地存档与重测连线

设计文档 §6.5.1 规定了本地存档机制的**产品规则**。本节给出实现细节。

### 4.1 存储位置

- 键名:`whisper-prior-result`
- 存储介质:`window.localStorage`,通过 `zustand/middleware` 的 `persist` 自动同步
- 不上传服务器,不写 cookie,不进 URL

### 4.2 `usePriorStore` 的定义

```ts
// app/stores/usePriorStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PriorState } from '~/lib/types';

export const usePriorStore = create<PriorState>()(
  persist(
    (set) => ({
      prior: null,
      savePrior: (ciphertext) =>
        set({ prior: { ciphertext, savedAt: new Date().toISOString() } }),
      clearPrior: () => set({ prior: null }),
    }),
    {
      name: 'whisper-prior-result',
      version: 1,
      // 只写 prior 字段,不写方法
      partialize: (state) => ({ prior: state.prior }),
      // SSR 安全。RR7 prerender 阶段没有 window,persist 会 fallback 成 noop
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? localStorage : (undefined as any)
      ),
      // 以后结构升级时在这里写 migrate,不要直接改 version 扔掉旧数据
      migrate: (persisted: any, fromVersion: number) => {
        if (fromVersion === 0) {
          // v0 没有 savedAt 字段,补一个
          return {
            prior: persisted?.prior
              ? { ...persisted.prior, savedAt: persisted.prior.savedAt ?? new Date().toISOString() }
              : null,
          };
        }
        return persisted;
      },
    },
  ),
);
```

这个 store 同时**是存储层**,也**是业务 API** —— 没有独立的 `archive.ts` 文件。调用方永远通过 `usePriorStore.getState().prior` 或 `usePriorStore((s) => s.prior)` 拿到 prior,通过 `usePriorStore.getState().savePrior(ciphertext)` 写入。避免两套 API 互相漂移。

### 4.3 读写时机

| 时机 | 动作 |
| ---- | ---- |
| 用户完整走完一次测试并**看到结果页** | `usePriorStore.getState().savePrior(currentCiphertext)` |
| 中途退出 / 刷新 | 不写 prior;答题页仅通过 `/quiz?state=...` 恢复当前中间态 |
| 进入结果页时 | `usePriorStore((s) => s.prior)` 订阅读出,传给 `resolvePrior()` 解码 |
| 用户点"清空历史" | `usePriorStore.getState().clearPrior()` |

**写入时机的精确表述**:在 `result.$hash.tsx` 的组件里,用 `useEffect(() => { savePrior(current.ciphertext) }, [current.ciphertext])`,依赖数组是当前 ciphertext —— 这样 hydrate 后只写一次,哪怕用户刷新页面也不会重复写(ciphertext 没变,effect 不重跑)。

**读 vs 写的顺序**必须守住:**先读 prior → 再写 prior → 渲染连线**。原因是如果先写(savePrior 会覆盖 localStorage),那 prior 就是 current 自己,连线永远是"你没变化",等于没有连线功能。正确的顺序是:

```tsx
// app/routes/result.$hash.tsx (节选)
const { hash } = useParams();
const decoded = useMemo(() => decode(hash!), [hash]);          // 当前结果
const priorRecord = usePriorStore((s) => s.prior);             // 读 (在 save 之前)
const savePrior = usePriorStore((s) => s.savePrior);

const priorResolved = useMemo(() => resolvePrior(priorRecord), [priorRecord]);

useEffect(() => {
  if (decoded && 'ciphertext' in decoded) savePrior(decoded.ciphertext);  // 写 (在读之后)
}, [decoded]);

const transitionLine = priorResolved && decoded && 'ciphertext' in decoded
  ? buildTransitionLine(priorResolved, decoded)
  : '';
```

注意 `priorRecord` 的读取用 **selector**,所以 `savePrior` 触发之后 zustand 会 re-render,但 `priorResolved` 已经被 `useMemo` 锁在第一次计算的值上——**前提是 `priorRecord` 这个引用在 save 之后不能再被当作依赖**。如果你发现 `transitionLine` 总是空串,大概率是 useMemo 依赖列表把 priorRecord 放进去了,把它替换成"读一次就不再响应"的模式(例如 `useRef` 保存第一次的值)。

### 4.4 连线文案词典

连线文案**不是 LLM 写的**——是一张人写的词典。结构:

```ts
// app/lib/logic/transitions.ts

// 精确对 (prior.code → current.code),只覆盖常见的几十对
const EXACT: Record<`${TypeCode}->${TypeCode}`, string> = {
  'LFQW->LFMW': '上次你是「月台」,这次你是「晚风」。这几个月,你走过来了一点。',
  // ...
};

// 家族定义见设计文档 §4.2 的四维正负侧
// 例如 "影远家族" = S + F 组合
type Family = 'light-near' | 'light-far' | 'shadow-near' | 'shadow-far';
function familyOf(code: VisibleCode): Family;

// 显/隐维度单独兜底
const FALLBACK = {
  'visible->visible-same-family':  '你还在原来的那片天气里,但光变了一点。',
  'visible->visible-cross-family': '从一个时刻走到了另一个时刻。',
  'visible->hidden':                '这一次,你把一部分自己收了起来。',
  'hidden->visible':                '上次藏起来的那些,这一次愿意拿出来一些了。',
  'hidden->hidden-same':            '还是那片没开灯的房间,但你换了个姿势。',
  'hidden->hidden-different':       '从一个隐处走到了另一个隐处。',
};

export function buildTransitionLine(prior: Result, current: Result): string {
  // 1. 若 prior.ciphertext === current.ciphertext,返回 '' (调用方不渲染)
  // 2. 查 EXACT 字典,命中即返回
  // 3. 按家族 + 显隐查 FALLBACK 返回兜底模板
  // 4. 模板里的 {{prior}} / {{current}} 替换为类型中文名
}
```

32 × 32 = 1024 对太多,实际只写常见的几十对 + 几条家族级兜底模板覆盖剩下的组合。

### 4.5 隐私语法

- prior 的 ciphertext **不进 URL**,分享链接只包含本次结果
- 朋友打开你的分享链接**看不到你的时间线**——他看到的是一个没有上一次的新结果
- `persist` 中间件只写本地 localStorage,不做任何网络同步
- 清空历史入口放在结果页底部一个极克制的文字链,不显眼但也不藏到找不到

### 4.6 跨设备 / 清浏览器的兜底

存档丢了就丢了:不提示、不焦虑、不要求用户重新输入。连线文案在 `usePriorStore.prior === null` 时根本不渲染,结果页上就像没有这一行过。时间线断掉本身也是 WHISPER 会温柔接受的一件事。

### 4.7 首次 hydrate 的闪烁问题

`zustand/middleware` 的 `persist` 在客户端 hydrate 时有一个细节:SSG 产出的 HTML 里 store 初始值是 `prior: null`,hydrate 完成的瞬间 persist 从 localStorage 读到真实值,触发一次 re-render——这个过程会让连线文案"先不出现,然后突然出现"。

对 `/` 和 `/quiz` 无关紧要(它们不读 prior)。对 `/result/:hash` 来说,因为整条路由本身就是 rewrite 到 shell 再 navigate 的客户端渲染路径,prior 的读取和 decode 是同一次 render 里完成的,不会有"先空后满"的中间帧——但前提是 `usePriorStore` 在 shell navigate 之前就已经 hydrate。RR7 Framework mode 的 hydrate 顺序保证了这一点,不需要额外加 `useHasHydrated` hook。如果后续发现闪烁,再引入 `persist` 的 `onRehydrateStorage` 回调。

---

## 五、开发清单

这是一份**一次性落地**的清单,不是分阶段路线图。WHISPER 的设计在设计文档里已经定稿,分支机制、编码格式、类型代号、三种非典型答法都是**同一次实现**的组成部分,没有"先上纯主线再上分支"这种中间态——中间态会让老链接和新链接不兼容,而我们已经在开发文档 §3.5 冻结了编码格式。

### 5.1 工程脚手架

1. `pnpm create vite` 生成一个空白 React + TS 工程(注意 Vite 版本锁到 **8.x**),然后按 `@react-router/dev` 的 Framework mode 指南改造 —— 装 `react-router` / `@react-router/dev` / `@react-router/node`(前两者必装,`@react-router/node` 只在想用 loader 的时候需要,本项目暂时可不装),删掉 `src/`,把代码根改到 `app/`。
2. 建立 §1.4 的 `app/` 目录骨架,包括 `root.tsx` / `routes.ts` / `routes/_index.tsx` / `routes/quiz.tsx` / `routes/result.$hash.tsx` / `routes/result-shell.tsx` 六个空壳(四个路由文件 + 根 + 清单)。
3. 写 `react-router.config.ts`,`ssr: false` + `prerender: ['/', '/quiz', '/result-shell']`。
4. 写 `vercel.json`,包含 `/result/:hash* → /result-shell` 的 rewrite。
5. 安装 `zustand`,按 §1.3 建立三个 store 的空壳(`useQuizStore` / `useThemeStore` / `usePriorStore`)。`useThemeStore` 和 `usePriorStore` 套 `persist` 中间件,`useQuizStore` **不套**。
6. 安装 `@vanilla-extract/vite-plugin` 和 `@vanilla-extract/css`(`pnpm add -D @vanilla-extract/vite-plugin @vanilla-extract/css`),在 `vite.config.ts` 里注册 `vanillaExtractPlugin()`——**必须排在 `reactRouter()` 之后**,见 §1.5.1 的顺序说明。
7. 按 §1.5.2 落下 `app/styles/tokens.css.ts` 的 design token contract 骨架:用 `createThemeContract` 把 `color / font / size / space / radius / line` 六个分组结构定死,`lightTheme` 和 `darkTheme` 两个 `createTheme` 填充体都先写成 `TODO ui` 占位。这一步只定结构,不定值——UI 设计环节再回填颜色和字号。
8. 按 §1.5.4 在 `app/root.tsx` 的 `<head>` 里写主题 bootstrap 内联脚本(class-based,不是 attribute-based),把 `lightTheme` / `darkTheme` 的生成类名 JSON 嵌进脚本,读 `localStorage` 的 `whisper-theme` 决定挂哪个类到 `<html>`。再接 `useThemeStore` 的 subscribe,在 theme 变化时切换 `<html>` 的 class。
9. 建立 `app/styles/reset.css.ts`(或 `globalStyle`)做最小 reset,并在 `root.tsx` 里 import 一次,确保 vanilla-extract 的样式入口被 Vite 收集。

### 5.2 必须完成才能上线的内容

1. 把设计文档 §2 / §3 / §4 翻译成 `app/lib/data/dimensions.ts` + `app/lib/logic/scoring.ts`。
2. 把 20 道主线题写进 `app/lib/data/questions.ts`,体裁按设计文档 §7.3 比例分配,每道标齐 §7.2 的选项设计原则。
3. 把 33 道分支题写进 `app/lib/data/branches.ts`(分支池硬上限 35 道),按设计文档 §7.5.2 挂到对应的主线题上,遵守 §7.5.4 的分布约束。
4. 实现设计文档 §7.4 的前置题和它的 4 种 routing(variants 可以先留一套默认措辞,routing-specific 措辞可以随后补齐)。
5. 实现 `app/lib/logic/branching.ts`:`computeNextStep(runtime, questions, branches)` 根据已答 runtime 返回"下一步显示什么题",主线顺序为主,命中 trigger 就插入对应分支。`useQuizStore.advance()` 调用它。
6. 实现开发文档 §3 的完整编码管线:`PLAINTEXT_LENGTH = 57` / `CIPHERTEXT_LENGTH = 59`,包含 FNV-1a 校验位、`PERM_V1` 位置置换、`CHARMAP_V1` 字符替换。`encode(rawAnswers)` + `decode(cipher)` + `derive(plaintext)` 三个函数各自 pure。
7. 实现设计文档 §6 的结果页结构:头图 + 类型名 + 代码(§6.1)、主独白(§6.2,每种类型一段 150 字的第二人称散文)、三个小板块(§6.3)、四条墨线(§6.4,纯 CSS / SVG,**不要引入图表库**)、条件性追加块(§6.5)。头图资源为 `app/assets/portraits/*.webp`,结果页顶部通过 `app/lib/portraits.ts` 依类型代号取图,缺图时渲染静默占位块。共需要 32 段独白(16 显面 + 16 隐面)。
8. 实现设计文档 §3.1–§3.3 的三种非典型答法的 UI 语义和计数逻辑,**禁止把它们折叠成单一的"跳过"**。对应 `AnswerCell` 的四种 kind。
9. 实现显 / 隐触发(设计文档 §4.3 的 `skipCount ≥ 3`)与独立代号映射(§5.2 的 `HIDDEN_ORIGIN`),用户侧只看到最终代号,不看到原坐标。
10. 实现开发文档 §四 的 `usePriorStore` + `buildTransitionLine`,写一份覆盖常见组合和家族级兜底的连线文案词典,以及结果页底部的"清空历史"入口。
11. 实现 `/result-shell` 的 hydrate 后 navigate 逻辑(见 §1.4.2 的第 3 步)。
12. 实现 `/result/:hash` 的 decode 失败时原地渲染温柔提示(设计文档 §3.3 的文案,当前开发文档 §3.3 也收录)。

### 5.3 可选的后续延展(不影响上线)

- **分享卡生成**:把结果页已有的方形头图语汇延展到分享卡,而不是另起一套插画系统。
- **「给你写信」模式**:把结果做成一封可以转发的信件格式。

---

## 六、上线后需要监测的信号

- **漂浮度分布**:绝大多数用户应当在 0–2 之间,长尾到 5+ 才触发设计文档 §3.3 的注脚。如果 P50 > 3,说明题目写得太飘。
- **跳过率**:整体进入隐面的比例期望在 25–35%。如果 > 50%,要么题目挤压太狠,要么 `x` 选项的文案太诱人。
- **分支触发率**:每次作答平均触发 10–15 道分支(见设计文档 §7.5.4)。触发率过低说明追问不够贴,过高说明测试太啰嗦。
- **类型分布**:32 种都应当有用户落到,但显面坐标会有明显的峰谷,隐面代号整体更稀(这是设计意图)。
- **重测率**:单用户两次作答之间的时间间隔分布、以及"第二次和第一次是否同一类型"的比例。前者决定"多久后发推送提醒重测"是否有意义,后者是对类型系统稳定性的一次真实检验。

---

*本文档是 WHISPER 的开发规范。当它和代码冲突时,文档是意图,代码是当前草稿。实现偏离本文档前,先更新本文档。设计层(题目、文案、结果页结构、语言基调)的改动请改 [`WHISPER.md`](./WHISPER.md)。*
