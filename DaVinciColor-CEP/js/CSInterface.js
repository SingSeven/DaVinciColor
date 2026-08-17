/*
 * CSInterface.js - minimal functional implementation for Photoshop CEP panels.
 * Wraps window.__adobe_cep__ which is provided natively by the CEP runtime.
 */
(function () {
    "use strict";

    var CSInterface = function () {
        this.hostEnvironment = null;
        try {
            this.hostEnvironment = window.__adobe_cep__.getHostEnvironment();
        } catch (e) {
            this.hostEnvironment = {};
        }
    };

    CSInterface.prototype.evalScript = function (script, callback) {
        if (typeof callback === "undefined") {
            callback = function () {};
        }
        try {
            window.__adobe_cep__.evalScript(script, callback);
        } catch (e) {
            callback("evalScript failed: " + e.message);
        }
    };

    CSInterface.prototype.getSystemPath = function (pathType) {
        var path = "";
        try {
            path = window.__adobe_cep__.getSystemPath(pathType);
        } catch (e) {}
        return path;
    };

    CSInterface.prototype.getHostEnvironment = function () {
        var env = {};
        try {
            env = window.__adobe_cep__.getHostEnvironment();
        } catch (e) {}
        return env;
    };

    CSInterface.prototype.getApplicationID = function () {
        var env = this.getHostEnvironment();
        return env && env.appId ? env.appId : "";
    };

    CSInterface.prototype.addEventListener = function (type, listener, obj) {
        try {
            window.__adobe_cep__.addEventListener(type, listener, obj);
        } catch (e) {}
    };

    CSInterface.prototype.removeEventListener = function (type, listener, obj) {
        try {
            window.__adobe_cep__.removeEventListener(type, listener, obj);
        } catch (e) {}
    };

    CSInterface.prototype.SYSTEM_PATH = {
        EXTENSION: "extension",
        MY_DOCUMENTS: "documents",
        USER_DATA: "userData",
        COMMON_FILES: "commonFiles",
        HOST_APPLICATION: "hostApplication"
    };

    window.CSInterface = CSInterface;
})();
