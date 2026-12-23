/* ============================================================================
   MEROS — Admin panel skripti

   - Token orqali kirish (X-Admin-Token sarlavhasi)
   - Adiblar, asarlar, test savollari: ro‘yxat + qo‘shish + tahrirlash + o‘chirish
   - Test natijalari: statistika + ro‘yxat + o‘chirish
   ========================================================================== */
(function ($) {
  "use strict";

  var TOKEN_KEY = "meros-admin-token";

  var FIELD_SCHEMAS = {
    adiblar: [
      { name: "slug", label: "Slug (lotincha, ixtiyoriy)", type: "text", hint: "Bo‘sh qolsa ismdan avtomatik yaratiladi. Masalan: navoiy" },
      { name: "ism", label: "To‘liq ism", type: "text", required: true, placeholder: "Alisher Navoiy" },
      { name: "yillar", label: "Yillar", type: "text", required: true, placeholder: "1441–1501" },
      { name: "davr", label: "Davr", type: "select", required: true, options: ["Mumtoz", "Jadid", "Sovet", "Mustaqillik"] },
      { name: "kasb", label: "Kasbi / lavozimi", type: "text", placeholder: "Shoir, mutafakkir" },
      { name: "rasm", label: "Portret yo‘li", type: "text", required: true, placeholder: "assets/images/adiblar/navoiy.jpg" },
      { name: "qisqa", label: "Qisqa tavsif", type: "textarea", required: true, rows: 2, wide: true },
      { name: "batafsil", label: "Batafsil tarjimai hol", type: "textarea", required: true, rows: 5, wide: true },
      { name: "iqtibos", label: "Iqtibos", type: "textarea", rows: 2, wide: true },
      { name: "iqtibosManba", label: "Iqtibos manbasi", type: "text" },
      { name: "manba", label: "Manba", type: "text", placeholder: "Wikimedia Commons, ziyouz.uz" },
      { name: "asarlar", label: "Asarlari (har qatorda bittasi)", type: "lines", rows: 4, wide: true },
      { name: "faktlar", label: "Qisqa faktlar (har qatorda bittasi)", type: "lines", rows: 4, wide: true }
    ],
    asarlar: [
      { name: "slug", label: "Slug (lotincha, ixtiyoriy)", type: "text", hint: "Bo‘sh qolsa nomdan avtomatik yaratiladi. Masalan: xamsa" },
      { name: "nom", label: "Asar nomi", type: "text", required: true, placeholder: "Xamsa" },
      { name: "muallif", label: "Muallif", type: "text", required: true, placeholder: "Alisher Navoiy" },
      { name: "yil", label: "Yozilgan yil", type: "text", required: true, placeholder: "1483–1485" },
      { name: "janr", label: "Janr", type: "text", required: true, placeholder: "Doston" },
      { name: "tartib", label: "Tartib raqami", type: "number", default: 0 },
      { name: "davr", label: "Davr", type: "text", placeholder: "XV asr, Hirot" },
      { name: "pdf_fayl", label: "PDF fayl yo‘li", type: "text", required: true, placeholder: "assets/pdf/xamsa.pdf" },
      { name: "annotatsiya", label: "Annotatsiya", type: "textarea", required: true, rows: 3, wide: true },
      { name: "mavzular", label: "Asosiy mavzular (har qatorda bittasi)", type: "lines", rows: 3, wide: true },
      { name: "nega_oqish", label: "Nega o‘qish kerak?", type: "textarea", rows: 3, wide: true },
      {
        name: "qoshimcha",
        label: "Qo‘shimcha ma’lumot (JSON obyekt)",
        type: "json",
        rows: 7,
        wide: true,
        hint: "PDF ma’lumotnomasi uchun: about, context, style, legacy, faktlar, savollar, iqtibos, muqova."
      }
    ],
    "test-savollari": [
      { name: "savol", label: "Savol matni", type: "textarea", required: true, rows: 2, wide: true },
      { name: "variantlar", label: "Javob variantlari (A–D)", type: "variants" },
      {
        name: "togri_javob",
        label: "To‘g‘ri javob",
        type: "select",
        required: true,
        options: [
          { value: 0, label: "A" },
          { value: 1, label: "B" },
          { value: 2, label: "C" },
          { value: 3, label: "D" }
        ]
      },
      { name: "tartib", label: "Tartib raqami", type: "number", default: 1 },
      { name: "faol", label: "Saytda faol (testda ko‘rinsin)", type: "checkbox", default: 1 },
      { name: "izoh", label: "Javob izohi", type: "textarea", rows: 2, wide: true }
    ]
  };

  var TABLE_CONFIG = {
    adiblar: {
      columns: ["Ism", "Davr", "Yillar", "Kasb", "Portret", "Amallar"],
      searchPlaceholder: "Ism, kasb yoki tavsif bo‘yicha qidirish..."
    },
    asarlar: {
      columns: ["Asar", "Muallif", "Yil", "Janr", "PDF", "Amallar"],
      searchPlaceholder: "Asar nomi, muallif yoki janr bo‘yicha qidirish..."
    },
    "test-savollari": {
      columns: ["#", "Savol", "To‘g‘ri javob", "Holat", "Tartib", "Amallar"],
      searchPlaceholder: "Savol matni bo‘yicha qidirish..."
    },
    "test-natijalari": {
      columns: ["ID", "Foydalanuvchi", "Ism", "Ball", "Foiz", "Sarflangan vaqt", "Sana", "Amallar"],
      searchPlaceholder: "Ism yoki foydalanuvchi ID bo‘yicha qidirish..."
    }
  };

  var state = {
    token: "",
    tab: "adiblar",
    search: { adiblar: "", asarlar: "", "test-savollari": "", "test-natijalari": "" },
    items: [],
    editing: null,
    requestId: 0
  };

  function showLoginMessage(message, isError) {
    $("#login-status")
      .removeClass("is-error is-ok")
      .addClass(isError ? "is-error" : "is-ok")
      .text(message || "");
  }

  function setPanelStatus(message, isError) {
    $("#panel-status")
      .toggleClass("is-error", !!isError)
      .text(message || "");
  }

  function showToast(message, type) {
    var $toast = $("<div class='toast'>").addClass(type === "error" ? "toast--error" : "").text(message);
    $("#toast-stack").append($toast);
    window.setTimeout(function () {
      $toast.addClass("is-leaving");
      window.setTimeout(function () { $toast.remove(); }, 280);
    }, 3200);
  }

  function apiErrorMessage(error) {
    var message = error && error.message ? error.message : "Xatolik yuz berdi.";
    if (error && error.details && typeof error.details === "object") {
      var parts = Object.keys(error.details).map(function (key) {
        return key + ": " + error.details[key];
      });
      if (parts.length) message += " (" + parts.join("; ") + ")";
    }
    return message;
  }

  function basename(path) {
    var value = String(path || "");
    var parts = value.split(/[\\/]/);
    return parts[parts.length - 1] || "—";
  }

  function truncate(text, max) {
    var value = String(text === null || text === undefined ? "" : text);
    return value.length > max ? value.slice(0, max - 1) + "…" : value;
  }

  function shortUserId(value) {
    var id = String(value || "").trim();
    if (!id) return "—";
    return id.length > 14 ? id.slice(0, 8) + "…" + id.slice(-4) : id;
  }

  function formatDate(value) {
    if (!value) return "—";
    var date = new Date(String(value).replace(" ", "T"));
    if (isNaN(date.getTime())) return String(value);
    try {
      return date.toLocaleString("uz-UZ", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch (e) {
      return String(value);
    }
  }

  function formatNumber(value, digits) {
    var number = Number(value);
    if (!isFinite(number)) number = 0;
    return number.toFixed(digits === undefined ? 1 : digits);
  }

  function rowId(item) {
    return item && item.db_id !== undefined ? item.db_id : item ? item.id : null;
  }

  /* ---------- Kirish / chiqish ---------- */

  function showApp() {
    $("#login-view").prop("hidden", true);
    $("#app-view").prop("hidden", false);
    $("#logout-btn").prop("hidden", false);
    $("#api-status").text("Ulanish faol · api/index.php");
    updateToolbar();
    loadTab(state.tab);
  }

  function logout(message) {
    state.token = "";
    state.editing = null;
    try { window.sessionStorage.removeItem(TOKEN_KEY); } catch (e) { /* jim */ }
    $("#app-view").prop("hidden", true);
    $("#logout-btn").prop("hidden", true);
    $("#login-view").prop("hidden", false);
    $("#login-token").val("");
    closeEditor();
    if (message) showLoginMessage(message, true);
    $("#login-token").trigger("focus");
  }

  function handleUnauthorized() {
    logout("Sessiya tugadi yoki token o‘zgargan. Iltimos, qayta kiring.");
  }

  function handleAdminNotConfigured(message) {
    var text = message || "Admin token sozlanmagan.";
    logout(text);
    disableLogin(text);
  }

  var $loginForm = $("#login-form");
  var $loginToken = $("#login-token");

  function disableLogin(message) {
    $loginForm.find("input, button").prop("disabled", true);
    if (message) showLoginMessage(message, true);
  }

  function submitLogin(token, silent) {
    showLoginMessage(silent ? "Sessiya tekshirilmoqda..." : "Token tekshirilmoqda...", false);
    $loginForm.find("input, button").prop("disabled", true);
    $("#login-submit").text("Tekshirilmoqda...");

    window.MerosApi.stats(token).done(function () {
      state.token = token;
      try { window.sessionStorage.setItem(TOKEN_KEY, token); } catch (e) { /* jim */ }
      showLoginMessage("", false);
      $loginForm.find("input, button").prop("disabled", false);
      $("#login-submit").text("Kirish");
      showApp();
    }).fail(function (error) {
      try { window.sessionStorage.removeItem(TOKEN_KEY); } catch (e) { /* jim */ }
      if (error && error.code === "api_unavailable") {
        disableLogin("API server topilmadi. Admin panel faqat PHP/MySQL o‘rnatilgan serverda ishlaydi.");
        return;
      }
      if (error && error.code === "admin_not_configured") {
        disableLogin(apiErrorMessage(error));
        return;
      }
      $loginForm.find("input, button").prop("disabled", false);
      $("#login-submit").text("Kirish");
      if (error && error.status === 401) {
        showLoginMessage("Token noto‘g‘ri. Qayta urinib ko‘ring.", true);
      } else if (silent) {
        showLoginMessage("Saqlangan sessiya yaroqsiz. Token kiriting.", true);
      } else {
        showLoginMessage(apiErrorMessage(error), true);
      }
    });
  }

  function initLogin() {
    if (!(window.MerosApi && window.MerosApi.enabled)) {
      disableLogin(
        "Admin panel faqat PHP/MySQL serverda ishlaydi. GitHub Pages — statik sayt, unda backend yo‘q."
      );
      return;
    }

    $loginForm.find("input, button").prop("disabled", true);
    showLoginMessage("API tekshirilmoqda...", false);

    window.MerosApi.health().done(function (data) {
      if (data && data.admin_configured === false) {
        disableLogin("Admin token sozlanmagan. Uni MEROS_ADMIN_TOKEN muhit o‘zgaruvchisi yoki api/config.local.php fayli orqali belgilang.");
        return;
      }

      $loginForm.find("input, button").prop("disabled", false);
      showLoginMessage("", false);

      var stored = "";
      try { stored = window.sessionStorage.getItem(TOKEN_KEY) || ""; } catch (e) { stored = ""; }

      if (stored) {
        $loginToken.val(stored);
        submitLogin(stored, true);
      }
    }).fail(function (error) {
      if (error && error.code === "api_unavailable") {
        disableLogin("API server topilmadi. Admin panel faqat PHP/MySQL o‘rnatilgan serverda ishlaydi.");
        return;
      }
      if (error && error.code === "admin_not_configured") {
        disableLogin(apiErrorMessage(error));
        return;
      }
      $loginForm.find("input, button").prop("disabled", false);
      showLoginMessage(apiErrorMessage(error), true);
    });
  }

  /* ---------- Tablar va ro‘yxat ---------- */

  function updateToolbar() {
    var tab = state.tab;
    var config = TABLE_CONFIG[tab];
    $("#admin-search")
      .attr("placeholder", config ? config.searchPlaceholder : "Qidirish...")
      .val(state.search[tab] || "");
    $("#add-btn").prop("hidden", tab === "test-natijalari");
    if (tab !== "test-natijalari") {
      $("#stats-cards, #stats-extra").prop("hidden", true);
    }
  }

  function loadTab(tab) {
    var requestId = ++state.requestId;
    setPanelStatus("Yuklanmoqda...", false);

    var params = {};
    var query = $.trim(state.search[tab] || "");

    if (query) params.q = query;
    if (tab === "test-savollari") {
      params.all = 1;
      params.order = "tartib";
      params.dir = "asc";
    }
    if (tab === "test-natijalari") {
      params.limit = 100;
    }

    if (tab === "test-natijalari") {
      window.MerosApi.stats(state.token).done(function (stats) {
        if (requestId !== state.requestId) return;
        renderStats(stats);
      }).fail(function (error) {
        if (error && error.status === 401) handleUnauthorized();
        else if (error && error.code === "admin_not_configured") handleAdminNotConfigured(apiErrorMessage(error));
      });
    }

    window.MerosApi.list(tab, params, state.token).done(function (items, meta) {
      if (requestId !== state.requestId) return;
      state.items = $.isArray(items) ? items : [];
      renderTable(tab, state.items);

      if (meta && typeof meta.total !== "undefined") {
        $('[data-count="' + tab + '"]').text(meta.total);
      }

      setPanelStatus(
        state.items.length
          ? state.items.length + " ta yozuv ko‘rsatilmoqda."
          : "Yozuvlar topilmadi.",
        false
      );
    }).fail(function (error) {
      if (requestId !== state.requestId) return;
      if (error && error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error && error.code === "admin_not_configured") {
        handleAdminNotConfigured(apiErrorMessage(error));
        return;
      }
      state.items = [];
      renderTable(tab, []);
      setPanelStatus(apiErrorMessage(error), true);
    });
  }

  /* ---------- Jadval ---------- */

  function textCell(text, sub) {
    var $td = $("<td>");
    var value = text === null || text === undefined || text === "" ? "—" : String(text);
    $td.append($("<span class='cell-main'>").text(value));
    if (sub) $td.append($("<span class='cell-sub'>").text(String(sub)));
    return $td;
  }

  function badgeCell(label, kind) {
    return $("<td>").append(
      $("<span class='badge'>").addClass(kind === "ok" ? "badge--ok" : "badge--muted").text(label)
    );
  }

  function fileCell(path) {
    return textCell(basename(path), path || "");
  }

  function actionCell(resource) {
    var $td = $("<td class='actions-cell'>");
    if (resource !== "test-natijalari") {
      $td.append(
        $("<button type='button' class='btn btn--small btn--ghost' data-action='edit'>").text("Tahrirlash")
      );
    }
    $td.append(
      $("<button type='button' class='btn btn--small btn--danger' data-action='delete'>").text("O‘chirish")
    );
    return $td;
  }

  function buildCells(resource, item) {
    if (resource === "adiblar") {
      return [
        textCell(item.ism, item.id),
        textCell(item.davr),
        textCell(item.yillar),
        textCell(item.kasb),
        fileCell(item.rasm)
      ];
    }

    if (resource === "asarlar") {
      return [
        textCell(item.nom, item.id),
        textCell(item.muallif),
        textCell(item.yil),
        textCell(item.janr),
        fileCell(item.pdf_fayl)
      ];
    }

    if (resource === "test-savollari") {
      var variants = $.isArray(item.variantlar) ? item.variantlar : [];
      var correct = Number(item.togri_javob);
      var letter = "ABCD".charAt(correct >= 0 && correct < 4 ? correct : 0);
      var isActive = Number(item.faol) === 1;

      return [
        textCell(String(item.id)),
        textCell(truncate(item.savol, 90)),
        textCell(letter + ". " + (variants[correct] || "—")),
        badgeCell(isActive ? "Faol" : "Faolsiz", isActive ? "ok" : "muted"),
        textCell(String(item.tartib === undefined ? 0 : item.tartib))
      ];
    }

    return [
      textCell(String(item.id)),
      textCell(shortUserId(item.foydalanuvchi_id), item.foydalanuvchi_id || ""),
      textCell(item.ism || "Anonim"),
      textCell(Number(item.ball) + " / " + Number(item.jami)),
      textCell(formatNumber(item.foiz) + "%"),
      textCell(item.sarflangan_vaqt ? Number(item.sarflangan_vaqt) + " s" : "—"),
      textCell(formatDate(item.yaratilgan_vaqt))
    ];
  }

  function renderTable(resource, items) {
    var config = TABLE_CONFIG[resource];
    if (!config) return;

    var $headRow = $("<tr>");
    config.columns.forEach(function (column) {
      $headRow.append($("<th scope='col'>").text(column));
    });
    $("#table-head").empty().append($headRow);

    var $body = $("#table-body").empty();

    if (!items.length) {
      $body.append(
        $("<tr class='empty-row'>").append(
          $("<td>").attr("colspan", config.columns.length).text("Yozuvlar topilmadi.")
        )
      );
      return;
    }

    items.forEach(function (item, index) {
      var $row = $("<tr>").data("index", index);
      buildCells(resource, item).forEach(function (cell) {
        $row.append(cell);
      });
      $row.append(actionCell(resource));
      $body.append($row);
    });
  }

  function renderStats(stats) {
    var $cards = $("#stats-cards").prop("hidden", false).empty();
    var data = stats && typeof stats === "object" ? stats : {};

    var cards = [
      { label: "Jami urinishlar", value: String(data.urinishlar || 0) },
      { label: "Bugun", value: String(data.bugun || 0) },
      { label: "Oxirgi 7 kun", value: String(data.oxirgi_7_kun || 0) },
      { label: "O‘rtacha ball", value: formatNumber(data.ortacha_ball) },
      { label: "O‘rtacha foiz", value: formatNumber(data.ortacha_foiz) + "%" },
      { label: "Eng yaxshi ball", value: Number(data.eng_yaxshi_ball || 0) + " / " + Number(data.savollar_soni || 0) }
    ];

    cards.forEach(function (card) {
      $cards.append(
        $("<div class='stat-card'>").append(
          $("<span class='stat-card__label'>").text(card.label),
          $("<strong class='stat-card__value'>").text(card.value)
        )
      );
    });

    var $extra = $("#stats-extra").prop("hidden", false).empty();
    $extra.append($("<h3 class='leaders__title'>").text("Yetakchi ishtirokchilar"));
    var leaders = $.isArray(data.yetakchilar) ? data.yetakchilar : [];

    if (!leaders.length) {
      $extra.append($("<p class='leaders__empty'>").text("Hozircha saqlangan natijalar yo‘q."));
      return;
    }

    var $list = $("<ol class='leaders__list'>");
    leaders.forEach(function (leader) {
      $list.append(
        $("<li>").append(
          $("<span class='leaders__name'>").text(leader.ism || "Anonim"),
          $("<span class='leaders__meta'>").text(
            Number(leader.eng_yaxshi_ball || 0) + " ball · " + Number(leader.urinishlar || 0) + " urinish"
          )
        )
      );
    });
    $extra.append($list);
  }

  /* ---------- Tahrirlash oynasi ---------- */

  function renderEditorFields(resource, item) {
    var $wrap = $("#editor-fields").empty();
    var schema = FIELD_SCHEMAS[resource] || [];

    schema.forEach(function (field) {
      if (field.type === "variants") {
        var $set = $("<fieldset class='field field--wide field--variants'>");
        $set.append($("<legend>").text(field.label));
        var list = item && $.isArray(item.variantlar) ? item.variantlar : ["", "", "", ""];

        for (var i = 0; i < 4; i += 1) {
          var variantId = "f-variant-" + i;
          var $row = $("<div class='variant-row'>");
          $row.append($("<label class='variant-key'>").attr("for", variantId).text("ABCD".charAt(i)));
          $row.append(
            $("<input>").attr({
              id: variantId,
              name: "variant_" + i,
              type: "text",
              maxlength: 200,
              autocomplete: "off",
              placeholder: "Variant " + "ABCD".charAt(i)
            }).val(list[i] || "")
          );
          $set.append($row);
        }

        $wrap.append($set);
        return;
      }

      var id = "f-" + field.name;
      var value = item ? item[field.name] : undefined;
      if (field.name === "slug" && item) value = item.id;
      if ((value === undefined || value === null) && field.default !== undefined) value = field.default;

      if (field.type === "checkbox") {
        var checked = value === undefined || value === null
          ? !!field.default
          : !!Number(value) || value === true;
        var $boxField = $("<div class='field field--check'>");
        var $check = $("<input>").attr({ id: id, name: field.name, type: "checkbox" }).prop("checked", checked);
        $boxField.append($("<div class='check-row'>").append($check, $("<label>").attr("for", id).text(field.label)));
        if (field.hint) $boxField.append($("<p class='field__hint'>").text(field.hint));
        $wrap.append($boxField);
        return;
      }

      var $field = $("<div class='field'>").addClass(field.wide ? "field--wide" : "");
      var $label = $("<label>").attr("for", id).text(field.label);
      if (field.required) $label.append($("<span class='req'>").text(" *"));
      $field.append($label);

      var $control;

      if (field.type === "textarea" || field.type === "lines" || field.type === "json") {
        $control = $("<textarea>").attr({
          id: id,
          name: field.name,
          rows: field.rows || 3,
          placeholder: field.placeholder || ""
        });

        if (field.type === "lines") {
          $control.val($.isArray(value) ? value.join("\n") : "");
        } else if (field.type === "json") {
          $control.val(value && typeof value === "object" ? JSON.stringify(value, null, 2) : "{}");
        } else {
          $control.val(value !== undefined && value !== null ? String(value) : "");
        }
      } else if (field.type === "select") {
        $control = $("<select>").attr({ id: id, name: field.name });
        (field.options || []).forEach(function (option) {
          var optValue = option && typeof option === "object" ? option.value : option;
          var optLabel = option && typeof option === "object" ? option.label : option;
          var $option = $("<option>").attr("value", String(optValue)).text(String(optLabel));
          if (String(optValue) === String(value === undefined || value === null ? optValue : value)) {
            $option.prop("selected", true);
          }
          $control.append($option);
        });
      } else if (field.type === "number") {
        $control = $("<input>").attr({ id: id, name: field.name, type: "number", step: "1" });
        $control.val(value !== undefined && value !== null ? String(value) : "0");
      } else {
        $control = $("<input>").attr({
          id: id,
          name: field.name,
          type: "text",
          autocomplete: "off",
          placeholder: field.placeholder || ""
        });
        $control.val(value !== undefined && value !== null ? String(value) : "");
      }

      $field.append($control);
      if (field.hint) $field.append($("<p class='field__hint'>").text(field.hint));
      $wrap.append($field);
    });
  }

  function openEditor(resource, item) {
    state.editing = { resource: resource, item: item || null };

    var names = { adiblar: "adib", asarlar: "asar", "test-savollari": "test savoli" };
    var action = item ? "Tahrirlash" : "Yangi yozuv";
    $("#editor-eyebrow").text(action);
    $("#editor-title").text((item ? "Tahrirlash: " : "Qo‘shish: ") + (names[resource] || resource));
    renderEditorFields(resource, item);
    $("#editor-error").prop("hidden", true).text("");
    $("#editor-submit").prop("disabled", false).text("Saqlash");

    var dialog = document.getElementById("editor-dialog");
    if (!dialog) return;

    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      $(dialog).attr("open", "open");
    }

    var first = document.querySelector("#editor-fields input, #editor-fields textarea, #editor-fields select");
    if (first) first.focus();
  }

  function closeEditor() {
    var dialog = document.getElementById("editor-dialog");
    state.editing = null;
    if (!dialog) return;

    if (typeof dialog.close === "function") {
      if (dialog.open) dialog.close();
    } else {
      $(dialog).removeAttr("open");
    }
  }

  function collectEditor(resource) {
    var form = document.getElementById("editor-form");
    var payload = {};
    var errors = [];
    var schema = FIELD_SCHEMAS[resource] || [];

    schema.forEach(function (field) {
      if (field.type === "variants") {
        var variants = [];
        for (var i = 0; i < 4; i += 1) {
          var control = form.elements["variant_" + i];
          var variantText = control ? String(control.value || "").trim() : "";
          if (!variantText) errors.push("Barcha 4 ta javob variantini to‘ldiring.");
          variants.push(variantText);
        }
        payload.variantlar = variants;
        return;
      }

      var el = form.elements[field.name];
      if (!el) return;

      if (field.type === "checkbox") {
        payload[field.name] = el.checked ? 1 : 0;
        return;
      }

      var raw = String(el.value || "").trim();

      if (field.name === "slug") {
        if (raw) payload.slug = raw;
        return;
      }

      if (field.type === "lines") {
        payload[field.name] = raw
          ? raw.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean)
          : [];
        if (field.required && !payload[field.name].length) {
          errors.push(field.label + " to‘ldirilishi shart.");
        }
        return;
      }

      if (field.type === "json") {
        if (!raw) {
          payload[field.name] = {};
          return;
        }
        try {
          var parsed = JSON.parse(raw);
          if (parsed === null || typeof parsed !== "object" || $.isArray(parsed)) {
            throw new Error("not object");
          }
          payload[field.name] = parsed;
        } catch (e) {
          errors.push(field.label + " to‘g‘ri JSON obyekt bo‘lishi kerak.");
        }
        return;
      }

      if (field.type === "number") {
        if (raw === "") {
          payload[field.name] = field.default !== undefined ? field.default : 0;
        } else if (isNaN(Number(raw))) {
          errors.push(field.label + " son bo‘lishi kerak.");
        } else {
          payload[field.name] = Number(raw);
        }
        return;
      }

      if (field.type === "select") {
        var selected = raw;
        (field.options || []).forEach(function (option) {
          if (option && typeof option === "object" && String(option.value) === String(raw)) {
            selected = option.value;
          }
        });
        payload[field.name] = selected;
        if (field.required && raw === "") errors.push(field.label + " tanlanishi shart.");
        return;
      }

      if (field.required && !raw) errors.push(field.label + " to‘ldirilishi shart.");
      payload[field.name] = raw;
    });

    if (errors.length) throw new Error(errors[0]);
    return payload;
  }

  function submitEditor() {
    var editing = state.editing;
    if (!editing) return;

    var payload;

    try {
      payload = collectEditor(editing.resource);
    } catch (error) {
      $("#editor-error").prop("hidden", false).text(error.message);
      return;
    }

    var $submit = $("#editor-submit").prop("disabled", true).text("Saqlanmoqda...");
    $("#editor-error").prop("hidden", true).text("");

    var request = editing.item
      ? window.MerosApi.update(editing.resource, rowId(editing.item), payload, state.token)
      : window.MerosApi.create(editing.resource, payload, state.token);

    request.done(function () {
      closeEditor();
      showToast(editing.item ? "Yozuv yangilandi." : "Yangi yozuv qo‘shildi.");
      if (state.tab !== editing.resource) {
        state.tab = editing.resource;
        $(".tab").removeClass("is-active");
        $('.tab[data-tab="' + editing.resource + '"]').addClass("is-active");
        updateToolbar();
      }
      loadTab(editing.resource);
    }).fail(function (error) {
      if (error && error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error && error.code === "admin_not_configured") {
        closeEditor();
        handleAdminNotConfigured(apiErrorMessage(error));
        return;
      }
      $("#editor-error").prop("hidden", false).text(apiErrorMessage(error));
      $submit.prop("disabled", false).text("Saqlash");
    });
  }

  function deleteItem(resource, item) {
    var label = item.ism || item.nom || truncate(item.savol, 50) || "yozuv";

    if (!window.confirm("“" + label + "” o‘chirilsinmi? Bu amalni qaytarib bo‘lmaydi.")) {
      return;
    }

    window.MerosApi.remove(resource, rowId(item), state.token).done(function () {
      showToast("Yozuv o‘chirildi.");
      loadTab(state.tab);
    }).fail(function (error) {
      if (error && error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error && error.code === "admin_not_configured") {
        handleAdminNotConfigured(apiErrorMessage(error));
        return;
      }
      showToast(apiErrorMessage(error), "error");
    });
  }

  /* ---------- Hodisalar ---------- */

  $(function () {
    $("#login-form").on("submit", function (event) {
      event.preventDefault();
      var token = $.trim(String($("#login-token").val() || ""));
      if (!token) {
        showLoginMessage("Admin tokenni kiriting.", true);
        $("#login-token").trigger("focus");
        return;
      }
      submitLogin(token, false);
    });

    $("#logout-btn").on("click", function () {
      logout("");
      showLoginMessage("Tizimdan chiqdingiz.", false);
    });

    $("#admin-tabs").on("click", ".tab", function () {
      var tab = String($(this).data("tab") || "");
      if (!tab || tab === state.tab) return;
      state.tab = tab;
      $(".tab").removeClass("is-active");
      $(this).addClass("is-active");
      updateToolbar();
      loadTab(tab);
    });

    var searchTimer = null;
    $("#admin-search").on("input", function () {
      state.search[state.tab] = String($(this).val() || "");
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () {
        loadTab(state.tab);
      }, 320);
    });

    $("#refresh-btn").on("click", function () {
      loadTab(state.tab);
    });

    $("#add-btn").on("click", function () {
      if (state.tab === "test-natijalari") return;
      openEditor(state.tab, null);
    });

    $("#table-body").on("click", "button[data-action]", function () {
      var action = String($(this).data("action") || "");
      var index = Number($(this).closest("tr").data("index"));
      var item = state.items[index];
      if (!item) return;

      if (action === "edit") openEditor(state.tab, item);
      if (action === "delete") deleteItem(state.tab, item);
    });

    $("#editor-close, #editor-cancel").on("click", closeEditor);

    $("#editor-form").on("submit", function (event) {
      event.preventDefault();
      submitEditor();
    });

    var dialog = document.getElementById("editor-dialog");
    if (dialog) {
      dialog.addEventListener("close", function () {
        state.editing = null;
      });
      dialog.addEventListener("click", function (event) {
        if (event.target === dialog) closeEditor();
      });
    }

    initLogin();
  });
})(window.jQuery);
