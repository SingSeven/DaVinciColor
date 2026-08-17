
// ============================================================================
// 鏄熸煉涓冪畝鏄撻厤鑹瞯1.0 - ExtendScript (Photoshop host side)
// Exposes helpers on $._davinci, called from the CEP panel via evalScript.
//
// Capabilities:
//   - getBothColors / getForegroundColor / setForegroundColor / setBackgroundColor
//   - getLayerInfo        (how many layers are targeted)
//   - applyColorsToLayers (recolor text / solid-fill / shape / any layers)
//
// This version avoids ExtendScript's JSON object because some stripped PS
// builds remove it; a custom toJSON serializer is used instead.
// ============================================================================

(function () {
    "use strict";

    if (typeof $ === "undefined") { $ = {}; }
    if (typeof $._davinci === "undefined") { $._davinci = {}; }

    // -------------------------------------------------------------- helpers
    function toHex(n) {
        var s = Number(Math.round(n)).toString(16);
        if (s.length < 2) { s = "0" + s; }
        return s;
    }
    function rgbToHex(r, g, b) {
        return ("#" + toHex(r) + toHex(g) + toHex(b)).toUpperCase();
    }
    function hexToRgb(hex) {
        hex = String(hex).replace("#", "");
        if (hex.length !== 6) { return null; }
        return {
            r: parseInt(hex.substr(0, 2), 16),
            g: parseInt(hex.substr(2, 2), 16),
            b: parseInt(hex.substr(4, 2), 16)
        };
    }
    function solidFromHex(hex) {
        var c = hexToRgb(hex);
        if (!c) { return null; }
        var s = new SolidColor();
        s.rgb.red = c.r;
        s.rgb.green = c.g;
        s.rgb.blue = c.b;
        return s;
    }

    function toJSON(val) {
        if (val === null) { return "null"; }
        if (typeof val === "undefined") { return "undefined"; }
        var type = typeof val;
        if (type === "string") {
            return '"' + val.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r") + '"';
        }
        if (type === "number" || type === "boolean") { return String(val); }
        if (Object.prototype.toString.call(val) === "[object Array]") {
            var parts = [];
            for (var i = 0; i < val.length; i++) { parts.push(toJSON(val[i])); }
            return "[" + parts.join(",") + "]";
        }
        if (type === "object") {
            var pairs = [];
            for (var k in val) {
                if (val.hasOwnProperty(k)) {
                    pairs.push('"' + String(k) + '":' + toJSON(val[k]));
                }
            }
            return "{" + pairs.join(",") + "}";
        }
        return "null";
    }

    function colorModelToRGB(c) {
        var r, g, b;
        if (c && c.rgb && typeof c.rgb.red === "number") {
            r = Math.round(c.rgb.red);
            g = Math.round(c.rgb.green);
            b = Math.round(c.rgb.blue);
            return { r: r, g: g, b: b, hex: rgbToHex(r, g, b) };
        }
        try {
            var solid = new SolidColor();
            if (c.cmyk) { solid.cmyk = c.cmyk; }
            else if (c.hsb) { solid.hsb = c.hsb; }
            else if (c.lab) { solid.lab = c.lab; }
            else if (c.gray) { solid.gray = c.gray; }
            else if (c.rgb) { solid.rgb = c.rgb; }
            else { return { error: "unsupported color model" }; }

            var rgbSolid = app.convertColor(solid, ColorModel.RGB);
            r = Math.round(rgbSolid.rgb.red);
            g = Math.round(rgbSolid.rgb.green);
            b = Math.round(rgbSolid.rgb.blue);
            return { r: r, g: g, b: b, hex: rgbToHex(r, g, b) };
        } catch (convErr) {
            return { error: (convErr && convErr.message) ? convErr.message : "convert failed" };
        }
    }

    // --------------------------------------------------- existing color API
    $._davinci.getBothColors = function () {
        try {
            var fg = app.foregroundColor;
            var bg = app.backgroundColor;
            var result = { fg: null, bg: null };
            if (fg) { result.fg = colorModelToRGB(fg); }
            if (bg) { result.bg = colorModelToRGB(bg); }
            return toJSON(result);
        } catch (e) {
            return toJSON({ error: (e && e.message) ? e.message : "unknown" });
        }
    };

    $._davinci.getForegroundColor = function () {
        try {
            var c = app.foregroundColor;
            if (!c) { return toJSON({ error: "no foreground color" }); }
            return toJSON(colorModelToRGB(c));
        } catch (e) {
            return toJSON({ error: (e && e.message) ? e.message : "unknown" });
        }
    };

    $._davinci.setForegroundColor = function (hex) {
        try {
            if (!hex) { return "err:empty"; }
            var color = solidFromHex(hex);
            if (!color) { return "err:badhex"; }
            app.foregroundColor = color;
            return "ok";
        } catch (e) {
            return "err:" + ((e && e.message) ? e.message : "unknown");
        }
    };

    $._davinci.setBackgroundColor = function (hex) {
        try {
            if (!hex) { return "err:empty"; }
            var color = solidFromHex(hex);
            if (!color) { return "err:badhex"; }
            app.backgroundColor = color;
            return "ok";
        } catch (e) {
            return "err:" + ((e && e.message) ? e.message : "unknown");
        }
    };

    // -------------------------------------------------------- layer helpers
    // Recursively find a layer object by its id (works for nested groups).
    function findLayerById(container, id) {
        for (var i = 0; i < container.layers.length; i++) {
            var l = container.layers[i];
            if (l.id === id) { return l; }
            if (l.typename === "LayerSet") {
                var found = findLayerById(l, id);
                if (found) { return found; }
            }
        }
        return null;
    }

    // Selected layers via Action Manager; resolve by layer.id so groups /
    // nested layers are handled correctly.
    function getSelectedLayers() {
        var out = [];
        try {
            var ref = new ActionReference();
            ref.putEnumerated(stringIDToTypeID("layer"), stringIDToTypeID("ordinal"), stringIDToTypeID("targetEnum"));
            var desc = executeActionGet(ref);
            if (desc.hasKey(stringIDToTypeID("targetLayers"))) {
                var list = desc.getList(stringIDToTypeID("targetLayers"));
                for (var i = 0; i < list.count; i++) {
                    var ref2 = list.getReference(i);
                    var id = ref2.getIdentifier();
                    var layer = findLayerById(app.activeDocument, id);
                    if (layer) { out.push(layer); }
                }
                if (out.length) { return out; }
            }
        } catch (e) { /* fall through */ }
        try { out.push(app.activeDocument.activeLayer); } catch (e2) {}
        return out;
    }

    $._davinci.getLayerInfo = function () {
        try {
            if (!app.documents.length) { return toJSON({ count: 0, hasDoc: false }); }
            var layers = getSelectedLayers();
            var names = [];
            for (var i = 0; i < layers.length && i < 12; i++) { names.push(layers[i].name); }
            return toJSON({ count: layers.length, hasDoc: true, names: names });
        } catch (e) {
            return toJSON({ error: (e && e.message) ? e.message : "unknown" });
        }
    };

    // Select a layer by id (used before content-fill actions so Ordn/Trgt
    // resolves to the intended layer's content rather than the active layer).
    function selectLayerById(layerId) {
        var desc = new ActionDescriptor();
        var ref = new ActionReference();
        ref.putIdentifier(charIDToTypeID("Lyr "), layerId);
        desc.putReference(charIDToTypeID("null"), ref);
        executeAction(charIDToTypeID("slct"), desc, DialogModes.NO);
    }

    // Set the content-layer fill color (solid-fill adjustment layer).
    function setContentColor(layer, solid) {
        selectLayerById(layer.id);
        var desc = new ActionDescriptor();
        var ref = new ActionReference();
        ref.putEnumerated(stringIDToTypeID("contentLayer"), charIDToTypeID("Ordn"), charIDToTypeID("Trgt"));
        desc.putReference(charIDToTypeID("null"), ref);
        var c = new ActionDescriptor();
        c.putDouble(charIDToTypeID("Rd  "), solid.rgb.red);
        c.putDouble(charIDToTypeID("Grn "), solid.rgb.green);
        c.putDouble(charIDToTypeID("Bl  "), solid.rgb.blue);
        desc.putObject(charIDToTypeID("T   "), charIDToTypeID("RGBC"), c);
        executeAction(charIDToTypeID("setd"), desc, DialogModes.NO);
    }

    // Set a shape layer's fill color through its vector path (DOM).
    // This avoids Action Manager quirks for shape fills on many PS builds.
    function setShapeFillColor(layer, solid) {
        if (layer.pathItems && layer.pathItems.length > 0) {
            layer.pathItems[0].fillColor = solid;
            return;
        }
        throw new Error("no pathItems on shape layer");
    }

    // Add / replace a 100%-opacity Color Overlay layer style.
    // Some Photoshop builds prefer the 4-char id "uglg"; others need the
    // stringID "colorOverlay". We try the standard "setd" action both ways.
    function setColorOverlay(layer, solid) {
        function buildPayload(typeKey) {
            var desc = new ActionDescriptor();
            var ref = new ActionReference();
            ref.putIdentifier(charIDToTypeID("Lyr "), layer.id);
            desc.putReference(charIDToTypeID("null"), ref);
            var ov = new ActionDescriptor();
            ov.putBoolean(charIDToTypeID("enab"), true);
            ov.putEnumerated(charIDToTypeID("Md  "), charIDToTypeID("BlnM"), charIDToTypeID("Nrml"));
            var c = new ActionDescriptor();
            c.putDouble(charIDToTypeID("Rd  "), solid.rgb.red);
            c.putDouble(charIDToTypeID("Grn "), solid.rgb.green);
            c.putDouble(charIDToTypeID("Bl  "), solid.rgb.blue);
            ov.putObject(charIDToTypeID("Clr "), charIDToTypeID("RGBC"), c);
            ov.putUnitDouble(charIDToTypeID("Opac"), charIDToTypeID("#Prc"), 100);
            desc.putObject(charIDToTypeID("T   "), typeKey, ov);
            return desc;
        }
        try {
            executeAction(charIDToTypeID("setd"), buildPayload(charIDToTypeID("uglg")), DialogModes.NO);
            return;
        } catch (e) { /* try stringID fallback */ }
        executeAction(charIDToTypeID("setd"), buildPayload(stringIDToTypeID("colorOverlay")), DialogModes.NO);
    }

    function isShapeLayer(layer) {
        try {
            var ld = executeActionGet((function () { var r = new ActionReference(); r.putIdentifier(charIDToTypeID("Lyr "), layer.id); return r; })());
            return ld.hasKey(stringIDToTypeID("shapeFill")) || ld.hasKey(stringIDToTypeID("vectorMask"));
        } catch (e) { return false; }
    }

    function recolorLayer(layer, solid) {
        if (layer.kind === LayerKind.TEXT) {
            layer.textItem.color = solid;
            return;
        }
        // Solid-fill adjustment layer: set its real content color.
        if (layer.kind === LayerKind.SOLIDFILL) {
            try { setContentColor(layer, solid); return; } catch (e) { /* fallback to overlay */ }
        }
        // Shape layer: try the DOM vector-path fill color first (most reliable).
        if (isShapeLayer(layer)) {
            try { setShapeFillColor(layer, solid); return; } catch (e) { /* fallback to overlay */ }
        }
        // Fallback: 100% Color Overlay layer style (works on any layer kind).
        setColorOverlay(layer, solid);
    }

    // hexJson: JSON array of "#RRGGBB" strings. Colors cycle across layers.
    $._davinci.applyColorsToLayers = function (hexJson) {
        var applied = 0, skipped = 0;
        var errors = [];
        try {
            if (!app.documents.length) { return toJSON({ error: "no document open" }); }
            var doc = app.activeDocument;
            var colors;
            try { colors = eval("(" + hexJson + ")"); } catch (e) { return toJSON({ error: "bad colors payload" }); }
            if (!colors || !colors.length) { return toJSON({ error: "empty colors" }); }

            var layers = getSelectedLayers();
            if (!layers.length) { layers = [doc.activeLayer]; }

            for (var i = 0; i < layers.length; i++) {
                var hex = colors[i % colors.length];
                var solid = solidFromHex(hex);
                if (!solid) { skipped++; continue; }
                try {
                    recolorLayer(layers[i], solid);
                    applied++;
                } catch (e) {
                    skipped++;
                    if (errors.length < 5) { errors.push(layers[i].name + ": " + (e && e.message ? e.message : "fail")); }
                }
            }
            return toJSON({ applied: applied, skipped: skipped, errors: errors });
        } catch (e) {
            return toJSON({ error: (e && e.message) ? e.message : "unknown", applied: applied, skipped: skipped });
        }
    };
})();
