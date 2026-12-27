# AuraSphere · 灵境 2.0 交互式空间乐器、昼夜流光美学与开源选型规范

> 此文保留 2.0 设计目标与选型过程。2.1 的产品行为、实测范围和执行门槛请查看 [工程交接](../HANDOFF.md)。

> **产品定位**: `AuraSphere · 灵境 2.0（Spatial Instrument Edition）` —— 交互式空间乐器、24h 昼夜生成式光影与渐隐助眠心流桌面舱（Apple visionOS Environments × Endel × Portal × Teenage Engineering TP-7 消费级数字生活旗舰）
> **核心体验哲学**: **78%+ 无遮挡全屏昼夜生命画布 + 零错音交互式液态玻璃灵境琴垫（Harmonia Pad） + 60fps 跟手流体星尘与双通道指数助眠渐隐 + 零后台仪表盘拥挤感**
> **工程交付基线**: 单文件纯离线 `dist/index.html`（零外部网络请求、零静态音频资源包膨胀、跨晨曦/正午/暮金/子夜双主题 2× Retina 全视口零溢出）

---

## 1. 消费级空间媒体与交互式乐器开源选型评估（10 个 GitHub 项目实测排雷）

### 1.1 环境声景与专注桌面开源项目实测排雷表（1.0 基线完整保留）

通过 GitHub REST API（`https://api.github.com/search/repositories`）实时拉取元数据与 README，对 5 个开源环境声景混音（Ambient Soundscape）与专注计时（Focus Studio）Web 项目进行横向评估，严格按 **Star 数 → 最近提交时间 → 上手门槛 → 文档完整度** 排序：

