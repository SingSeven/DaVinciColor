#target photoshop

// ============================================================================
// 当前颜色同步 - ExtendScript (Photoshop 宿主端)
// 在 $._colorsync 上暴露 getBothColors，由 CEP 面板通过 evalScript 调用。
//
// 返回格式（管道分隔，避免依赖 JSON）：
//   成功: "OK|fr|fg|fb|br|bg|bb"   （缺色用 -1 占位）
//   失败: "ERR|原因"
//
// 兼容 RGB / CMYK / HSB / Lab / 灰度 文档：非 RGB 颜色会经 app.convertColor
// 转为 RGB 后再输出，保证面板始终拿到可显示的色值。
// ============================================================================

(function () {
    "use strict";

    if (typeof $ === "undefined") { $ = {}; }
    if (typeof $._colorsync === "undefined") { $._colorsync = {}; }

    function ri(n) { return Math.round(Number(n)); }

    function colorToRGB(c) {
        // 已经是 RGB 模型，直接取值
        if (c && c.rgb && typeof c.rgb.red === "number") {
            return [ri(c.rgb.red), ri(c.rgb.green), ri(c.rgb.blue)];
        }
        // 其它色彩模型：构造 SolidColor 后转换为 RGB
        try {
            var s = new SolidColor();
            if (c.cmyk) { s.cmyk = c.cmyk; }
            else if (c.hsb) { s.hsb = c.hsb; }
            else if (c.lab) { s.lab = c.lab; }
            else if (c.gray) { s.gray = c.gray; }
            else if (c.rgb) { s.rgb = c.rgb; }
            else { return null; }
            var x = app.convertColor(s, ColorModel.RGB);
            return [ri(x.rgb.red), ri(x.rgb.green), ri(x.rgb.blue)];
        } catch (e) {
            return null;
        }
    }

    $._colorsync.getBothColors = function () {
        try {
            var fr = colorToRGB(app.foregroundColor);
            var br = colorToRGB(app.backgroundColor);
            if (!fr && !br) { return "ERR|no colors"; }
            var a = ["OK"];
            if (fr) { a.push(fr[0], fr[1], fr[2]); } else { a.push(-1, -1, -1); }
            if (br) { a.push(br[0], br[1], br[2]); } else { a.push(-1, -1, -1); }
            return a.join("|");
        } catch (e) {
            return "ERR|" + ((e && e.message) ? e.message : "unknown");
        }
    };
})();
