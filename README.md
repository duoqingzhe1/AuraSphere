# AuraSphere · 灵境 2.2.0

雨从檐口落下，池面揉碎一盏灯的倒影。等你想坐一会儿，窗边还有一只猫。

[在线打开](https://duoqingzhe1.github.io/AuraSphere/) · [下载离线版](https://github.com/duoqingzhe1/AuraSphere/raw/refs/heads/main/dist/index.html) · [维护手册](HANDOFF.md) · [MIT](LICENSE)

![江南檐雨，隔一池雨水望向窗灯，左侧为计时器](docs/showcase/00_jiangnan.png)

## 给自己留几分钟

点「开启声景」，听雨落进院子。按 `Z` 或点顶部「沉浸」，停一会儿，控件会自己隐去。轻触画面或移动鼠标就能唤回。左右轻扫或按方向键换景，计时会继续。用 `Tab` 操作时，控件会等你选完。

打开左上角的下拉箭头，可以看见八处风景。**江南檐雨**和**山居有猫**都有雨和风。檐下能听清一颗颗水珠，到了屋里，窗玻璃把雨声隔得稍远。灯照着合上的书，猫还在看远处的山。

![山居有猫，一只黑猫坐在落地窗前望着雨雾中的山林](docs/showcase/07_mountain_cat.png)

还有映着金阁的**京都夜雨**、掠过雪峰的**冰岛极光**、银鱼停在蓝洞光束下的**深海微光**、海岬上的**落日胶片**、屋里的**雪夜壁炉**和能看见城市灯火的**微雨窗景**。

<details>
<summary>查看八景选单和京都池景</summary>

![八处风景的缩略图选单](docs/showcase/08_scene_picker.png)
![京都夜雨与心流计时器](docs/showcase/01_hero_kyoto_circadian.png)

</details>

## 声音和时间

- **调天光**　拖动天光滑块，或打开时钟同步，让亮度与色温跟随本机时间。手机竖屏点「调时」可展开时长和天光设置。
- **调远近**　在「混音星图」中拖动声源，左右调整方向，远近改变空间感。推子调节音量，点声轨名称切换静音。点击「收藏混音」，在「今日心流」里再次载入。
- **弹一段**　按 `P` 展开八弦琴垫，在琉璃琴、毛毡琴与暖电钢间切换。手指可以横向滑奏。琴垫跟随当前和声，背景暂停时也可以弹奏。
- **专注或休息**　拖动刻度环调节 5 到 120 分钟，点圆心开始或暂停。可独立关闭结束颂钵。呼吸面板提供三种节律和 15、30、60 分钟助眠渐隐。
- **留下灵感**　用「灵感胶囊」在本地记一句话，点对应条目的「制卡」生成 1600×1000 PNG。顶部「明信片」默认不引用私人文字。

## 分享一份配方

打开 **混音星图 → 配方**。复制链接给朋友，或把离线码粘贴进另一份灵境单文件的「载入他人的配方」。也可以在指令面板中搜索「配方」。浏览器不允许写剪贴板时，选中的文字可手动复制。

2.1 的旧链接仍然可用。打开两幅新景的配方需要 2.2 或更新版本。配方记录场景、当下天光、六轨音量与位置、静音、混响、旋律、双耳节拍和琴垫音色。打开链接时会停在分享时刻，接收者自己决定何时播放。载入不会改写对方的主音量、计时或收藏。分享的内容没有加密，持有链接的人可以读取参数。配方不含笔记、名称、专注记录或设备路径。

网页首次访问需要网络。要完全离线使用，请将 HTML 保存到本地后双击打开，八张 AI 生成的写实风景已嵌入文件。浏览器在本地合成声音，用 WebGL2 绘制雨滴、水光与雾气。设备不支持 WebGL2 时使用 Canvas 2D，部分细节会简化。系统开启「减少动态效果」会停下雨景和玻璃高光动画。页面不加载远程脚本、音频、字体或统计服务。收藏、灵感与记录存放在当前浏览器中。换设备、移动文件、清理站点数据或使用隐私浏览时，原有记录可能无法访问。

## 琴垫、混音与助眠

| 冰岛极光 · 八弦琴垫 | 京都夜雨 · 混音星图 |
| :---: | :---: |
| ![琴垫滑奏](docs/showcase/02_harmonia_aurora_meteors.png) | ![混音与琴垫](docs/showcase/03_kyoto_fireflies_mixer.png) |
| **落日胶片 · 暮金** | **深海微光 · 呼吸与助眠** |
| ![晨雾主题](docs/showcase/04_golden_coast_mist_daylight.png) | ![呼吸引导](docs/showcase/05_sleep_ritual_abyssal.png) |

<details>
<summary>手机竖屏 · 390×844</summary>
<img src="docs/showcase/09_mobile_mountain_cat.png" alt="竖屏的山居有猫" width="300">
<img src="docs/showcase/06_mobile_harmonia_pad.png" alt="手机上的八弦琴垫" width="300">
</details>

## 快捷键一览

| 快捷键 | 功能说明 |
| :--- | :--- |
| `A` `S` `D` `F` `G` `H` `J` `K` | 零错音即兴弹奏 8 根空间琴弦（含沉浸模式，输入和对话框内停用） |
| `P` | 展开 / 收起悬浮液态玻璃 8 弦灵境琴垫 |
| `Ctrl + K` / `⌘ + K` | 打开全局快捷指令面板（检索世界、琴垫音色、天光四时、助眠与呼吸） |
| `Z` | 进入或退出沉浸模式 |
| `←` / `→`（沉浸时） | 上一景 / 下一景 |
| `Esc` | 收起当前抽屉、指令面板或退出沉浸模式 |
| `←` / `→` 或 `Home` / `End`（聚焦场景） | 切换场景或跳到首尾 |
| `←` / `→`（聚焦计时环） | 以 5 分钟步进无障碍调节心流专注时长 |

---

## 开发构建与测试

推荐 Node.js 22。运行时没有第三方依赖，打包使用 esbuild。请在 Git 工作区执行以下命令。

```bash
npm install --no-audit --no-fund --package-lock=false
npm test
npm run build
npm run check:public
npm run check:e2e
npm run check:scenes
npm run check:weather
npm run check:quiet
```

前四步由 GitHub Actions 执行，主分支构建成功后部署 Pages。后四步需要本机的 Playwright 和支持 WebGL2 的 Edge 或 Chromium。可用 `PLAYWRIGHT_PATH` 指向 Playwright 模块、用 `EDGE_PATH` 指向浏览器可执行文件。验收会在三个视口、两种主题下检查控件与声画交互，输出 19 张 2× 截图。可将 `AURASPHERE_SHOT_DIR` 指向单独的空目录。`check:scenes` 对比八幅底图与桌面、竖屏画布，覆盖 WebGL2、Canvas 2D、沉浸模式及图形上下文恢复。设置 `AURASPHERE_SCENE_DIR` 可另存场景截图。`check:weather` 检查两种渲染方式下的雨滴运动、减少动态效果与触屏选中状态。`check:quiet` 验证沉浸控件、手势、选景、配方兼容和着色器故障回退，设置 `AURASPHERE_QUIET_DIR` 可保存截图。

详见 [2.2 工程交接](HANDOFF.md) 与 [2.0 设计和选型记录](docs/AURASPHERE_DESIGN_AND_OSS_SPEC.md)。
