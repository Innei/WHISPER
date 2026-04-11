# WHISPER-DEV — 开发文档

> 这是 WHISPER 的**开发规范**,对应 [`WHISPER.md`](./WHISPER.md) 这一份设计文档。
>
> **边界**:设计文档回答「测试是什么」——题目、文案、结果页结构、语言基调、类型体系。本文档回答「测试怎么被实现」——数据结构、编码算法、冻结常量、工程清单、监测信号。当设计文档和开发文档冲突时,**设计文档是意图,本文档是当前草稿**。设计先改,实现再跟上。
>
> 本文档所有章节编号独立于 `WHISPER.md`。跨文档引用时,`WHISPER.md` 里的章节用 `设计文档 §X.Y` 的写法,本文档里的章节用 `开发文档 §X.Y`。

---

## 一、工程底座

### 1.1 技术栈

| 层 | 选型 | 备注 |
| -- | ---- | ---- |
| UI 框架 | **React 19** | 函数组件 + Hooks,不用 class |
| 构建 | **Vite 6** | 开发 dev server + 生产 build |
| 路由 | **React Router v7 · Framework mode** | 用官方 Vite 插件(`@react-router/dev`),走 file-based routing(`app/routes/*.tsx`),开启 prerender |
| 状态管理 | **Zustand** | 多 store 按领域拆分,见 §1.3。prior 存档走 `zustand/middleware` 的 `persist` |
| 类型 | **TypeScript strict** | 无单独 lint / formatter,类型检查靠 `tsc --noEmit` 和 `vite build` |
| 样式 | **CSS Modules + CSS 变量** | 主题(`data-theme="dark"` on `<html>`)+ 全局变量 + 模块化局部样式。不引 Tailwind / UnoCSS / Emotion,保持 WHISPER 的克制语法 |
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
//   - 不 persist —— 刷新或退出就归零,对应设计文档 §6.5.1"中途退出不写"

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

**持久化的边界要守住**。只有 `useThemeStore` 和 `usePriorStore` 走 `persist` 中间件,`useQuizStore` 绝对不持久化——答题过程里的中间状态如果被写进 localStorage,刷新重开会进入一个心理上"很奇怪"的状态:用户以为自己开始了新测试,但题号从一半开始。设计文档 §6.5.1 "中途退出不写"的规则就是冲这个来的。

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
                             主题 bootstrap 脚本(防闪烁)、全局样式、<Outlet />
  routes.ts                ← 路由表,显式枚举三条路由 + result-shell 壳
  routes/
    _index.tsx             ← /                SSG 预渲染,首页
    quiz.tsx               ← /quiz             SSG 预渲染,答题
    result.$hash.tsx       ← /result/:hash     客户端渲染,不 prerender
    result-shell.tsx       ← /result-shell     SSG 预渲染的静态壳,见 §1.4.2
  styles/
    global.css             ← CSS 变量 + 全局样式
  lib/                     ← 数据层 / 逻辑层,见 §1.6
  stores/                  ← §1.3 的三个 store
  components/              ← UI 组件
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

RR7 的 `app/root.tsx` 是全站的 `<html>` 包裹。主题防闪烁的脚本必须**同步内联**在 `<head>` 里,在任何 CSS 加载前就读 `localStorage('whisper-theme')` 并给 `<html>` 加 `data-theme` 属性——和 fwti 的 `+Head.tsx` 内联脚本思路完全一致。

```tsx
// app/root.tsx (节选)
<head>
  <meta charSet="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>晚风集 · WHISPER</title>
  <Meta />
  <Links />
  <script
    dangerouslySetInnerHTML={{
      __html: `(function(){try{
        var raw = localStorage.getItem('whisper-theme');
        var t = raw ? JSON.parse(raw).state.theme : 'auto';
        var resolved = t === 'auto'
          ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
          : t;
        document.documentElement.setAttribute('data-theme', resolved);
      }catch(_){ document.documentElement.setAttribute('data-theme','light'); }}())`,
    }}
  />
</head>
```

