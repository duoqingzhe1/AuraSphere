# AuraSphere · 灵境 2.2.0 工程交接

## 1. 版本与验收范围

- `2.2.0` 的入口是 `src/index.html` 和 `src/ui/app.mjs`。发布文件为 `dist/index.html`，以 `package.json` 的 `homepage` 为分享基址。分支部署时请先核对这个地址。
- 49 项单测覆盖音频、渲染、配方、标签布局、本地记录、选图、手机取景、雨效与导航动画。用支持 WebGL2 的浏览器直接打开本地文件验证，三视口为 1440×900、1920×1080、390×844。两种主题都以 2× 像素密度检查，另外检查 1280×720、1024×768 与 800×700 同时展开琴垫和抽屉的布局。
- 验收参考值为 1440×900 默认状态下约 79.2% 风景无遮挡，标题及计时对比度目标 ≥7∶1，主要按钮 ≥4.5∶1。对比度以明暗背景与 CSS 色值估算，未覆盖每个光效像素或各平台辅助技术。
- E2E 分开计量首个 WebGL2 程序编译链接（<1000 ms）和页面导航到接口就绪（<4500 ms）。两者受图形驱动和机器负载影响。Canvas 2D 降级可以使用，但无法代替 WebGL2 验收。
- Pages 工作流自动执行单测、打包、公开文件检查和产物一致性校验。图形、声音与交互验收在推送前本地执行。

### 2.2.0 新增两处雨景

- 首次进入为「江南檐雨」。选景顺序取自 `src/index.html` 的标签，接着是「山居有猫」和原六景。`mix-recipe.mjs` 格式仍为 v1，新增编号 6 和 7，旧编号 0 至 5 保持原义。旧版应用不识别新增编号。重复选择当前场景时保留混音。
- `quiet-weather.mjs` 管理瓦尖和叶梢的落水。檐下近景的水珠随重力加速，池中细雨使用 `pond.mjs` 的轨迹和倒影扰动。室内画面按窗框、猫和家具的位置限定雾与雨的范围。换底图需重标瓦尖、岸线和遮挡区。`framing.mjs` 的取景点与桌面、窄屏收合、窄屏展开和沉浸状态一起检查。
- `dsp-channels.mjs` 和 `spatial-mixer.mjs` 处理雨滴短声、左右分布、室内外滤波和场景间过渡。两景预设打开雨与风，旋律和双耳节拍关闭。页面与配方载入时都不主动发声。
- `scene-view.mjs` 和 `scene-view.css` 提供八景缩略图、手机「调时」和沉浸控制。指针停止约 2.85 秒后控件开始隐去，隐藏时不可聚焦或点按。Tab 导航保持可见，弹窗优先处理按键。触摸滑动拦截限于沉浸画布，以保留下一次点按。检查连续换景和快速回切时的焦点、混音与计时状态。
- 无 WebGL2 时使用 Canvas 2D。单个自定义程序编译失败时尝试用基础材质显示底图，切换到其他场景后可恢复动画。请勿用静帧回退结果替代动态验收。

### 2.1.3 雨景和玻璃交互

- `pond.mjs` 在 1672×941 底图坐标里计算雨滴飞行、触水时刻、透视与衰减。每滴雨的轨迹和波纹共用落点，波纹位置与帧率无关。点按和琴音也走同一套水面投影。
- `pond-gl.mjs` 以实例化绘制生成带正负坡度、雨丝和水花的纹理，竖向按 2 倍采样。`webgl-scenes.mjs` 中的京都着色器按岸线、远近和灯影区域取样，压低底图已有的静态圆环，按坡度扰动倒影。离开池景或开启减少动态效果时释放缓冲。更换京都底图需同步校对岸线和灯影位置。
- `rain-2d.mjs` 在 Canvas 2D 上使用同样的轨迹，简化为水面分条偏移和分段反光。`rainOnPane` 继续负责微雨窗景的玻璃折射。六张原始 WebP 保持不变。
- `surfaces.mjs` 的 `moveLens` 在快速切换时从当前位置重新计算选中标记轨迹。`bindGlass` 处理悬停、键盘聚焦与触摸反馈。模糊半径为 28 CSS 像素。用户要求减少动态效果时，禁用雨景动画、滑块回弹、扫光与接触光晕。使用减少透明度模式时保留实底。
- `qc/weather-checks.cjs` 比较两个时间点的实际输出，检查雨景运动、静止分支和上下导航栏触屏点击后的标记位置。

