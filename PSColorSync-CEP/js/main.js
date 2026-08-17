/*
 * 当前颜色同步 - Photoshop CEP 面板逻辑
 * 全屏无边框色块，实时同步 PS 前景/背景色；
 * 悬停显示 HEX / RGB，点击复制 HEX，左上角可切换前景/背景。
 */
(function () {
    "use strict";

    var csInterface = new CSInterface();

    // ---- 内联宿主脚本（幂等）----
    // 即便在 ScriptPath 未自动加载的精简/学习版 PS 上，也能保证取色可用。
    // 返回格式固定为管道分隔字符串，避免依赖 JSON（部分精简版移除了 JSON 对象）：
    //   成功: "OK|fr|fg|fb|br|bg|bb"  （缺色用 -1 占位）
    //   失败: "ERR|原因"
    var INLINE_HOST = [
        '(function () {',
        '  if (typeof $ === "undefined") { $ = {}; }',
        '  if (typeof $._colorsync === "undefined") { $._colorsync = {}; }',
        '  function ri(n) { return Math.round(Number(n)); }',
        '  function colorToRGB(c) {',
        '    if (c && c.rgb && typeof c.rgb.red === "number") {',
        '      return [ri(c.rgb.red), ri(c.rgb.green), ri(c.rgb.blue)];',
        '    }',
        '    try {',
        '      var s = new SolidColor();',
        '      if (c.cmyk) { s.cmyk = c.cmyk; }',
        '      else if (c.hsb) { s.hsb = c.hsb; }',
        '      else if (c.lab) { s.lab = c.lab; }',
        '      else if (c.gray) { s.gray = c.gray; }',
        '      else if (c.rgb) { s.rgb = c.rgb; }',
        '      else { return null; }',
        '      var x = app.convertColor(s, ColorModel.RGB);',
        '      return [ri(x.rgb.red), ri(x.rgb.green), ri(x.rgb.blue)];',
        '    } catch (e) { return null; }',
        '  }',
        '  $._colorsync.getBothColors = function () {',
        '    try {',
        '      var fr = colorToRGB(app.foregroundColor);',
        '      var br = colorToRGB(app.backgroundColor);',
        '      if (!fr && !br) { return "ERR|no colors"; }',
        '      var a = ["OK"];',
        '      if (fr) { a.push(fr[0], fr[1], fr[2]); } else { a.push(-1, -1, -1); }',
        '      if (br) { a.push(br[0], br[1], br[2]); } else { a.push(-1, -1, -1); }',
        '      return a.join("|");',
        '    } catch (e) { return "ERR|" + ((e && e.message) ? e.message : "unknown"); }',
        '  };',
        '})();'
    ].join("\n");

    var swatch = document.getElementById("swatch");
    var label = document.getElementById("label");
    var copyTip = document.getElementById("copyTip");
    var toggle = document.getElementById("toggle");

    var mode = "fg"; // "fg" | "bg"
    var current = { hex: "#000000", r: 0, g: 0, b: 0 };
    var POLL_INTERVAL = 250; // 轮询频率（毫秒），保证实时同步

    function toHex(r, g, b) {
        function h(n) { var s = n.toString(16); return s.length < 2 ? "0" + s : s; }
        return ("#" + h(r) + h(g) + h(b)).toUpperCase();
    }

    // 依据亮度决定文字颜色，保证浅色上也看得清
    function isLight(r, g, b) {
        var L = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return L > 0.62;
    }

    function applyColor(c) {
        if (!c) { return; }
        current = c;
        swatch.style.backgroundColor = c.hex;
        label.textContent = (mode === "fg" ? "前景  " : "背景  ") +
            c.hex + "   rgb(" + c.r + "," + c.g + "," + c.b + ")";
        label.style.color = isLight(c.r, c.g, c.b) ? "#1a1a1a" : "#ffffff";
    }

    function parseBoth(res) {
        if (!res) { return null; }
        var p = res.split("|");
        if (p[0] === "ERR") { return { error: p.slice(1).join("|") }; }
        return {
            fg: p[1] === "-1" ? null : { r: +p[1], g: +p[2], b: +p[3], hex: toHex(+p[1], +p[2], +p[3]) },
            bg: p[4] === "-1" ? null : { r: +p[4], g: +p[5], b: +p[6], hex: toHex(+p[4], +p[5], +p[6]) }
        };
    }

    function fetchColors() {
        csInterface.evalScript("$._colorsync.getBothColors()", function (res) {
            var data = parseBoth(res);
            if (!data || data.error) { return; }
            var c = (mode === "fg") ? data.fg : data.bg;
            if (c) { applyColor(c); }
        });
    }

    function showCopyTip() {
        copyTip.textContent = "已复制 " + current.hex;
        copyTip.classList.add("visible");
        clearTimeout(showCopyTip._t);
        showCopyTip._t = setTimeout(function () { copyTip.classList.remove("visible"); }, 900);
    }

    function copyHex() {
        var ok = false;
        try {
            var ta = document.createElement("textarea");
            ta.value = current.hex;
            ta.style.position = "fixed";
            ta.style.top = "-1000px";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
            document.body.removeChild(ta);
        } catch (e) { /* ignore */ }
        // execCommand 失败时的兜底（部分 CEP 版本支持 cep.util.clipboard）
        if (!ok && window.cep && window.cep.util && window.cep.util.clipboard) {
            try { window.cep.util.clipboard.setData(current.hex, "text"); ok = true; } catch (e2) {}
        }
        showCopyTip();
    }

    function updateToggle() {
        toggle.textContent = (mode === "fg") ? "前景色" : "背景色";
    }

    // ---- 事件 ----
    swatch.addEventListener("click", function (e) {
        if (e.target === toggle) { return; }
        copyHex();
    });
    toggle.addEventListener("click", function (e) {
        e.stopPropagation();
        mode = (mode === "fg") ? "bg" : "fg";
        updateToggle();
        fetchColors();
    });

    // ---- 启动 ----
    csInterface.evalScript(INLINE_HOST, function () {
        updateToggle();
        fetchColors();
        setInterval(fetchColors, POLL_INTERVAL);
    });
})();
