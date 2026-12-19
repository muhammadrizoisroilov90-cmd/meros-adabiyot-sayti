/* ============================================================================
   MEROS — API mijozi
   PHP/MySQL backend bilan ishlash uchun yengil jQuery qatlami.

   - GitHub Pages va file: protokolida API o‘chiriladi (statik sayt buzilmaydi).
   - Har bir javob { ok: true, data: ... } yoki { ok: false, error: ... }.
   - Admin yozuvlari X-Admin-Token sarlavhasi orqali himoyalanadi.
   ========================================================================== */
(function (window, $) {
  "use strict";

  var host = window.location.hostname || "";
  var protocol = window.location.protocol || "";
  var isStaticHost = /\.github\.io$/i.test(host) || protocol === "file:";
  var base = String(window.MEROS_API_BASE || "api/index.php").replace(/\/+$/, "");

  function makeError(payload, status) {
    var info = payload && payload.error ? payload.error : {};
    var message = info.message;
    if (!message && payload && payload.data && payload.data.status === "degraded") {
      message = "API ishlayapti, ammo ma’lumotlar bazasiga ulanib bo‘lmadi.";
    }
    var error = new Error(message || "API so‘rovida xatolik yuz berdi.");
    error.code = info.code || "network_error";
    error.status = status || 0;
    error.details = info.details || null;
    return error;
  }

  function request(resource, options) {
    var deferred = $.Deferred();
    var opts = options || {};
    var url = base + "?resource=" + encodeURIComponent(resource);

    if (opts.query) {
      Object.keys(opts.query).forEach(function (key) {
        var value = opts.query[key];
        if (value !== undefined && value !== null) {
          url += "&" + encodeURIComponent(key) + "=" + encodeURIComponent(String(value));
        }
      });
    }

    var settings = {
      url: url,
      method: opts.method || "GET",
      dataType: "json",
      cache: false,
      timeout: opts.timeout || 12000
    };

    if (opts.data) {
      settings.data = opts.data;
    }

    if (opts.token) {
      settings.headers = { "X-Admin-Token": opts.token };
    }

    if (opts.payload !== undefined) {
      settings.contentType = "application/json; charset=UTF-8";
      settings.data = JSON.stringify(opts.payload);
    }

    $.ajax(settings)
      .done(function (response) {
        if (response && response.ok === true) {
          deferred.resolve(response.data, response.meta || null);
          return;
        }
        if (response && response.error && response.error.code === "api_unavailable") {
          MerosApi.enabled = false;
        }
        deferred.reject(makeError(response, 200));
      })
      .fail(function (xhr, status) {
        var payload = xhr ? xhr.responseJSON : null;
        var isApiAnswer = !!(payload && (payload.ok === true || payload.error));
        var statusCode = xhr ? xhr.status : 0;

        // Statik hostingda (PHP yo‘q) API 404 yoki HTML/PHP matnini qaytaradi:
        // API mavjud emas deb belgilaymiz va qayta urinishlarni to‘xtatamiz.
        var unavailable = !isApiAnswer && (
          status === "parsererror"
          || statusCode === 0
          || statusCode === 403
          || statusCode === 404
          || statusCode === 405
          || statusCode === 501
        );

        var error = makeError(payload, statusCode);
        if (unavailable) {
          MerosApi.enabled = false;
          error.code = "api_unavailable";
        }

        deferred.reject(error);
      });

    return deferred.promise();
  }

  var MerosApi = {
    enabled: !isStaticHost,
    base: base,

    url: function (resource) {
      return base + "?resource=" + encodeURIComponent(resource);
    },

    list: function (resource, params, token) {
      return request(resource, { method: "GET", data: params, token: token });
    },

    get: function (resource, id, token) {
      return request(resource, { method: "GET", query: { id: id }, token: token });
    },

    create: function (resource, payload, token) {
      return request(resource, { method: "POST", payload: payload, token: token });
    },

    update: function (resource, id, payload, token) {
      return request(resource, {
        method: "PUT",
        query: { id: id },
        payload: payload,
        token: token
      });
    },

    remove: function (resource, id, token) {
      return request(resource, { method: "DELETE", query: { id: id }, token: token });
    },

    writers: function (params) {
      return request("adiblar", { method: "GET", data: params });
    },

    books: function (params) {
      return request("asarlar", { method: "GET", data: params });
    },

    quiz: function (params) {
      return request("test-savollari", { method: "GET", data: params });
    },

    saveResult: function (payload) {
      return request("test-natijalari", { method: "POST", payload: payload });
    },

    results: function (params, token) {
      return request("test-natijalari", { method: "GET", data: params, token: token });
    },

    stats: function (token) {
      return request("stats", { method: "GET", token: token });
    },

    health: function () {
      return request("health", { method: "GET" });
    }
  };

  window.MerosApi = MerosApi;
})(window, window.jQuery);