## 2. 模块架构与核心契约（改代码前必读）

### 2.1 音频与交互乐器层（`src/audio/`）
- **`dsp-channels.mjs`**：6 轨有机自然拟音（`rain` / `tide` / `wind` / `hearth` / `vinyl` / `chime`）物理合成、等功率方位映射 `computeSpatialAcousticParams`、颂钵泛音 `playCompletionBowl`。
- **`generative-composer.mjs`**：四心境（`zen` / `lofi` / `cosmos` / `off`）确定性种子马尔可夫和弦状态机、四档双耳心流波（`alpha` / `beta` / `theta` / `delta`）。维护实时 `_liveChordIndex` / `_liveChordName`，通过 `getHarmonyContext(octaveShift)` 向琴垫提供当前活跃和弦与合法音级集合。
- **`harmonia-instrument.mjs`**：零错音 8 弦调式映射 `resolveHarmoniaScaleVoicing`（键位 `a/s/d/f/g/h/j/k`；`mood === 'off'` 自动回退 `'zen'` D 五声；保证 100% 音级属于 `scalePitchClasses`）与三音色物理合成 `synthesizeHarmoniaPluck`（`crystal-harp` / `felt-piano` / `warm-rhodes`）。
- **`sleep-ritual.mjs`**：`computeSleepFadeEnvelope(elapsedSec, totalSec)` 提供音频与画面亮度双通道严格单调指数衰减及终点精确归零；`SleepRitualController` 负责 `15 / 30 / 60m` 计时推进与 `wake()` 唤醒恢复。
- **`spatial-mixer.mjs`**：`SpatialAudioEngine` 统一编排圣堂立体声卷积混响、64 频段 FFT 响应式能量、环境声独立门控 `_ambientDryGate / _ambientWetGate`（保障背景静音时抚弦照常清澈发声）、非破坏性助眠音量乘子 `setSleepVolumeMultiplier` 与自定义混音 JSON 存取。

### 2.2 场景与视觉特效层（`src/worlds/`）

- `src/scenes/` 保存八幅 AI 生成的 1672×941 WebP 图片。`scene-photos.mjs` 负责解码，esbuild 将数据直接写入离线包。`abyssal-glow.webp` 是 03A 蓝洞银鱼，`tests/aura-photos.test.mjs` 校验它的 SHA-256。原六景的 ID 和配方格式沿用 2.1.0。
- `framing.mjs` 以原图左上为原点。桌面和沉浸模式等比铺满，窄屏常态在导航与计时舱之间取景，图像上下缘在玻璃下渐隐。竖屏明信片从可见主体处取景。调整手机计时舱高度时同步检查取景。
- WebGL2 保留当前转场所需的纹理，按需上传并在图形上下文恢复后重新加载。Canvas 2D 使用相同的底图与取景，保留切景、触控和渐暗，天气细节有所简化。
- **`circadian-sky.mjs`**：`computeCircadianProfile(minutesOfDay)` 使用周期保单调三次 Hermite 插值（`0` 与 `1440` 精确闭合），输出 `daylight`、`nightFactor`、`solarWarmth` 与三维色温乘子 `skyTint`；`CircadianSkyController` 管理 `auto`（本机时钟同步）与 `manual` 拖拽模式。
- **`webgl-scenes.mjs`**：`LivingWorldRenderer` 采用 **8 套按场景独立惰性编译的 GLSL ES 3.00 片元着色器**（`SCENE_FRAGMENT_SHADERS[0..7]`），配合硬件 Alpha 双通叠化实现 `1.8 s` 融景切换；内置 `RippleRingBuffer(8)` 与 `BloomRingBuffer(6)` 驱动场景的触音反馈；支持 `setCircadianProfile`、`setSleepBrightness` 及 Canvas 2D 降级渲染。
- **`stardust-trail.mjs`**：`StardustTrailRenderer` 预分配 `128` 粒子池 + `22` 节点丝带队列，并预烘焙 3 枚 `64×64` 六阶径向高斯柔光离屏精灵（零每帧 GC），通过 `recordPointer`（含 `> 140px` 跳点自动断笔）与 `spawnHarmoniaBurst` 渲染星尘轨迹。
- **`breathing-geometry.mjs` & `postcard-renderer.mjs`**：八瓣虹彩 $C^1$ 连续呼吸花朵与 `1600×1000` 声音明信片 2.0 离屏合成器（叠加 `worldCanvas` + `stardustCanvas` + 昼夜天光印记 + 6 轨混音星群）。