注意读法:`useThemeStore` 走的是 `zustand/middleware` 的 `persist`,默认序列化后 localStorage 里存的是 `{"state":{"theme":"dark"},"version":0}` 这种结构,所以 bootstrap 脚本要 `JSON.parse` 再取 `.state.theme`。这段脚本在 hydrate 之前就跑,用户**永远不会看到白底闪一下再切黑底**。zustand 的 `useThemeStore` 在 hydrate 之后接管,只负责响应用户在 UI 里的主题切换。

### 1.5 资源打包

头图资源(设计文档 §6.1 的竖版插画/照片,共 32 张)用 Vite 的 `import.meta.glob` 一次性收齐:

```ts
// app/lib/portraits.ts
const modules = import.meta.glob('../assets/portraits/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

export function getPortrait(code: TypeCode): string | undefined {
  const entry = Object.entries(modules).find(([path]) => path.endsWith(`/${code}.webp`));
  return entry?.[1];
}
```

这样只要资源文件名严格匹配类型代号(显面 4 字母坐标 / 隐面独立代号),Vite 会在 build 时把用到的 webp 打进 bundle,未命名的会被 tree-shake 掉。missing asset 静默渲染占位块而不是报错——和 fwti 一致。

### 1.6 数据层和逻辑层

**只实现语义层**,工程底座全部靠 React + RR7 + Vite 的默认能力:

```
app/lib/data/
  dimensions.ts      ← 四大维度定义(设计文档 §2)
  questions.ts       ← 20 道主线题(设计文档 §7.5.1 / §8)
  branches.ts        ← 20 道分支池(设计文档 §7.5)
  personalities.ts   ← 32 种类型的独白和小板块(设计文档 §5 / §6)

app/lib/logic/
  scoring.ts         ← 四维打分、tie-break、显隐判定(设计文档 §4.1–§4.5)
  codec.ts           ← 编码管线(开发文档 §三)
  branching.ts       ← 根据主线题 + 已答 answer 计算"下一题是什么",
                       命中分支的 trigger 就把分支插进序列,否则顺位下一道主线
  transitions.ts     ← 连线文案词典(开发文档 §四)
```

**本地存档 `archive.ts` 被 `usePriorStore` 的 persist 中间件自然覆盖,所以不另外建文件**——store 本身就是存档 API。开发文档 §四 的 `savePrior` / `loadPrior` 是 store 上的方法,不是独立的 library 函数。

工程底座是共享的,产品语义是独立的——这条边界要守住。

---

## 二、数据结构

未来写代码时的类型定义。不强制,但如果偏离了请在这里更新。

