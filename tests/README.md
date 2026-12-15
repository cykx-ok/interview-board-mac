# 本地回归

安装依赖后，另运行 `node --test tests/endurance.mjs` 做一小时耐久测试。用 `CAIYU_MINUTES=2 node --test tests/endurance.mjs` 可快速排查环境。每轮使用独立离线上下文，检查屏宽、期限筛选、完成操作与刷新恢复；日志依次记录 UTC 时间、轮次、宽、高、待办数量和累计失败数。

需要 Node.js 20+。在仓库根目录运行 `npm ci --prefix tests && npm test --prefix tests`。macOS 优先用本机 Chrome；也可以设 `CAIYU_BROWSER_PATH` 指向兼容 Chromium。没有本机 Chrome 时，在 `tests/` 中运行 `npx playwright-core install chromium`。可用 `CAIYU_BROWSER=webkit` 搭配 `npx playwright-core install webkit` 检查 WebKit。测试只写临时浏览器数据，不触碰真实记录。

浏览器覆盖 320px、390px、820px 和桌面窗口、离线启动、添加与编辑、时间排序、筛选统计、主题、待办、数据持久化和备份往返。把 `CAIYU_TEST_HTML` 指向 `unzip -p` 提取出的 APK `assets/index.html`，可以验证真正打包的页面。

## 双引擎与清单压力测试

`CAIYU_EDITS=200 node --test --test-name-pattern='同一会话' tests/preparation-loop.mjs` 在同一浏览器上下文中反复修改一条复盘，每五次恢复到本组第一次保存的快照，刷新后对照整组面试与待办。200 次编辑对应 40 次恢复。将用例名改为 `竖屏输入` 可单独验证四组竖横屏切换。两种场景都支持下列引擎和页面参数。

- Chromium 使用浏览器离线模式，并拦截、记录和拒绝所有 HTTP(S) 请求。Playwright WebKit 26.0 的离线模式也会阻止 `file:` 导航与本地 FileReader，因此 WebKit 保持浏览器联网标志，仍拦截 HTTP(S)，只要页面尝试联网就判失败。它不等同于飞行模式真机验证。
- `CAIYU_BROWSER=webkit npm --prefix tests test` 运行同一套测试。要测试 IPA 内置页面，先 `unzip -p "$IPA" Payload/CaiyuInterview.app/index.html > "$TMPDIR/caiyu-ios.html"`，再设置 `CAIYU_TEST_HTML="$TMPDIR/caiyu-ios.html"`。
- `CAIYU_CYCLES=6 node --test tests/preparation-loop.mjs` 跑 54 组，覆盖 9 种宽度、3 种布局、2 种主题。每组检查长职位、复盘摘要、一键全选与清空、单项选择、保存、刷新和页面宽度。把次数改成 60 可跑 540 组。
- `CAIYU_MINUTES=120 node --test tests/endurance.mjs` 单独运行两小时待办耐久测试。对固定版本验证时将 `CAIYU_TEST_HTML` 指向只读安装包页面，避免开发中的修改影响后续轮次。

## 安卓原生检查

在 Android 设备或模拟器中安装 `build/android/CaiyuInterview-debug.apk`。调试包标识为 `com.kasa.caiyu.debug`，与正式版互不覆盖。不要用真实记录做清空或导入测试。

Android 模拟器上的自动化烟测：`CAIYU_SERIAL=emulator-5554 node tests/android-smoke.mjs`。需要 Node.js 22+（原生 WebSocket）、`adb` 和已安装的调试包；`ADB` 可以指定绝对路径。长测加 `CAIYU_SOAK_SECONDS=3600`，每轮验证返回前台或重启后记录和主题仍在，测试只使用合成面试记录。

- 离线新增面试，收起键盘，再按系统返回；有未保存改动时应询问是否放弃。分别选择继续编辑和放弃，验证不误存、不退出应用。
- 从设置导出 JSON 和 CSV。系统保存器中分别取消和保存，检查只有写入成功后提示成功，且文件能由编辑器读到。再从设置恢复 JSON，依次验证无效文件、取消替换、恢复、撤销、重启后持久化。
- 用浅色、深海、跟随系统各试一次，检查状态栏与底部导航对比度。调大系统字体、切换三键/手势导航，横竖屏切换后确认底部栏可点击，键盘不会盖住保存按钮。
- 复验升级兼容性要用同一应用标识和签名的旧、新测试包；不能用调试包覆盖正式发布版。需要从正式版迁移时由用户手动导入备份。
