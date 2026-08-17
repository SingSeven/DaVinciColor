# 星柒七简易配色v1.0 — Photoshop 2025 CEP 插件

参考稿定设计助理「达芬奇配色」PS 插件（https://vinci.pszhuli.com/）制作的
Photoshop 2025 CEP 面板。在原有 Color History 记录功能之上，新增核心配色能力：

- 🎨 **可视化取色主界面**：色相环 + 饱和度/明度方块 + RGB 滑块 + HEX 输入，拖拽即可精确选主色。
- 🔗 **关联配色分组**：主色 / 副色 / 元素 三个默评分组，可把当前色加入分组；底部「方案1/2/3…」支持存储多套配色。
- 🌈 **方案预览条**：根据当前主色实时生成邻近色渐变条，点击即可应用到图层。
- 🖱 **取色即用**：左键色块设为前景色，右键设为背景色；吸管按钮直接抓取 PS 当前前景色。
- 🧩 **一键铺色到图层**：把整套方案或色库，循环应用到选中的多个图层（文本 / 纯色填充 / 形状层用内容填充，普通/智能对象层用颜色叠加），对应达芬奇「一键修改多图层颜色」。
- 📚 **流行色库**：内置 60+ 套精选流行配色（流行 / 自然 / 柔和 / 复古 / 品牌 / 霓虹 / 美食 / 高级灰 / 渐变），支持搜索，点击应用。
- 🕘 **颜色历史**：自动轮询 PS 前景/背景并记录，可横/竖排、固定置顶，关闭面板后仍在（localStorage）。

## 目录结构
```
DaVinciColor-CEP/
├── manifest.xml          # CEP 扩展清单（PS2025 / CEP 13）
├── index.html            # 面板 UI（配色 / 色库 / 历史 三标签）
├── css/style.css
├── js/
│   ├── CSInterface.js    # CEP 桥接
│   └── main.js           # 面板逻辑（色彩理论 + 交互 + 桥接 + 历史）
├── host/
│   └── index.jsx         # ExtendScript：读取/设置颜色、应用到图层
├── data/
│   └── palettes.js       # 内置流行配色库
├── enable-cep-debug.reg  # 开启未签名扩展调试
└── README.md
```

## 安装步骤

### 1. 放置扩展目录
把整个 `DaVinciColor-CEP` 文件夹复制到 Photoshop 扩展目录（二选一）：

- 用户级（推荐，无需管理员）：
  `C:\Users\<你的用户名>\AppData\Roaming\Adobe\CEP\extensions\DaVinciColor-CEP`
- 系统级：
  `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\DaVinciColor-CEP`

> 若 `CEP\extensions` 不存在，手动新建即可。

### 2. 允许未签名扩展（开发期）
CEP 默认只加载签名扩展。调试未签名扩展需打开「调试模式」：

1. 按 `Win + R` 输入 `regedit` 打开注册表。
2. 定位 `HKEY_CURRENT_USER\Software\Adobe\CSXS.13`（Photoshop 2025 对应 CSXS.13）。
3. 新建字符串值（REG_SZ）：名称 `PlayerDebugMode`，数值 `1`。
4. 关闭注册表，重启 Photoshop。

> 也可直接双击本目录下的 `enable-cep-debug.reg` 导入（已覆盖 CSXS.8~13）。

### 3. 在 Photoshop 中打开
- Photoshop 2025：`窗口 → 扩展（旧版）→ 星柒七简易配色v1.0`。
- 若菜单里没有「扩展（旧版）」：去 `编辑 → 首选项 → 插件` 勾选「允许旧版扩展」并重启 PS。

## 使用方法
1. 打开一个文档，选中若干图层（不选则应用到当前图层）。
2. **配色** 标签：
   - 拖拽色相环/饱和度方块选主色，或滑动 RGB 滑块，或直接输入 HEX。
   - 中间预览条实时显示当前主色的关联配色，点击预览条可把整条配色应用到图层。
   - 使用「主色 / 副色 / 元素」分组管理配色；点分组右侧 `+` 把当前主色加入该分组。
   - 点底部「存储」可保存当前分组为新的方案（方案1、方案2…）。
3. **色库** 标签：搜索或浏览配色，点色条上某个颜色取色，或点「应用到选中图层」整套铺色。
4. **历史** 标签：自动记录用过的颜色，左键前景 / 右键背景 / 别针固定。

## 兼容性
- 目标 Photoshop 2025（v26）+ CEP 13；manifest 的 RequiredRuntime 设为 CSXS 9.0 以保证运行时向下兼容。
- 若需支持更早版本，把 `manifest.xml` 里 Host 的 `Version="[26.0,99.9]"` 改小（如 `[20.0,99.9]` 对应 CC 2019+）。

## 常见问题
- **菜单里没有面板**：确认扩展目录路径正确、`PlayerDebugMode=1` 已生效并重启 PS；CC 2025 记得勾选「允许旧版扩展」。
- **应用图层无效**：确认 `host/index.jsx` 随面板加载（看状态栏提示），且当前有打开的文档、已选中图层。
- **无法读取颜色**：文档处于 CMYK / 灰度等非 RGB 模式时可能受限，尽量在 RGB 文档下使用。

## 自定义
- 扩充色库：编辑 `data/palettes.js` 的 `DAVINCI_PALETTES` 数组。
- 历史上限 / 轮询频率：编辑 `js/main.js` 的 `MAX_HISTORY` / `POLL_INTERVAL`。
- 面板尺寸：编辑 `manifest.xml` 的 `<Geometry>`。