### 2.3 界面编排与 E2E 调试契约（`src/ui/` & `src/styles/`）
- **`app.mjs`**：通过 `requestAnimationFrame` 主循环协调音频 FFT、WebGL2 世界、星尘层、旋钮环、微波形与助眠状态，并在 `window.__AURASPHERE__` 暴露全量确定性查询与控制接口（`getState`、`setWorld`、`setTheme`、`openDrawer`、`setZen`、`openSpotlight`、`setHarmoniaOpen`、`playHarmonia`、`setHarmoniaVoice`、`setCircadianMinutes`、`setCircadianPreset`、`setCircadianAuto`、`setSleepRitual`、`advanceSleepForTest`、`wakeFromSleep`、`traceStardust`、`generatePostcard` 等）。修改 UI 结构时务必保持此契约向后兼容，确保 `qc/aurasphere-e2e.cjs` 稳定运行。
- **`harmonia-pad.mjs`**：管理 8 弦液态玻璃琴垫的 `pointerdown` 发声、`pointermove` 横向跨弦滑奏与全局 `A–K` / `P` 键盘事件（严格过滤输入框、模态框打开态、修饰键与 `e.repeat`）。
- **`spatial-radar-dial.mjs`**：60 刻度阳极氧化计时旋钮（支持方向键无障碍调节）、360° 混音星图（按距离选取避开声源与相邻标签的空位）与底坞 5 柱微波形。
- **`ritual-drawers.mjs` & `spotlight-zen.mjs`**：右侧四大抽屉单开互斥、呼吸助眠面板、本机灵感胶囊持久化、声音明信片模态框、`⌘K` 全局指令与 `Z` 键沉浸模式。

---

### 2.4 分享、持久化与窗口行为

- `mix-recipe.mjs` 定义 v1 格式。`#mix=1.` 后接 72 位 Base64url，解码后为 54 字节。枚举顺序与轨道顺序已固定，数值使用大端无符号 16 位整数，天光精确到分钟，音量与位置精确到小数点后四位。更改格式应增加版本号并保留旧解码器。
- `recipe-dialog.mjs` 处理剪贴板写入、选中回退、手动粘贴和地址片段变化。先完成长度、版本、枚举、数值范围检查，再整体应用。禁止序列化整份状态或把本机路径拼入链接。不要在收到配方时启动播放。打开网页需要下载 HTML，配方无后台存储，离线使用可直接粘贴配方码。
- `focus-history.mjs` 按本地日历归集，最多保留最近 12 项明细，日合计另存。2.0 演示行不计入统计，能识别日期的旧记录按完成日恢复。更早的已淘汰条目无法推算。计时使用实际时间差，后台页面如被浏览器冻结，恢复运行后再更新，不保证后台准点发声。
- `surfaces.mjs` 管理玻璃高光、抽屉手势及不可见窗口的 `inert` 状态。检查弹窗 → 抽屉 → 琴垫逐层退出，尤其是焦点归还。手机抽屉标题可以下拉，正文滚动和推子分别处理。明信片画框保留 2.0 版式标识，应用版本从构建元数据读取。
- `SpatialAudioEngine.getState().channels` 是按声轨名索引的对象，星图使用这一份。公开调试接口 `window.__AURASPHERE__.getState().channels` 继续返回数组。颂钵与琴垫可以独立使用主总线，不会打开背景声，仍受总音量和助眠倍率控制。

## 3. 工程与视觉约束

1. **严禁合并 8 个 WebGL2 场景为单一巨型片元着色器**
   - Windows 浏览器底层 ANGLE D3D11（`D3DCompiler_47`）会将大一统 `main()` 内的多场景分支与循环全量内联展开，导致冷启动 `linkProgram` 阻塞超 30 秒。必须保持「单场景独立 `WebGLProgram` 按需惰性编译 + 硬件 Alpha 混合转场」架构，且单个着色器新增绽放循环不得嵌套分形噪声调用。
