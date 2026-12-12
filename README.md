# 长安行 · 唐长安城三维漫游

[进入长安城](https://awaity.github.io/changan-tour/) · [操作指引](#操作) · [复原说明](#复原依据与边界)

Vue 3 + TypeScript + Three.js 的纯浏览器城市漫游。初始站在盛唐明德门外，穿桥向北便是朱雀大街。模型、地面纹理、匾额、全景天空与音效由本地代码生成。默认不需要 API、CDN、账号或外部模型服务器。

## 启动与发布

使用 Node.js 22.13+ 和 pnpm 11（开发环境 Node 22.23.2，`packageManager` 固定为 pnpm 11.23.0）。在 `changan-tour/` 执行：

```bash
pnpm install
pnpm dev
```

访问 Vite 给出的地址，支持 HMR。同一局域网的手机调试可运行 `pnpm dev --host 0.0.0.0`，用手机访问终端显示的局域网地址。浏览器需支持 WebGL 2；鼠标锁定和全屏受浏览器权限、嵌入容器策略限制。

```bash
pnpm lint             # ESLint
pnpm typecheck        # TS 引擎与 Vue SFC 严格检查
pnpm test             # 三个年代的建城、碰撞、NPC、导览与绘制预算
pnpm build            # 类型检查 + 生成 dist/
pnpm preview          # 预览静态产物
pnpm format           # Prettier 格式化
```

把 `dist/` **里面的全部内容**上传至静态站点即可。Vite 使用相对资源路径，支持子目录。不要双击 `index.html` 走 `file:` 协议。浏览器测试需在构建后执行 `pnpm exec playwright install chromium`（Linux 如缺系统库可使用 `install --with-deps chromium`），再运行 `pnpm test:browser`。测试自动启动静态预览，在 `test-results/` 保存截图，使用启用 WebGL 的 Chromium 检查画布与交互。软件光栅环境可能需要数分钟。

GitHub Pages 使用 `gh-pages` 分支的根目录。`main` 只保存源码；更新网站时需重新构建，将 `dist/` 中的内容（含 `.nojekyll` 和 `licenses/`）同步到 `gh-pages`，不保留外层 `dist` 目录。随站点分发的第三方许可见 [public/licenses](public/licenses)。

## 操作

| 功能     | 桌面                                                                 | 移动端                         |
| -------- | -------------------------------------------------------------------- | ------------------------------ |
| 行走     | WASD，左 Shift 快走，空格跳跃                                        | 左下摇杆，右下跳跃             |
| 第三人称 | 拖拽旋转、滚轮缩放                                                   | 滑动旋转、双指缩放             |
| 第一人称 | 视角面板切换后锁定鼠标，Esc 释放；点击空白重新锁定。无法锁定时可拖拽 | 右侧滑动转头                   |
| 交互     | 悬停地标，左键点人或建筑；锁定时以屏幕中心为准                       | 轻触行人、城门、坊、宫殿或市场 |
| 退出对话 | 点击关闭、点弹窗外或 Esc                                             | 轻触关闭或弹窗外               |
| 地点     | 左侧「地点」或右下方位图，展开后可选更多城门                         | 左上菜单或右侧地图按钮         |
| 导览     | 左侧「导览」，选择路线后自动从起点出发，暂停、继续或结束             | 菜单内选路线，控制条靠上横排   |

- 顶部切换初唐、盛唐、晚唐。切换时结束旧导览并重建场景；当前位置变为障碍时回到南门。手动移动或打开对话会暂停导览，退出导览后恢复自由行走。
- 「时辰」切换白天、黄昏、夜晚。控制面板中的「设置」包含行人、粒子、旗幡、网格、史迹标注、画质与声音。移动端默认低配、关闭大批粒子，关闭低配开关可恢复高配。行人关闭不影响主角。
- 第三人称拉近镜头时，视线自动降至人物身前。可绕到正面看幞头、高髻和面部细节，也可到门楼下观察斗拱、彩绘梁枋和门板，夜间到太极宫看纸窗透光。
- 默认静音。右上角音量图标或设置中解除静音，首次开启后才加载 Web Audio 模块。五声音阶拨弦、脚步、近市场的嘈杂环境声分别可控；它们是合成音色，不是唐代乐器或人声实录。

## 复原依据与边界

以隋大兴城、唐长安城的中轴、宫城皇城、外郭、两市与里坊关系为骨架。明德门五道、宫城北门、皇城南三门，东西两市分置，皇城正南以两门横街为主，侧翼以十字街为主。按常用的 108 坊口径生成游览网格；不同文献对坊数、改名和并坊有不同记载。资料线索：宋敏求《长安志》卷七至卷十、《乾隆西安府志》卷五十五、陕西省地方志资料《西安市志》城建相关章节。

这是**可行走的低模形制推演**，不作为考古测绘或精确断代成果。坐标以北为 -Z、东为 +X，朱雀街中线 X=0。外郭约 800×720 场景单位，横纵轴按游览需求压缩；人物、屋宇、城门、道路非统一比例。坊名、次序、城渠走向、次要门址、宅院、宫苑和室外陈设均有取舍；程序屋顶、店招、色彩、服饰与人物故事为艺术诠释，文字使用简体字。夜景仍可入坊逛市，未模拟历史宵禁。推荐路线是项目内置游线，不代表文旅部门发布的实地线路。

| 切片                  | 场景差异                                               |
| --------------------- | ------------------------------------------------------ |
| 初唐，贞观四年（630） | 太极宫为中枢，南坊田圃较多，未出现后建宫苑、慈恩寺塔   |
| 盛唐，天宝元年（742） | 大明宫、兴庆宫和慈恩寺塔，商铺与行人最密集             |
| 晚唐，大中五年（851） | 部分坊外增加临街贸易，茶坊、纸铺、书肆等，人口密度改变 |

## 代码导航

```text
src/
  main.ts · App.vue · style.scss     Vue 界面、响应式 SCSS 与状态同步
  components/CityMap.vue            城市数据驱动的实时地图与图例
  components/TouchPad.vue           指针捕获、多触点摇杆
  data/city.ts · types.ts           城门、街坊、地标、史迹文案及接口
  engine/
    SceneManager.ts                 渲染循环、资源装卸、窗口适配
    CameraController.ts             OrbitControls 轨道、PointerLockControls、键盘与触摸
    CityBuilder.ts · Obstacles.ts    造城与碰撞索引、GLTF 覆写
    geometry.ts · architecture.ts   构件、实例批次及远近模型
    finishes.ts                     门板、瓦面、梁枋、窗纸图集和灯光遮罩
    figures.ts · portrait.ts        人物曲面、角色衣饰、面部和织锦图集
    textures.ts · Environment.ts    材质、天空、日照、飞鸟和炊烟
    NpcManager.ts                   角色原型、行走动画与人设
    InteractionManager.ts           拾取、视线检测和点击/拖拽区分
    AudioManager.ts                 按需创建 Web Audio 图
    TimelineManager.ts              年代参数和重建调度
    TourGuideManager.ts             路点、进度和暂停状态
tests/                              Node 场景测试与 Playwright 验收
tools/                              Vue 及 ESLint 的编译器兼容工具区
```

Vite 8.4.2、Vue 3.5.47、Three.js 与 `@types/three` 0.187.0、TypeScript 7.0.2；使用 Sass、`@lucide/vue` 与本地 `@fontsource/ma-shan-zheng` 分片字体。TS 7 负责编译检查核心引擎、数据与测试；`vue-tsc` 依赖的 Volar 和 `typescript-eslint` 仍使用旧编译器 API，因此通过 pnpm workspace 在 `tools/` 隔离 TS 6.0.3，使用同一份严格 `tsconfig.json` 检查所有 SFC。无需另进子目录安装。ESLint 禁止显式 `any`，Prettier 负责排版。

## 扩展

1. **GLTF / GLB**：将自带贴图的 `taiji.glb` 置于 `public/models/`，在 `App.vue` 的 `await scene.init()` 后调用 `await scene.replaceModel('taiji', import.meta.env.BASE_URL + 'models/taiji.glb', 1)`。`GLTFLoader` 动态引入，成功后隐藏原主殿的远近实例，保留原碰撞。可用 `taiji`、`daming`、`xing`、`cien` 及各城门 id，城门只换台基以上的门楼。原点为建筑底面中心，Y 向上，正面 +Z，门向自动调整。若尺寸变化同步修改 `CityBuilder` 的占地和匾额。切换时期会释放旧资源，按需重新载入新时期模型。
2. **对话与任务**：`NpcManager` 创建有稳定编号的 `Person`。向 `Dialogue.replies` 增加 `{ label, next, questId? }`；`App.vue` 负责切换 `next`，可在选择回调中按 `questId` 接入任务状态和存档。当前仅内置对话，没有外部任务服务。
3. **时期与游线**：在 `data/types.ts` 扩展 `Era`，在 `TimelineManager.periods` 加入 `Profile`，按需在 `city.ts`、`CityBuilder` 与 `NpcManager` 补充分期数据，时间轴自动取值。路线扩展 `TourGuideManager.routes`，折点放在可通行街道中心。执行 `pnpm test` 确认各年景的每条游线能到达终点。
4. **性能**：大体量构件使用顶点色烘焙、`InstancedMesh`、远近原型和距离/方向剔除，碰撞按空间格分桶。静态预算测试统计的是可见批次，不含动态人物、透明物或阴影额外通道，不代表实机帧率。调整分辨率上限见 `SceneManager.size()`。
