# 当前颜色同步 — Photoshop 2025 CEP 插件

一个极简的 Photoshop CEP 面板：整个面板就是一块**无边框的色块**，实时同步
Photoshop 当前的**前景色 / 背景色**。

- 🟥 **全屏无边框色块**：铺满面板内容区，无边框、无圆角，所见即当前色。
- 🔄 **实时同步**：每 250ms 轮询一次 PS，切换吸管/调色板改色后色块立即跟随。
- 🏷 **悬停显示信息**：鼠标移入，底部渐显当前色的 `HEX` 与 `rgb(...)`，并按明暗自动切换文字颜色保证可读。
- 📋 **点击复制**：单击色块即把当前 `HEX` 复制到剪贴板（顶部气泡提示）。
- 🔀 **前景 / 背景切换**：悬停时左上角出现小按钮，可切换显示前景色或背景色。

> 说明：Photoshop 的面板标题栏由 PS 自身绘制，无法通过 CEP 去除；
> 「无边框」指色块本身铺满面板、无任何边框/圆角装饰。

## 目录结构
```
PSColorSync-CEP/
├── manifest.xml          # CEP 扩展清单（PS2025 / CEP 13）
├── index.html            # 面板 UI（仅一个全屏色块）
├── css/style.css         # 无边框样式
├── js/
│   ├── CSInterface.js    # CEP 桥接（Adobe 标准库）
│   └── main.js           # 面板逻辑（轮询、渲染、复制、切换）
├── host/
│   └── index.jsx         # ExtendScript：读取 PS 前景/背景色
├── enable-cep-debug.reg  # 开启未签名扩展调试
└── README.md
```

## 安装步骤

### 1. 放置扩展目录
把整个 `PSColorSync-CEP` 文件夹复制到 Photoshop 扩展目录（二选一）：

- 用户级（推荐，无需管理员）：
  `C:\Users\<你的用户名>\AppData\Roaming\Adobe\CEP\extensions\PSColorSync-CEP`
- 系统级：
  `C:\Program Files (x86)\Common Files\Adobe\CEP\extensions\PSColorSync-CEP`

> 若 `CEP\extensions` 不存在，手动新建即可。

### 2. 允许未签名扩展（开发期）
CEP 默认只加载签名扩展。本扩展未签名，需打开「调试模式」：

1. 按 `Win + R` 输入 `regedit` 打开注册表。
2. 定位 `HKEY_CURRENT_USER\Software\Adobe\CSXS.13`（Photoshop 2025 对应 CSXS.13）。
3. 新建字符串值（REG_SZ）：名称 `PlayerDebugMode`，数值 `1`。
4. 关闭注册表，重启 Photoshop。

> 也可直接双击本目录下的 `enable-cep-debug.reg` 导入（已覆盖 CSXS.8~13）。

### 3. 在 Photoshop 中打开
- Photoshop 2025：`窗口 → 扩展（旧版）→ 当前颜色同步`。
- 若菜单里没有「扩展（旧版）」：去 `编辑 → 首选项 → 插件` 勾选「允许旧版扩展」并重启 PS。
- 学习版 / 精简版 PS 若默认禁用了 CEP，请务必完成第 2 步并确认已勾选「允许旧版扩展」。

## 使用方法
1. 打开面板后，色块立即显示 PS 当前前景色。
2. 在 PS 里改前景/背景色（吸管、调色板、拾色器等），色块会在约 0.25 秒内跟随更新。
3. 鼠标移入面板：底部显示 `HEX` 与 `rgb(...)`；左上角出现「前景色 / 背景色」切换按钮。
4. 单击色块：复制当前 `HEX` 到剪贴板。

## 兼容性
- 目标 Photoshop 2025（v26）+ CEP 13；manifest 的 `RequiredRuntime` 设为 CSXS 9.0 以向下兼容。
- 在 CMYK / 灰度 / Lab 文档下也能工作：宿主脚本会把颜色统一转换为 RGB 再显示。
- 若需支持更早版本，把 `manifest.xml` 里 Host 的 `Version="[26.0,99.9]"` 改小（如 `[20.0,99.9]` 对应 CC 2019+）。

## 常见问题
- **菜单里没有面板**：确认扩展目录路径正确、`PlayerDebugMode=1` 已生效并重启 PS；CC 2025 记得勾选「允许旧版扩展」。
- **色块一直是黑的**：确认 `host/index.jsx` 随面板加载（已在 manifest 的 ScriptPath 指定），且 PS 里确有前景色；若仍是黑，可检查 PS 控制台是否有 ExtendScript 报错。
- **复制无效**：极少数 CEP 版本不支持 `execCommand('copy')`，已内置 `cep.util.clipboard` 兜底；如仍失败，可手动记录底部显示的 HEX。

## 自定义
- 轮询频率：编辑 `js/main.js` 的 `POLL_INTERVAL`（毫秒，越小越跟手、越费资源）。
- 面板尺寸：编辑 `manifest.xml` 的 `<Geometry>`（默认 260×260 正方，范围 160~700）。