2. **水面与天空空间透视一致 + 切换世界清空瞬态缓冲**
   - `京都夜雨` 等带地平线透视的场景中，水面涟漪必须锚定在 `uv.y < horizon` 平面并施加俯视椭圆透视压缩，不得在夜空绘制屏幕空间正圆；`LivingWorldRenderer.setWorld()` 切换目标世界时务必清空 `blooms` 缓冲防止跨场景光影残留。
3. **星尘粒子必须使用径向高斯柔光精灵而非硬边实心圆**
   - 在透明画布上用半透明实心 `ctx.arc` 叠加会在亮色极光或水面上形成暗灰硬边伪影；新增任何星尘或光效粒子一律沿用边缘 `alpha = 0` 的径向高斯离屏精灵并采用 `lighter` 光学加色混合。
4. **弹簧滑块（`.pill-glider`）与主题切换零残影守卫**
   - `immediate` 切景时同步临时置 `glider.style.transition = 'none'` 并强制回流刷帧；切主题时通过 `html.theme-switching` 冻结过渡一帧；CSS 需列明参与过渡的属性。
5. **空间留白、触控热区与纯离线契约**
   - 桌面常态悬浮舱占比严控 `<= 22%`（`>= 78%` 无遮挡动态风景）；移动端 `390×844` 所有主控按钮与 8 根触控琴弦必须满足 `>= 44×44 px` 且整页横向溢出 `0 px`；全仓保持严格 `LF` 行尾、0 Emoji 图标、0 外部网络资源与 0 构建冗余依赖。

---

## 4. 变更验收

在 Git 工作区使用 Node.js 22。可用 `PLAYWRIGHT_PATH` 和 `EDGE_PATH` 配置已安装的 Playwright 与浏览器，`AURASPHERE_SHOT_DIR` 可指定新的截图目录。

```bash
npm install --no-audit --no-fund --package-lock=false
npm test
npm run build
npm run check:public
npm run check:e2e
npm run check:scenes
npm run check:weather
npm run check:quiet
git diff --check
```

`qc/verify-public.cjs` 查验跟踪文件、未忽略的新文件及产物，包括 LF、私人路径、凭据格式、PNG 文本元数据、WebP 单帧结构、内嵌图与源文件一致性、离线策略与外链资源。提交前再人工检查文件清单、截图内容与 Git 作者信息。保留 `default-src 'none'`、`connect-src 'none'`，脚本与样式内联，图片和媒体使用 data 或 blob。浏览器验收需 0 个外部请求、0 个页面错误、19 张截图。截图和本机运行日志不要直接提交，公开展示图由人工从全新浏览器环境挑选。

`qc/scene-checks.cjs` 用两种渲染方式分别测试八个场景的宽屏和竖屏输出，每种方式另测三次竖屏沉浸。恢复 WebGL2 上下文后复测三景。共 41 次像素抽样，单次 RGB 平均绝对偏差须小于 16（每通道满量程 255）。如需留图，设置 `AURASPHERE_SCENE_DIR` 为空目录。该检查允许昼夜光效产生小幅亮度差异。

`qc/quiet-checks.cjs` 在 2× 竖屏和桌面检查九个界面状态，包含连续手势、快速点选、键盘、计时、选景后的焦点、旧配方与新配方。另用故意失败的场景程序检查静帧回退与切出后的恢复。可将 `AURASPHERE_QUIET_DIR` 指向空目录保存九张截图。竖屏触摸由浏览器模拟，发布前有条件可在手机上复核地址栏伸缩、安全区与性能。

## 5. 后续候选方向

1. **WebMIDI 外接电钢与 MIDI 控制器支持**：通过浏览器原生 `navigator.requestMIDIAccess()` 将实体 MIDI 键盘接入 `SpatialAudioEngine` 与八景 `BloomRingBuffer`，实现真实力度曲线演奏与空间光影联动。
2. **灵境琴垫自定义调式扩展与录制循环乐句（Ambient Looper）**：在 `harmonia-instrument.mjs` 中新增日本平调子（Hirajoshi）、多利亚（Dorian）等调式与 4–8 小节轻柔空间循环叠录，适合长时间冥想伴奏。
3. **PWA 离线安装与原生桌面端封装**：为 GitHub Pages 部署补充轻量 Service Worker 与 Web App Manifest，或基于 Tauri 将 `dist/index.html` 封装为带全局快捷键与系统托盘控制的轻量桌面端应用。
