# WHISPER-DEV — 开发文档

> 这是 WHISPER 的**开发规范**,对应 [`WHISPER.md`](./WHISPER.md) 这一份设计文档。
>
> **边界**:设计文档回答「测试是什么」——题目、文案、结果页结构、语言基调、类型体系。本文档回答「测试怎么被实现」——数据结构、编码算法、冻结常量、工程清单、监测信号。当设计文档和开发文档冲突时,**设计文档是意图,本文档是当前草稿**。设计先改,实现再跟上。
>
> 本文档所有章节编号独立于 `WHISPER.md`。跨文档引用时,`WHISPER.md` 里的章节用 `设计文档 §X.Y` 的写法,本文档里的章节用 `开发文档 §X.Y`。

---

## 一、工程底座

前端基础设施不需要从零搭建,直接照搬现有 Solid.js + Vike 项目的范式:

- **Solid.js + Vike** 的 SSG 路由和惯例布局(`+config.ts` / `+Layout.tsx` / `+Head.tsx`)
- **主题切换**:`localStorage` + `+Head.tsx` 的内联引导脚本防闪烁
- **`/result/@hash` 动态路由的静态壳**:Vercel 静态输出用 rewrite 把 `/result/:hash*` 导到 `/result-shell`,静态壳 hydrate 之后用 `onHydrationEnd` 再次 navigate 进入真正的动态路由
- **资源打包**:`import.meta.glob` 打包头图资源

**需要独立实现的只有语义层**:

```
src/data/dimensions.ts   ← 四大维度定义(见设计文档 §2)
src/data/questions.ts    ← 20 道主线题(见设计文档 §7.5.1 / §8)
src/data/branches.ts     ← 20 道分支池(见设计文档 §7.5)
src/data/personalities.ts ← 32 种类型的独白和小板块(见设计文档 §5 / §6)
src/logic/scoring.ts     ← 四维打分、tie-break、显隐判定(见设计文档 §4.1–§4.5)
src/logic/codec.ts       ← 编码管线(见开发文档 §三)
src/logic/archive.ts     ← 本地存档 + 重测连线(见开发文档 §四)
src/logic/transitions.ts ← 连线文案词典(见开发文档 §四)
```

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
plaintext = <version><routing><q1><q2>...<q20><b1><b2>...<b20>
```

- `q1..q20`:主线 20 道题的答案,顺序固定,每题一个字符。
- `b1..b20`:**分支槽**,按分支池 id 字典序固定映射——触发的分支填该分支的答案字符,未触发的分支槽填 `-`。

这样任何一次作答都产生同样长度的 42 字符明文,不因触发多少分支而变化。分支池大小固定为 20 道(见设计文档 §7.5.4),这是一个硬上限:如果以后题库扩到 21 道以上分支,就必须做一次明文格式升级,这是目前设计中唯一允许动编码格式的理由。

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
const PERM_V1: readonly number[] = [ /* 固定 44 长整数数组,示例略 */ ];
// (长度 = 44 = 42 明文 + 2 校验)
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

ciphertext 是 44 字符长,完全由上面 14 种映射后字符组成。URL 形如 `/result/<ciphertext>`,不需要额外的分隔符或前缀(版本号也被置换/替换了,解码器无法从第 0 位直接读 version——见下)。

### 3.3 解码管线

解码是编码的逆过程:

1. 反查 `CHARMAP_V1` 把 ciphertext 还原成置换后的明文 + 校验
2. 反查 `PERM_V1` 还原成原始顺序的 `plaintext + checksum`
3. 检查长度是否等于 44
4. 取前 42 位作为 plaintext,最后 2 位作为 checksum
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
4. **分支池大小固定为 20 道**。要新增分支就必须先退休一个,保持总数 20。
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
export const BRANCH_SLOT_COUNT = 20;
export const PLAINTEXT_LENGTH = 42;   // 1 version + 1 routing + 20 trunk + 20 branch slots
export const CIPHERTEXT_LENGTH = 44;  // + 2 checksum

export const PERM_V1: readonly number[] = [/* 固定 44 长数组 */];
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
