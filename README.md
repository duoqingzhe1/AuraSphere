# AuraSphere · 灵境 2.0

**Interactive Spatial Instrument & Living Sanctuary · 交互式空间乐器、24h 昼夜生成式光影声景与渐隐助眠心流桌面舱**

[![License: MIT](https://img.shields.io/badge/License-MIT-0c776c.svg)](LICENSE)
[![Offline Single-File](https://img.shields.io/badge/Offline-Single--File%20325KB-0b685f.svg)](https://github.com/duoqingzhe1/AuraSphere/releases/latest)
[![Zero External Requests](https://img.shields.io/badge/Network-0%20External%20Requests-4eead0.svg)](#离线隐私与工程红线)
[![Unit Tests](https://img.shields.io/badge/Unit%20Tests-20%2F20%20Passing-16a34a.svg)](#开发构建与测试)

> **在线即刻体验（GitHub Pages）**：<https://duoqingzhe1.github.io/AuraSphere/>
> **纯离线单文件下载**：前往 [Releases](https://github.com/duoqingzhe1/AuraSphere/releases) 下载 `AuraSphere-2.0.0-offline.html`，断网环境下双击即可在任意现代浏览器中完整运行。

![AuraSphere 2.0 冰岛极光与零错音灵境琴垫](docs/showcase/02_harmonia_aurora_meteors.png)

---

## 核心体验亮点

`AuraSphere · 灵境 2.0` 融合 **Apple visionOS 液态玻璃光学层次**、**WCAG 2.2 AAA 双全天候对比度规范** 与 **阻尼弹簧微交互物理**，在 **约 325 KB 的单一 HTML 文件**内以 **零外部音频采样、零外部字体与 CDN 请求** 实现完整的空间声景、生成式影院与交互式乐器体验：

### 1. 零错音交互式空间灵境琴垫（`Harmonia Touch & Keyboard Pad`）
- **全时键盘 `A–K` + 液态玻璃 8 弦触控滑奏**：无需懂乐理，随时敲击电脑键盘 `A / S / D / F / G / H / J / K`（在 `Z` 键沉浸影院态下依然可用），或按 `P` 键展开悬浮 8 弦琴垫点击与横向滑动抚弦（Glissando Strum）。
- **实时马尔可夫和弦调式吸附**：自动锁定当前生成式作曲器的调式与活跃和弦（`京都五声 D-Pentatonic`、`落日爵士 F-Ionian Maj9`、`极光漂浮 C-Lydian`），跨越 4 种心境 × 5 组和弦 × 8 根琴弦实现 **100% 调内协和零错音**。
- **三款纯 WebAudio 物理合成音色**：内置 **空灵琉璃竖琴（Crystal Harp）**、**静谧毛毡钢琴（Felt Piano）** 与 **落日暖电钢（Warm Rhodes）**，经由圣堂立体声卷积混响同场共鸣。
- **六世界同帧专属自然奇观绽放**：每一次触音在 6 座 60 FPS WebGL2 世界中激发专属光影奇观——`京都夜雨` 池水俯视椭圆琥珀金涟与升空流萤、`冰岛极光` 翡翠紫罗兰流星、`深海微光` 水母荧光脉冲环、`落日胶片` 35mm 宽银幕横向暖金眩光、`雪夜壁炉` 飞升暖金星火、`微雨窗景` 城市霓虹双环散景。

### 2. 24 小时昼夜天光时间轴（`Circadian Sky Scrubber`）与 60 FPS 流体星尘轨迹
- **周期 $C^1$ Hermite 昼夜天光解算**：支持一键同步本机真实时钟（`实时`），或自由拨动 `00:00–24:00` 渐变时间轴及 `晨曦 (06:00)` / `正午 (12:30)` / `暮金 (17:45)` / `子夜 (00:00)` 四时胶囊，连续平滑调制 6 座 WebGL2 世界的太阳高度、星穹灯火与三维色温。
- **零 GC 高斯柔光流体星尘**：预烘焙 `64×64` 六阶径向高斯离屏精灵、`128` 粒子固定对象池与 `22` 节点分段二次贝塞尔双层流光丝带，鼠标划过画布即可拉出柔和星尘轨迹；开启系统 `prefers-reduced-motion` 时自动静默停喷。

### 3. 指数级渐隐助眠仪式（`Sleep Fade-Out Ritual`）
- 提供 `15 分钟`、`30 分钟`、`60 分钟` 与 `关闭` 四档晚安处方（底部空间坞、呼吸共振抽屉与 `⌘K` 全局指令三端同步）。
- 音频增益与画面亮度按独立指数包络严格单调平滑衰减（不篡改用户设定的主音量滑块），倒计时归零瞬间双通道精确归 `0` 并自动暂停声景，轻触任意处即刻温柔唤醒。

### 4. 全功能空间声景与正念心流桌面舱
- **6 座 60 FPS WebGL2 按场景惰性编译光影世界**（附 Canvas 2D 艺术降级）：`京都夜雨`、`冰岛极光`、`深海微光`、`落日胶片`、`雪夜壁炉`、`微雨窗景`，支持 `1.8 s` 硬件 Alpha 双景叠化，常态桌面留出 **`80.3%`** 无遮挡动态画幅。
- **纯 WebAudio 六轨物理拟音 + 360° 空间混音星图**：细雨、潮汐、晚风、壁炉、黑胶、风铃六枚声源星球支持雷达盘自由拖拽调节立体声方位与空气高频吸收混响深度，支持私藏混音本地保存与 JSON 导出；内置 `Alpha 10 Hz / Beta 16 Hz / Theta 6 Hz / Delta 2.5 Hz` 双耳心流波。
- **60 刻度阳极氧化心流旋钮、八瓣虹彩正念呼吸与 `1600×1000` 声音明信片**：支持圆周拖拽磁吸调时（`5–120m`）与颂钵余韵、三套正念呼吸节律（`4-7-8` / `4-4-4-4` / `5.5s`）、本机私密灵感胶囊以及一键导出带昼夜天光与星尘画面的 `1600×1000`（2× 高清）徕卡画框 `.png` 海报。
- **全天候双光学主题与键盘心流闭环**：`曜石暗夜`（主文字 `18.26:1`）⇄ `晨雾凝脂`（主文字 `17.00:1`）零涂抹瞬时切换，`Ctrl+K / ⌘K` 全局指令面板，`Z` 键无界沉浸影院模式。

---

## 视觉实测画廊（2× Retina）

| 京都夜雨主屏 · 24h 天光与流光星尘 | 京都夜雨 · 池水金涟流萤与 360° 混音星图 |
| :---: | :---: |
| ![京都夜雨主屏](docs/showcase/01_hero_kyoto_circadian.png) | ![京都金涟与混音星图](docs/showcase/03_kyoto_fireflies_mixer.png) |
| **17:45 暮金落日胶片 · 晨雾凝脂白昼主题** | **深海微光 · 八瓣呼吸与 15/30/60m 渐隐助眠** |
| ![暮金落日与白昼主题](docs/showcase/04_golden_coast_mist_daylight.png) | ![深海微光与渐隐助眠](docs/showcase/05_sleep_ritual_abyssal.png) |

<details>
<summary>点击展开移动端 390×844 竖屏 8 弦触控琴垫实测截图</summary>
<p align="center">
  <img src="docs/showcase/06_mobile_harmonia_pad.png" alt="移动端 390x844 灵境触控琴垫" width="320">
</p>
</details>

---

## 快捷键一览

| 快捷键 | 功能说明 |
| :--- | :--- |
| `A` `S` `D` `F` `G` `H` `J` `K` | 零错音即兴弹奏 8 根空间琴弦（全时可用，含 `Z` 键沉浸态） |
| `P` | 展开 / 收起悬浮液态玻璃 8 弦灵境琴垫 |
| `Ctrl + K` / `⌘ + K` | 打开全局快捷指令面板（检索世界、琴垫音色、天光四时、助眠与呼吸） |
| `Z` | 进入 / 退出零控件无界沉浸影院模式 |
| `Esc` | 收起当前抽屉、指令面板或退出沉浸模式 |
| `←` / `→`（聚焦计时环） | 以 5 分钟步进无障碍调节心流专注时长 |

---

## 开发构建与测试

环境要求：**Node.js >= 20**（零生产运行时依赖，开发构建使用 `esbuild`）。

```bash
# 1. 安装开发构建依赖
npm install

# 2. 运行 20 项音频物理拟音、零错音调式、昼夜天光与助眠包络单元测试
npm test

# 3. 打包单文件纯离线 HTML（输出至 dist/index.html，约 325 KB）
npm run build

# 4. 可选：运行三视口双主题无头 Edge 2× Retina 全链路 E2E 审计（需本机安装 Edge 与 Playwright）
npm run check:e2e
```

---

## 项目架构与文档索引

```text
AuraSphere/
├── src/
│   ├── index.html                      # 应用语义骨架与离线 CSP 策略
│   ├── audio/
│   │   ├── dsp-channels.mjs            # 六轨自然拟音物理合成与颂钵泛音
│   │   ├── generative-composer.mjs     # 四心境马尔可夫算法作曲与双耳心流波
│   │   ├── harmonia-instrument.mjs     # 零错音 8 弦调式吸附与三款琴垫音色合成
│   │   ├── sleep-ritual.mjs            # 15/30/60m 音画双通道指数渐隐助眠控制器
│   │   └── spatial-mixer.mjs           # 360° 空间声学总线、圣堂混响与混音持久化
│   ├── worlds/
│   │   ├── circadian-sky.mjs           # 24h 周期 C1 Hermite 昼夜天光色温解算器
│   │   ├── stardust-trail.mjs          # 零 GC 高斯柔光精灵流体星尘与流光丝带
│   │   ├── webgl-scenes.mjs            # 6 座按场景惰性编译 WebGL2 光影世界与触音绽放
│   │   ├── breathing-geometry.mjs      # 八瓣虹彩正念呼吸 C1 连续几何渲染器
│   │   └── postcard-renderer.mjs       # 1600×1000 徕卡画框声音明信片合成器
│   ├── ui/
│   │   ├── app.mjs                     # 60 FPS 主帧编排与 window.__AURASPHERE__ 契约
│   │   ├── harmonia-pad.mjs            # 8 弦液态玻璃触控滑奏与键盘 A–K 控制器
│   │   ├── spatial-radar-dial.mjs      # 60 刻度旋钮环、360° 混音星图与微波形
│   │   ├── ritual-drawers.mjs          # 单抽屉互斥、呼吸助眠、灵感胶囊与今日心流
│   │   └── spotlight-zen.mjs           # ⌘K 全局快捷指令与 Z 键沉浸无界影院
│   └── styles/
│       ├── tokens.css                  # 双光学主题 WCAG AAA 令牌与弹簧物理曲线
│       └── aura.css                    # 液态玻璃浮舱与 390×844 原生 iOS 底部抽屉样式
├── tests/
│   ├── aura-core.test.mjs              # 10 项核心音频、零错音和声与助眠衰减单测
│   └── aura-worlds.test.mjs            # 10 项昼夜天光、WebGL2 绽放、星尘与明信片单测
├── tools/build.mjs                     # ESBuild 单文件纯离线 HTML 打包器
├── qc/aurasphere-e2e.cjs               # 三视口双主题 2× Retina 无头浏览器审计脚本
├── docs/
│   ├── AURASPHERE_DESIGN_AND_OSS_SPEC.md # 10 仓开源排雷、Apple 空间光学规范与 A01..A24 门禁
│   └── showcase/                       # 2× Retina 精选展示图集
├── HANDOFF.md                          # 工程架构、红线契约与后续演进交接手册
└── LICENSE                             # MIT License
```

### 离线隐私与工程红线
- **100% 离线零追踪**：构建产物内嵌全部样式、脚本与 GLSL 着色器，强制声明 `Content-Security-Policy: default-src 'none'`，本地灵感胶囊与自定义混音星图全部留驻浏览器 `localStorage`。
- **完整架构规范与交接文档**：详见 [docs/AURASPHERE_DESIGN_AND_OSS_SPEC.md](docs/AURASPHERE_DESIGN_AND_OSS_SPEC.md) 与 [HANDOFF.md](HANDOFF.md)。

---

## 开源许可

本项目遵循 [MIT License](LICENSE) 开源发布。