```ts
// —— 维度与选项 ——

// 维度字符
type Dimension = 'L' | 'S' | 'N' | 'F' | 'M' | 'Q' | 'W' | 'C';

// 选项种类 —— 和设计文档 §3 的三种被动机制一一对应
// 'score' = 常规打分选项
// 'skip'  = 「这个问题我暂时答不出来」(藏)
// 'see'   = 「什么也没做,只是看到了」(放)
// 'drift' = 「都可以,我也不知道」(晃)
type OptionKind = 'score' | 'skip' | 'see' | 'drift';

type QuestionKind = 'situation' | 'imagery' | 'completion';
type Routing = 'sunday' | 'latenight' | 'morning' | 'afterdinner';

interface Option {
  label: string;
  kind: OptionKind;
  // 只在 kind === 'score' 或 'see' 时有
  // (注意: 'see' 选项也会真实打分,符合设计文档 §3.2)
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
  // 挂在这道主线题下的分支 id 列表(只出现在主线题上;分支题本身不能再挂分支)
  branchIds?: string[];
}

// —— 分支题 ——

// 见设计文档 §7.5
interface Branch {
  id: string;               // 分支 id,在分支池里唯一;编码时按字典序排映射到分支槽
  parentId: number;         // 主线题的 id
  trigger: number[];        // 触发的选项下标(0 起);只有 kind === 'score' 的选项可以出现在这里
  kind: QuestionKind;
  prompt: string;
  options: Option[];        // 分支题的选项规则与主线一致,但分支不挂分支
  variants?: Partial<Record<Routing, {
    prompt?: string;
    options?: Option[];
  }>>;
}

// —— 类型代号 ——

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
// 用于设计文档 §6.5 的重测偏移文案和后台统计
const HIDDEN_ORIGIN: Record<HiddenCode, VisibleCode> = {
  LAMP: 'LNMW', LOAN: 'LNMC', SEAL: 'LNQW', FOLD: 'LNQC',
  KITE: 'LFMW', DRAF: 'LFMC', HUSK: 'LFQW', FRAM: 'LFQC',
  VENT: 'SNMW', EMBR: 'SNMC', MOSS: 'SNQW', LEAF: 'SNQC',
  MOTH: 'SFMW', CRAT: 'SFMC', RUST: 'SFQW', FOUR: 'SFQC',
};

// —— 结果 ——

interface Result {
  code: TypeCode;          // 显面 → VisibleCode, 隐面 → HiddenCode
  isHidden: boolean;       // true = 用户进入了隐面空间
  visibleOrigin: VisibleCode; // 始终是显面坐标(隐面时 = HIDDEN_ORIGIN[code]); 用于重测偏移计算
  dimensions: {
    lightShadow: number;   // >0 = L, <0 = S, =0 默认 S
    nearFar: number;       // >0 = N, <0 = F, =0 默认 F
    motionQuiet: number;   // >0 = M, <0 = Q, =0 默认 Q
    warmCool: number;      // >0 = W, <0 = C, =0 默认 C
  };
  skipCount: number;       // 进入隐面的判据 (>= 3 即进入); 只数主线 + 分支里的 'x'
  driftCount: number;      // 触发漂浮注脚的判据 (>= 5 即追加); 主线 + 分支的 'd' 之和
  branchesTriggered: string[]; // 本次作答实际触发的分支 id(按主线顺序)
  routing: Routing;
  ciphertext: string;      // 本次结果的 44 字符 ciphertext,原样带上,便于写入 prior 存档
}

// —— 本地存档(设计文档 §6.5.1)——

// localStorage 里存的整条记录
interface PriorRecord {
  ciphertext: string;  // 上一次结果的 44 字符
  savedAt: string;     // ISO 8601 时间戳
}

// 从 localStorage 读出并解码成上一次的 Result
// 读取失败 / 解码失败 / 没有存档都返回 null,上层据此决定是否渲染连线文案
function loadPrior(): Result | null;

// 把当前结果写入 localStorage,覆盖上一条
function savePrior(current: Result): void;

// 生成"从上一次到这一次"的连线文案
// (prior.code, prior.isHidden) → (current.code, current.isHidden) 查表
// 查不到就走家族级兜底模板
function buildTransitionLine(prior: Result, current: Result): string;
```

---

## 三、编码管线

设计文档 §4.6 给出了编码的**产品层目标**(可复原 / 不可肉眼反推 / 确定性 / 无密钥)。本节给出算法实现。

### 3.1 明文格式

编码器先在内部构造一份**明文序列**(plaintext),长度**固定 42 字符** = 1 版本位 + 1 前置题位 + 20 主线答案位 + 20 分支槽位:

```
plaintext = <version><routing><q1><q2>...<q20><b1><b2>...<b30>
```

- `q1..q20`:主线 20 道题的答案,顺序固定,每题一个字符。
- `b1..b30`:**分支槽**,按分支池 id 字典序固定映射——触发的分支填该分支的答案字符,未触发的分支槽填 `-`。

这样任何一次作答都产生同样长度的 52 字符明文,不因触发多少分支而变化。分支池大小固定为 30 道(见设计文档 §7.5.4),这是一个硬上限:如果以后题库扩到 31 道以上分支,就必须做一次明文格式升级,这是目前设计中唯一允许动编码格式的理由。

