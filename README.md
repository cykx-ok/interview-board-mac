**[▶ 打开菜鱼面试小助手全屏导览 · 23 项功能](https://cykx-ok.github.io/?tour=interview-board-mac#lab)**　无需安装，点击菜单即可切换画面。

[![菜鱼面试小助手功能预览，点击进入全屏导览](screenshots/github-tour.jpg)](https://cykx-ok.github.io/?tour=interview-board-mac#lab)

<p align="center"><img src="screenshots/caiyu.png" width="88" alt="菜鱼面试小助手图标 / Caiyu Interview icon"></p>
<h1 align="center">菜鱼面试小助手 · Caiyu Interview</h1>
<p align="center">在 Mac、iPhone 和安卓机上看清下一场面试、每轮反馈和还要跟进的事。<br>
See the next interview, every round's feedback, and what still needs follow-up — on Mac, iPhone and Android.</p>
<p align="center">
  <a href="https://github.com/cykx-ok/interview-board-mac/releases"><img src="https://img.shields.io/github/v/release/cykx-ok/interview-board-mac?label=version&color=168078" alt="version"></a>
  <a href="#下载--download"><img src="https://img.shields.io/badge/macOS%20%C2%B7%20Android%20%C2%B7%20iOS-10334c" alt="平台 macOS · Android · iOS"></a>
  <a href="#下载--download"><img src="https://img.shields.io/badge/macOS-Apple%20%E8%8A%AF%E7%89%87%20%28M1%20%E5%8F%8A%E4%BB%A5%E5%90%8E%29-5b5bd6" alt="macOS Apple 芯片（M1 及以后）"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/cykx-ok/interview-board-mac?color=168078" alt="license"></a>
  <img src="https://img.shields.io/badge/macOS-13%2B-5b5bd6?style=flat-square" alt="macOS 13+">
  <img src="https://img.shields.io/badge/Android-7.0%2B-5b5bd6?style=flat-square" alt="Android 7.0+">
  <img src="https://img.shields.io/badge/iOS-15%2B-5b5bd6?style=flat-square" alt="iOS 15+">
  <img src="https://img.shields.io/badge/%E8%AF%AD%E8%A8%80-%E4%B8%AD%E6%96%87%20%7C%20English-3fbf7f?style=flat-square" alt="中文 / English">
  <img src="https://img.shields.io/badge/%E6%95%B0%E6%8D%AE-%E6%9C%AC%E5%9C%B0%E5%AD%98%E5%82%A8-5b5bd6?style=flat-square" alt="数据本地存储">
</p>
<p align="center">本地存储 · 无需注册 · 离线可用 · 无第三方依赖<br>
Local-first · No account · Works offline · No third-party dependencies</p>

[下载](#下载--download) · [功能](#功能--features) · [界面截图](#界面截图--screenshots) · [从源码构建](#从源码构建--build-from-source) · [隐私与数据](#隐私与数据--privacy--data) · [使用说明](使用说明.md) · [English](#english)

## 下载 / Download

macOS 13+ · Apple 芯片（M1 及以后）；Android 7.0+；iOS 15+。

| 平台 | 下载 | 系统要求 |
| --- | --- | --- |
| macOS | [1.12.3 DMG](https://github.com/cykx-ok/interview-board-mac/releases/download/v1.12.3/CaiyuInterview-1.12.3.dmg) | macOS 13+ · Apple 芯片（M1 及以后） |
| Android | [1.12.3 体验 APK](https://github.com/cykx-ok/interview-board-mac/releases/download/v1.12.3/CaiyuInterview-1.12.3-Android-preview.apk) | Android 7.0+ |
| iOS | [1.12.3 未签名 IPA](https://github.com/cykx-ok/interview-board-mac/releases/download/v1.12.3/CaiyuInterview-1.12.3-unsigned.ipa) | iOS 15+，需自行签名 |

[下载 1.12.3 三端安装包](https://github.com/cykx-ok/interview-board-mac/releases/tag/v1.12.3) · [查看 1.12.3 发布说明](发布说明-1.12.3.md) · [查看 1.12.2 版本](发布说明-1.12.2.md)

**macOS**：打开 DMG，把应用拖到「应用程序」。安装包未经 Apple 公证，系统可能拦截首次打开。安装包只面向 Apple 芯片（M1 及以后），**当前不提供 Intel 版本**。

**Android**：体验包与正式包数据隔离。不同构建的签名可能不同，升级前请确认 JSON 备份可读，不要直接卸载旧版。

**iOS**：仓库里的 IPA 是**未签名**包，不能直接双击安装，需要用自己的 Apple ID 重签一次（Sideloadly、AltStore、TrollStore 或 Xcode 免费账号都行）。也可以直接打开 `iOS/CaiyuInterview.xcodeproj`，改掉 Bundle Identifier，用 Xcode Run 到手机。

## 功能 / Features

### 1.12.3 · 默认安静：菜单栏图标按需开启

| 变化 | 说明 |
| --- | --- |
| **下一场提醒默认关闭** | 安装后不再默认往 Mac 菜单栏放图标，也不会主动发 Android 常驻通知或预约 iOS 本地通知；「设置 → 提醒 → 下一场常驻倒计时」默认关闭 |
| **Mac 菜单栏图标按需创建** | 打开「下一场常驻倒计时」后才创建菜单栏图标并显示下一场倒计时；关闭开关立即移除图标 |
| **关闭图标后关窗即退出** | 未开启菜单栏图标时，关闭主窗口会直接退出应用，不会再留下没有入口的后台进程；开启图标时仍驻留菜单栏 |

![桌面设置抽屉](screenshots/1.12/桌面-设置抽屉.png)

[查看 1.12.3 发布说明](发布说明-1.12.3.md)

### 1.12.2 · 收尾动效与看板手感

| 变化 | 说明 |
| --- | --- |
| **弹层 / 表单退场** | Offer 对比、渠道转化、时间轴、分享卡片关闭时桌面淡出轻落，手机向下滑出；新建 / 编辑表单关闭也有退场，不再瞬间消失 |
| **设置抽屉滑出** | 关闭设置时滑出动画完整可见，修掉了此前关闭瞬间隐藏的问题 |
| **看板换列 FLIP** | 拖拽或点「移动」换阶段时，卡片从旧位置滑到新位置，目标列计数轻弹一下 |
| **分段控件回弹** | 极简 / 总览 / 明细，以及主题、密度、动效、公司底色的选中项点击后回弹 |
| **展开详情与筛选条** | 展开多轮详情、桌面出现筛选面板或活动筛选条时淡入 |
| **动效三档继续生效** | 关闭动效时退场与看板位移动画立即完成，不产生 JS 动画；系统「减弱动态效果」同样生效 |

![设置 · 动效三档](screenshots/1.12/桌面-设置抽屉.png)

[查看 1.12.2 发布说明](发布说明-1.12.2.md)

### 1.12.1 · 动效与体验打磨

| 变化 | 说明 |
| --- | --- |
| **动效系统** | 面板 / 底部抽屉滑入、视图切换轻抬、下一场倒计时呼吸点、转化条生长、时间轴节点依次出现、分享卡片切换轻弹、主题渐变、按钮按压缩放；卡片悬停与拖拽倾斜 |
| **动效三档** | 设置 → 外观 → 动效：标准 / 轻柔 / 关闭；系统「减弱动态效果」开启时自动关闭全部动效 |
| **手机 Offer 对比改卡片** | 公司 / 岗位在左、总包在右，Base、奖金、股票、城市、意向分标签展示，390px 屏幕不再挤列叠字 |
| **公司时间轴按时间正序** | 投递 → 笔试 → 第 1 轮 → 第 2 轮，从上往下读，轮次统一为「第 N 轮」 |
| **渠道 / 简历转化条改为叠加** | 蓝条 = 面试率，绿条 = Offer 占比直接覆盖在蓝条上，不再把两个比例相加 |

![手机 Offer 对比新卡片](screenshots/1.12/手机-Offer对比.png)

[查看 1.12.1 发布说明](发布说明-1.12.1.md)

### 1.12.0 · 下一场不再靠记，投递进度一眼看清

| 能力 | 说明 |
| --- | --- |
| **「下一场」常驻倒计时** | 首页顶部常驻最近一场与倒计时；开启「设置 → 提醒 → 下一场常驻倒计时」（默认关闭）后，Mac 才显示菜单栏时钟并驻留菜单栏，Android 才显示常驻倒计时通知，iOS 才预约本地通知 |
| **会议信息与一键入会** | 记录会议平台、会议号、会议链接，到点一键入会或复制会议号 / 链接；Mac 菜单栏与 Android 通知动作同样可用 |
| **投递阶段看板** | 意愿 → 已投递 → 面试中 → Offer → 已结束；卡片可增改、拖动或点「移动」换列，手机首次打开自动定位「面试中」 |
| **Offer 对比表** | 并排比较 Base、奖金、股票、意向星级，自动计算年包并高亮最高项 |
| **公司进度时间轴** | 投递 → 笔试 → 1 轮 → 2 轮 → Offer 一条竖向时间线，看清卡在哪一轮 |
| **渠道 / 简历版本转化** | 按投递渠道与简历版本统计投递数、面试率、Offer 数 |
| **列表左滑操作** | 手机端左滑直接改结果、安排下一轮、删除，误删可撤销 |
| **导出图片 / PDF 分享** | 进度总览、公司时间轴、Offer 对比三种分享卡片，可隐藏公司名；导出 PNG / PDF，电脑保存到下载，手机走系统分享 |

![看板移动卡片到 Offer、打开 Offer 对比与分享卡片](screenshots/1.12/01-看板与Offer对比.gif)

| 桌面 Offer 对比 | 渠道 / 简历转化 | 公司进度时间轴 |
| --- | --- | --- |
| ![Offer 对比](screenshots/1.12/桌面-Offer对比-深色.png) | ![渠道与简历转化](screenshots/1.12/桌面-渠道简历转化.png) | ![公司进度时间轴](screenshots/1.12/桌面-公司进度时间轴.png) |

| 手机左滑 | 手机看板 | Offer 对比分享卡片 |
| --- | --- | --- |
| ![手机左滑操作](screenshots/1.12/02-手机左滑与看板.gif) | ![手机看板](screenshots/1.12/手机-看板-深色.png) | ![Offer 对比分享卡片](screenshots/1.12/分享卡片-Offer对比.png) |

[查看 1.12.0 发布说明](发布说明-1.12.0.md)

### 1.11.0 · 星海面试气泡图标

全平台统一采用面试气泡图标：以“面试”字样直接表达产品用途，并沿用菜鱼星海的薄荷鱼、杏色星光与水纹。

![菜鱼面试小助手 1.11.0 图标](screenshots/caiyu.png)

[查看图标方案与 32 px 对照](design/icon-concepts-v2.png) · [查看 1.11.0 发布说明](发布说明-1.11.0.md)

### 1.10.0 · 面试前有准备，结束后有复盘

点公司名展开「面试准备」，保存岗位要求、会议地点和想问的问题。按轮次记录准备进度，下一轮不带入旧会场。

![面试准备清单](screenshots/07-preparation.gif)

「面后复盘」把亮点、卡点、改进分开写。搜关键词就能找回当时的答案。

![逐轮复盘](screenshots/08-review.gif)

[竞品与设计取舍](竞品调研-1.10.0.md)

### 期限与跟进

点「期限优先」，先看未完成且最早到期的事项。再点一次恢复原顺序。

![期限排序、旧日期识别和改期](screenshots/06-deadlines.gif)

面试结束后，点「⋯ → 跟进反馈」。公司、联系人和建议日期会自动填好，确认保存后就能在待办里找到。

![从联系人到跟进待办](screenshots/04-follow-up.gif)

[查看排期演示](screenshots/01-interview-flow.gif) · [查看此前 24 项移动体验升级](发布说明-1.8.0.md)

### 一场面试，从预约到复盘

1. **记下时间**：按 ⌘N 填写公司和日期，⌘S 保存。时间确定后，点「下一场」直接定位。
2. **记录反馈**：点结果更新状态。面完还没消息就标记「待反馈」，日期过了也不会被自动判定为失败。
3. **安排下一轮**：行尾「⋯ → 安排下一轮」沿用公司、部门和业务，自动递增轮次，不复制上次的题目和反馈。
4. **回看流程**：同公司同部门的面试自动连线，箭头指向较晚的可见轮次。不同部门可以分开跟进，分组也能手动调整。

### 三种看法，同一份记录

| 视图 | 适合什么时候用 | 显示方式 |
| --- | --- | --- |
| 极简 | 快速扫一眼日程 | 同日同时间合并显示，只留时间、公司、轮次和结果 |
| 总览（默认） | 对比几家公司的进度 | 每场一行，摘要优先展示反馈，点公司展开编辑 |
| 明细 | 面试后整理笔记 | 同时查看部门、业务、算法题、面试内容和反馈 |

默认最早优先。按 ⌘F 搜索，或多选公司、轮次、状态和日期范围。同组满足任一项，不同组同时满足。收起面板后仍能看到生效条件，点「清除筛选」保留搜索词，点「全部重置」回到完整列表。

### 三个平台，一套页面

界面本体只有一份 `index.html`，三个平台各用一个原生外壳把它装进 WebView：

| 平台 | 外壳 | 数据存放 |
| --- | --- | --- |
| macOS | Swift + WKWebView，`源码/app.swift` | `~/Library/Application Support/面试记录小助手/data.json` |
| iOS | SwiftUI 前的 UIKit + WKWebView，`iOS/CaiyuInterview/` | WebView `localStorage`（随 App 卸载清空） |
| Android | Java + android.webkit.WebView，`安卓/` | WebView `localStorage` |

手机端窄屏改为底部导航：全部 / 待办 / 待进行 / 已通过 / 未通过五个页签常驻，页面不再左右分栏，也没有横向滚动。默认打开按日期分组的总览，可切换极简或明细。

## 界面截图 / Screenshots

### 1.12 · 下一场、看板、Offer 对比与分享卡片

| 桌面首页（深色） | 桌面首页（白天） |
| --- | --- |
| ![下一场倒计时与一键入会](screenshots/1.12/桌面-首页与下一场-深色.png) | ![白天模式首页](screenshots/1.12/桌面-首页-浅色.png) |

| 投递看板（深色） | 投递看板（白天） | 投递编辑 |
| --- | --- | --- |
| ![投递看板](screenshots/1.12/桌面-投递看板-深色.png) | ![白天看板](screenshots/1.12/桌面-投递看板-浅色.png) | ![投递编辑](screenshots/1.12/桌面-投递编辑.png) |

| 分享卡片 | 隐藏公司名 | 进度总览 |
| --- | --- | --- |
| ![分享卡片](screenshots/1.12/桌面-分享卡片.png) | ![隐藏公司名](screenshots/1.12/桌面-分享隐藏公司名.png) | ![进度总览](screenshots/1.12/桌面-分享进度总览.png) |

| 手机首页 | 手机看板 | 手机 Offer 对比 | 手机分享卡片 |
| --- | --- | --- | --- |
| ![手机首页](screenshots/1.12/手机-首页-深色.png) | ![手机看板](screenshots/1.12/手机-看板-深色.png) | ![手机 Offer 对比](screenshots/1.12/手机-Offer对比.png) | ![手机分享卡片](screenshots/1.12/手机-分享卡片.png) |

![分享卡片切换并导出](screenshots/1.12/03-分享卡片导出.gif)

### macOS · 看板实拍

![macOS 深海总览：按日期排列，多轮面试用连线串起](screenshots/mac-overview.jpg)

<details>
<summary>展开 macOS 操作 GIF · 多选筛选、查看反馈、安排下一轮</summary>

![macOS 操作演示：切换视图、多选筛选、展开记录、安排下一轮](screenshots/mac-demo.gif)

</details>

手机演示使用实际页面在浏览器模拟视口中录制，数据为虚构示例。

### 今天要跟进谁？哪些面试已经有结果？

![按期限筛选待办，展开复盘查看通过率](screenshots/05-review.gif)

### 新邀约撞期？先看看和哪场重叠

![选择明天，发现时间重叠，改到空闲时段](screenshots/02-smart-scheduling.gif)

### 准备到哪一步了？

![筛选未完成事项，勾选任务并查看进度](screenshots/03-todo-progress.gif)

<details>
<summary>macOS · 深海主题：总览、极简与明细</summary>

![按日期分组的面试总览](screenshots/01-看板.jpg)

![极简表格，一屏查看示例中的 22 条记录](screenshots/07-极简.jpg)

![明细视图下的多轮面试记录](screenshots/02-夜间.jpg)

</details>

<details>
<summary>macOS · 白天模式：组合筛选、编辑连线与安排下一轮</summary>

![多选公司和轮次，限定日期范围](screenshots/03-筛选.jpg)

![展开记录并调整连线颜色和线型](screenshots/04-连线编辑.jpg)

![安排下一轮的表单](screenshots/06-下一轮.jpg)

</details>

<details>
<summary>macOS · 外观设置：跟随系统、表格密度与公司底色</summary>

默认深海主题，侧栏一键切换白天模式。同一公司的面试和待办共用底色；可选关闭、柔和或鲜明。极简视图只保留公司色条。

![外观和数据设置](screenshots/05-设置.jpg)

</details>

<details>
<summary>手机端 · 安卓与 iOS</summary>

**1.8.0 · 手机界面**

| 深海 | 白天 | 录入 | 待办 |
|---|---|---|---|
| ![深海](screenshots/mobile-18-dark.png) | ![白天](screenshots/mobile-18-light.png) | ![录入](screenshots/mobile-18-add.png) | ![待办](screenshots/mobile-18-tasks.png) |

**1.7.0 历史截图**：

<img width="340" src="screenshots/android-v17-edit.jpg" alt="1.7 手机编辑面板，可填写日期、时间、面试内容和反馈">

**1.6.0 历史素材**：

[播放手机端 1.6.0 操作 GIF](screenshots/demo-1.6.gif)：切换视图、展开面试详情、打开设置与筛选。

| Android | iOS |
| --- | --- |
| ![安卓端列表](screenshots/08-安卓.jpg) | ![iOS 端极简视图](screenshots/09-iOS.jpg) |

手机端（1.6.0，412×842 实拍 / real renders at 412×842）：

| 极简 · 深海 | 总览 · 深海 |
| --- | --- |
| ![极简深色](screenshots/手机-极简-深色.png) | ![总览深色](screenshots/手机-总览-深色.png) |

| 总览 · 白天 | 设置 · 底部面板 |
| --- | --- |
| ![总览浅色](screenshots/手机-总览-浅色.png) | ![设置](screenshots/手机-设置.png) |

| 筛选 · 多选与日期 | 长按 · 行菜单 |
| --- | --- |
| ![筛选](screenshots/手机-筛选.png) | ![行菜单](screenshots/手机-行菜单.png) |

底部五个页签常驻，右上角是搜索、外观和设置。极简一行 28dp，总览一行 50dp；设置与筛选都是带抓手的底部面板，筛选底部有吸附的「完成」。

</details>

### 统计怎么算

- **记录**：每轮一条，预约和放弃也保留。合并显示不合并原始记录。
- **已面**：只按待反馈、已通过、未通过、谈薪或 Offer 计算。示例中 22 条记录，已面 12 场，涉及 16 家公司（按全部记录去重）。
- **公司**：公司名去掉首尾空格后去重，空名称不计。「通过公司全程」显示有通过或谈薪 / Offer 记录的公司在当前范围内的所有轮次，与进度分类重叠，不要相加。

## 从源码构建 / Build from source

~~~bash
git clone https://github.com/cykx-ok/interview-board-mac.git
cd interview-board-mac

# macOS
bash 源码/build.sh && open 菜鱼面试小助手.app
bash 源码/make-dmg.sh                   # 输出 build/release/ 下的 DMG

# Android（JDK 17+、SDK Platform 35、Build Tools 36.0.0）
bash 安卓/build_android.sh           # 输出 build/android/CaiyuInterview-debug.apk
adb install -r build/android/CaiyuInterview-debug.apk

# iOS（需 Xcode 15+）
open iOS/CaiyuInterview.xcodeproj    # 改 Bundle Identifier 后 Run
~~~

macOS 和 Android 从 `源码/index.html` 取页面；iOS 项目随仓库同步使用 `iOS/CaiyuInterview/index.html`。发布工作流会验证两份页面一致。安卓构建可用 `ANDROID_HOME` 和 `JAVA_HOME` 指定工具位置；设置 `CAIYU_PREVIEW=1` 可构建禁用调试的独立体验包。

1.7 加入单击编辑、可见行菜单、待办完成／重开、跟进入口和 Android 系统文件保存。1.12 的 APK 构建需要 `JAVA_HOME` 指向 JDK 17+ 并生成 `R.java`（脚本已内置）。列表默认最早日期在上，极简保留紧凑布局。开发回归见 [tests/README.md](tests/README.md)。

## 隐私与数据 / Privacy & Data

- 本地存储 · 无需注册 · 离线可用 · 无第三方依赖。没有账号，没有网络请求，也没有埋点。
- macOS 为兼容旧版，继续使用 `~/Library/Application Support/面试记录小助手/data.json`。新旧应用不要同时编辑，换机前先退出应用并备份该文件。
- iOS 和 Android 的数据在各自的 WebView 里，卸载 App 会一起清掉。使用支持恢复的版本时，从「设置 → 导出 JSON 备份」保存文件，在新设备用「恢复 JSON 备份」恢复面试、待办和外观设置。
- 「数据管理」可导出 JSON 和 CSV。CSV 导出不受筛选影响，导入确认后会覆盖全部面试记录，不影响待办。
- 删除、导入和清空后可在提示消失前撤销。重要操作前建议先备份。

## 更新记录

| 版本 | 主要变化 |
| --- | --- |
| 1.12.3 | 「下一场常驻倒计时」默认关闭；Mac 菜单栏图标按需创建，关闭后立刻移除；关闭图标时关窗即退出；Android 常驻通知与 iOS 本地通知同样默认不启用 |
| 1.12.2 | 弹层 / 表单关闭退场动画、设置抽屉滑出动画、看板换列 FLIP 与列计数弹跳、分段控件回弹、展开详情与筛选条淡入；新增 4 项回归测试 |
| 1.12.1 | 动效系统与三档动效设置（标准 / 轻柔 / 关闭）；手机 Offer 对比改卡片布局；时间轴改时间正序并显示「第 N 轮」；渠道转化条改叠加比例；新增 3 项回归测试 |
| 1.12.0 | 下一场常驻倒计时（Mac 菜单栏 / Android 通知 / iOS 本地通知）、会议信息与一键入会、投递阶段看板、Offer 对比表、公司进度时间轴、渠道与简历版本转化、手机左滑操作、PNG / PDF 分享卡片 |
| 1.8.0 | 移动端卡片看板、未来七天与快捷筛选、组合搜索、日程冲突提示、待办搜索与进度、三端统一版本及构建发布流程 |
| 1.11.0 | 星海面试气泡品牌图标，统一 macOS、Android、iOS 视觉识别 |
| 1.10.0 | 岗位快照、准备清单、面试方式与地点、逐轮复盘和检索 |
| 1.9.1 | 期限优先排序、中文日期识别、跨年预览、待办恢复与撤销、桌面完成按钮 |
| 1.9.0 | 面试联系人资料、CSV 往返、跟进待办关联、逾期提醒筛选、结果分布与通过率复盘 |
| 1.7.0 | 单击编辑与撤销、多选筛选、待办完成／重开、Android 系统备份入口；Mac 与 iOS 同步看板页面 |
| 1.6.0 | 手机端二轮：四类底部面板统一、设置上下排、筛选取向与完成按钮、状态三列高亮、日期顶对齐、时间右对齐、极简 28dp / 总览 50dp、整行详情、96dp 底部留白、滚动条隐藏 |
| 1.5.0 | 手机端重构：底部五页签、发丝分隔的扁平列表、极简 30dp 单行、设置改底部面板、搜索收纳、长按菜单；总览日期跨行对齐今天高亮 |
| 1.4.0 | 手机端三列布局、悬浮新增、待办重排、浅色状态栏跟随 |
| 1.3.x | 极简与明细视图、同类连线可编辑、数据导入导出与撤销 |

## 已知限制

- iOS 包未签名，必须自签；免费 Apple ID 签名的描述文件 7 天过期，到期需重签。
- 分享图片 / PDF 在 Mac 与 Android 保存文件，在 iOS 通过系统分享面板转存到「文件」或 AirDrop。
- 手机端不显示桌面端的连线编辑弹层，连线颜色和线型在 Mac 上调整。

---

## English

**Caiyu Interview** keeps every interview round in one place: when it is, which stage it is, what was asked, how it went, and what still needs a follow-up. It runs on macOS, iOS and Android from a single `index.html`.

### Download

macOS 13+ · Apple Silicon (M1 or later); Android 7.0+; iOS 15+.

| Platform | Download | Requirements |
| --- | --- | --- |
| macOS | [`CaiyuInterview-1.12.3.dmg`](https://github.com/cykx-ok/interview-board-mac/releases/download/v1.12.3/CaiyuInterview-1.12.3.dmg) | macOS 13+ · Apple Silicon (M1 or later) |
| Android | [`CaiyuInterview-1.12.3-Android-preview.apk`](https://github.com/cykx-ok/interview-board-mac/releases/download/v1.12.3/CaiyuInterview-1.12.3-Android-preview.apk) | Android 7.0+ |
| iOS | [`CaiyuInterview-1.12.3-unsigned.ipa`](https://github.com/cykx-ok/interview-board-mac/releases/download/v1.12.3/CaiyuInterview-1.12.3-unsigned.ipa) | iOS 15+, self-sign required |

[All three 1.12.3 builds](https://github.com/cykx-ok/interview-board-mac/releases/tag/v1.12.3) · [1.12.3 release notes](发布说明-1.12.3.md) · [1.12.2 release](发布说明-1.12.2.md)

**macOS**: open the DMG and drag the app to Applications. The build is not notarized by Apple, so the first launch may be blocked. The installer targets Apple Silicon (M1 or later) only — **there is currently no Intel build**.

**Android**: the preview build keeps its data separate from release builds. Signatures may differ between builds, so confirm your JSON backup is readable before upgrading, and do not uninstall the old version outright.

**iOS**: the IPA in this repo is **unsigned** — there is no paid developer certificate behind this project. Re-sign it with your own Apple ID (Sideloadly, AltStore, TrollStore or a free Xcode account), or open `iOS/CaiyuInterview.xcodeproj`, change the bundle identifier and run it from Xcode.

### Features

**New in 1.12.3**

- **Next-up reminders are off by default.** A fresh install no longer places a menu-bar icon on macOS, does not post an ongoing Android notification, and does not schedule an iOS local notification. Settings → Reminders → "Next-up countdown" starts off.
- **The Mac menu-bar icon is created on demand.** Enabling the switch creates the menu-bar icon and countdown; turning it off removes the icon immediately.
- **Closing the window quits when the icon is off.** With no menu-bar icon, closing the main window terminates the app instead of leaving a hidden background process; with the icon enabled it stays in the menu bar.

**New in 1.12.2**

- **Overlay and form exits.** Offer comparison, conversion, timeline, share cards and entry forms fade or slide out on close instead of vanishing; the settings drawer also keeps its slide-out visible.
- **Board card FLIP.** Moving a card to another stage — drag or Move — glides it from the old slot to the new one and bumps the target column count.
- **Segmented control pop.** Minimal / Overview / Detail plus theme, density, motion and company-tint segments pop on selection.
- **Expanded details and filter bars.** Multi-round detail blocks fade in on desktop; the filter panel and active-filter summary fade in.
- **Motion Off still instant.** Exits and board moves complete immediately with no JS animation when motion is Off or the OS asks for reduced motion.

**New in 1.12.1**

- **Motion system.** Overlays and bottom sheets slide in, views lift on switch, the next-up dot breathes, conversion bars grow, timeline nodes appear in order, share cards pop when switching, themes cross-fade and buttons press in. Cards lift on hover and tilt while dragging.
- **Three motion levels.** Settings → Appearance → Motion: Standard / Soft / Off; the OS "Reduce Motion" setting turns everything off automatically.
- **Mobile Offer comparison as cards.** Company and role on the left, total on the right; Base, bonus, equity, city and priority each get their own label — no more squeezed columns at 390 px.
- **Chronological company timeline.** Applied → online test → round 1 → round 2, top to bottom, with rounds labelled "Round N".
- **Conversion bars overlay instead of add.** Blue is the interview rate, green is the offer share drawn on top of it.

![Mobile Offer comparison cards](screenshots/1.12/手机-Offer对比.png)

**New in 1.12.0**


- **Always-on Next-up countdown.** Pinned home card with time remaining. Turning on Settings → Reminders → "Next-up countdown" (off by default) adds the live macOS menu-bar countdown that survives closing the window, the ongoing Android notification with pre-start alert, and the iOS local notification.
- **Meeting details and one-tap join.** Store platform, meeting ID and link per interview; join or copy ID/link from the card, the Mac menu bar or an Android notification action.
- **Application stage board.** Wishlist → Applied → Interviewing → Offer → Closed; add, edit, drag or Move cards with auto-save; mobile auto-focuses Interviewing.
- **Offer comparison.** Base, bonus, equity and priority stars side by side, with computed totals and the top package highlighted.
- **Company timeline.** Applied → online test → each round → offer as one vertical timeline.
- **Source / résumé conversion.** Interview and offer rates per channel and résumé version.
- **Swipe actions on mobile.** Change result, schedule next round, delete — with undo.
- **PNG / PDF share cards.** Overview, timeline or offer comparison, optionally with company names hidden; saved to Downloads on Mac and shared through the system sheet on mobile.

![Move a card to Offer, compare offers and build a share card](screenshots/1.12/01-看板与Offer对比.gif)

**Core features**

- **Local-first.** No account, no network, no telemetry. Everything lives in a JSON file on macOS and in WebView `localStorage` on mobile.
- **Three views, one dataset.** *Minimal* for scanning a day, *Overview* for comparing companies, *Detail* for writing up notes after a round.
- **Chained rounds.** Interviews at the same company and department are linked with a dashed line and an arrow pointing at the later round; colour and line style are editable per group.
- **Next-round button.** `⋯ → 安排下一轮` reuses company, department and role, bumps the round number, and leaves the previous questions and feedback behind.
- **Filtering.** Multi-select companies, rounds, statuses and a date range; groups are OR-ed internally and AND-ed with each other.
- **Mobile-first iteration.** Weekly follow-up, multi-keyword search, interview overlap warnings, task progress and one-tap date shortcuts.
- **Dark by default.** Deep-sea theme out of the box, one click to light mode; the macOS title bar follows the theme.

### Screenshots

![macOS overview in the deep-sea theme](screenshots/mac-overview.jpg)

| Desktop Offer comparison | Source / résumé conversion | Company timeline |
| --- | --- | --- |
| ![Offer comparison](screenshots/1.12/桌面-Offer对比-深色.png) | ![Conversion](screenshots/1.12/桌面-渠道简历转化.png) | ![Timeline](screenshots/1.12/桌面-公司进度时间轴.png) |

| Mobile swipe | Mobile board | Offer share card |
| --- | --- | --- |
| ![Mobile swipe](screenshots/1.12/02-手机左滑与看板.gif) | ![Mobile board](screenshots/1.12/手机-看板-深色.png) | ![Offer share card](screenshots/1.12/分享卡片-Offer对比.png) |

<details>
<summary>macOS demo GIF · filtering, feedback, next round</summary>

![macOS demo: switch views, multi-select filters, expand a record, schedule the next round](screenshots/mac-demo.gif)

</details>

Screenshots on mobile are recorded from the real page in a browser viewport at 412×842; all data is fictional.

### Build

`bash 源码/build.sh` builds the macOS app with the system Swift toolchain. `bash 安卓/build_android.sh` creates a separately installable debug APK with `aapt2` + `javac` + `d8` + `apksigner` — no Gradle, no network after tools are installed. The iOS target builds with `xcodebuild -project iOS/CaiyuInterview.xcodeproj`.

### How it is put together

| Platform | Shell | Storage |
| --- | --- | --- |
| macOS | Swift + WKWebView (`源码/app.swift`, 1 native channel for save / export / confirm) | `~/Library/Application Support/面试记录小助手/data.json` |
| iOS | UIKit + WKWebView (`iOS/CaiyuInterview/`) | WebView `localStorage` |
| Android | Java + WebView (`安卓/`) | WebView `localStorage` |

Narrow screens drop the sidebar for a five-tab bottom bar (all / to-do / upcoming / passed / rejected), keep the minimal table as the default, and never scroll sideways.

### Privacy & data

- Local-first, no account, works offline, no third-party dependencies: no account, no network calls, no telemetry.
- For compatibility with older versions, macOS keeps using `~/Library/Application Support/面试记录小助手/data.json`. Do not edit it from both old and new apps at once; quit the app and back the file up before switching machines.
- iOS and Android data lives in each app's WebView and is wiped when the app is uninstalled. On versions that support it, use Settings → export JSON backup and restore on the new device.
- Data management exports JSON and CSV. CSV export ignores filters; importing overwrites all interview records after confirmation and leaves to-dos alone.
- Delete, import and clear can be undone before the notice disappears. Back up before anything important.

### Numbers in the demo

22 records total, 12 already interviewed, spread over 16 companies. Status buckets overlap on purpose: "went all the way" counts companies, not rounds, so the buckets must not be summed.

### Changelog

| Version | Main changes |
| --- | --- |
| 1.12.2 | Overlay/form exit animations, settings drawer slide-out, board-card FLIP with column-count bump, segmented control pop, expanded details/filter bar fade-in; 4 new regression tests |
| 1.12.1 | Motion system with three levels (Standard / Soft / Off); mobile Offer comparison redesigned as cards; chronological timeline with "Round N"; conversion bars overlay proportions; 3 new regression tests |
| 1.12.0 | Always-on Next-up countdown (Mac menu bar / Android notification / iOS local notification), meeting details with one-tap join, application stage board, Offer comparison table, company timeline, channel and résumé conversion, mobile swipe actions, PNG / PDF share cards |
| 1.8.0 | Mobile card board, next-seven-days and quick filters, combined search, schedule conflict warnings, to-do search and progress, one version across all three platforms plus the build/release flow |
| 1.11.0 | Deep-sea interview-bubble brand icon, one visual identity across macOS, Android and iOS |
| 1.10.0 | Role snapshots, preparation checklists, interview format and location, per-round review and search |
| 1.9.1 | Deadline-first sorting, Chinese date parsing, cross-year preview, to-do restore and undo, desktop done button |
| 1.9.0 | Interview contact records, CSV round-trip, linked follow-up to-dos, overdue reminder filter, result distribution and pass-rate review |
| 1.7.0 | Click-to-edit and undo, multi-select filters, to-do done/reopen, Android system backup entry; Mac and iOS share the board page |
| 1.6.0 | Mobile round two: four unified bottom panels, stacked settings, oriented filters with a done button, three-column status highlight, date top-aligned, time right-aligned, minimal 28dp / overview 50dp, full-row detail, 96dp bottom padding, hidden scrollbars |
| 1.5.0 | Mobile rework: five bottom tabs, flat list with hairline separators, 30dp single row in minimal, settings as a bottom panel, search tucked away, long-press menu; overview dates align across rows with today highlighted |
| 1.4.0 | Three-column mobile layout, floating add, to-do reordering, light status bar follows the theme |
| 1.3.x | Minimal and detail views, editable links between similar entries, data import/export and undo |

### Known limits

- The iOS build is unsigned and must be self-signed; a free Apple ID profile expires after 7 days and needs re-signing.
- Share images and PDFs are saved to disk on macOS and Android; on iOS they go through the system share sheet to Files or AirDrop.
- The mobile layout does not show the desktop link-editing popover; link colour and line style are adjusted on Mac.

## MIT

MIT. See [LICENSE](LICENSE).

[使用说明](使用说明.md) · [用箭头看清面试流程，用筛选找到下一步](https://cykx-ok.github.io/posts/11/) · [博客项目页](https://cykx-ok.github.io/#project-interview-board-mac)