| 排序 | 仓库地址（GitHub API 实测核验） | Star / 最近提交 / 许可证 | 核心能力 | 核心优势 | 局限与 Issue 区共性痛点 | 适用场景与三分类结论 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | [`remvze/moodist`](https://github.com/remvze/moodist) | ★ **4,014**<br>最近提交: `2026-09-27`<br>Open Issues: `45`<br>许可: `MIT` | 84 种环境白噪音分层混音器，内置双耳节拍（Binaural Beats）、呼吸引导、番茄钟与混音预设分享（Astro + React + TypeScript） | 开源环境音赛道的标杆作品，声源分类清晰，内置双耳波与呼吸小工具组合验证了消费级用户的心流需求，MIT 协议友好 | 音频完全依赖数十 MB 静态循环音频文件（离线单文件内联会导致包体极度臃肿，且长时间聆听易察觉循环接缝）；45 条开放 Issue 集中在移动端后台播放断流、静态音频路径托管与缺少空间声场方位定位，界面为传统图标网格列表，无实时生成式视觉世界 | 借鉴其 **环境声分层记忆、双耳心流波频段与呼吸工具的产品组合心智**。<br>结论：**参考架构思路** |
| **2** | [`lazy-guy/tomodoro`](https://github.com/lazy-guy/tomodoro) | ★ **308**<br>最近提交: `2026-04-13`<br>Open Issues: `4`<br>许可: `MIT` | 支持画中画（PiP）浮窗、白噪音生成、任务绑定、专注时长统计与本地 JSON 备份恢复的轻量 Web 专注应用 | 纯浏览器本地存储零账号隐私友好，专注会话统计与离线备份恢复链路简洁可靠，零复杂后端依赖 | 视觉停留在扁平工具卡片风格，缺少沉浸式全屏动态光影环境；白噪音为单通道基础噪声，无多声道物理建模拟音（雨滴模态共鸣、壁炉柴火微爆、风铃五声泛音）与生成式钢琴和声 | 借鉴其 **零云端本地专注统计闭环与 JSON 混音快照备份机制**。<br>结论：**参考架构思路** |
| **3** | [`kartiknair/noize`](https://github.com/kartiknair/noize) | ★ **101**<br>最近提交: `2023-03-03`<br>Open Issues: `17`<br>许可: `NOASSERTION` | 基于 React 的极简多轨背景白噪音混音网页 | 展示了多轨音量叠加的最简操作路径，初次打开认知负担低 | **未声明任何开源许可证（`NOASSERTION`，存在合规分发硬伤）**；脚手架停留在已废弃的 `create-react-app`（`2023-03` 后停更，积压 17 个依赖安全告警 Issue），无空间声学与动态视觉能力 | 许可证缺失且构建链老化停更。<br>结论：**不推荐** |
| **4** | [`GabrielGirardi/FlowHub`](https://github.com/GabrielGirardi/FlowHub) | ★ **34**<br>最近提交: `2026-12-24`<br>Open Issues: `1`<br>许可: `MIT` | 结合 6 套昼夜动态风景主题、专注计时器、Lo-Fi 歌单与待办看板的一体化心流空间（TypeScript） | 近期活跃更新（`2026-12-24`），MIT 许可，验证了「随时间演化的动态风景 + 心流计时」能够显著提升用户停留欲与情绪价值 | 强耦合外部在线流媒体歌单，断网即失去音乐陪伴；同屏堆叠待办清单与多栏菜单导致画面趋向办公后台，削弱了空间冥想与纯粹心流的呼吸感 | 借鉴其 **六大情绪主题世界切换与专注进程联动光影的叙事体验**。<br>结论：**参考架构思路** |
| **5** | [`petele/SoundDrown`](https://github.com/petele/SoundDrown) | ★ **30**<br>最近提交: `2021-01-14`<br>Open Issues: `0`<br>许可: `Apache-2.0` | 纯 Web Audio API 实时程序化合成白噪/粉噪/褐噪与双耳节拍的离线 PWA 应用 | `Apache-2.0` 许可清晰；证明纯 Web Audio 实时合成无需下载任何 `.mp3/.ogg` 即可实现零接缝无限声景与极小体积离线运行 | `2021-01` 后停止演进（README 遗留多项移动端构建待办），声音局限于静态频谱噪声，无空间混响卷积、无 360° 声像拖拽及毛毡钢琴算法作曲 | 借鉴其 **纯 Web Audio 零音频文件程序化合成底噪与双耳频差振荡器原理**。<br>结论：**参考架构思路** |

### 1.2 2.0 交互式空间乐器与生成式音画 WebAudio 项目实测排雷表

面向 `AuraSphere · 灵境 2.0`「可抚奏的零错音空间乐器 + 昼夜连续天光 + 渐隐助眠闭环」升级目标，通过本机 GitHub REST API 实测核验 5 个交互式 WebAudio 合成器与生成式音画项目，严格按 **Star 数 → 最近提交时间 → 上手门槛 → 文档完整度** 排序：

| 排序 | 仓库地址（GitHub API 实测核验） | Star / 最近提交 / 许可证 | 核心能力 | 核心优势 | 局限与 Issue 区共性痛点 | 适用场景与三分类结论 |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | [`maximecb/noisecraft`](https://github.com/maximecb/noisecraft) | ★ **1,230**<br>最近提交: `2026-09-23`<br>Open Issues: `10`<br>许可: `GPL-2.0` | 浏览器可视化模块化声音合成平台 | 节点音频图实时合成能力强，底层模块化音频路由响应稳定 | **`GPL-2.0` 强传染性许可证与消费级单文件闭环分发冲突**；连线式工程界面认知门槛高，缺少消费级零错音和声吸附与沉浸风景 | 许可证冲突（`GPL-2.0` 传染性）且重度节点连线界面背离零门槛心流定位。<br>结论：**不推荐** |
| **2** | [`BlokDust/BlokDust`](https://github.com/BlokDust/BlokDust) | ★ **634**<br>最近提交: `2026-12-25`<br>Open Issues: `8`<br>许可: `AGPL-3.0` | 开源可视化音乐游乐场与自演奏声音世界 | 近期活跃维护（`2026-12-25`），音画联动积木交互富有创意 | **`AGPL-3.0` 强网络传染协议不适合消费级单文件分发**，且缺少正念心流、昼夜天光与渐隐助眠体验 | `AGPL-3.0` 协议受限，且沙盒积木交互偏离静谧冥想与助眠心流场景。<br>结论：**不推荐** |
| **3** | [`Ameobea/web-synth`](https://github.com/Ameobea/web-synth) | ★ **587**<br>最近提交: `2026-08-13`<br>Open Issues: `17`<br>许可: `NOASSERTION` | 浏览器数字音频工作站与合成器集合 | WebAudio 效果器丰富，多模块音频处理链路完整 | **未声明开源许可证（`NOASSERTION`）存在合规风险**，界面为传统多轨工程面板，大众用户上手门槛高 | 未声明许可证（`NOASSERTION`）存在分发合规风险，且传统多轨工程面板不符合空间留白美学。<br>结论：**不推荐** |
| **4** | [`nicroto/viktor`](https://github.com/nicroto/viktor) | ★ **538**<br>最近提交: `2026-11-13`<br>Open Issues: `8`<br>许可: `MIT` | 基于原生 WebAudio API 的复音键盘合成器 | `MIT` 许可友好，验证了零采样纯 WebAudio 电脑键盘低延迟复音发声路径 | 采用十二平均律半音键盘，非音乐专业用户随手按易产生不协和错音，且无空间混响风景与助眠闭环 | 借鉴其 **低延迟电脑键盘复音触发机制，自研马尔可夫和弦实时音阶吸附消除错音**。<br>结论：**参考架构思路** |
| **5** | [`Jweokk/infinite-bgm`](https://github.com/Jweokk/infinite-bgm) | ★ **7**<br>最近提交: `2026-10-03`<br>Open Issues: `0`<br>许可: `MIT` | 零运行时依赖、种子确定性复现的纯前端 WebAudio 实时生成音乐工具（含日夜模式） | `MIT` 许可、零音频文件体积、种子可复现思路与离线单文件目标契合 | 缺少触控抚弦交互乐器、60fps WebGL2 六世界触音光影绽放、24 小时连续天光色温滑块与指数助眠渐隐 | 借鉴其 **零依赖实时生成思路与日夜模式联动心智，自研六世界触音绽放与昼夜天光系统**。<br>结论：**参考架构思路** |

### 1.3 自研架构最优性结论（零依赖 WebAudio 空间乐器与物理拟音 + WebGL2 昼夜天光影院 + ESBuild 单文件离线封装）

综合上述 10 个开源项目排雷结论，`AuraSphere · 灵境 2.0` 采用 **100% 原生 Web Audio 实时物理建模、马尔可夫调式吸附空间琴垫与指数渐隐助眠引擎 + WebGL2 按场景惰性编译 60fps 昼夜光影着色器（附流体星尘轨迹层与 Canvas 2D 艺术降级） + ESBuild 单文件离线打包（`dist/index.html`）**：
1. **零错音交互式抚弦与永不重复的有机声景**：彻底告别数十 MB 静态 MP3 循环接缝与半音键盘错音焦虑；单文件 HTML 秒开即享无限演化的雨滴、潮汐、松风、壁炉、黑胶暖噪、风铃、颂钵，以及随当前马尔可夫和弦自动吸附音阶的 8 弦灵境琴垫（毛毡钢 / 琉璃竖琴 / 暖电钢三款纯物理合成音色）。
2. **音画同帧因果共振与 24h 昼夜天光流转**：64 频段实时频谱能量（`rms / low / mid / high`）、24 小时连续天光色温（`u_skyTint / u_nightFactor`）、指针流体星尘轨迹与 8 弦触音环形缓冲（`u_blooms[6]`）同帧驱动 6 座 WebGL2 世界专属自然奇观绽放。
3. **温柔助眠归零与纯粹离线隐私**：内置 `15 / 30 / 60 分钟` 音量与画面亮度双通道指数级温柔渐隐仪式；零第三方云端依赖、零外链字体与音频请求，本地灵感胶囊与自定义混音星图 100% 留驻本机浏览器。

---

## 2. 消费级空间构图法则与 2.0 三大交互仪式规范（Apple HIG × UI/UX Pro Max × Xiaxia Motion）

### 2.1 Apple visionOS 生命画布五条空间构图铁律

为确保专业设计师第一眼即感受到 **Apple Design Award 级消费产品的呼吸感、高级感与情绪张力**，界面布局严格执行以下五条铁律：

1. **78%+ 无遮挡全屏生命画布红线（Edge-to-Edge Living Cinema）**：
   - `#worldCanvas` 与叠加其上的透明指针星尘层 `#stardustCanvas`（`pointer-events: none`）固定铺满 `100vw × 100dvh`（`position: fixed; inset: 0`）。
   - 常态（未展开抽屉与琴垫浮舱时）桌面上悬浮三组精炼液态玻璃舱——顶部极简世界与天光胶囊栏 `#topBar`、中央通透心流旋钮环 `#flowTimerPod`、底部空间声学坞 `#spatialDock`——总像素占地面积 **严格控制在视口面积的 `22%` 以内**，留出 **`>= 78%` 的纯净动态风景呼吸区**，严禁做成左中右三栏塞满卡片的后台管理界面。
2. **Liquid Glass 双层光学纪律与单抽屉排他展开律（Max One Floating Drawer Open）**：
   - 严格恪守 `apple-design-skill` 液态玻璃双层纪律：外层悬浮舱（`.liquid-glass`）赋予 `blur(28px) saturate(175%)` 与 `1px` 顶部镜面高光棱，舱内卡片、琴弦槽位与胶囊按键一律采用微透纯色或实底填充（`--card-inner-bg / --control-bg`），**严禁出现毛玻璃嵌套毛玻璃的浑浊叠影**。
   - 右侧四大空间功能抽屉——`混音星图 (#mixerDrawer)`、`呼吸共振 (#breathDrawer)`、`灵感胶囊 (#journalDrawer)`、`今日心流 (#statsDrawer)`——严格遵守单抽屉互斥展开纪律，**任意时刻同屏最多展开 `1` 个右侧抽屉**；底部独立空间乐器 `灵境琴垫 (#harmoniaPod)` 在桌面宽屏下可与单侧抽屉同步左移避让实现零碰撞同屏抚奏，在移动端窄屏下则与底部抽屉严格双向互斥展开；点击画布空白区或按 `Escape` 键即刻优雅收起，同时点击空白水面或夜空仍可正常激起光影涟漪与星尘。
3. **`Z` 键无界沉浸影院模式（Zero-Chrome Zen Cinema）**：
   - 按下键盘 `Z` 或点击 `#zenBtn`，`#topBar` 向上滑隐（`translateY(-20px)`）、`#spatialDock` 向下滑隐（`translateY(24px)`）、`#flowTimerPod` 与展开浮层原地柔化隐去（`opacity: 0; pointer-events: none`），全屏化作纯粹的 60fps 昼夜光影艺术画框（此时仍可自由挥洒指针流体星尘或盲弹 `A–K` 激起世界绽放），右下角保留一枚低干扰半透唤醒胶囊 `Esc / Z 退出沉浸`。
4. **360° 空间声场星图与 TP-7 级金属阻尼旋钮（Tactile Direct Manipulation）**：
   - **中央心流计时旋钮（`#flowTimerPod`）**：融合 Teenage Engineering TP-7 精密车削刻度盘与 Apple Watch 能量环美学，`60` 道微米级放射刻度线 + 圆弧流光进度轨；支持 `setPointerCapture` 圆周拖拽（`5..120 分钟`，每 `5 分钟` 磁吸档位停靠）及 `25m 心流 / 45m 深潜 / 15m 小憩` 快捷胶囊，并同步支持键盘左右方向键微调（满足 WCAG 2.2 拖拽无障碍替代）。
   - **360° 混音星图（`#spatialRadarCanvas`）**：以聆听者为中心绘制三圈同心声学距离环（近场私语 / 中场环绕 / 远景空间混响），6 枚发光声源星球的水平位置映射立体声声像 `x ∈ [-1, 1]`，径向距离映射空气高频吸收与混响湿声比 `y ∈ [0, 1]`，激活态伴随柔和同心声波呼吸环；每枚星球标签加半透胶囊衬底与防碰撞偏移，确保任意拖拽位置零文字重叠。
5. **Leica / Apple Music Classical 典藏级 2.0「声音明信片」海报排版（`1600×1000` 2× Retina）**：
   - `composeSonicPostcard` 在 `1600×1000` 离屏画布生成画廊装裱级静态海报：顶部镌刻 `AURASPHERE · 灵境 2.0 / SPATIAL INSTRUMENT EDITION` 典藏印记，四周 `56px` 曜石黑或凝脂白艺术卡纸留白（Matte Frame），上部 `66%` 取景窗同步合成实时光影世界画面与 `stardustCanvas` 流光星尘轨迹（带 `16px` 圆角与 `1px` 内描边），下部 `34%` 典藏信息栏左对齐排布当前世界标题与用户的灵感短句，右侧排布 **6 轨混音星群能量条（Sound Mix Constellation）**、当前昼夜天光印记（如 `暮金 · 17:45`）、今日累计心流分钟数与日期戳，全幅零文字截断、零压线。

### 2.2 特性一：`Harmonia Touch & Keyboard Pad`（零错音交互式空间灵境琴垫与六世界触音绽放）

融合 `apple-design-skill` 的零延迟直接操纵哲学、`ui-ux-pro-max-skill` 的触控无障碍标准与 `xiaxia-motion-library` 的物理微震反馈，打造人人随手拨奏皆成大师级环境乐章的空间乐器：

1. **8 弦液态玻璃琴垫与 `pointerdown` 零延迟滑动抚弦（Glissando）**：
   - **键位与热区排布**：建立 8 根空间琴弦映射 `A / S / D / F / G / H / J / K`（`HARMONIA_KEYS = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k']`，对应琴弦索引 `0..7`）。桌面与移动端每根琴弦触控热区尺寸均严格 **`>= 44×44px`**，弦间留出清晰防误触呼吸间隙，键帽字与音名标签（如 `D4`、`F#4`）全部启用等宽数字对齐与纯内联矢量 SVG 装饰（`0` Emoji）。
   - **瞬时触发与跨弦滑奏**：所有琴弦统一绑定 `pointerdown` 瞬时发声（杜绝 `click` 抬手滞后感），并支持按下后横向滑过相邻琴弦的 **连续抚弦滑奏（Glissando）**——指针跨入新弦热区即刻触发流水琶音，驻留同一琴弦期间锁定防抖不重复重击；桌面端在非文本输入焦点下按下物理键盘 `A–K` 同步零延迟发声（忽略 `event.repeat` 长按连发噪点）。
   - **静音环境友好唤醒**：当主环境声景尚未开启时，抚奏灵境琴垫会自动唤醒音频上下文并清澈发声，同时保持背景自然声循环处于安静待命态而不强行惊扰用户；当主环境声景正在播放时，琴音自动汇入圣殿立体声卷积混响与环境声同场共鸣。
2. **马尔可夫和弦实时音阶吸附与三款纯 WebAudio 物理合成音色**：
   - **100% 零错音调式吸附（`resolveHarmoniaScaleVoicing`）**：实时追踪 `GenerativeComposer` 当前心境与马尔可夫和弦进程（当音乐心境设为 `off` 时平滑回退至 `zen` D 五声调式 `[2, 4, 7, 9, 11]`），在中音至清亮高音约 1.5–2 个八度区间（`MIDI 60..84`）动态解算严格单调递增的 8 音排布；100% 保证每根弦的音级严格属于当前调式音阶（`scalePitchClasses`），并以暖金微光点亮当前和弦特征音（`isChordTone`），立体声声像从左 `-0.52` 均匀铺展至右 `+0.52`，画布归一化绽放横坐标映射至 `normX = 0.16 + (index / 7) * 0.68`。
   - **三款零采样高审美合成音色（`HARMONIA_VOICES`）**：
     - `crystal-harp`（空灵琉璃竖琴）：纯正弦基频叠加 `2.0 / 3.0 / 4.003` 倍泛音拨弦瞬态与丝滑指数衰减包络，晶莹通透；
     - `felt-piano`（静谧毛毡钢）：柔和锤击低通包络与木质琴腔温暖泛音，近场亲昵；
     - `warm-rhodes`（落日暖电钢）：温润音叉电钢泛音与轻微立体声颤音呼吸，醇厚松弛。
3. **Xiaxia 琴弦微震光效与 6 座世界专属触音自然奇观绽放**：
   - 拨弦瞬间，对应液态玻璃琴弦呈现 `xiaxia-motion-library` 阻尼弦振光晕与按压回弹；同帧向 WebGL2 `BloomRingBuffer`（`uniform vec4 u_blooms[6]`，容量 `6` 组并发光绽、生命周期 `3.2s`）与流体星尘层注入脉冲，在 6 座世界触发专属自然奇观（WebGL2 着色器与 Canvas 2D 艺术降级层双端一致呈现）：

| 世界 ID | 世界名称 | 触音专属光影绽放形态（`evalWorldHarmoniaBloom`） | 色彩与空间运动特征 |
| :--- | :--- | :--- | :--- |
| `kyoto-rain` | **京都夜雨** | **苔庭流萤与琥珀金涟** | 触音处庭院水面荡开柔和暖金涟漪环，上方冉冉升起 3–4 点摇曳漂浮的暖琥珀萤火 |
| `aurora-fjord` | **冰岛极光** | **极光流星划破星穹** | 极地夜空斜掠一道翡翠绿至紫罗兰渐变流星光尾，并在下方峡湾静水映出粼粼微光 |
| `abyssal-glow` | **深海微光** | **深海荧光水母脉冲环与浮游光孢** | 绽放青蓝-紫罗兰双色生物荧光脉冲波纹，伴随轻盈向上浮升的微光浮游孢子群 |
| `golden-coast` | **落日胶片** | **35mm 宽银幕暖金眩光与海面碎金** | 绽开横向柔美变形镜头光晕（Anamorphic Flare），同步点亮海浪表面跃动的暖金碎芒 |
| `alpine-hearth` | **雪夜壁炉** | **壁炉飞升暖金星火与雪窗柔光** | 跃起一簇随热气流摇曳上升的暖橙金柴火余烬星火，映亮窗畔飘雪微光 |
| `neotokyo-glass` | **微雨窗景** | **城市霓虹柔焦散景光斑绽放** | 雨滴玻璃后方绽开玫瑰粉、琥珀金与青碧交织的双环电影大光圈散景（Cinema Bokeh Bloom） |

### 2.3 特性二：`24h Circadian Sky Scrubber`（昼夜天光色温滑块）与 `Fluid Stardust Trail`（60fps 流体星尘轨迹）

1. **`00:00–24:00` 连续昼夜天光色温滑块与本机时钟联动（`CircadianSkyController`）**：
   - **C1 连续闭合天光解算（`computeCircadianProfile`）**：支持 `0..1440` 分钟全天候无级拖拽，`00:00`（`0m`）与 `24:00`（`1440m`）在色温乘子、昼夜因子与时间文本上严格周期闭合零跳变；滑块轨道背景由 `trackGradientCss` 动态渲染子夜深靛 → 晨曦粉金 → 正午晴空 → 暮金琥珀 → 子夜星河的丝滑渐变光谱。
   - **四时标志天光预设与本机时钟自动同步**：支持一键点选四大标志时刻预设——`晨曦 dawn`（`06:00` / `360m`，柔粉金 `[1.12, 0.95, 1.02]`）、`正午 noon`（`12:30` / `750m`，清透天光 `[1.00, 1.03, 1.06]`）、`暮金 golden`（`17:45` / `1065m`，暖琥珀 `[1.24, 0.92, 0.74]`）、`子夜 midnight`（`00:00` / `0m`，深靛星河 `[0.80, 0.88, 1.15]`）——并提供 **「同步本机时间（Auto）」** 胶囊开关：开启时自动读取本机真实时钟驱动天光自然流转，手动拖动滑块或点选预设时无缝切换至自由把玩模式，`HH:MM` 读数全程启用 `tabular-nums` 零抖动排印。
   - **WebGL2 全场景色温实时注入**：天光解算输出的归一化 `u_skyTint` 与 `u_nightFactor` 平滑注入 6 座光影世界片元着色器（保持单场景独立惰性编译架构，首屏冷启动 `< 1000ms`），赋予每座世界从破晓微光到暮色四合的细腻情绪跨度。
2. **60fps 跟手流体星尘轨迹（`Fluid Stardust Trail` × `xiaxia-motion-library`）**：
   - **固定池零 GC 架构（`StardustTrailRenderer`）**：预分配 `128` 枚星尘微粒对象池与 `22` 节点二次贝塞尔流光丝带环形队列，在 60fps 连续交互下实现零内存分配抖动。
   - **阻尼流体运动学与世界色板自适应**：手指或鼠标在画布自由划过时，依据瞬时移动速度拉出柔滑收尖的半透流光丝带，并沿途散落带有微旋涡漂移与指数阻尼减速（`v(t) = v_0 · exp(-dt · 2.6)`）的星尘光粒；星尘与丝带色彩实时读取当前世界主题色板（`glow / accent / secondary`），并在琴垫触音时通过 `spawnHarmoniaBurst` 联动喷薄星尘花束。
   - **无障碍静谧克制**：当系统开启 `@media (prefers-reduced-motion: reduce)` 时，自动关闭高频粒子喷射与长尾丝带追随，保留安静纯净的背景呼吸。

### 2.4 特性三：`Sleep Fade-Out Ritual`（指数级音画双通道渐隐助眠仪式与轻触唤醒）

1. **四档助眠预设与音画双通道指数衰减曲线（`computeSleepFadeEnvelope`）**：
   - 提供 `关闭 (0m)`、`15 分钟`、`30 分钟`、`60 分钟` 四档睡眠仪式胶囊（全部满足 `>= 44×44px` 触控热区，倒计时 `MM:SS` 启用 `tabular-nums`）。
   - 启动助眠仪式后，设归一化时间进度 $p = \operatorname{clamp}(\text{elapsedSec} / \text{totalSec}, 0, 1)$，声音与画面按符合人耳听觉对数感知与暗视觉适应规律的双通道指数包络严格单调平滑衰减（全程零阶跃、零突兀断崖）：
     - **音频有效增益乘子**：$\text{audioMultiplier}(p) = (1 - p)^{2.2} \cdot e^{-2.0 p^2}$，通过 `setSleepVolumeMultiplier` 乘算于主总线有效增益（`effectiveMasterGain = masterVolume × audioMultiplier`），**严禁篡改用户原本设定的主音量滑块数值**；
     - **画面亮度渐隐乘子**：$\text{brightnessMultiplier}(p) = (1 - p)^{1.65} \cdot e^{-1.4 p^2}$，通过着色器 `uniform float u_sleepDim` 将全屏风景与绽放光晕温柔隐入静谧夜色。
2. **到点精确双归零休眠与温柔轻触唤醒（`wake()`）**：
   - 当倒计时抵达终点（`elapsedSec >= totalSec`），`audioMultiplier` 与 `brightnessMultiplier` 同步精确归零（`0.0`），空间音频引擎自动平滑暂停休眠，画面化作纯粹安宁的零光污染暗夜黑场，留驻一缕微弱呼吸唤醒提示。
   - 助眠归零后或渐隐途中，用户轻触画面唤醒胶囊或按下任意唤醒操作即可触发 `wake()`：助眠乘子平滑回升至 `1.0`，忠实恢复用户原有的主音量设定与天光画面明度，杜绝任何突兀爆音或刺眼闪白。

---

## 3. 全天候自适应液态玻璃与 WCAG 2.2 跨四时着色器高对比令牌

针对全屏动态着色器与 24h 昼夜天光色温（从极暗的 **`子夜 · 冰岛极光 / 深海微光` `#060911`** 到高亮的 **`正午 / 暮金 · 落日胶片 / 雪夜壁炉` `#f6c478`**）在同一会话中剧烈跨越明度与冷暖色温的光学挑战，所有悬浮舱全部采用 **亮度护盾级 Regular Liquid Glass**（高饱和毛玻璃 `blur(28px) saturate(175%)` + 高不透明度自适应底膜）。`computeCircadianProfile` 在晨曦（`06:00`）、正午（`12:30`）、暮金（`17:45`）、子夜（`00:00`）四时调制的画面背景亮度严格包络于 **`#060911`（最暗子夜极值）至 `#f6c478`（最亮暖昼极值）** 区间内，经 Python WCAG 2.1 公式在双极端着色器背景下双向实测验算 `16/16` 全绿：

| 语义令牌 | CSS 变量名 | `曜石暗夜 Obsidian Spatial`（默认） | 极端暗景 / 极端亮景实测对比度 | `晨雾凝脂 Mist Daylight` | 极端暗景 / 极端亮景实测对比度 |
| :--- | :--- | :--- | :---: | :--- | :---: |
| **悬浮玻璃舱底** | `--pod-bg` | `rgba(10, 14, 22, 0.84)` | 合成底 `#090d15` / `#2f2922` | `rgba(248, 250, 252, 0.88)` | 合成底 `#dbdee2` / `#f7ead9` |
| **抽屉/琴垫高阶底** | `--drawer-bg` | `rgba(11, 15, 24, 0.90)` | — | `rgba(251, 252, 254, 0.93)` | — |
| **降透无障碍实色底** | `--pod-solid` | `#0d121c` | — | `#f8fafc` | — |
| **1px 顶光镜面棱** | `--pod-specular` | `rgba(255, 255, 255, 0.14)` | 顶部受光切边 | `rgba(255, 255, 255, 0.92)` | 顶部受光切边 |
| **外轮廓极细描边** | `--pod-border` | `rgba(255, 255, 255, 0.10)` | — | `rgba(15, 23, 38, 0.11)` | — |
| **主标题 / 倒计时字** | `--ink-primary` | `#f6f8fc` | **`18.26:1` / `13.17:1` (双态 AAA)** | `#0f1726` | **`13.18:1` / `16.29:1` (双态 AAA)** |
| **次级标签 / 琴弦音名** | `--ink-secondary` | `#c5cfe0` | **`12.37:1` / `8.92:1` (AAA / AA+)** | `#374357` | **`7.34:1` / `9.07:1` (AA+ / AAA)** |
| **辅助徽章 / 键帽字** | `--ink-muted` | `#b0bdd2` | **`9.18:1` / `7.37:1` (双态 AA+)** | `#4a576d` | **`5.37:1` / `6.31:1` (双态 AA+)** |
| **灵境青翡主色** | `--accent-jade` | `#4eead0` | **`12.82:1` / `9.34:1` (AAA / AA+)** | `#0b685f` | **`4.89:1` / `5.88:1` (双态 AA+)** |
| **暖金和弦点缀色** | `--accent-amber` | `#fcd34d` | **`13.06:1` / `9.71:1` (AAA / AA+)** | `#85420b` | **`5.55:1` / `6.41:1` (双态 AA+)** |
| **实色主操作键底** | `--cta-fill` | `#0c776c`（配纯白字 `#ffffff`） | **`5.43:1` (AA+)** | `#0c776c`（配纯白字 `#ffffff`） | **`5.43:1` (AA+)** |

### 3.1 可直接粘贴的 `src/styles/tokens.css` 核心光学与动效基座

```css
/* ==========================================================================
   AURASPHERE 2.0 · APPLE VISIONOS LIQUID GLASS & XIAXIA MOTION TOKENS
   ========================================================================== */
:root,
[data-theme="obsidian"] {
  color-scheme: dark;

  /* 100% Native System Font Stack (Zero External Font Requests) */
  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text",
               "Segoe UI Variable Display", "Segoe UI", "PingFang SC", "Microsoft YaHei UI", sans-serif;
  --font-mono: ui-monospace, "SF Mono", "Cascadia Mono", "Consolas", monospace;

  /* Concentric Spatial Pod Radii: R_inner = R_outer - Padding */
  --radius-pod: 22px;        /* Outer Floating Glass Pods, Drawers & Harmonia Pad (padding: 8px) */
  --radius-card: 14px;       /* Inner Sound Cards, Harmonia Strings & Search Input (22px - 8px = 14px) */
  --radius-inner: 10px;      /* Inner Action Buttons, Sleep/Circadian Chips & Kbd Pills (14px - 4px = 10px) */
  --radius-pill: 9999px;     /* Full-Capsule Top Bar, World Switcher & Bottom Dock */

  /* 4px / 8px Spatial Rhythm */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;

  /* Luminance-Shielded Liquid Glass Surfaces (Two-Layer Discipline: Never Blur Inside Blur) */
  --glass-blur: blur(28px) saturate(175%);
  --pod-bg: rgba(10, 14, 22, 0.84);
  --drawer-bg: rgba(11, 15, 24, 0.90);
  --pod-solid: #0d121c;
  --control-bg: rgba(255, 255, 255, 0.07);
  --control-hover: rgba(255, 255, 255, 0.13);
  --string-bg: rgba(255, 255, 255, 0.055);
  --string-chord-bg: rgba(252, 211, 77, 0.11);
  --string-active-glow: rgba(78, 234, 208, 0.34);
  --pod-border: rgba(255, 255, 255, 0.10);
  --pod-specular: rgba(255, 255, 255, 0.14);
  --pod-shadow: 0 22px 60px rgba(0, 0, 0, 0.56), inset 0 1px 0 0 var(--pod-specular);
  --hero-halo: radial-gradient(circle, rgba(6, 9, 16, 0.44) 0%, rgba(6, 9, 16, 0.14) 48%, transparent 74%);

  /* 24h Circadian Scrubber Spectrum Track */
  --circadian-track: linear-gradient(90deg,
    #111936 0%, #3b2d54 18%, #e89b7e 28%, #7ec8f8 52%, #f4a259 74%, #1b2242 90%, #111936 100%);

  /* Verified All-Shader High-Contrast Typography */
  --ink-primary: #f6f8fc;
  --ink-secondary: #c5cfe0;
  --ink-muted: #b0bdd2;

  /* Emotion & Acoustic Accents */
  --accent-jade: #4eead0;
  --accent-amber: #fcd34d;
  --accent-rose: #fda4af;
  --accent-sky: #7dd3fc;
  --cta-fill: #0c776c;
  --cta-ink: #ffffff;
  --focus-ring: #7dd3fc;

  /* Apple Fluid Physics × Xiaxia Motion Springs */
  --ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-exit: cubic-bezier(0.32, 0, 0.67, 0);
  --spring-glider: linear(
    0, 0.018, 0.072, 0.154, 0.256, 0.37, 0.487, 0.6, 0.703,
    0.791, 0.863, 0.919, 0.959, 0.986, 1.002, 1.01, 1.012, 1.009, 1.005, 1.002, 1
  );
  --spring-smooth: linear(
    0, 0.012, 0.049, 0.105, 0.176, 0.257, 0.344, 0.433, 0.52,
    0.602, 0.678, 0.745, 0.804, 0.854, 0.895, 0.928, 0.954, 0.973, 0.987, 0.995, 1
  );
  --dur-pluck: 90ms;
  --dur-press: 110ms;
  --dur-fast: 160ms;
  --dur-enter: 280ms;
  --dur-exit: 160ms;
  --dur-glider: 320ms;
}

[data-theme="mist"] {
  color-scheme: light;
  --pod-bg: rgba(248, 250, 252, 0.88);
  --drawer-bg: rgba(251, 252, 254, 0.93);
  --pod-solid: #f8fafc;
  --control-bg: rgba(15, 23, 38, 0.06);
  --control-hover: rgba(15, 23, 38, 0.11);
  --string-bg: rgba(15, 23, 38, 0.045);
  --string-chord-bg: rgba(133, 66, 11, 0.10);
  --string-active-glow: rgba(11, 104, 95, 0.24);
  --pod-border: rgba(15, 23, 38, 0.11);
  --pod-specular: rgba(255, 255, 255, 0.92);
  --pod-shadow: 0 18px 48px rgba(15, 23, 38, 0.16), inset 0 1px 0 0 var(--pod-specular);
  --hero-halo: radial-gradient(circle, rgba(248, 250, 252, 0.52) 0%, rgba(248, 250, 252, 0.16) 50%, transparent 74%);

  --ink-primary: #0f1726;
  --ink-secondary: #374357;
  --ink-muted: #4a576d;

  --accent-jade: #0b685f;
  --accent-amber: #85420b;
  --accent-rose: #be123c;
  --accent-sky: #0369a1;
  --cta-fill: #0c776c;
  --cta-ink: #ffffff;
  --focus-ring: #0284c7;
}

/* Windows Dark-Mode Native <select> Hygiene */
[data-theme="obsidian"] select,
[data-theme="obsidian"] option {
  background-color: #0d121c;
  color: #f6f8fc;
}
[data-theme="mist"] select,
[data-theme="mist"] option {
  background-color: #f8fafc;
  color: #0f1726;
}
```

---

## 4. 字体排印、等宽时间稳定性与微交互编排细则

1. **零抖动等宽时间与读数（Mandatory `tabular-nums`）**：
   - 心流旋钮大号倒计时（`44px–56px`, `letter-spacing: -0.03em`, `font-weight: 650`）、24h 昼夜天光时刻读数（`HH:MM`）、渐隐助眠剩余时间（`MM:SS`）、灵境琴垫频率/八度标识、今日累计专注分钟、连续心流天数、呼吸倒计秒数、混音百分比、双耳波赫兹数与灵感胶囊时间戳，**全部强制启用 `font-variant-numeric: tabular-nums lining-nums`**，每秒跳动或连续拖动滑块时水平像素位移严格为 **`0px`**。
2. **Xiaxia 临界阻尼弹簧滑块指示器（`.pill-glider`）**：
   - `#worldTabs` 六大世界切换栏、`#spatialDock` 抽屉激活指示底块以及琴垫音色/天光四时/助眠时长分段胶囊采用独立绝对定位 `.pill-glider` 层，通过 `transform: translate3d(var(--glider-x), 0, 0)` 与 `width: var(--glider-w)` 配合 `--spring-glider`（`320ms`）平滑滑行，严禁使用 `left` 属性触发布局重排。
3. **`pointerdown` 零延迟触音、阻尼弦振与禁用态隔离**：
   - 灵境琴垫 8 根琴弦绑定 `pointerdown` 零延迟发声与 `90ms` 阻尼微震发光（`transform: translateY(1.5px) scale(0.985)` + 弦丝光晕脉冲）；所有常规可点击按钮与胶囊绑定 `button:not(:disabled):active { transform: scale(0.975); transition: transform 110ms cubic-bezier(0.22, 1, 0.36, 1); }`；全仓样式严禁出现 `过渡所有 CSS 属性`。
4. **主题切换零涂抹守卫（`.theme-switching`）**：
   - `曜石暗夜` 与 `晨雾凝脂` 切换瞬间，在 `<html>` 注入 `.theme-switching`（`transition: none !important`），执行 `void document.documentElement.offsetWidth` 同步刷帧后于下一帧移除，确保全屏玻璃舱零半黑半白残影。
5. **`390×844` 移动端原生 iOS 底部抽屉（Bottom Sheet）与 8 弦触控适配**：
   - 在 `<= 768px` 视口下，`#topBar` 内的 `#worldTabs` 置于渐隐遮罩横向滑动槽（`overflow-x: auto; scrollbar-width: none`），保证整页 `documentElement.scrollWidth <= clientWidth`（`0px` 横向溢出）。
   - 所有功能抽屉与灵境琴垫自动转换为底部圆角浮层（`left: 8px; right: 8px; bottom: max(8px, env(safe-area-inset-bottom)); max-height: 74dvh; border-radius: 22px; overscroll-behavior: contain`），顶部居中绘制 `36×4px` 胶囊抓手条（Grabber）；8 根琴弦、昼夜滑块拇指、助眠预设胶囊及全部主控按钮触控热区 **`>= 44×44px`**、相邻可点控件间距 **`>= 8px`**（琴弦连续滑奏区采用内边距热区隔离保障单指点按精准与横滑顺畅兼得）。
6. **三重系统无障碍偏好响应**：
   - `@media (prefers-reduced-motion: reduce)`：关闭面板弹跳位移、停止 `StardustTrailRenderer` 高频星尘粒子喷射并将背景着色器时间流速平滑降至静态微呼吸（`15%` 速率），保留柔和透明度淡入淡出与助眠亮度渐隐；
   - `@media (prefers-reduced-transparency: reduce)`：所有 `.liquid-glass` 面板自动回退至 `--pod-solid` 不透明高对比底色并关闭 `backdrop-filter`；
   - `@media (prefers-contrast: more)`：提升边框不透明度至 `0.28` 并强化琴弦特征音与控件轮廓。

---

## 5. 24 点 Apple Design Award 消费级空间美学 2× Retina 终审门禁清单（`A01..A24`）

视觉与交互终审阶段在 `1920×1080 @2x`、`1440×900 @2x`、`390×844 @2x` 真机无头 Edge 截图中逐项执行以下 24 条刚性视觉与交互审计：

| 门禁编号 | 审计维度 | 刚性量化通过标准（Pass Criteria） |
| :---: | :--- | :--- |
| **A01** | **78%+ 生命画布呼吸感** | 常态桌面上 `#worldCanvas` 无遮挡可视面积占比 **`>= 78%`**，严禁做成多栏密集卡片后台。 |
| **A02** | **全着色器 AAA 主文字对比** | 在最亮 `落日胶片` 与最暗 `冰岛极光` 世界及四时天光下，`曜石暗夜` 与 `晨雾凝脂` 双主题主文字实测对比度均 **`>= 7.0:1`**。 |
| **A03** | **次级标签与按钮 AA 对比** | 次级文字、频道名称、琴弦音名、占位符与实色主按钮对比度均 **`>= 4.5:1`**，图标与旋钮/滑块轨道边界 **`>= 3.0:1`**。 |
| **A04** | **1px 顶光液态玻璃双层纪律** | 所有悬浮玻璃舱具备 `blur(28px) saturate(175%)` 与 `1px` 顶部受光镜面高光，内层卡片与琴弦严守单层毛玻璃克制层级（无玻璃叠玻璃浑浊感）。 |
| **A05** | **同心圆角几何对齐** | 外舱 `22px` → 内卡/琴弦 `14px` → 胶囊按键 `10px` 严格遵循 `R_inner = R_outer - Padding` 同心曲率。 |
| **A06** | **单抽屉排他与空间零碰撞** | 右侧四大空间抽屉（混音星图、呼吸共振、灵感胶囊、今日心流）严格互斥开启（同屏最多打开 **`1`** 个抽屉）；桌面端底部灵境琴垫与单抽屉同屏时同步左移避让严格 **`0px` 重叠**，移动端琴垫与底部抽屉严格双向互斥。 |
| **A07** | **等宽时间读数零抖动** | 心流计时器、24h 天光时刻、助眠倒计时、呼吸秒数与统计时长 100% 启用 `tabular-nums`，数值跳变时水平宽度变化严格为 **`0px`**。 |
| **A08** | **全域零 Emoji 纯矢量图标** | 六大世界、六轨声源、三款琴垫音色、四时天光、助眠仪式与工具栏 **`0` 枚 Emoji 图标**，全部采用等笔触精致内联 SVG。 |
| **A09** | **Xiaxia 弹簧滑块与按压反馈** | `#worldTabs` 与分段胶囊具备丝滑弹簧滑块，所有可用按钮具备 `110ms` `:not(:disabled):active` `scale(0.975)` 瞬时回馈。 |
| **A10** | **严禁 `过渡所有 CSS 属性`** | 全仓样式扫描 `过渡所有 CSS 属性` 命中数为 **`0`**，主题切换具备 `.theme-switching` 零涂抹保护。 |
| **A11** | **360° 混音星图零重叠** | `#spatialRadarCanvas` 六枚声源星球支持拖拽定位与脉冲波纹，星球文字标签距画布边缘 **`>= 8px`** 且互不遮挡。 |
| **A12** | **旋钮计时器直觉操控** | `#flowTimerPod` 圆环刻度清晰锐利，支持圆周拖拽磁吸调时、快捷预设点选与键盘无障碍调节。 |
| **A13** | **8 瓣正念呼吸几何美感** | `#breathCanvas` 八瓣半透虹彩花朵随吸气/屏息/呼气平滑舒展旋转，相位文字与剩余秒数清晰居中不撞花瓣。 |
| **A14** | **1600×1000 2.0 声音明信片构图** | 导出的 `.png` 海报镌刻 `2.0 SPATIAL INSTRUMENT EDITION` 印记，融合留白画框、实时世界与星尘画面、天光时刻、灵感寄语与混音星群条，零截断零重叠。 |
| **A15** | **`Z` 键无界沉浸丝滑进退** | 按 `Z` 或点 `#zenBtn` 后全部悬浮舱优雅退场，角落保留单一低干扰退出胶囊，按 `Esc / Z` 瞬时完整归位。 |
| **A16** | **`⌘K` 灵境指令键盘闭环** | `Ctrl+K / ⌘K` 秒开命令面板，支持检索 6 大世界、灵境琴垫音色、天光四时、助眠仪式、计时与呼吸指令，单按 `Esc` 关闭并归还焦点。 |
| **A17** | **三视口零横向溢出** | `1920×1080`、`1440×900`、`390×844` 双主题全状态实测 `scrollWidth <= clientWidth`，横向溢出 **`0px`**。 |
| **A18** | **移动端 iOS 底部抽屉热区** | `390×844` 下世界栏横向遮罩内滑顺畅，浮层呈底部圆角 Sheet，琴弦、天光滑块与主控按钮触控热区 **`>= 44×44px`**。 |
| **A19** | **纯离线 CSP 零外链零报错** | `file://` 打开 `dist/index.html` 全程 `0` 控制台错误、`0` 页面异常、`0` 外部网络/字体/音频请求，首屏 WebGL2 冷启动 **`< 1000ms`**。 |
| **A20** | **100% 纯消费级温度文案** | 全站文案与文档 **`0` 禁用防御词**、**`0` 生硬技术行话与学院派晦涩术语**，语言温润克制、富有生活美学感染力。 |
| **A21** | **零错音灵境琴垫与六世界触音绽放** | `A–K` 键盘与 8 弦液态玻璃琴垫实现 `pointerdown` 零延迟发声与滑动抚弦（Glissando），全心境全和弦下 8 弦 100% 调式音阶吸附（零错音），内置毛毡钢/琉璃竖琴/暖电钢三音色，并在 6 座世界同帧触发流萤/流星/水母光环/宽银幕眩光/壁炉星火/霓虹散景专属绽放。 |
| **A22** | **24h 昼夜天光滑块与本机时钟联动** | `00:00–24:00` 连续天光色温滑块在 `0` 与 `1440` 周期无缝闭合，支持晨曦/正午/暮金/子夜四时预设与本机真实时间自动同步，跨全天候色温着色器背景下双主题对比度 100% 达标。 |
| **A23** | **60fps 流体星尘轨迹与降动效克制** | 指针划过画布与拨弦时实时渲染固定对象池零 GC 抖动的 60fps 贝塞尔流光丝带与阻尼星尘微粒（自适应融合当前世界色板）；开启 `prefers-reduced-motion: reduce` 时立即停止高频粒子喷射，保持静谧克制。 |
| **A24** | **15/30/60m 指数助眠音画双渐隐归零** | `15 / 30 / 60 分钟` 助眠仪式启用后，主输出有效音量与画面亮度（`u_sleepDim`）按指数曲线严格单调平滑衰减且不篡改用户主音量设定读数，到点双通道精确归零（`0.0`）休眠，轻触或按键即刻温柔唤醒恢复。 |
