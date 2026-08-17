/*
 * 星柒七简易配色v1.0 - panel logic
 * 主界面：色相环 + 饱和度/明度方块 + RGB 滑块 + 关联配色分组
 * 色库：内置流行配色
 * 历史：轮询 PS 前景/背景并记录
 * 应用：将方案/配色库铺到选中图层（文本/纯色/形状/任意图层）
 */
(function () {
    "use strict";

    var csInterface = new CSInterface();

    // ====================================================================
    // INLINE host logic (fallback). Runs inside evalScript so the panel
    // still reads/sets color on builds where <ScriptPath> auto-loading is
    // disabled. Layer-apply needs the full host/index.jsx.
    // ====================================================================
    var INLINE_HOST = [
        '(function () {',
        '  if (typeof $ === "undefined") { $ = {}; }',
        '  if (typeof $._davinci === "undefined") { $._davinci = {}; }',
        '  function toHex(n){ var s=Number(Math.round(n)).toString(16); if(s.length<2)s="0"+s; return s; }',
        '  function rgbToHex(r,g,b){ return ("#"+toHex(r)+toHex(g)+toHex(b)).toUpperCase(); }',
        '  function solidFromHex(hex){ hex=String(hex).replace("#",""); if(hex.length!==6) return null; var r=parseInt(hex.substr(0,2),16),g=parseInt(hex.substr(2,2),16),b=parseInt(hex.substr(4,2),16); var s=new SolidColor(); s.rgb.red=r; s.rgb.green=g; s.rgb.blue=b; return s; }',
        '  function modelToRGB(c){ var r,g,b; if(c&&c.rgb&&typeof c.rgb.red==="number"){ r=Math.round(c.rgb.red);g=Math.round(c.rgb.green);b=Math.round(c.rgb.blue); return {r:r,g:g,b:b,hex:rgbToHex(r,g,b)};} try{ var s=new SolidColor(); if(c.cmyk)s.cmyk=c.cmyk; else if(c.hsb)s.hsb=c.hsb; else if(c.lab)s.lab=c.lab; else if(c.gray)s.gray=c.gray; else if(c.rgb)s.rgb=c.rgb; else return {error:"unsupported"}; var x=app.convertColor(s,ColorModel.RGB); r=Math.round(x.rgb.red);g=Math.round(x.rgb.green);b=Math.round(x.rgb.blue); return {r:r,g:g,b:b,hex:rgbToHex(r,g,b)};}catch(e){return {error:e.message};} }',
        '  $._davinci.getBothColors=function(){ try{ var fg=app.foregroundColor,bg=app.backgroundColor,res={fg:null,bg:null}; if(fg)res.fg=modelToRGB(fg); if(bg)res.bg=modelToRGB(bg); return JSON.stringify(res);}catch(e){return JSON.stringify({error:e.message});} };',
        '  $._davinci.getForegroundColor=function(){ try{ var c=app.foregroundColor; if(!c)return JSON.stringify({error:"no fg"}); return JSON.stringify(modelToRGB(c)); }catch(e){return JSON.stringify({error:e.message});} };',
        '  $._davinci.setForegroundColor=function(hex){ try{ var s=solidFromHex(hex); if(!s)return "err:badhex"; app.foregroundColor=s; return "ok"; }catch(e){return "err:"+e.message;} };',
        '  $._davinci.setBackgroundColor=function(hex){ try{ var s=solidFromHex(hex); if(!s)return "err:badhex"; app.backgroundColor=s; return "ok"; }catch(e){return "err:"+e.message;} };',
        '  return "inlined";',
        '})()'
    ].join("\n");

    // ------------------------------------------------------------- elements
    var TABS = document.querySelectorAll(".tab-btn");
    var STATUS = document.getElementById("status");

    // color wheel
    var CURRENT_COLOR_CIRCLE = document.getElementById("currentColorCircle");
    var HUE_RING = document.getElementById("hueRing");
    var HUE_THUMB = document.getElementById("hueThumb");
    var SV_SQUARE = document.getElementById("svSquare");
    var SV_THUMB = document.getElementById("svThumb");
    var MAIN_HEX = document.getElementById("mainHex");
    var SLIDERS_CONTAINER = document.getElementById("sliders");
    var SLIDER_MODE_TABS = document.getElementById("sliderModeTabs");
    var SCHEME_STRIP = document.getElementById("schemeStrip");

    // groups & save to library
    var GROUPS_LIST = document.getElementById("groupsList");
    var GROUP_NAME = document.getElementById("groupName");
    var ADD_GROUP = document.getElementById("addGroup");
    var SAVE_SCHEME = document.getElementById("saveScheme");
    var SAVE_SCHEME_NAME = document.getElementById("saveSchemeName");

    // toolbar
    var TOOL_PICK = document.getElementById("toolPick");
    var TOOL_INVERT = document.getElementById("toolInvert");
    var MODE_SWATCH = document.getElementById("modeSwatch");
    var MODE_GRADIENT = document.getElementById("modeGradient");

    // apply
    var APPLY_SCHEME = document.getElementById("applyScheme");
    var LAYER_HINT = document.getElementById("layerHint");

    // library
    var LIB_SEARCH = document.getElementById("libSearch");
    var PALETTE_LIST = document.getElementById("paletteList");

    // history
    var SWATCHES = document.getElementById("swatches");
    var BTN_LAYOUT = document.getElementById("btnLayout");
    var BTN_ADD = document.getElementById("btnAdd");
    var BTN_CLEAR = document.getElementById("btnClear");
    var CURRENT_FG = document.getElementById("current-fg");
    var CURRENT_BG = document.getElementById("current-bg");

    // ------------------------------------------------------------- state
    var mainColor = { r: 255, g: 0, b: 0, h: 0, s: 100, v: 100, hex: "#FF0000" };
    var stripMode = "swatch"; // gradient | swatch
    var sliderMode = "rgb"; // rgb | hsb | cmyk | lab | web
    var defaultGroups = function () {
        return {
            main: { name: "主色", colors: ["#FF0000"] },
            secondary: { name: "副色", colors: [] },
            element: { name: "元素", colors: [] }
        };
    };
    var groups = loadJSON("davinci.groups.v1", defaultGroups());
    var activeGroupKey = "main";
    var customPalettes = loadJSON("davinci.customPalettes.v1", []);
    var LS_CUSTOM_PALETTES = "davinci.customPalettes.v1";

    // ============================================================== UTILS
    function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }
    function normalizeHex(hex) { return String(hex).toUpperCase(); }
    function deepCopy(obj) { return JSON.parse(JSON.stringify(obj)); }
    function loadJSON(key, fallback) {
        try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
        catch (e) { return fallback; }
    }
    function saveJSON(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

    // ============================================================== COLOR MATH
    function hexToRgb(hex) {
        hex = String(hex).replace("#", "");
        if (hex.length === 3) { hex = hex.split("").map(function (c) { return c + c; }).join(""); }
        var n = parseInt(hex, 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }
    function rgbToHex(r, g, b) {
        return "#" + [r, g, b].map(function (x) {
            return clamp(Math.round(x), 0, 255).toString(16).padStart(2, "0");
        }).join("").toUpperCase();
    }
    function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b);
        var h, s, v = max;
        var d = max - min;
        s = max === 0 ? 0 : d / max;
        if (max === min) { h = 0; }
        else {
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                default: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, v: v * 100 };
    }
    function hsvToRgb(h, s, v) {
        h /= 360; s /= 100; v /= 100;
        var r, g, b;
        if (s === 0) { r = g = b = v; }
        else {
            var i = Math.floor(h * 6);
            var f = h * 6 - i;
            var p = v * (1 - s);
            var q = v * (1 - f * s);
            var t = v * (1 - (1 - f) * s);
            switch (i % 6) {
                case 0: r = v; g = t; b = p; break;
                case 1: r = q; g = v; b = p; break;
                case 2: r = p; g = v; b = t; break;
                case 3: r = p; g = q; b = v; break;
                case 4: r = t; g = p; b = v; break;
                case 5: r = v; g = p; b = q; break;
            }
        }
        return { r: r * 255, g: g * 255, b: b * 255 };
    }
    function setMainColorFromRGB(r, g, b, fromSlider, fromSync) {
        r = clamp(Math.round(r), 0, 255);
        g = clamp(Math.round(g), 0, 255);
        b = clamp(Math.round(b), 0, 255);
        var hsv = rgbToHsv(r, g, b);
        mainColor = { r: r, g: g, b: b, h: hsv.h, s: hsv.s, v: hsv.v, hex: rgbToHex(r, g, b) };
        updateColorUI(false, fromSlider, fromSync);
    }
    function setMainColorFromHSV(h, s, v, fromSlider, fromSync) {
        h = ((h % 360) + 360) % 360;
        s = clamp(s, 0, 100);
        v = clamp(v, 0, 100);
        var rgb = hsvToRgb(h, s, v);
        mainColor = { r: Math.round(rgb.r), g: Math.round(rgb.g), b: Math.round(rgb.b), h: h, s: s, v: v, hex: rgbToHex(rgb.r, rgb.g, rgb.b) };
        updateColorUI(false, fromSlider, fromSync);
    }
    function isValidHex(v) { return /^#?[0-9a-fA-F]{6}$/.test(v) || /^#?[0-9a-fA-F]{3}$/.test(v); }

    // CMYK conversion
    function rgbToCmyk(r, g, b) {
        var rp = r / 255, gp = g / 255, bp = b / 255;
        var k = 1 - Math.max(rp, gp, bp);
        var c = k === 1 ? 0 : (1 - rp - k) / (1 - k);
        var m = k === 1 ? 0 : (1 - gp - k) / (1 - k);
        var y = k === 1 ? 0 : (1 - bp - k) / (1 - k);
        return { c: Math.round(c * 100), m: Math.round(m * 100), y: Math.round(y * 100), k: Math.round(k * 100) };
    }
    function cmykToRgb(c, m, y, k) {
        c /= 100; m /= 100; y /= 100; k /= 100;
        var r = 255 * (1 - c) * (1 - k);
        var g = 255 * (1 - m) * (1 - k);
        var b = 255 * (1 - y) * (1 - k);
        return { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
    }

    // Lab conversion (D65)
    function rgbToLab(r, g, b) {
        function gammaInv(x) { x /= 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }
        var R = gammaInv(r), G = gammaInv(g), B = gammaInv(b);
        var X = R * 0.4124564 + G * 0.3575761 + B * 0.1804375;
        var Y = R * 0.2126729 + G * 0.7151522 + B * 0.0721750;
        var Z = R * 0.0193339 + G * 0.1191920 + B * 0.9503041;
        var Xn = 0.95047, Yn = 1.00000, Zn = 1.08883;
        function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
        var L = 116 * f(Y / Yn) - 16;
        var a = 500 * (f(X / Xn) - f(Y / Yn));
        var bval = 200 * (f(Y / Yn) - f(Z / Zn));
        return { L: Math.round(L), a: Math.round(a), b: Math.round(bval) };
    }
    function labToRgb(L, a, bval) {
        var Xn = 0.95047, Yn = 1.00000, Zn = 1.08883;
        var fy = (L + 16) / 116;
        var fx = a / 500 + fy;
        var fz = fy - bval / 200;
        function invf(t) { var t3 = t * t * t; return t3 > 0.008856 ? t3 : (t - 16 / 116) / 7.787; }
        var X = invf(fx) * Xn, Y = invf(fy) * Yn, Z = invf(fz) * Zn;
        function gamma(x) { return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; }
        var R = gamma(X *  3.2404542 + Y * -1.5371385 + Z * -0.4985314);
        var G = gamma(X * -0.9692660 + Y *  1.8760108 + Z *  0.0415560);
        var B = gamma(X *  0.0556434 + Y * -0.2040259 + Z *  1.0572252);
        return { r: clamp(Math.round(R * 255), 0, 255), g: clamp(Math.round(G * 255), 0, 255), b: clamp(Math.round(B * 255), 0, 255) };
    }

    // Web-safe colors
    function rgbToWeb(r, g, b) {
        function snap(v) { return Math.round(clamp(v, 0, 255) / 51) * 51; }
        return { r: snap(r), g: snap(g), b: snap(b) };
    }

    // Slider definitions
    var SLIDER_DEFS = {
        rgb: [
            { key: "r", label: "R", min: 0, max: 255, cls: "red", step: 1, get: function () { return mainColor.r; } },
            { key: "g", label: "G", min: 0, max: 255, cls: "green", step: 1, get: function () { return mainColor.g; } },
            { key: "b", label: "B", min: 0, max: 255, cls: "blue", step: 1, get: function () { return mainColor.b; } }
        ],
        hsb: [
            { key: "h", label: "H", min: 0, max: 360, cls: "hue", step: 1, get: function () { return Math.round(mainColor.h); } },
            { key: "s", label: "S", min: 0, max: 100, cls: "green", step: 1, get: function () { return Math.round(mainColor.s); } },
            { key: "b", label: "B", min: 0, max: 100, cls: "blue", step: 1, get: function () { return Math.round(mainColor.v); } }
        ],
        cmyk: [
            { key: "c", label: "C", min: 0, max: 100, cls: "red", step: 1, get: function () { return rgbToCmyk(mainColor.r, mainColor.g, mainColor.b).c; } },
            { key: "m", label: "M", min: 0, max: 100, cls: "green", step: 1, get: function () { return rgbToCmyk(mainColor.r, mainColor.g, mainColor.b).m; } },
            { key: "y", label: "Y", min: 0, max: 100, cls: "blue", step: 1, get: function () { return rgbToCmyk(mainColor.r, mainColor.g, mainColor.b).y; } },
            { key: "k", label: "K", min: 0, max: 100, cls: "web", step: 1, get: function () { return rgbToCmyk(mainColor.r, mainColor.g, mainColor.b).k; } }
        ],
        lab: [
            { key: "L", label: "L", min: 0, max: 100, cls: "web", step: 1, get: function () { return rgbToLab(mainColor.r, mainColor.g, mainColor.b).L; } },
            { key: "a", label: "a", min: -128, max: 127, cls: "green", step: 1, get: function () { return rgbToLab(mainColor.r, mainColor.g, mainColor.b).a; } },
            { key: "b", label: "b", min: -128, max: 127, cls: "blue", step: 1, get: function () { return rgbToLab(mainColor.r, mainColor.g, mainColor.b).b; } }
        ],
        web: [
            { key: "r", label: "R", min: 0, max: 255, cls: "red", step: 51, get: function () { return rgbToWeb(mainColor.r, mainColor.g, mainColor.b).r; } },
            { key: "g", label: "G", min: 0, max: 255, cls: "green", step: 51, get: function () { return rgbToWeb(mainColor.r, mainColor.g, mainColor.b).g; } },
            { key: "b", label: "B", min: 0, max: 255, cls: "blue", step: 51, get: function () { return rgbToWeb(mainColor.r, mainColor.g, mainColor.b).b; } }
        ]
    };

    function renderSliders() {
        SLIDERS_CONTAINER.innerHTML = "";
        var defs = SLIDER_DEFS[sliderMode];
        defs.forEach(function (def) {
            var row = document.createElement("div");
            row.className = "slider-row " + def.cls;
            var label = document.createElement("span");
            label.className = "slider-label";
            label.textContent = def.label;
            var input = document.createElement("input");
            input.type = "range";
            input.min = def.min;
            input.max = def.max;
            input.step = def.step;
            input.value = def.get();
            input.setAttribute("data-key", def.key);
            input.setAttribute("data-mode", sliderMode);
            var val = document.createElement("span");
            val.className = "slider-val";
            val.id = "val_" + sliderMode + "_" + def.key;
            val.textContent = def.get();
            input.addEventListener("input", onSliderInput);
            // 松开滑块时把当前主色写入 PS 前景色（与色轮 mouseup 一致）
            input.addEventListener("change", commitColorToPS);
            row.appendChild(label);
            row.appendChild(input);
            row.appendChild(val);
            SLIDERS_CONTAINER.appendChild(row);
        });
    }
    function updateSliderValues() {
        var defs = SLIDER_DEFS[sliderMode];
        defs.forEach(function (def) {
            var input = SLIDERS_CONTAINER.querySelector('input[data-key="' + def.key + '"]');
            var val = document.getElementById("val_" + sliderMode + "_" + def.key);
            if (input) { input.value = def.get(); }
            if (val) { val.textContent = def.get(); }
        });
    }
    function onSliderInput(e) {
        var input = e.target;
        var mode = input.getAttribute("data-mode");
        var key = input.getAttribute("data-key");
        var v = parseInt(input.value, 10);
        var valEl = document.getElementById("val_" + mode + "_" + key);
        if (valEl) { valEl.textContent = v; }
        var r, g, b, hsv;
        if (mode === "rgb") {
            r = key === "r" ? v : mainColor.r;
            g = key === "g" ? v : mainColor.g;
            b = key === "b" ? v : mainColor.b;
            setMainColorFromRGB(r, g, b, true);
        } else if (mode === "hsb") {
            var h = mainColor.h, s = mainColor.s, br = mainColor.v;
            if (key === "h") { h = v; } else if (key === "s") { s = v; } else if (key === "b") { br = v; }
            setMainColorFromHSV(h, s, br, true);
        } else if (mode === "cmyk") {
            var cmyk = rgbToCmyk(mainColor.r, mainColor.g, mainColor.b);
            if (key === "c") { cmyk.c = v; } else if (key === "m") { cmyk.m = v; } else if (key === "y") { cmyk.y = v; } else if (key === "k") { cmyk.k = v; }
            var rgb = cmykToRgb(cmyk.c, cmyk.m, cmyk.y, cmyk.k);
            setMainColorFromRGB(rgb.r, rgb.g, rgb.b, true);
        } else if (mode === "lab") {
            var lab = rgbToLab(mainColor.r, mainColor.g, mainColor.b);
            if (key === "L") { lab.L = v; } else if (key === "a") { lab.a = v; } else if (key === "b") { lab.b = v; }
            var rgb2 = labToRgb(lab.L, lab.a, lab.b);
            setMainColorFromRGB(rgb2.r, rgb2.g, rgb2.b, true);
        } else if (mode === "web") {
            var web = rgbToWeb(mainColor.r, mainColor.g, mainColor.b);
            if (key === "r") { web.r = v; } else if (key === "g") { web.g = v; } else if (key === "b") { web.b = v; }
            setMainColorFromRGB(web.r, web.g, web.b, true);
        }
    }

    // HSL helpers for scheme generation
    function rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        var max = Math.max(r, g, b), min = Math.min(r, g, b);
        var h, s, l = (max + min) / 2;
        if (max === min) { h = s = 0; }
        else {
            var d = max - min;
            s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                default: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
    }
    function hslToRgb(h, s, l) {
        h /= 360; s /= 100; l /= 100;
        var r, g, b;
        if (s === 0) { r = g = b = l; }
        else {
            var f = function (p, q, t) {
                if (t < 0) t += 1;
                if (t > 1) t -= 1;
                if (t < 1 / 6) return p + (q - p) * 6 * t;
                if (t < 1 / 2) return q;
                if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
                return p;
            };
            var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
            var p = 2 * l - q;
            r = f(p, q, h + 1 / 3);
            g = f(p, q, h);
            b = f(p, q, h - 1 / 3);
        }
        return { r: r * 255, g: g * 255, b: b * 255 };
    }
    function rotateHue(hex, deg) {
        var rgb = hexToRgb(hex);
        var hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
        hsl.h = (hsl.h + deg) % 360;
        if (hsl.h < 0) { hsl.h += 360; }
        var n = hslToRgb(hsl.h, hsl.s, hsl.l);
        return rgbToHex(n.r, n.g, n.b);
    }
    function genAnalogous(base) {
        return [rotateHue(base, -30), rotateHue(base, -15), base, rotateHue(base, 15), rotateHue(base, 30)];
    }
    function getPreviewColors(base) {
        return genAnalogous(base);
    }

    // ============================================================== UI UPDATE
    function updateColorUI(updateWheel, fromSlider, fromSync) {
        // SV 方块：水平为 白→当前色相纯色，并随当前色相实时变化
        var pure = hsvToRgb(mainColor.h, 100, 100);
        SV_SQUARE.style.background = "linear-gradient(to right, #fff, " + rgbToHex(pure.r, pure.g, pure.b) + ")";
        // 色相环外圈：固定纯色相彩虹（不随当前 S/V 变化）
        updateHueRingBackground();
        // current color circle
        CURRENT_COLOR_CIRCLE.style.background = mainColor.hex;
        // hue thumb position
        var ringRect = HUE_RING.getBoundingClientRect();
        var ringR = ringRect.width / 2;
        var angleRad = mainColor.h * Math.PI / 180; // hue increases clockwise from 3 o'clock
        var thumbR = ringR * 0.91;
        var hx = ringR + thumbR * Math.cos(angleRad);
        var hy = ringR + thumbR * Math.sin(angleRad);
        HUE_THUMB.style.left = hx + "px";
        HUE_THUMB.style.top = hy + "px";
        HUE_THUMB.style.background = mainColor.hex;

        // sv thumb position (s:0..100 left->right, v:100..0 top->bottom)
        var svRect = SV_SQUARE.getBoundingClientRect();
        var sx = (mainColor.s / 100) * svRect.width;
        var sy = (1 - mainColor.v / 100) * svRect.height;
        SV_THUMB.style.left = sx + "px";
        SV_THUMB.style.top = sy + "px";
        SV_THUMB.style.background = mainColor.hex;

        // hex
        MAIN_HEX.value = mainColor.hex.replace("#", "");
        // sliders
        if (!fromSlider) { updateSliderValues(); }
        if (sliderMode === "hsb") { updateHsbSliderBackgrounds(); }
        else { clearSliderInlineBackgrounds(); }

        updateSchemeStrip();
        if (!fromSync) { updateGroupRepresentative(); }
    }

    function updateHsbSliderBackgrounds() {
        if (sliderMode !== "hsb") { return; }
        var hInput = SLIDERS_CONTAINER.querySelector('input[data-key="h"]');
        var sInput = SLIDERS_CONTAINER.querySelector('input[data-key="s"]');
        var bInput = SLIDERS_CONTAINER.querySelector('input[data-key="b"]');
        if (hInput) {
            // H 条固定纯色相彩虹，不随当前 S/V 变化
            var stops = [];
            for (var i = 0; i <= 6; i++) {
                var rgb = hsvToRgb(i * 60, 100, 100);
                stops.push(rgbToHex(rgb.r, rgb.g, rgb.b));
            }
            hInput.style.background = "linear-gradient(to right, " + stops.join(", ") + ")";
        }
        if (sInput) {
            var c0 = hsvToRgb(mainColor.h, 0, mainColor.v);
            var c1 = hsvToRgb(mainColor.h, 100, mainColor.v);
            sInput.style.background = "linear-gradient(to right, " + rgbToHex(c0.r, c0.g, c0.b) + ", " + rgbToHex(c1.r, c1.g, c1.b) + ")";
        }
        if (bInput) {
            var b0 = hsvToRgb(mainColor.h, mainColor.s, 0);
            var b1 = hsvToRgb(mainColor.h, mainColor.s, 100);
            bInput.style.background = "linear-gradient(to right, " + rgbToHex(b0.r, b0.g, b0.b) + ", " + rgbToHex(b1.r, b1.g, b1.b) + ")";
        }
    }
    function clearSliderInlineBackgrounds() {
        var inputs = SLIDERS_CONTAINER.querySelectorAll('input[type=range]');
        for (var i = 0; i < inputs.length; i++) { inputs[i].style.background = ""; }
    }
    function updateHueRingBackground() {
        // 色环只显示纯色相（固定 S=100, V=100），不跟随当前 S/V 变化
        var stops = [];
        for (var i = 0; i < 12; i++) {
            var rgb = hsvToRgb(i * 30, 100, 100);
            stops.push(rgbToHex(rgb.r, rgb.g, rgb.b));
        }
        stops.push(stops[0]);
        HUE_RING.style.background = "conic-gradient(from 90deg, " + stops.join(", ") + ")";
    }

    function updateSchemeStrip() {
        var colors = getPreviewColors(mainColor.hex);
        if (stripMode === "gradient") {
            SCHEME_STRIP.style.background = "linear-gradient(to right, " + colors.join(", ") + ")";
            SCHEME_STRIP.innerHTML = "";
        } else {
            SCHEME_STRIP.style.background = "transparent";
            SCHEME_STRIP.innerHTML = "";
            colors.forEach(function (hex) {
                var c = document.createElement("div");
                c.style.flex = "1";
                c.style.background = hex;
                c.style.cursor = "pointer";
                c.title = hex + "\n左键：前景　右键：背景";
                c.addEventListener("click", function () { setForeground(hex); });
                c.addEventListener("contextmenu", function (e) { e.preventDefault(); setBackground(hex); });
                SCHEME_STRIP.appendChild(c);
            });
            SCHEME_STRIP.style.display = "flex";
        }
    }

    function updateGroupRepresentative() {
        // 主色分组的代表色始终跟随当前主色
        if (!groups.main.colors.length) {
            groups.main.colors.push(mainColor.hex);
        } else {
            groups.main.colors[0] = mainColor.hex;
        }
        renderGroups();
    }

    // ============================================================== WHEEL INTERACTION
    function getLocalPos(el, clientX, clientY) {
        var rect = el.getBoundingClientRect();
        return { x: clientX - rect.left, y: clientY - rect.top, w: rect.width, h: rect.height };
    }
    function updateHueFromPointer(x, y, w, h) {
        var cx = w / 2, cy = h / 2;
        var angle = Math.atan2(y - cy, x - cx) * 180 / Math.PI;
        var hue = (angle + 360) % 360;
        setMainColorFromHSV(hue, mainColor.s, mainColor.v);
    }
    function updateSVFromPointer(x, y, w, h) {
        var s = clamp(x / w * 100, 0, 100);
        var v = clamp(100 - y / h * 100, 0, 100);
        setMainColorFromHSV(mainColor.h, s, v);
    }

    var draggingHue = false, draggingSV = false;
    HUE_RING.addEventListener("mousedown", function (e) {
        draggingHue = true;
        var p = getLocalPos(HUE_RING, e.clientX, e.clientY);
        updateHueFromPointer(p.x, p.y, p.w, p.h);
    });
    SV_SQUARE.addEventListener("mousedown", function (e) {
        draggingSV = true;
        var p = getLocalPos(SV_SQUARE, e.clientX, e.clientY);
        updateSVFromPointer(p.x, p.y, p.w, p.h);
    });
    document.addEventListener("mousemove", function (e) {
        if (draggingHue) {
            var p = getLocalPos(HUE_RING, e.clientX, e.clientY);
            updateHueFromPointer(p.x, p.y, p.w, p.h);
        }
        if (draggingSV) {
            var p = getLocalPos(SV_SQUARE, e.clientX, e.clientY);
            updateSVFromPointer(p.x, p.y, p.w, p.h);
        }
    });
    document.addEventListener("mouseup", function () {
        if (draggingHue || draggingSV) { commitColorToPS(); }
        draggingHue = false; draggingSV = false;
    });

    // ============================================================== SLIDERS / HEX / MODE TABS
    SLIDER_MODE_TABS.addEventListener("click", function (e) {
        var btn = e.target.closest(".slider-mode-btn");
        if (!btn) { return; }
        sliderMode = btn.getAttribute("data-mode");
        SLIDER_MODE_TABS.querySelectorAll(".slider-mode-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        renderSliders();
        if (sliderMode === "hsb") { updateHsbSliderBackgrounds(); }
        else { clearSliderInlineBackgrounds(); }
    });

    MAIN_HEX.addEventListener("input", function () {
        var v = MAIN_HEX.value.trim();
        if (isValidHex(v)) {
            if (v.charAt(0) !== "#") { v = "#" + v; }
            var rgb = hexToRgb(v);
            setMainColorFromRGB(rgb.r, rgb.g, rgb.b);
            commitColorToPS();
        }
    });

    function commitColorToPS() {
        // 记录为我们自己写入的颜色，避免 poll 误判为外部变更而重复同步
        if (typeof lastPolled !== "undefined") { lastPolled.fg = mainColor.hex; }
        setForeground(mainColor.hex);
    }

    // ============================================================== SCHEME GROUPS
    function renderGroups() {
        GROUPS_LIST.innerHTML = "";
        Object.keys(groups).forEach(function (key) {
            var g = groups[key];
            var row = document.createElement("div");
            row.className = "group-row" + (key === activeGroupKey ? " active" : "");
            row.setAttribute("data-key", key);

            var rep = g.colors.length ? g.colors[0] : mainColor.hex;
            var circle = document.createElement("div");
            circle.className = "group-color";
            circle.style.background = rep;
            circle.title = "点击切换到该分组";
            circle.addEventListener("click", function () { setActiveGroup(key); });
            row.appendChild(circle);

            var name = document.createElement("span");
            name.className = "group-name";
            name.textContent = g.name;
            name.addEventListener("click", function () { setActiveGroup(key); });
            row.appendChild(name);

            var swatches = document.createElement("div");
            swatches.className = "group-swatches";
            g.colors.forEach(function (hex, idx) {
                var s = document.createElement("div");
                s.className = "mini-swatch";
                s.style.background = hex;
                s.title = hex + "\n左键：设为主色　右键：移除";
                s.addEventListener("click", function () { setMainColorFromRGB(hexToRgb(hex).r, hexToRgb(hex).g, hexToRgb(hex).b); setActiveGroup(key); });
                s.addEventListener("contextmenu", function (e) { e.preventDefault(); e.stopPropagation(); removeColorFromGroup(key, idx); });
                swatches.appendChild(s);
            });
            row.appendChild(swatches);

            var add = document.createElement("button");
            add.className = "group-add";
            add.textContent = "+";
            add.title = "将当前主色加入该分组";
            add.addEventListener("click", function (e) { e.stopPropagation(); addColorToGroup(key, mainColor.hex); });
            row.appendChild(add);

            GROUPS_LIST.appendChild(row);
        });
    }
    function setActiveGroup(key) {
        activeGroupKey = key;
        renderGroups();
    }
    function addColorToGroup(key, hex) {
        hex = normalizeHex(hex);
        if (groups[key].colors.indexOf(hex) === -1) {
            groups[key].colors.push(hex);
            saveJSON("davinci.groups.v1", groups);
            renderGroups();
            status("已加入 " + groups[key].name);
        } else {
            status("该颜色已在分组中");
        }
    }
    function removeColorFromGroup(key, idx) {
        groups[key].colors.splice(idx, 1);
        saveJSON("davinci.groups.v1", groups);
        renderGroups();
    }
    GROUPS_LIST.addEventListener("click", function (e) {
        var row = e.target.closest(".group-row");
        if (!row || e.target.closest(".group-add") || e.target.closest(".mini-swatch")) { return; }
        setActiveGroup(row.getAttribute("data-key"));
    });
    ADD_GROUP.addEventListener("click", function () {
        var name = GROUP_NAME.value.trim();
        if (!name) { status("请输入分组名称"); return; }
        var key = "group_" + Date.now();
        groups[key] = { name: name, colors: [mainColor.hex] };
        saveJSON("davinci.groups.v1", groups);
        GROUP_NAME.value = "";
        renderGroups();
        status("已添加分组：" + name);
    });

    // ============================================================== SAVE TO LIBRARY
    function saveCurrentToLibrary() {
        var name = SAVE_SCHEME_NAME.value.trim();
        if (!name) { status("请输入要保存到色库的名称"); return; }
        var colors = getPreviewColors(mainColor.hex);
        if (!colors.length) { status("当前没有可保存的配色"); return; }
        var palette = { name: name, cat: "自定义", colors: colors };
        // 避免同名覆盖
        customPalettes = customPalettes.filter(function (p) { return p.name !== name; });
        customPalettes.unshift(palette);
        saveJSON(LS_CUSTOM_PALETTES, customPalettes);
        // 同时更新全局色库，切到色库页即可看到
        if (typeof window.DAVINCI_PALETTES !== "undefined") {
            window.DAVINCI_PALETTES = window.DAVINCI_PALETTES.filter(function (p) { return !(p.cat === "自定义" && p.name === name); });
            window.DAVINCI_PALETTES.unshift(palette);
        }
        SAVE_SCHEME_NAME.value = "";
        status("已保存到色库：" + name);
    }
    SAVE_SCHEME.addEventListener("click", saveCurrentToLibrary);

    // ============================================================== TOOLBAR
    MODE_SWATCH.addEventListener("click", function () {
        stripMode = "swatch"; MODE_SWATCH.classList.add("active"); MODE_GRADIENT.classList.remove("active"); updateSchemeStrip();
    });
    MODE_GRADIENT.addEventListener("click", function () {
        stripMode = "gradient"; MODE_GRADIENT.classList.add("active"); MODE_SWATCH.classList.remove("active"); updateSchemeStrip();
    });
    TOOL_PICK.addEventListener("click", function () {
        getForeground(function (c, err) {
            if (err || !c || c.error) { status("无法读取前景色"); return; }
            var rgb = hexToRgb(c.hex);
            setMainColorFromRGB(rgb.r, rgb.g, rgb.b);
            status("已吸取 PS 前景色 " + c.hex);
        });
    });
    TOOL_INVERT.addEventListener("click", function () {
        setMainColorFromRGB(255 - mainColor.r, 255 - mainColor.g, 255 - mainColor.b);
        status("已反相颜色");
    });
    SCHEME_STRIP.addEventListener("click", function () {
        var colors = getPreviewColors(mainColor.hex);
        applyColorsToLayers(colors, function (r) {
            if (r.error) { status("应用失败：" + r.error); return; }
            status("预览条配色已应用到 " + (r.applied || 0) + " 个图层");
            refreshLayerHint();
        });
    });

    // ============================================================== PS BRIDGE
    function runScript(script, callback) {
        csInterface.evalScript(script, function (res) {
            if (!res || res === "undefined" || res.indexOf("evalScript failed") === 0) {
                callback(null, "no response");
                return;
            }
            callback(res, null);
        });
    }
    function getBothColors(callback) {
        runScript("$._davinci.getBothColors()", function (res, err) {
            if (err) { callback(null, err); return; }
            try {
                var obj = JSON.parse(res);
                if (obj && obj.error) { callback(null, obj.error); return; }
                callback(obj, null);
            } catch (e) { callback(null, "parse error"); }
        });
    }
    function getForeground(callback) {
        runScript("$._davinci.getForegroundColor()", function (res, err) {
            if (err) { callback(null, err); return; }
            try {
                var obj = JSON.parse(res);
                if (obj && obj.error) { callback(null, obj.error); return; }
                callback(obj, null);
            } catch (e) { callback(null, "parse error"); }
        });
    }
    function setForeground(hex, cb) {
        hex = normalizeHex(hex);
        runScript('$._davinci.setForegroundColor("' + hex + '")', function (res) {
            if (res === "ok") { status("已设为前景色 " + hex); if (cb) cb(true); }
            else { status("设置失败：" + res); if (cb) cb(false); }
        });
    }
    function setBackground(hex, cb) {
        hex = normalizeHex(hex);
        runScript('$._davinci.setBackgroundColor("' + hex + '")', function (res) {
            if (res === "ok") { status("已设为背景色 " + hex); if (cb) cb(true); }
            else { status("设置失败：" + res); if (cb) cb(false); }
        });
    }
    function getLayerInfo(callback) {
        runScript("$._davinci.getLayerInfo()", function (res, err) {
            if (err) { callback({ count: 0, hasDoc: false }); return; }
            try {
                var obj = JSON.parse(res);
                callback(obj && !obj.error ? obj : { count: 0, hasDoc: !!obj });
            } catch (e) { callback({ count: 0, hasDoc: false }); }
        });
    }
    function applyColorsToLayers(colors, callback) {
        var payload = JSON.stringify(colors);
        runScript("$._davinci.applyColorsToLayers(" + JSON.stringify(payload) + ")", function (res, err) {
            if (err) { callback({ error: err }); return; }
            try {
                var obj = JSON.parse(res);
                callback(obj || {});
            } catch (e) { callback({ error: "parse error" }); }
        });
    }

    function refreshLayerHint() {
        getLayerInfo(function (info) {
            if (!info.hasDoc) { LAYER_HINT.textContent = "请先打开文档"; return; }
            if (info.count > 1) { LAYER_HINT.textContent = "将应用到 " + info.count + " 个图层"; }
            else if (info.count === 1) { LAYER_HINT.textContent = "将应用到当前图层"; }
            else { LAYER_HINT.textContent = "未选择图层（应用到当前层）"; }
        });
    }

    APPLY_SCHEME.addEventListener("click", function () {
        var colors = getPreviewColors(mainColor.hex);
        if (!colors.length) { status("请先生成方案"); return; }
        applyColorsToLayers(colors, function (r) {
            if (r.error) { status("应用失败：" + r.error); return; }
            var msg = "已应用到 " + (r.applied || 0) + " 个图层";
            if (r.skipped) { msg += "，跳过 " + r.skipped; }
            if (r.errors && r.errors.length) { msg += " | " + r.errors[0]; }
            status(msg);
            refreshLayerHint();
        });
    });

    // ============================================================== LIBRARY UI
    function applyPaletteToGroups(palette) {
        var colors = palette.colors || [];
        if (!colors.length) { status("配色为空"); return; }
        // reset groups to default structure
        groups = defaultGroups();
        // map: 1st -> main, 2nd -> secondary, 3rd+ -> element
        colors.forEach(function (hex, idx) {
            var h = normalizeHex(hex);
            if (idx === 0) { groups.main.colors = [h]; }
            else if (idx === 1) { groups.secondary.colors = [h]; }
            else { groups.element.colors.push(h); }
        });
        saveJSON("davinci.groups.v1", groups);
        activeGroupKey = "main";
        renderGroups();
        // switch to schemes tab
        TABS.forEach(function (b) {
            b.classList.toggle("active", b.getAttribute("data-tab") === "schemes");
        });
        document.getElementById("tab-schemes").classList.remove("hidden");
        document.getElementById("tab-library").classList.add("hidden");
        document.getElementById("tab-history").classList.add("hidden");
        // update main color from main group
        var mainHex = groups.main.colors[0];
        var rgb = hexToRgb(mainHex);
        setMainColorFromRGB(rgb.r, rgb.g, rgb.b);
        status("「" + palette.name + "」已加载到配色面板");
    }
    function renderLibrary(filter) {
        filter = (filter || "").trim().toLowerCase();
        PALETTE_LIST.innerHTML = "";
        var list = window.DAVINCI_PALETTES || [];
        var shown = 0;
        list.forEach(function (p) {
            var hay = (p.name + " " + p.cat).toLowerCase();
            if (filter && hay.indexOf(filter) === -1) { return; }
            shown++;
            var card = document.createElement("div");
            card.className = "palette-card";

            var head = document.createElement("div");
            head.className = "name";
            head.innerHTML = "<span>" + p.name + "</span><span class='cat'>" + p.cat + "</span>";
            card.appendChild(head);

            var chips = document.createElement("div");
            chips.className = "chips";
            p.colors.forEach(function (hex) {
                var c = document.createElement("div");
                c.className = "c";
                c.style.background = hex;
                c.title = hex + "\n左键：前景色　右键：背景色";
                c.addEventListener("click", function () { setForeground(hex); });
                c.addEventListener("contextmenu", function (e) { e.preventDefault(); setBackground(hex); });
                chips.appendChild(c);
            });
            card.appendChild(chips);

            var apply = document.createElement("button");
            apply.className = "apply";
            apply.textContent = "应用到配色方案";
            apply.addEventListener("click", function () {
                applyPaletteToGroups(p);
            });
            card.appendChild(apply);

            PALETTE_LIST.appendChild(card);
        });
        if (shown === 0) {
            PALETTE_LIST.innerHTML = "<div style='color:#888;font-size:11px;padding:8px'>没有匹配的配色</div>";
        }
    }
    LIB_SEARCH.addEventListener("input", function () { renderLibrary(LIB_SEARCH.value); });

    // ============================================================== TABS
    TABS.forEach(function (btn) {
        btn.addEventListener("click", function () {
            TABS.forEach(function (b) { b.classList.remove("active"); });
            btn.classList.add("active");
            var tab = btn.getAttribute("data-tab");
            document.getElementById("tab-schemes").classList.toggle("hidden", tab !== "schemes");
            document.getElementById("tab-library").classList.toggle("hidden", tab !== "library");
            document.getElementById("tab-history").classList.toggle("hidden", tab !== "history");
            if (tab === "library") { renderLibrary(LIB_SEARCH.value); }
            if (tab === "schemes") { refreshLayerHint(); updateColorUI(); }
        });
    });

    // ============================================================== HISTORY
    var LS_HISTORY = "davinci.history.v1";
    var LS_PINNED = "davinci.pinned.v1";
    var LS_LAYOUT = "davinci.layout.v1";
    var MAX_HISTORY = 200;
    var POLL_INTERVAL = 600;
    var history = loadJSON(LS_HISTORY, []);
    var pinned = loadJSON(LS_PINNED, []);
    var layout = localStorage.getItem(LS_LAYOUT) || "vertical";
    var lastPolled = { fg: null, bg: null };

    function saveHistory() {
        localStorage.setItem(LS_HISTORY, JSON.stringify(history));
        localStorage.setItem(LS_PINNED, JSON.stringify(pinned));
    }
    function updateCurrentColors(fg, bg) {
        if (fg && !fg.error) { CURRENT_FG.style.background = fg.hex; CURRENT_FG.setAttribute("data-hex", fg.hex); }
        if (bg && !bg.error) { CURRENT_BG.style.background = bg.hex; CURRENT_BG.setAttribute("data-hex", bg.hex); }
    }
    function addColor(hex) {
        hex = normalizeHex(hex);
        history = history.filter(function (h) { return h.hex !== hex; });
        history.unshift({ hex: hex, time: Date.now() });
        if (history.length > MAX_HISTORY) { history.length = MAX_HISTORY; }
        saveHistory();
        renderHistory();
    }
    function togglePin(hex) {
        hex = normalizeHex(hex);
        var idx = pinned.indexOf(hex);
        if (idx >= 0) { pinned.splice(idx, 1); status("已取消固定 " + hex); }
        else { pinned.unshift(hex); status("已固定到最前 " + hex); }
        saveHistory();
        renderHistory();
    }
    function renderHistory() {
        SWATCHES.innerHTML = "";
        SWATCHES.className = (layout === "vertical") ? "layout-vertical" : "layout-horizontal";
        var shown = {}; var items = [];
        pinned.forEach(function (hex) {
            if (!shown[hex]) { items.push({ hex: hex, pinned: true }); shown[hex] = true; }
        });
        history.forEach(function (h) {
            if (!shown[h.hex]) { items.push({ hex: h.hex, pinned: false }); shown[h.hex] = true; }
        });
        items.forEach(function (item) {
            var el = document.createElement("div");
            el.className = "swatch" + (item.pinned ? " pinned" : "");
            el.style.background = item.hex;
            el.title = item.hex + "\n左键：设为前景色\n右键：设为背景色\n点击别针：固定/取消";
            el.addEventListener("click", function () { setForeground(item.hex); });
            el.addEventListener("contextmenu", function (e) { e.preventDefault(); setBackground(item.hex); });
            var pin = document.createElement("span");
            pin.className = "pin"; pin.textContent = "×";
            pin.title = item.pinned ? "取消固定" : "固定到最前";
            pin.addEventListener("click", function (e) { e.stopPropagation(); togglePin(item.hex); });
            el.appendChild(pin);
            SWATCHES.appendChild(el);
        });
    }
    function poll() {
        getBothColors(function (colors, err) {
            if (err) {
                if (!window._hasShownReadError) { status("无法读取颜色：" + err); window._hasShownReadError = true; }
                return;
            }
            window._hasShownReadError = false;
            var fg = colors.fg, bg = colors.bg;
            var fgHex = (fg && !fg.error) ? normalizeHex(fg.hex) : null;
            var bgHex = (bg && !bg.error) ? normalizeHex(bg.hex) : null;
            updateCurrentColors(fg, bg);
            if (fgHex && fgHex !== lastPolled.fg) {
                lastPolled.fg = fgHex;
                addColor(fgHex);
                // PS 前景色变化 -> 同步到插件主色（色轮/滑块/HEX），不覆盖已保存的关联分组
                if (fg.r != null) { setMainColorFromRGB(fg.r, fg.g, fg.b, false, true); }
            } else if (bgHex && bgHex !== lastPolled.bg) {
                lastPolled.bg = bgHex;
                addColor(bgHex);
            }
        });
    }

    BTN_LAYOUT.addEventListener("click", function () {
        layout = (layout === "vertical") ? "horizontal" : "vertical";
        localStorage.setItem(LS_LAYOUT, layout);
        renderHistory();
    });
    BTN_ADD.addEventListener("click", function () {
        getBothColors(function (colors, err) {
            if (err) { status("无法读取颜色：" + err); return; }
            if (colors.fg && !colors.fg.error) { addColor(colors.fg.hex); status("已记录 " + normalizeHex(colors.fg.hex)); }
            else if (colors.bg && !colors.bg.error) { addColor(colors.bg.hex); status("已记录 " + normalizeHex(colors.bg.hex)); }
            else { status("无法读取颜色"); }
        });
    });
    BTN_CLEAR.addEventListener("click", function () {
        history = []; saveHistory(); renderHistory(); status("历史已清空（固定色保留）");
    });
    CURRENT_FG.addEventListener("click", function () { var h = CURRENT_FG.getAttribute("data-hex"); if (h) { setForeground(h); } });
    CURRENT_BG.addEventListener("click", function () { var h = CURRENT_BG.getAttribute("data-hex"); if (h) { setBackground(h); } });
    document.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    // ============================================================== HOST LOAD
    function loadHostScript(done) {
        var raw = "";
        try { raw = csInterface.getSystemPath(csInterface.SYSTEM_PATH.EXTENSION); } catch (e) {}
        if (!raw) { done("no extension path"); return; }
        var base = String(raw)
            .replace(/^file:\/\//, "")
            .replace(/^\/([A-Za-z]:)/, "$1")
            .replace(/\//g, "\\");
        var jsx = base + "\\host\\index.jsx";
        var pathForExtend = jsx.replace(/\\/g, "/");
        var script = '(function(){ try { if (typeof $ === "undefined") { $ = {}; } $.evalFile("' +
            pathForExtend + '"); return "loaded"; } catch(e){ return "loaderr:" + e.message; } })()';
        csInterface.evalScript(script, function (res) { done(res); });
    }
    function verifyHost(callback) {
        csInterface.evalScript('("undefined" !== typeof $._davinci) ? "yes" : "no"', function (res) {
            callback(res === "yes");
        });
    }

    var statusTimer = null;
    function status(msg, duration) {
        duration = duration || 2200;
        STATUS.textContent = msg;
        STATUS.classList.add("visible");
        clearTimeout(statusTimer);
        statusTimer = setTimeout(function () { STATUS.classList.remove("visible"); }, duration);
    }

    // ============================================================== INIT
    function startPolling() {
        verifyHost(function (ok) {
            if (!ok) { status("宿主脚本未就绪，图层应用可能无效", 6000); }
            refreshLayerHint();
        });
        renderHistory();
        renderGroups();
        renderSliders();
        // load first main color
        if (groups.main && groups.main.colors.length) {
            var c = hexToRgb(groups.main.colors[0]);
            setMainColorFromRGB(c.r, c.g, c.b);
        } else {
            updateColorUI();
        }
        poll();
        setInterval(poll, POLL_INTERVAL);
    }

    loadHostScript(function (loadRes) {
        if (loadRes === "loaded") { status("宿主脚本已加载", 1500); startPolling(); return; }
        csInterface.evalScript(INLINE_HOST, function (res) {
            if (res === "inlined") { status("宿主脚本已内联加载（图层应用需完整宿主）", 2500); }
            else { status("宿主脚本加载失败：" + loadRes, 6000); }
            startPolling();
        });
    });
})();
