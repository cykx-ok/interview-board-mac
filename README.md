# 面试记录小助手 · Interview Board

**投简历投到记不清第几轮？把每一场面试、每一次反馈、剩下的笔试和流程，摊在一张能随手改的看板上。**
一个原生 macOS 应用，双击就用，数据只在本机：不联网、不上传、不注册。

[![platform](https://img.shields.io/badge/platform-macOS%2012%2B-5b5bd6)](#%E4%B8%8B%E8%BD%BD)
[![license](https://img.shields.io/github/license/cykx-ok/interview-board-mac?color=5b5bd6)](LICENSE)
[![local](https://img.shields.io/badge/100%25%20local-no%20upload-3fbf7f)](#%E6%95%B0%E6%8D%AE%E6%94%BE%E5%9C%A8%E5%93%AA)
[![size](https://img.shields.io/badge/dmg-1.1%20MB-5b5bd6)](dist/InterviewBoard-1.2.dmg)

![看板：统计卡 + 面试明细 + 同类多轮连线](screenshots/01-看板.jpg)

<sub>22 条记录、7 家已挂、2 条 offer 线。左侧红色虚线把同一家公司（同部门）的三轮从一面串到谈薪，挂掉的行整体灰化并划一道横杠。</sub>

## 下载

最新版本 **1.2** · 2026-12-14 · 仓库内 [`dist/`](dist)

| 平台 | 下载 | 大小 | 系统要求 |
|---|---|---|---|
| **macOS** | [InterviewBoard-1.2.dmg](dist/InterviewBoard-1.2.dmg) | 1.1 MB | macOS 12+，Apple Silicon |

安装：

1. 打开 dmg，把「面试记录小助手」拖进「应用程序」。
2. 第一次启动被系统拦下时，在应用图标上**右键 → 打开**，之后正常双击即可（本地自签名，未做 Apple 公证）。
3. 打开就是空的示例看板，直接改格子，或按下面的说明导入自己的 CSV。

> 这是 app 不是脚本：`.app` 里只有 Swift 外壳（约 190 行）和一个 `index.html`，整个安装包 1.1 MB —— 没有 Electron、没有运行时依赖。

## English

A local-first interview tracker for macOS. One board shows every interview you've had, which round it was, what went wrong, and what's still pending — offline, no server, no account.

- **Multi-round connectors** — records of the same company *and* department are linked with dashed lines and solid arrowheads; click any line to recolor, switch to solid, or detach the group.
- **Strike-through on failure** — rows whose status says "挂 / 不面了" grey out and get a full-width line through them; already-advanced old rounds can strike only the result text.
- **Light / dark, three-way** — follow system, or pin light / dark; the dark palette is retuned, not inverted.
- **Everything editable** — click a cell and type. Status cells open a quick-pick panel, date cells open a picker, each row has a `⋯` menu.
- **CSV both ways** — export a template, edit in Numbers / Excel, import back to overwrite.
- **Live stats** — total / passed / failed / pending / offer-lines recount as you type, and each stat card filters the table.

Downloads: [macOS dmg](dist/InterviewBoard-1.2.dmg) · Build from source: `cd 源码 && ./build.sh`.

## 三个最要命的问题

### 一、面试记录散在聊天记录里，回头翻不到

约面在微信、时间在日历、面评靠脑子记、挂了才知道是第几家。等到要复盘「拼多多二面到底聊了啥」，只能往上翻几百条消息。

这个应用的做法是**一张表装下全部**：日期、时间、公司、部门、业务线、第几轮、问了哪道算法题、聊了什么、结果和反馈，九个字段一行。要复盘直接看行，要改直接点格子——点开 `⋯` 还能复制、插入、删掉、把旧轮次划掉。

### 二、多轮流程在脑子里，画不出那根线

同一家公司一面、二面、HR、谈薪，是**一条线**，但表格里它们只是四行互不相干的记录。谁先谁后、哪家断了、哪家还在推进，全靠记。

看板会在左侧把同公司同部门的记录自动串起来：一条主干加几个弯钩，末端是实心三角箭头指向后一轮，整组配色一致、行首有一道同色竖条。更关键的是**这根线你能改**——点线换颜色／虚实，点行尾 `⋯` 让某条退出连线、并入上一场、或拆成单独一组。腾讯（微信）和腾讯（teg）这种同公司不同部门，不会再被误连成一条。

### 三、用 Excel 记，改一次格式崩一次

条件格式、删除线、单元格底色、左侧那根线，Excel 里每加一行都要重新刷一遍；Windows 和 Mac 打开还不一样。

这里所有样式都跟着状态走：状态写「一面挂」→ 行变灰加划线；写「通过」→ 公司变绿、整组底色变淡绿；写「待面试」→ 橙色。改一个字，样式和统计卡一起更新。行高、字号、是否画线，都在设置面板里。

## 怎么用

1. **先看示例**。打开就有 22 条虚构演示数据（公司名已脱敏），照着形态认一遍：统计卡、明细表、剩余流程、底部图例。
2. **换成自己的**。三条路，从省事到彻底：
   - 直接点格子改文字，`＋ 新增面试` 加一行，`⋯ → 删除此条` 删掉不要的；
   - `⋯ → 导出 CSV` 拿到模板，在 Numbers / Excel 里批量改完，再 `⋯ → 导入 CSV（覆盖现有）`；
   - `⚙ → 恢复示例数据` 回到初始再看一遍。
3. **日常维护**。面完一场，点结果格的文字 → 弹出常用状态（通过 / 一面挂 / 待面试 / 准备谈薪…）一键选；日期格弹日历；`⌘N` 新增、`⌘F` 搜索、`⌘S` 保存。
4. **定期清点**。点顶部数字卡片筛选（已挂 7 / 待进行 7 / offer 线 2），或搜公司名，标题下会显示「筛选后 7 / 22 场」。

## 界面

看板页：五张统计卡（总场次 / 已通过 / 已挂 / 待进行 / offer 线）可以点筛选；表头深蓝白字，向下滚动时吸顶。

![看板页](screenshots/01-看板.jpg)

夜间模式：整套重新配过色值 —— 底 `#0B0D12`、卡片 `#191D25`、表头 `#232A6E`，状态色全部提亮到深色背景上可读。

![夜间模式](screenshots/02-夜间.jpg)

筛选：点「已挂」卡片，表格只剩 7 条挂了的面，标题下出现「状态：已挂 ✕ 筛选后 7 / 22 场」的清洗条。

![按状态筛选](screenshots/03-筛选.jpg)

连线编辑：直接点左侧虚线，弹出这组连线的设置 —— 6 种颜色（第一个是自动配色）、虚线／实线、整组断开。

![连线编辑](screenshots/04-连线编辑.jpg)

设置面板：主题三态、表格密度三档、连线总开关、今天／明天标记、公司名变色开关、导出 JSON、恢复示例。

![设置面板](screenshots/05-设置.jpg)

> 所有截图来自仓库内的脱敏演示数据（公司、部门均已替换为虚构名称），不含任何真实投递记录。

## 功能

| 功能 | 说明 |
|---|---|
| 看板明细 | 9 列：日期 / 时间 / 公司 / 部门 / 业务 / 轮次 / 算法题 / 面试内容 / 结果·反馈；日期自动带星期与「今天」「明天」标签 |
| 同类多轮连线 | 按「公司 + 部门」分组，≥2 场自动画虚线主干 + 弯钩 + 实心箭头；每组颜色、虚线／实线、是否参与连线均可改 |
| 挂了的横杠 | 状态含「挂 / 不面了」整行灰化 + 贯穿划线；`⋯ → 划掉这条结果` 可只划结果文字（保留旧轮次的推进记录） |
| 状态判定 | 结果文本自动归为 通过 / 挂 / 不面了 / 待面试 / 约面 / 谈薪，决定文字颜色、行的灰化与统计口径 |
| 公司配色 | 黑＝已挂、绿＝流程中（有通过或谈薪）、蓝＝未走流程、灰＝不面了、深蓝＝重点；可按行手动覆盖 |
| 统计卡 | 总场次（剔除「不面了 / 约面」）、已通过（不含谈薪）、已挂、待进行（含 HR）、offer 线公司数；点卡片即筛选 |
| 全表编辑 | 单击单元格直接打字，回车保存；日期弹日历；轮次格 `2·部门总监` / `2→同事` 自动拆成轮次、连接符、面试官 |
| 剩余流程 | 第二张表记录笔试 / 投递 / 信息收集 / 准备约面，带期限与预期（支持 `==高亮==`） |
| 文本语法 | `**红字**` 红色下划线强调、`==...==` 黄色高亮、`~~...~~` 划线、回车换行 |
| 搜索与筛选 | `⌘F` 模糊搜索公司／部门／业务／内容／反馈，`Esc` 清空；统计卡按状态筛选 |
| 外观 | 跟随系统 / 浅色 / 深色；表格密度紧凑 / 标准 / 宽松；表头吸顶 |
| CSV | 导出（UTF-8 BOM，Excel 直接打开不乱码）、导入覆盖；日期兼容 `2026-11-03` 与 `11月3日` |
| 数据 | 每次改动自动落盘到 `data.json`；`⚙ → 导出 JSON 备份`；从旧版本自动迁移 |

## 和别的方案比

只比「能不能随手改、装起来要不要服务器」，不比谁的模板好看。

| | 面试记录小助手 | Excel / Numbers | 飞书多维表格 | Notion |
|---|---|---|---|---|
| 跑在哪 | 本机 App，**不需要服务器** | 本机 / 云端 | 云端（需账号） | 云端（需账号） |
| 装起来要多久 | 下载 → 拖进「应用程序」 | 已有 | 建表、配视图、配条件格式 | 建页、建库、配 relation |
| 同类多轮连线 | 自动画，且可点开改色／断开 | 手工画形状，加行就错位 | 不支持 | 不支持 |
| 挂了的横杠 | 按状态自动，或手动只划结果 | 条件格式 + 删除线，逐行维护 | 条件格式可行，配置繁琐 | 不支持删除线样式联动 |
| 数据会不会出本机 | 不出 | 看用哪个版本 | 出到飞书服务器 | 出到 Notion 服务器 |
| 离线可用 | 是 | 是（本地版） | 否 | 否 |
| 适合谁 | 同时在跑十几家、想一眼看清进度的人 | 只想要一张静态表 | 团队协作、要共享给别人的场景 | 想和图文档放一起 |

**一句话**：多维表格和 Notion 是「先在云上建一个系统」，这个是「一个 1 MB 的 app，双击，改完就走」。

## 技术架构

```
源码/
├── index.html    1274 行：全部样式、示例数据、渲染、连线 SVG、编辑与 CSV 逻辑
├── app.swift      177 行：WKWebView 外壳 + data.json 读写 + CSV 打开面板 + 菜单
├── icon.swift      81 行：图标绘制（渐变底 + 记录卡 + 三色状态点 + 对勾徽章）
├── build.sh        56 行：swiftc 编译 → 组装 .app → iconutil 出 icns → ad-hoc 签名
└── make-dmg.sh     59 行：UDRW 镜像 → Finder 布局与背景 → UDZO 压缩
screenshots/        README 用截图
dist/               安装包
```

外壳与页面的分工：

| 能力 | 由谁负责 |
|---|---|
| 窗口、标题栏、菜单（撤销／复制／粘贴／缩放） | Swift / AppKit |
| 读写 `~/Library/Application Support/面试记录小助手/data.json` | Swift（`WKScriptMessageHandler`） |
| 打开 CSV 文件面板、导出到「下载」 | Swift（`WKOpenPanel` / 消息通道） |
| 表格渲染、连线绘制、编辑交互、主题、统计 | `index.html`（原生 JS，无框架、无构建步骤） |
| 深浅色跟随系统 | `matchMedia('(prefers-color-scheme: dark)')` + 三态覆盖 |

连线是怎么画的：`drawArrows()` 遍历可见行，按「公司 + 部门」分组，用 `getBoundingClientRect()` 取每行的垂直中心，在 52 px 宽的 SVG 里画一条主干（贝塞尔拐出）+ 每个后续行的弯钩，末端用 `marker-end` 挂实心三角。滚动、筛选、改窗口大小都会重算；不做虚拟滚动，22 行内没有性能问题。

## 数据放在哪

| 内容 | 位置 |
|---|---|
| 记录本体 | `~/Library/Application Support/面试记录小助手/data.json`（每次编辑自动写入） |
| 旧版本数据 | `~/Library/Application Support/面试看板/data.json`（首次启动自动搬迁，之后不再使用） |
| 导出的 CSV / JSON | 你的「下载」文件夹 |
| 应用本体 | `/Applications/面试记录小助手.app` |

没有任何一步会联网：外壳不发起请求，页面不加载任何外部资源（字体走系统字体、图标走 emoji 与内联 SVG）。

## 自己编译

需要 macOS 12+ 和 Xcode Command Line Tools（`swiftc` 即可，不需要 Xcode 工程）。

```bash
cd 源码
./build.sh                    # 产出 ../面试记录小助手.app
./make-dmg.sh 1.2             # 产出 ../面试记录小助手-1.2.dmg
```

构建不依赖 `.xcodeproj`：`swiftc` 直接编译 `app.swift`，手工拼 `Contents/{MacOS,Resources}`，`iconutil` 出 icns，`codesign -s -` 做 ad-hoc 签名，`hdiutil` 打 dmg。

几个踩过的坑写在脚本注释里：dmg 背景图必须 72 dpi（144 dpi 会被 Finder 按 2x 缩成半张）、Finder 布局要靠 AppleScript 设 `icon view options` 而不是只写 `.DS_Store`、`⋯` 按钮要避开单元格的 click 处理器。

## 文档

| 文档 | 内容 |
|---|---|
| [使用说明.md](使用说明.md) | 面向使用者的操作手册：安装、逐项功能、文本语法、颜色规则、数据位置、CSV 列格式 |
| [LICENSE](LICENSE) | MIT |

## 实测数字

| 项目 | 结果 |
|---|---|
| 安装包体积 | `.app` 1.1 MB · `.dmg` 1.1 MB |
| 页面 | `index.html` 64 KB / 1274 行，零依赖 |
| 冷启动 | `open` 到窗口可见约 0.12 s，页面首帧 < 0.4 s |
| 22 行渲染 + 连线 | 单帧内完成，滚动时连线跟随重算 |
| 构建 | `./build.sh` 约 2 s（含图标渲染与签名） |
| 打字到落盘 | 每次编辑即时写 `data.json`，状态栏显示「上次保存 15:18」 |

## 已知限制

- 只提供 Apple Silicon 构建；Intel Mac 需要自己 `./build.sh`（脚本未做通用二进制）。
- 安装包未签名未公证，首次启动必须右键打开。
- 连线是**按行位置**画的：筛选或搜索后行数变化，连线会按当前可见行重新连接，跨过被隐藏的中间轮次。这是有意的（看板只解释当前看到的东西），但会让人误以为跳过了某一轮。
- 不做虚拟滚动，行数上百时渲染和滚动会变慢；设计假设是一个求职季几十到一两百场。
- 导入 CSV 是**整体覆盖**，不是增量合并；导入前请先导出一份备份。
- 统计口径是固定规则（总场次剔除「不面了 / 约面」、已通过不含谈薪），不提供自定义公式。

## 许可

代码以 MIT 发布，见 [LICENSE](LICENSE)。

仓库内的示例数据为虚构演示内容，公司名、部门名均与真实企业无关，仅用于展示看板形态。