明文长度固定为 **52 字符** = 1 版本位 + 1 前置题位 + 20 主线答案位 + 30 分支槽位。密文长度 **54 字符**（+ 2 校验位）。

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
const PERM_V1: readonly number[] = [ /* 固定 54 长整数数组,示例略 */ ];
// (长度 = 54 = 52 明文 + 2 校验)
```

`PERM_V1` 是**冻结**的固定常量,不是随机生成的——它一旦写死就必须保持不变,否则所有旧链接失效。生成这张表的方式:用一个固定种子(如 `whisper-shuffle-seed`)喂给 xorshift 之类的简单 PRNG,跑 Fisher-Yates 洗牌,把结果抄进常量文件。这个过程只做一次。后缀 `_V1` 只是字典里一个冻结标签,不代表"还会有下一个版本"——见 §3.5 的冻结条款。

置换让原本相邻的题目答案散布到字符串各处,这样"第 3 位是 version、第 4 位是 routing、第 5 位是 q1"这种结构规律被打散。

**步骤 3 · 字符替换(substitution)**

对置换后的每个字符,用一个**版本专属的字符映射表** `CHARMAP_V1` 做替换:

```ts
// 原字符 (14 种): 0 1 2 3 4 5 6 7 8 9 x s d -
// 映射目标      : k 3 q Z m 7 W a x n R 2 F o
const CHARMAP_V1 = {
  '0': 'k', '1': '3', '2': 'q', '3': 'Z', '4': 'm',
  '5': '7', '6': 'W', '7': 'a', '8': 'x', '9': 'n',
  'x': 'R', 's': '2', 'd': 'F', '-': 'o',
};
```

注意这不是 Base36 编码——只是一张 14 → 14 的替换表。映射目标字符故意选得"看起来像乱码":大小写混合、数字字母混杂、无规律。**映射必须双射**(每个源字符对应唯一目标字符,且任意两个源字符不映射到同一个目标字符),否则解码无法还原。

这里有一个微妙的点: `'2' → 'q'`、`'x' → 'R'`、`'s' → '2'`——这是**有意的**,让明文里的 `2` 变成 `q`,而明文里的 `s` 变成 `2`。于是看到 `q` 的人猜不到那原本是 `2`,看到 `2` 的人猜不到那原本是 `s`。但因为映射全局双射,解码器反查表就能 100% 还原。

**最终**:

```
ciphertext = CHARMAP_V1.apply( PERM_V1.apply( plaintext + checksum ) )
```

ciphertext 是 54 字符长,完全由上面 14 种映射后字符组成。URL 形如 `/result/<ciphertext>`,不需要额外的分隔符或前缀(版本号也被置换/替换了,解码器无法从第 0 位直接读 version——见下)。

### 3.3 解码管线

解码是编码的逆过程:

1. 反查 `CHARMAP_V1` 把 ciphertext 还原成置换后的明文 + 校验
2. 反查 `PERM_V1` 还原成原始顺序的 `plaintext + checksum`
3. 检查长度是否等于 54
4. 取前 52 位作为 plaintext,最后 2 位作为 checksum
5. 对 plaintext 重算 `fnv1a32` 的 base36 校验,和 checksum 对比
6. 如果校验通过、版本号字段(plaintext[0])等于预期值、routing 字段合法、每题字符都在允许取值集内——**解码成功**,返回结果
7. 否则路由到温柔提示页:

> 这个链接好像不是一个 WHISPER 结果。也许是复制的时候掉了一两个字符。要不要重新测一次?

即使 `V1` 后缀是冻结的单一版本标签,解码器里保留版本号字段和校验位检查的意义是:**任何一个字符被手动改过的 URL 都会在这一步被干净拒绝**,得到的不是一个扭曲的错误结果,而是一个明确的"这个链接不是 WHISPER"。这比"宽容解码到一个奇怪的类型上"要体面得多。

### 3.4 派生值(从明文重算)

解码得到 plaintext 之后,所有运行时信号都靠一次 O(N) 扫描派生出来,**不单独编码**:

| 派生值 | 计算方式 |
| ------ | -------- |
| 维度分数 | 遍历 q1..q20 + b1..b20,对每个 `0-9` 和 `s` 类答案查 `question.options[i].scores` 累加 |
| 显面 4 字母坐标 | 四个维度的 tie-break 规则(设计文档 §4.2)得出 `LNMW` / `LFQC` / ... |
| 跳过计数 | 数 q1..q20 和 b1..b20 里 `x` 的个数(分支槽填 `-` 的不算跳过) |
| 漂浮度 | 数 q1..q20 和 b1..b20 里 `d` 的个数 |
| 显 / 隐 | 跳过计数 ≥ 3 → 隐面,否则显面 |
| 最终类型代码 | 显面 → 4 字母坐标本身(如 `LFMW`);隐面 → 根据显面坐标查 `HIDDEN_ORIGIN` 反向表得到独立代号(如 `MOTH`) |
| 触发的分支集合 | 扫描 b1..b20,非 `-` 的槽位对应的分支 id |
| routing | plaintext[1] 查表 |

### 3.5 冻结条款(必须遵守,动任何一条都会使所有旧链接失效)

1. **主线题目顺序不可重排**,位置 `q1..q20` 的题目固定。
2. **主线题目不可插入中间**,已冻结的 20 道就是 20 道。
3. **分支 id 一旦写进分支池就不可重命名**——分支槽按 id 字典序映射,改 id 就会错位。
4. **分支池大小固定为 30 道**。要新增分支就必须先退休一个,保持总数 30。
5. **单题的打分选项(`0-9`)顺序和分数不可调整**,`q7 = 3` 的语义永远不变。
6. **单题的 `x` / `s` / `d` 选项的存在性不可变更**,因为 `x` 在 q7 里是否合法决定了校验结果。
7. `PERM_V1`、`CHARMAP_V1`、checksum 算法、明文 42 / 密文 44 长度**全部冻结**。
8. 如果以后真的需要动上面任何一条,那就是一次**格式迁移**,不是"版本升级"——迁移意味着老链接全部作废,换上一份新的 `/retired` 说明页,不要假装能兼容。

### 3.6 非典型答法在编码中的可见性

因为 `x` / `s` / `d` 被映射成了 `R` / `2` / `F`,而且位置被 `PERM_V1` 打散,所以即使用户把链接分享给朋友,朋友也**无法通过肉眼**看出原用户在第几题选了"说不出"。整个答题行为被**整体封装**成一串乱码字符,要嘛完整解码(看到一个类型和独白),要嘛根本解不开。

这保留了"分享 = 完整暴露"的产品语法——朋友看到的结果会如实呈现隐面及其独白——但同时也让**逐题级别的反推**在肉眼层面不可行。用户不会担心"朋友会发现我在第 14 题选了说不出",因为朋友拿到的是 `kZa3qWnR...`,不是 `1 2 ... x ...`。

### 3.7 推荐的文件组织

```ts
// src/logic/codec.ts ——— 编码常量和函数

