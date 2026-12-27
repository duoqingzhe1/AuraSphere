# AuraSphere · 灵境 2.0 工程交接与后续演进手册（HANDOFF）

> 本手册面向接手维护、二次开发或迭代 `v2.1 / v3.0` 的工程师与协作代理，完整记录当前已验证基线、模块边界契约、必须死守的性能与美学红线、测试验收流程及下一阶段演进路线。

---

## 1. 当前版本基线与已验证指标（`v2.0.0`）

| 维度 | 当前基线状态 | 验证命令 / 证据来源 |
| :--- | :--- | :--- |
| **应用版本** | `2.0.0`（`package.json` + 单文件构建 `dist/index.html`，约 `325 KB`） | `npm run build` |
| **单元测试** | **20 / 20 全部通过**（`aura-core.test.mjs` 10 项 + `aura-worlds.test.mjs` 10 项） | `npm test` |
| **离线安全策略** | `CSP: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:;`；`0` 外链请求 | `tools/build.mjs` + `qc/aurasphere-e2e.cjs` |
| **三视口双主题 E2E** | `1440×900 @2x`、`1920×1080 @2x`、`390×844 @2x` × 双光学主题全绿；冷启动 `~1.5 s`；常态无遮挡画幅 `80.3%`；`errors = 0` | `npm run check:e2e` |
| **光学对比度基线** | 曜石暗夜主文字 `18.26:1` / 晨雾凝脂主文字 `17.00:1`（全项 WCAG AAA）；双主题主按钮 `5.43:1` | `src/styles/tokens.css` + `qc/aurasphere-e2e.cjs` |
| **CI 与在线预览** | GitHub Actions 自动执行单测、单文件构建、红线校验并部署至 GitHub Pages | `.github/workflows/ci-and-pages.yml` |

---

## 2. 模块架构与核心契约（改代码前必读）

### 2.1 音频与交互乐器层（`src/audio/`）
- **`dsp-channels.mjs`**：6 轨有机自然拟音（`rain` / `tide` / `wind` / `hearth` / `vinyl` / `chime`）物理合成、等功率方位映射 `computeSpatialAcousticParams`、颂钵泛音 `playCompletionBowl`。
- **`generative-composer.mjs`**：四心境（`zen` / `lofi` / `cosmos` / `off`）确定性种子马尔可夫和弦状态机、四档双耳心流波（`alpha` / `beta` / `theta` / `delta`）。维护实时 `_liveChordIndex` / `_liveChordName`，通过 `getHarmonyContext(octaveShift)` 向琴垫提供当前活跃和弦与合法音级集合。
- **`harmonia-instrument.mjs`**：零错音 8 弦调式映射 `resolveHarmoniaScaleVoicing`（键位 `a/s/d/f/g/h/j/k`；`mood === 'off'` 自动回退 `'zen'` D 五声；保证 100% 音级属于 `scalePitchClasses`）与三音色物理合成 `synthesizeHarmoniaPluck`（`crystal-harp` / `felt-piano` / `warm-rhodes`）。
- **`sleep-ritual.mjs`**：`computeSleepFadeEnvelope(elapsedSec, totalSec)` 提供音频与画面亮度双通道严格单调指数衰减及终点精确归零；`SleepRitualController` 负责 `15 / 30 / 60m` 计时推进与 `wake()` 唤醒恢复。
- **`spatial-mixer.mjs`**：`SpatialAudioEngine` 统一编排圣堂立体声卷积混响、64 频段 FFT 响应式能量、环境声独立门控 `_ambientDryGate / _ambientWetGate`（保障背景静音时抚弦照常清澈发声）、非破坏性助眠音量乘子 `setSleepVolumeMultiplier` 与自定义混音 JSON 存取。

### 2.2 生成式世界与视觉特效层（`src/worlds/`）
- **`circadian-sky.mjs`**：`computeCircadianProfile(minutesOfDay)` 使用周期保单调三次 Hermite 插值（`0` 与 `1440` 精确闭合），输出 `daylight`、`nightFactor`、`solarWarmth` 与三维色温乘子 `skyTint`；`CircadianSkyController` 管理 `auto`（本机时钟同步）与 `manual` 拖拽模式。
- **`webgl-scenes.mjs`**：`LivingWorldRenderer` 采用 **6 套按场景独立惰性编译的 GLSL ES 3.00 片元着色器**（`SCENE_FRAGMENT_SHADERS[0..5]`），配合硬件 Alpha 双通叠化实现 `1.8 s` 融景切换；内置 `RippleRingBuffer(8)` 与 `BloomRingBuffer(6)` 驱动 6 座世界专属触音奇观；支持 `setCircadianProfile`、`setSleepBrightness` 及完整 Canvas 2D 降级渲染。
- **`stardust-trail.mjs`**：`StardustTrailRenderer` 预分配 `128` 粒子池 + `22` 节点丝带队列，并预烘焙 3 枚 `64×64` 六阶径向高斯柔光离屏精灵（零每帧 GC），通过 `recordPointer`（含 `> 140px` 跳点自动断笔）与 `spawnHarmoniaBurst` 渲染星尘轨迹。
- **`breathing-geometry.mjs` & `postcard-renderer.mjs`**：八瓣虹彩 $C^1$ 连续呼吸花朵与 `1600×1000` 声音明信片 2.0 离屏合成器（叠加 `worldCanvas` + `stardustCanvas` + 昼夜天光印记 + 6 轨混音星群）。