export const TRUNK_COUNT = 20;
export const BRANCH_SLOT_COUNT = 30;
export const PLAINTEXT_LENGTH = 52;   // 1 version + 1 routing + 20 trunk + 30 branch slots
export const CIPHERTEXT_LENGTH = 54;  // + 2 checksum

export const PERM_V1: readonly number[] = [/* 固定 54 长数组 */];
export const CHARMAP_V1: Readonly<Record<string, string>> = {/* 14→14 双射 */};
export const UNCHARMAP_V1: Readonly<Record<string, string>> = {/* 反向 14→14 */};

export function fnv1a32(s: string): number { /* 标准 FNV-1a */ }

// 给定一次作答,生成明文(42 字符)。主线答案按题号顺序填 q1..q20,
// 分支答案按分支池 id 的字典序填 b1..b20,未触发的分支槽填 '-'。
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
3. 在解码失败时尝试"部分修复"(比如宽容一位校验错误)——失败就是 retired

---

## 四、本地存档与重测连线

设计文档 §6.5.1 规定了本地存档机制的**产品规则**。本节给出实现细节。

### 4.1 存储位置

- 键名:`whisper-prior-result`
- 存储介质:`window.localStorage`
- 不上传服务器,不写 cookie,不进 URL

### 4.2 读写时机

| 时机 | 动作 |
| ---- | ---- |
| 用户完整走完一次测试并**看到结果页** | `savePrior(current)` |
| 中途退出 / 刷新 | 不写 |
| 进入结果页时 | `loadPrior()` |
| 用户点"清空历史" | `localStorage.removeItem('whisper-prior-result')` |

### 4.3 连线文案词典

连线文案**不是 LLM 写的**——是一张人写的词典。结构:

```ts
// src/logic/transitions.ts

// 精确对 (prior.code → current.code),只覆盖常见的几十对
const EXACT: Record<`${TypeCode}->${TypeCode}`, string> = {
  'LFQW->LFMW': '上次你是「月台」,这次你是「晚风」。这几个月,你走过来了一点。',
  // ...
};

// 家族级兜底。家族定义见设计文档 §4.2 的四维正负侧
// 例如 "影远家族" = S + F 组合
type Family = 'light-near' | 'light-far' | 'shadow-near' | 'shadow-far';
function familyOf(code: VisibleCode): Family;

// 显/隐维度单独兜底
const FALLBACK = {
  'visible->visible-same-family': '你还在原来的那片天气里,但光变了一点。',
  'visible->visible-cross-family': '从一个时刻走到了另一个时刻。',
  'visible->hidden':               '这一次,你把一部分自己收了起来。',
  'hidden->visible':               '上次藏起来的那些,这一次愿意拿出来一些了。',
  'hidden->hidden-same':           '还是那片没开灯的房间,但你换了个姿势。',
  'hidden->hidden-different':      '从一个隐处走到了另一个隐处。',
};

export function buildTransitionLine(prior: Result, current: Result): string {
  // 1. 若 prior.ciphertext === current.ciphertext,返回 '' (调用方不渲染)
  // 2. 查 EXACT 字典,命中即返回
  // 3. 按家族 + 显隐查 FALLBACK 返回兜底模板
  // 4. 模板里的 {{prior}} / {{current}} 替换为类型中文名
}
```

32 × 32 = 1024 对太多,实际只写常见的几十对 + 几条家族级兜底模板覆盖剩下的组合。

### 4.4 隐私语法

- prior 的 ciphertext **不进 URL**,分享链接只包含本次结果
- 朋友打开你的分享链接**看不到你的时间线**——他看到的是一个没有上一次的新结果
- 清空历史的入口放在设置页,不显眼但也不藏到找不到

### 4.5 跨设备 / 清浏览器的兜底

存档丢了就丢了:不提示、不焦虑、不要求用户重新输入。连线文案在 `loadPrior()` 返回 `null` 时根本不渲染,结果页上就像没有这一行过。时间线断掉本身也是 WHISPER 会温柔接受的一件事。

---

## 五、开发清单

这是一份**一次性落地**的清单,不是分阶段路线图。WHISPER 的设计在设计文档里已经定稿,分支机制、编码格式、类型代号、三种非典型答法都是**同一次实现**的组成部分,没有"先上纯主线再上分支"这种中间态——中间态会让老链接和新链接不兼容,而我们已经在开发文档 §3.5 冻结了编码格式。

### 5.1 必须完成才能上线的内容

1. 把设计文档 §2 / §3 / §4 翻译成 `src/data/dimensions.ts` + `src/logic/scoring.ts`。
2. 把 20 道主线题写进 `src/data/questions.ts`,体裁按设计文档 §7.3 比例分配,每道标齐 §7.2 的选项设计原则。
3. 把 20 道分支题写进 `src/data/branches.ts`,按设计文档 §7.5.2 挂到对应的主线题上,遵守 §7.5.4 的分布约束。
4. 实现设计文档 §7.4 的前置题和它的 4 种 routing(variants 可以先留一套默认措辞,routing-specific 措辞可以随后补齐)。
5. 实现开发文档 §3 的完整编码管线:`PLAINTEXT_LENGTH = 42` / `CIPHERTEXT_LENGTH = 44`,包含 FNV-1a 校验位、`PERM_V1` 位置置换、`CHARMAP_V1` 字符替换。
6. 实现设计文档 §6 的结果页结构:头图 + 类型名 + 代码(§6.1)、主独白(§6.2,每种类型一段 150 字的第二人称散文)、三个小板块(§6.3)、四条墨线(§6.4)、条件性追加块(§6.5)。共需要 32 段独白(16 显面 + 16 隐面)。
7. 实现设计文档 §3.1–§3.3 的三种非典型答法的 UI 语义和计数逻辑,**禁止把它们折叠成单一的"跳过"**。
8. 实现显 / 隐触发(设计文档 §4.3 的 `skipCount ≥ 3`)与独立代号映射(§5.2 的 `HIDDEN_ORIGIN`),用户侧只看到最终代号,不看到原坐标。
9. 实现开发文档 §四 的本地存档机制和重测连线文案:`loadPrior` / `savePrior` / `buildTransitionLine`,写一份覆盖常见组合和家族级兜底的连线文案词典,和设置里的"清空历史"入口。

### 5.2 可选的后续延展(不影响上线)

- **分享卡生成**:每种类型一张极简竖版图。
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