### 2.3 界面编排与 E2E 调试契约（`src/ui/` & `src/styles/`）
- **`app.mjs`**：单一 60 FPS `requestAnimationFrame` 主循环协调音频 FFT、WebGL2 世界、星尘层、旋钮环、微波形与助眠状态，并在 `window.__AURASPHERE__` 暴露全量确定性查询与控制接口（`getState`、`setWorld`、`setTheme`、`openDrawer`、`setZen`、`openSpotlight`、`setHarmoniaOpen`、`playHarmonia`、`setHarmoniaVoice`、`setCircadianMinutes`、`setCircadianPreset`、`setCircadianAuto`、`setSleepRitual`、`advanceSleepForTest`、`wakeFromSleep`、`traceStardust`、`generatePostcard` 等）。修改 UI 结构时务必保持此契约向后兼容，确保 `qc/aurasphere-e2e.cjs` 稳定运行。
- **`harmonia-pad.mjs`**：管理 8 弦液态玻璃琴垫的 `pointerdown` 发声、`pointermove` 横向跨弦滑奏与全局 `A–K` / `P` 键盘事件（严格过滤输入框、模态框打开态、修饰键与 `e.repeat`）。
- **`spatial-radar-dial.mjs`**：60 刻度阳极氧化计时旋钮（支持方向键无障碍调节）、360° 混音星图（四象限初始分布 + 12 轮标签与异源圆点双向净空排斥）与底坞 5 柱微波形。
- **`ritual-drawers.mjs` & `spotlight-zen.mjs`**：右侧四大抽屉单开互斥、呼吸助眠面板、本机灵感胶囊持久化、声音明信片模态框、`⌘K` 全局指令与 `Z` 键沉浸模式。

---

## 3. 必须死守的工程与审美红线（历史踩坑避雷指南）

1. **严禁合并 6 个 WebGL2 场景为单一巨型片元着色器**
   - Windows 浏览器底层 ANGLE D3D11（`D3DCompiler_47`）会将大一统 `main()` 内的多场景分支与循环全量内联展开，导致冷启动 `linkProgram` 阻塞超 30 秒。必须保持「单场景独立 `WebGLProgram` 按需惰性编译 + 硬件 Alpha 混合转场」架构，且单个着色器新增绽放循环不得嵌套分形噪声调用（当前首屏编译 `< 500 ms`）。
2. **水面与天空空间透视一致 + 切换世界清空瞬态缓冲**
   - `京都夜雨` 等带地平线透视的场景中，水面涟漪必须锚定在 `uv.y < horizon` 平面并施加俯视椭圆透视压缩，不得在夜空绘制屏幕空间正圆；`LivingWorldRenderer.setWorld()` 切换目标世界时务必清空 `blooms` 缓冲防止跨场景光影残留。
3. **星尘粒子必须使用径向高斯柔光精灵而非硬边实心圆**
   - 在透明画布上用半透明实心 `ctx.arc` 叠加会在亮色极光或水面上形成暗灰硬边伪影；新增任何星尘或光效粒子一律沿用边缘 `alpha = 0` 的径向高斯离屏精灵并采用 `lighter` 光学加色混合。
4. **弹簧滑块（`.pill-glider`）与主题切换零残影守卫**
   - `immediate` 切景时同步临时置 `glider.style.transition = 'none'` 并强制回流刷帧；切主题时通过 `html.theme-switching` 冻结过渡一帧；全仓 CSS 严禁写入 `transition: all`。
5. **空间留白、触控热区与纯离线契约**
   - 桌面常态悬浮舱占比严控 `<= 22%`（`>= 78%` 无遮挡动态风景）；移动端 `390×844` 所有主控按钮与 8 根触控琴弦必须满足 `>= 44×44 px` 且整页横向溢出 `0 px`；全仓保持严格 `LF` 行尾、0 Emoji 图标、0 外部网络资源与 0 构建冗余依赖。

---

## 4. 变更验收标准流程

每次修改代码后，按以下顺序完成验收再提交：

```bash
# 1. 跑全量核心与视觉几何单测（须 20/20 全绿）
npm test

# 2. 重新打包单文件纯离线 HTML（校验 0 外部链接与纯 LF）
npm run build

# 3. 跑三视口双主题 2× Retina 无头浏览器 E2E（验证 24 项门禁与 12 张高清截图）
npm run check:e2e
```

---

## 5. 下一阶段演进路线建议（`v2.1 / v3.0` 候选方向）

1. **WebMIDI 外接电钢与 MIDI 控制器支持**：通过浏览器原生 `navigator.requestMIDIAccess()` 将实体 MIDI 键盘接入 `SpatialAudioEngine` 与六世界 `BloomRingBuffer`，实现真实力度曲线演奏与空间光影联动。
2. **灵境琴垫自定义调式扩展与录制循环乐句（Ambient Looper）**：在 `harmonia-instrument.mjs` 中新增日本平调子（Hirajoshi）、多利亚（Dorian）等调式与 4–8 小节轻柔空间循环叠录，适合长时间冥想伴奏。
3. **URL Hash 无服务器混音配方分享**：将 `serializeCustomMix()` 压缩编码进 URL `#mix=...` 片段，无需任何后端服务器即可将个人定制的「世界 + 360° 混音星图 + 昼夜时刻」通过一条链接分享给朋友。
4. **PWA 离线安装与原生桌面端封装**：为 GitHub Pages 部署补充轻量 Service Worker 与 Web App Manifest，或基于 Tauri 将 `dist/index.html` 封装为带全局快捷键与系统托盘控制的轻量桌面端应用。
