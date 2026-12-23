/* ==========================================================================
   MEROS — asosiy interfeys skripti
   jQuery 3.7.1 + vanilla JavaScript
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 01. Yordamchilar ---------- */
  var $doc = $(document);
  var $win = $(window);
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .replace(/[‘’ʻʼ'`´]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function pad(num) {
    return String(num).padStart(2, "0");
  }

  function showToast(message, type) {
    var $stack = $("#toast-stack");
    if (!$stack.length) return;
    var $toast = $(
      '<div class="toast' + (type === "error" ? " toast--error" : "") + '" role="status">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-' + (type === "error" ? "alert" : "check") + '"></use></svg>' +
        "<span></span></div>"
    );
    $toast.find("span").text(message);
    $stack.append($toast);
    window.setTimeout(function () {
      $toast.addClass("is-leaving");
      window.setTimeout(function () { $toast.remove(); }, 320);
    }, 3200);
  }

  /* ---------- 02. Mavzu ---------- */
  var THEME_KEY = "meros-theme";
  var $themeToggle = $("#theme-toggle");

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") || "dark";
  }

  function applyTheme(theme, persist) {
    document.documentElement.setAttribute("data-theme", theme);
    var isDark = theme === "dark";
    $themeToggle.attr({
      "aria-pressed": String(isDark),
      "aria-label": isDark ? "Kunduzgi rejimga o‘tish" : "Tungi rejimga o‘tish"
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", isDark ? "#07110e" : "#f4f0e5");
    if (persist) {
      try { localStorage.setItem(THEME_KEY, theme); } catch (err) { /* localStorage mavjud emas */ }
    }
  }

  applyTheme(currentTheme(), false);

  $themeToggle.on("click", function () {
    applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
  });

  /* ---------- 03. Mobil menyu ---------- */
  var $menuToggle = $("#menu-toggle");
  var $mobileMenu = $("#mobile-menu");

  function closeMenu() {
    $menuToggle.attr("aria-expanded", "false").attr("aria-label", "Menyuni ochish");
    $mobileMenu.removeClass("is-open");
  }

  $menuToggle.on("click", function () {
    var isOpen = $(this).attr("aria-expanded") === "true";
    $(this).attr("aria-expanded", String(!isOpen)).attr("aria-label", isOpen ? "Menyuni ochish" : "Menyuni yopish");
    $mobileMenu.toggleClass("is-open", !isOpen);
  });

  $mobileMenu.on("click", "a", closeMenu);

  $doc.on("keydown", function (e) {
    if (e.key === "Escape" && $mobileMenu.hasClass("is-open")) {
      closeMenu();
      $menuToggle.trigger("focus");
    }
  });

  $win.on("resize", function () {
    if (window.innerWidth > 1020) closeMenu();
  });

  /* ---------- 04. Scroll holati ---------- */
  var $header = $("#site-header");
  var $progress = $("#scroll-progress-bar");
  var $toTop = $("#back-to-top");
  var ticking = false;

  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    var height = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = height > 0 ? Math.min(y / height, 1) : 0;

    $header.toggleClass("is-scrolled", y > 16);
    $progress.css("width", (ratio * 100).toFixed(2) + "%");
    $toTop.toggleClass("is-visible", y > 620);
    ticking = false;
  }

  $win.on("scroll", function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  });
  onScroll();

  $toTop.on("click", function () {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* ---------- 05. Reveal animatsiyalari ---------- */
  var revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealItems.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealItems.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- 06. Faol navigatsiya ---------- */
  var navSections = ["adiblar", "asarlar", "test", "materiallar", "kod"];
  if ("IntersectionObserver" in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        $(".nav-links a").each(function () {
          var $link = $(this);
          $link.toggleClass("is-active", $link.attr("href") === "#" + id);
        });
      });
    }, { rootMargin: "-42% 0px -52% 0px", threshold: 0 });
    navSections.forEach(function (id) {
      var section = document.getElementById(id);
      if (section) navObserver.observe(section);
    });
  }

  /* ---------- 07. Adiblar filtri va qidiruv ---------- */
  var activePeriod = "all";
  var $writerCards = $(".writer-card");
  var $search = $("#writer-search");
  var $empty = $("#writers-empty");
  var $quoteTile = $("[data-quote-tile]");

  function applyWriterFilter() {
    var query = normalize($search.val());
    var visible = 0;

    $writerCards.each(function () {
      var $card = $(this);
      var matchPeriod = activePeriod === "all" || $card.data("period") === activePeriod;
      var haystack = normalize($card.data("search") + " " + $card.find("h3").text());
      var matchQuery = !query || haystack.indexOf(query) !== -1;
      var show = matchPeriod && matchQuery;
      $card.toggleClass("is-hidden", !show);
      if (show) visible += 1;
    });

    $quoteTile.toggle(query === "" && activePeriod === "all");
    $empty.prop("hidden", visible > 0);
  }

  $(".filter-chips").on("click", ".chip", function () {
    var $chip = $(this);
    activePeriod = $chip.data("filter");
    $(".chip").removeClass("is-active").attr("aria-pressed", "false");
    $chip.addClass("is-active").attr("aria-pressed", "true");
    applyWriterFilter();
  });

  $search.on("input", applyWriterFilter);

  $doc.on("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      $("#adiblar")[0].scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      window.setTimeout(function () { $search.trigger("focus"); }, reduceMotion ? 0 : 420);
    }
  });

  /* ---------- 08. Adib oynasi (AJAX) ---------- */
  var $modal = $("#writer-modal");
  var $modalDialog = $modal.find(".modal-dialog");
  var $modalLoading = $("#modal-loading");
  var $modalDetails = $("#modal-details");
  var $modalError = $("#modal-error");
  var lastFocused = null;
  var writersCache = null;
  var writersRequest = null;

  function modalIsOpen() {
    return $modal.hasClass("is-open");
  }

  function fetchWritersJson() {
    return $.ajax({
      url: "data/adiblar.json",
      method: "GET",
      dataType: "json",
      cache: false,
      timeout: 8000
    });
  }

  function fetchWritersApi() {
    return window.MerosApi.writers().then(function (items) {
      if (!$.isArray(items) || !items.length) {
        return fetchWritersJson();
      }
      return items;
    }, fetchWritersJson);
  }

  function loadWriters() {
    if (writersCache) {
      return $.Deferred().resolve(writersCache).promise();
    }
    if (writersRequest) return writersRequest;

    var source = window.MerosApi && window.MerosApi.enabled
      ? fetchWritersApi()
      : fetchWritersJson();

    writersRequest = source.done(function (data) {
      if ($.isArray(data) && data.length) writersCache = data;
    }).always(function () {
      writersRequest = null;
    });

    return writersRequest;
  }

  function fillWriterModal(item, link) {
    var $card = link.closest(".writer-card");
    var index = $writerCards.index($card) + 1;
    if (index < 1) index = 1;

    $("#modal-number").text(pad(index) + " / " + pad($writerCards.length));
    $("#modal-title").text(item.ism);
    $("#modal-period").text(item.davr);
    $("#modal-era").text(item.davr + " adabiyoti · " + item.yillar);
    $("#modal-role").text(item.kasb);
    $("#modal-bio").text(item.batafsil || item.qisqa || "");
    $("#modal-quote").text(item.iqtibos ? "“" + item.iqtibos + "”" : "");

    var $works = $("#modal-works").empty();
    (item.asarlar || []).forEach(function (work) {
      $("<span>").text(work).appendTo($works);
    });

    var $facts = $("#modal-facts").empty();
    (item.faktlar || []).forEach(function (fact) {
      $("<li>").text(fact).appendTo($facts);
    });

    $("#modal-source").text(item.manba ? "Manba: " + item.manba : "");
    $("#modal-image").attr({ src: item.rasm, alt: item.ism + " portreti" });
  }

  function openWriterModal(link) {
    lastFocused = document.activeElement;
    var $link = $(link);

    $("#modal-title").text($link.data("name"));
    $("#modal-period").text($link.data("period-label"));
    $("#modal-era").text($link.data("period-label") + " · " + $link.data("years"));
    $("#modal-role").text($link.data("role"));
    $("#modal-image").attr({ src: $link.data("image"), alt: $link.data("name") + " portreti" });

    var index = $writerCards.index($link.closest(".writer-card")) + 1;
    $("#modal-number").text(pad(index > 0 ? index : 1) + " / " + pad($writerCards.length));

    $modalLoading.prop("hidden", false);
    $modalDetails.prop("hidden", true);
    $modalError.prop("hidden", true).text("");

    $modal.addClass("is-open").attr("aria-hidden", "false");
    $("body").addClass("modal-open");

    window.setTimeout(function () {
      $modal.find(".modal-close").trigger("focus");
    }, 60);

    if (location.protocol === "file:") {
      $modalLoading.prop("hidden", true);
      $modalError.text("To‘liq ma’lumotni yuklab bo‘lmadi. AJAX uchun saytni Live Server orqali oching.").prop("hidden", false);
      return;
    }

    loadWriters().done(function (data) {
      if (!modalIsOpen()) return;
      var item = null;
      for (var i = 0; i < data.length; i += 1) {
        if (data[i].id === $link.data("writer")) { item = data[i]; break; }
      }
      if (!item) {
        $modalLoading.prop("hidden", true);
        $modalError.text("Bu adib haqidagi ma’lumot topilmadi.").prop("hidden", false);
        return;
      }
      fillWriterModal(item, $link);
      $modalLoading.prop("hidden", true);
      $modalDetails.prop("hidden", false);
    }).fail(function (xhr, status) {
      if (!modalIsOpen()) return;
      $modalLoading.prop("hidden", true);
      var message = "To‘liq ma’lumotni yuklab bo‘lmadi. Keyinroq qayta urinib ko‘ring.";
      if (status === "parsererror") message = "Ma’lumot faylida xatolik bor. Ma’lumotni o‘qib bo‘lmadi.";
      if (status === "timeout") message = "So‘rov vaqti tugadi. Qayta urinib ko‘ring.";
      if (xhr.status === 404) message = "Ma’lumot manbasi topilmadi (404).";
      $modalError.text(message).prop("hidden", false);
    });
  }

  function closeWriterModal() {
    if (!modalIsOpen()) return;
    $modal.removeClass("is-open").attr("aria-hidden", "true");
    $("body").removeClass("modal-open");
    if (lastFocused && typeof lastFocused.focus === "function") {
      window.setTimeout(function () { lastFocused.focus(); }, 60);
    }
  }

  $doc.on("click", ".writer-link", function (e) {
    e.preventDefault();
    openWriterModal(this);
  });

  $modal.on("click", "[data-modal-close]", closeWriterModal);

  $doc.on("keydown", function (e) {
    if (!modalIsOpen()) return;
    if (e.key === "Escape") {
      closeWriterModal();
      return;
    }
    if (e.key === "Tab") {
      var $focusable = $modalDialog.find('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])').filter(":visible");
      if (!$focusable.length) return;
      var first = $focusable[0];
      var last = $focusable[$focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  /* ---------- 09. Bilim testi ---------- */
  var quizFallbackQuestions = [
    {
      question: "O‘zbek romanchiligining asoschisi kim?",
      options: ["Abdulla Qodiriy", "Cho‘lpon", "G‘afur G‘ulom", "Oybek"],
      answer: 0,
      note: "Abdulla Qodiriyning 1925-yilda chop etilgan “O‘tkan kunlar” romani o‘zbek romanchiligining tamal toshi hisoblanadi."
    },
    {
      question: "“Xamsa” qaysi adib qalamiga mansub?",
      options: ["Abdurauf Fitrat", "Alisher Navoiy", "Erkin Vohidov", "Pirimqul Qodirov"],
      answer: 1,
      note: "“Xamsa” besh dostondan iborat bo‘lib, Alisher Navoiy 1483–1485-yillarda yozib tugatgan."
    },
    {
      question: "“Shum bola” qissasining muallifi kim?",
      options: ["O‘tkir Hoshimov", "Abdulla Oripov", "G‘afur G‘ulom", "Oybek"],
      answer: 2,
      note: "“Shum bola” — G‘afur G‘ulomning bolalik va sarguzashtlar haqidagi mashhur qissasi."
    },
    {
      question: "“Yulduzli tunlar” romanida qaysi tarixiy shaxs tasvirlangan?",
      options: ["Amir Temur", "Zahiriddin Muhammad Bobur", "Alisher Navoiy", "Husayn Boyqaro"],
      answer: 1,
      note: "Pirimqul Qodirovning “Yulduzli tunlar” romani Bobur siymosi va boburiylar sulolasi tarixiga bag‘ishlangan."
    },
    {
      question: "O‘zbekiston Respublikasi madhiyasi matnining muallifi kim?",
      options: ["Erkin Vohidov", "Abdulla Oripov", "Cho‘lpon", "Abdulla Qodiriy"],
      answer: 1,
      note: "Madhiya matnini O‘zbekiston xalq shoiri Abdulla Oripov yozgan."
    }
  ];

  var QUIZ_USER_ID_KEY = "meros-foydalanuvchi-id";
  var quizQuestions = quizFallbackQuestions.slice();
  var quizMode = "static";
  var quizAnswers = [];
  var quizStartedAt = 0;
  var quizIndex = 0;
  var quizScore = 0;
  var quizAnswered = false;
  var quizMemoryUserId = "";
  var $quizBody = $("#quiz-body");
  var $quizResult = $("#quiz-result");
  var $quizOptions = $("#quiz-options");
  var $quizNext = $("#quiz-next");
  var $quizFeedback = $("#quiz-feedback");
  var $quizIdentity = $("#quiz-identity");
  var $quizReview = $("#quiz-review");
  var $quizRestart = $("#quiz-restart");

  function normalizeQuizQuestions(items) {
    if (!$.isArray(items)) return [];
    var normalized = [];

    items.forEach(function (item) {
      var options = item.variantlar || item.options || [];
      var answer = item.togri_javob !== undefined ? item.togri_javob : item.answer;
      var question = item.savol || item.question;

      if (!question || !$.isArray(options) || options.length < 2) return;
      if (answer === null || answer === undefined || isNaN(Number(answer))) return;

      var answerIndex = Number(answer);
      if (answerIndex < 0 || answerIndex >= options.length) return;

      normalized.push({
        id: item.id !== undefined && item.id !== null ? item.id : null,
        question: String(question),
        options: options.map(function (option) { return String(option); }),
        answer: answerIndex,
        note: String(item.izoh || item.note || "")
      });
    });

    return normalized;
  }

  function normalizeApiQuizQuestions(items) {
    if (!$.isArray(items)) return [];
    var normalized = [];

    items.forEach(function (item) {
      if (!item || typeof item !== "object") return;

      var question = item.savol || item.question;
      var options = item.variantlar || item.options || [];
      var rawId = item.id;
      var id = Number(rawId);

      if (!question || !$.isArray(options) || options.length < 2) return;
      if (rawId === null || rawId === undefined || rawId === "" || !isFinite(id) || id <= 0 || Math.floor(id) !== id) return;

      // Ommaviy API javobida togri_javob va izoh bo‘lmaydi; ular ataylab o‘qilmaydi.
      normalized.push({
        id: id,
        question: String(question),
        options: options.map(function (option) { return String(option); })
      });
    });

    return normalized;
  }

  function fetchQuizJson() {
    return $.ajax({
      url: "data/test-savollari.json",
      method: "GET",
      dataType: "json",
      cache: false,
      timeout: 8000
    }).then(function (items) {
      var normalized = normalizeQuizQuestions(items);
      return normalized.length ? normalized : quizFallbackQuestions.slice();
    }, function () {
      return quizFallbackQuestions.slice();
    });
  }

  function loadQuizQuestions() {
    if (!(window.MerosApi && window.MerosApi.enabled)) {
      return fetchQuizJson().then(function (items) {
        return { mode: "static", questions: items };
      });
    }

    return window.MerosApi.quiz().then(function (items) {
      var normalized = normalizeApiQuizQuestions(items);
      if (normalized.length) {
        return { mode: "api", questions: normalized };
      }
      return fetchQuizJson().then(function (fallback) {
        return { mode: "static", questions: fallback };
      });
    }, function () {
      return fetchQuizJson().then(function (fallback) {
        return { mode: "static", questions: fallback };
      });
    });
  }

  function createUuidV4() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      var nativeId = String(window.crypto.randomUUID()).toLowerCase();
      if (isValidUuidV4(nativeId)) return nativeId;
    }

    var bytes = new Uint8Array(16);
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var j = 0; j < 16; j += 1) {
        bytes[j] = Math.floor(Math.random() * 256);
      }
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    var hex = [];
    for (var i = 0; i < 16; i += 1) {
      hex.push((bytes[i] + 256).toString(16).slice(1));
    }

    return (
      hex.slice(0, 4).join("") + "-" +
      hex.slice(4, 6).join("") + "-" +
      hex.slice(6, 8).join("") + "-" +
      hex.slice(8, 10).join("") + "-" +
      hex.slice(10, 16).join("")
    ).toLowerCase();
  }

  function isValidUuidV4(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
  }

  function getQuizUserId() {
    try {
      var stored = window.localStorage.getItem(QUIZ_USER_ID_KEY);
      if (isValidUuidV4(stored)) return String(stored).toLowerCase();

      var created = createUuidV4();
      window.localStorage.setItem(QUIZ_USER_ID_KEY, created);
      return created;
    } catch (e) {
      if (!quizMemoryUserId) quizMemoryUserId = createUuidV4();
      return quizMemoryUserId;
    }
  }

  function quizLetter(index) {
    return (index >= 0 && index < 26) ? String.fromCharCode(65 + index) : String(index + 1);
  }

  function formatPercent(value) {
    var number = Number(value);
    if (!isFinite(number)) number = 0;
    return String(Math.round(number * 100) / 100);
  }

  function updateQuizLabels() {
    var total = quizQuestions.length || 1;
    $("#quiz-total").text("/ " + total);
    $("#quiz-count").text(total + " savol");
    $(".quiz-progress").attr("aria-valuemax", total);
  }

  function updateQuizScoreLabel() {
    if (quizMode === "api") {
      $("#quiz-score").text("— ball").attr("title", "Ball test yakunida serverda hisoblanadi");
    } else {
      $("#quiz-score").text(quizScore + " ball").removeAttr("title");
    }
  }

  function renderQuiz() {
    if (!quizQuestions.length) return;

    var item = quizQuestions[quizIndex];
    var total = quizQuestions.length;
    quizAnswered = false;

    $("#quiz-step").text("Savol " + pad(quizIndex + 1) + " / " + pad(total));
    updateQuizScoreLabel();
    $("#quiz-question").text(item.question);
    $("#quiz-progress-bar").css("width", (quizIndex / total) * 100 + "%");
    $(".quiz-progress").attr("aria-valuenow", quizIndex);

    $quizOptions.empty();
    item.options.forEach(function (option, i) {
      var $option = $(
        '<button class="quiz-option" type="button" data-index="' + i + '">' +
          '<span class="quiz-option__key">' + quizLetter(i) + "</span>" +
          "<span class=\"quiz-option__label\"></span></button>"
      );
      $option.find(".quiz-option__label").text(option);
      $quizOptions.append($option);
    });

    $quizFeedback.empty();
    $quizNext.prop("disabled", true).html('Keyingi savol <svg class="icon"><use href="#i-arrow"></use></svg>');
    if (quizIndex === total - 1) {
      $quizNext.html('Natijani ko‘rish <svg class="icon"><use href="#i-sparkle"></use></svg>');
    }
  }

  $quizOptions.on("click", ".quiz-option", function () {
    if (quizMode === "static" && quizAnswered) return;

    var $picked = $(this);
    var pickedIndex = Number($picked.data("index"));
    var item = quizQuestions[quizIndex];

    if (quizMode === "api") {
      quizAnswered = true;
      quizAnswers[quizIndex] = pickedIndex;

      $quizOptions.find(".quiz-option")
        .removeClass("is-selected is-correct is-wrong is-dimmed")
        .prop("disabled", false);
      $picked.addClass("is-selected");
      $quizOptions.find(".quiz-option").not($picked).addClass("is-dimmed");

      $quizFeedback.empty().append(
        $("<strong>").text("Javob tanlandi."),
        document.createTextNode(" To‘g‘riligi va izohi test yakunida serverda aniqlanadi.")
      );

      $quizNext.prop("disabled", false);
      $("#quiz-progress-bar").css("width", ((quizIndex + 1) / quizQuestions.length) * 100 + "%");
      $(".quiz-progress").attr("aria-valuenow", quizIndex + 1);
      return;
    }

    quizAnswered = true;
    var isCorrect = pickedIndex === item.answer;
    quizAnswers[quizIndex] = pickedIndex;

    $quizOptions.find(".quiz-option").each(function () {
      var $option = $(this);
      var idx = Number($option.data("index"));
      $option.prop("disabled", true);
      if (idx === item.answer) $option.addClass("is-correct");
      if (idx === pickedIndex && !isCorrect) $option.addClass("is-wrong");
      if (idx !== item.answer && idx !== pickedIndex) $option.addClass("is-dimmed");
    });

    if (isCorrect) {
      quizScore += 1;
      $("#quiz-score").text(quizScore + " ball");
      $quizFeedback.empty().append(
        $("<strong>").text("To‘g‘ri javob!"),
        document.createTextNode(item.note ? " " + item.note : "")
      );
    } else {
      $quizFeedback.empty().append(
        $("<strong>").text("To‘g‘ri javob: " + item.options[item.answer] + "."),
        document.createTextNode(item.note ? " " + item.note : "")
      );
    }

    $quizNext.prop("disabled", false);
    $("#quiz-progress-bar").css("width", ((quizIndex + 1) / quizQuestions.length) * 100 + "%");
    $(".quiz-progress").attr("aria-valuenow", quizIndex + 1);
  });

  $quizNext.on("click", function () {
    if (!quizAnswered) return;

    if (quizIndex < quizQuestions.length - 1) {
      quizIndex += 1;
      renderQuiz();
      return;
    }

    if (quizMode === "api") {
      submitQuizToServer();
    } else {
      showStaticQuizResult();
    }
  });

  function quizResultCopy(percent) {
    var title = "Ajoyib natija!";
    var text = "Siz o‘zbek adabiyotini chuqur bilasiz. Yangi asarlar bilan bilimingizni yanada boyiting.";
    if (percent === 100) {
      title = "Mukammal!";
      text = "Barcha savollarga to‘g‘ri javob berdingiz. Siz haqiqiy adabiyot bilimdonisiz.";
    } else if (percent >= 80) {
      title = "Zo‘r natija!";
      text = "Deyarli barcha savollarga to‘g‘ri javob berdingiz. Adiblar bo‘limini yana bir bor ko‘zdan kechiring.";
    } else if (percent >= 60) {
      title = "Yaxshi qadam!";
      text = "Asoslarni bilasiz. Adiblar va asarlar bo‘limidagi ma’lumotlar bilan bilimingizni mustahkamlang.";
    } else {
      title = "Boshlanish yaxshi!";
      text = "Har bir xato — yangi bilim. Adiblar bo‘limidan boshlab, yana bir bor urinib ko‘ring.";
    }
    return { title: title, text: text };
  }

  function applyQuizResultVisual(score, total, percent) {
    var safePercent = Number(percent);
    if (!isFinite(safePercent)) safePercent = 0;

    $quizBody.prop("hidden", true);
    $quizResult.prop("hidden", false);
    $quizIdentity.prop("hidden", true);
    $("#quiz-ring").css("--score", safePercent);
    $("#quiz-final-score").text(String(score));
    $("#quiz-total").text("/ " + total);
    $("#quiz-progress-bar").css("width", "100%");
    $(".quiz-progress").attr("aria-valuenow", total);

    var copy = quizResultCopy(safePercent);
    $("#quiz-result-title").text(copy.title);
    $("#quiz-result-text").text(copy.text);
    $("#quiz-step").text("Yakunlandi · " + score + " / " + total);
  }

  function showStaticQuizResult() {
    var total = quizQuestions.length;
    var percent = total ? Math.round((quizScore / total) * 100) : 0;

    $quizReview.prop("hidden", true).empty();
    applyQuizResultVisual(quizScore, total, percent);
    $("#quiz-score").text(quizScore + " ball").removeAttr("title");
    $quizRestart.prop("disabled", false);
    $("#quiz-save-status").removeClass("is-ok is-error").text(
      "Natijani serverga saqlash va javoblar tahlilini ko‘rish uchun saytni PHP/MySQL server orqali oching."
    );
  }

  function setQuizResultLoading() {
    $quizBody.prop("hidden", true);
    $quizResult.prop("hidden", false);
    $quizIdentity.prop("hidden", true);
    $quizReview.prop("hidden", true).empty();
    $("#quiz-ring").css("--score", 0);
    $("#quiz-final-score").text("…");
    $("#quiz-total").text("/ " + quizQuestions.length);
    $("#quiz-progress-bar").css("width", "100%");
    $(".quiz-progress").attr("aria-valuenow", quizQuestions.length);
    $("#quiz-result-title").text("Natija hisoblanmoqda...");
    $("#quiz-result-text").text("Javoblaringiz serverda tekshirilmoqda va saqlanmoqda.");
    $("#quiz-step").text("Yuborilmoqda...");
    $("#quiz-save-status").removeClass("is-ok is-error").text("Server bilan aloqa...");
    $quizRestart.prop("disabled", true);
  }

  function showApiQuizError(message) {
    $quizBody.prop("hidden", true);
    $quizResult.prop("hidden", false);
    $quizIdentity.prop("hidden", true);
    $quizReview.prop("hidden", true).empty();
    $("#quiz-ring").css("--score", 0);
    $("#quiz-final-score").text("—");
    $("#quiz-total").text("/ " + quizQuestions.length);
    $("#quiz-result-title").text("Natijani saqlab bo‘lmadi");
    $("#quiz-result-text").text("Javoblaringiz serverda baholanmadi. Sababini o‘qib, qayta urinib ko‘ring.");
    $("#quiz-step").text("Xatolik");
    $("#quiz-save-status").removeClass("is-ok is-error").addClass("is-error").text(
      message || "Serverda xatolik yuz berdi."
    );
    $("#quiz-score").text("— ball").removeAttr("title");
    $quizRestart.prop("disabled", false);
  }

  function renderQuizReview(details) {
    $quizReview.empty();

    if (!$.isArray(details) || !details.length) {
      $quizReview.prop("hidden", true);
      return;
    }

    $quizReview.append($("<h4 class='quiz-review__title'>").text("Javoblar tahlili"));
    var $list = $("<ol class='quiz-review__list'>");

    details.forEach(function (detail, index) {
      var isCorrect = !!detail.togri;
      var variants = $.isArray(detail.variantlar) ? detail.variantlar : [];
      var chosen = detail.tanlov;
      var correct = Number(detail.togri_javob);
      var $item = $("<li class='quiz-review__item'>").addClass(isCorrect ? "is-correct" : "is-wrong");
      var $head = $("<div class='quiz-review__head'>");

      $head.append($("<span class='quiz-review__num'>").text(pad(index + 1)));
      $head.append($("<span class='quiz-review__question'>").text(
        String(detail.savol || ("Savol #" + (detail.savol_id || index + 1)))
      ));
      $head.append($("<span class='quiz-review__badge'>").text(isCorrect ? "To‘g‘ri" : "Xato"));
      $item.append($head);

      var yourText = "Javob berilmagan";
      if (chosen !== null && chosen !== undefined && variants[chosen] !== undefined) {
        yourText = quizLetter(Number(chosen)) + ". " + String(variants[chosen]);
      }
      var correctText = variants[correct] !== undefined
        ? quizLetter(correct) + ". " + String(variants[correct])
        : "—";

      $item.append(
        $("<p class='quiz-review__line'>").append(
          $("<strong>").text("Sizning javobingiz: "),
          document.createTextNode(yourText)
        )
      );
      $item.append(
        $("<p class='quiz-review__line'>").append(
          $("<strong>").text("To‘g‘ri javob: "),
          document.createTextNode(correctText)
        )
      );

      if (detail.izoh) {
        $item.append($("<p class='quiz-review__note'>").text(String(detail.izoh)));
      }

      $list.append($item);
    });

    $quizReview.append($list).prop("hidden", false);
  }

  function collectApiAnswers() {
    var answers = [];

    for (var i = 0; i < quizQuestions.length; i += 1) {
      var item = quizQuestions[i];
      var choice = quizAnswers[i];

      if (item.id === null || item.id === undefined) return null;
      if (typeof choice !== "number" || !isFinite(choice)) return null;

      answers.push({ savol_id: item.id, tanlov: choice });
    }

    return answers.length ? answers : null;
  }

  function submitQuizToServer() {
    if (!(window.MerosApi && window.MerosApi.enabled)) {
      showApiQuizError("API mavjud emas. Sahifani PHP/MySQL server orqali oching.");
      return;
    }

    var answers = collectApiAnswers();
    if (!answers) {
      showApiQuizError("Ba’zi savollarga javob berilmagan. Qaytadan urinib ko‘ring.");
      return;
    }

    setQuizResultLoading();

    var payload = {
      foydalanuvchi_id: getQuizUserId(),
      ism: $.trim(String($("#quiz-user-name").val() || "")),
      javoblar: answers,
      sarflangan_vaqt: Math.max(0, Math.round((Date.now() - quizStartedAt) / 1000))
    };

    window.MerosApi.saveResult(payload).done(function (saved) {
      var total = Number(saved && saved.jami) || quizQuestions.length;
      var score = Number(saved && saved.ball) || 0;
      var percent = saved && saved.foiz !== null && saved.foiz !== undefined && isFinite(Number(saved.foiz))
        ? Number(saved.foiz)
        : (total ? Math.round((score / total) * 100) : 0);

      quizScore = score;
      applyQuizResultVisual(score, total, percent);
      $("#quiz-score").text(score + " / " + total).removeAttr("title");
      renderQuizReview(saved && saved.javoblar);
      $("#quiz-save-status").removeClass("is-error").addClass("is-ok").text(
        "Natija serverda hisoblandi va saqlandi: " + score + " / " + total + " (" + formatPercent(percent) + "%)."
      );
      $quizRestart.prop("disabled", false);

      try {
        window.localStorage.setItem("meros-last-result", JSON.stringify({
          ball: score,
          jami: total,
          foiz: percent,
          foydalanuvchi_id: saved && saved.foydalanuvchi_id ? saved.foydalanuvchi_id : getQuizUserId(),
          sana: new Date().toISOString()
        }));
      } catch (e) {
        /* jim */
      }
    }).fail(function (error) {
      var message = error && error.message ? error.message : "Natijani saqlab bo‘lmadi.";
      if (error && error.code === "rate_limited") {
        message = "Urinishlar chegarasi tugadi. " + message;
      }
      showApiQuizError(message);
    });
  }

  $quizRestart.on("click", function () {
    if ($(this).prop("disabled")) return;

    quizIndex = 0;
    quizScore = 0;
    quizAnswers = [];
    quizStartedAt = Date.now();
    $quizResult.prop("hidden", true);
    $quizReview.prop("hidden", true).empty();
    $quizBody.prop("hidden", false);
    $quizIdentity.prop("hidden", quizMode !== "api");
    $("#quiz-save-status").removeClass("is-ok is-error").text("");
    $("#quiz-final-score").text("0");
    $("#quiz-total").text("/ " + (quizQuestions.length || 1));
    $("#quiz-ring").css("--score", 0);
    $(this).prop("disabled", false);
    renderQuiz();
  });

  $("#quiz-user-name").on("input", function () {
    try {
      window.localStorage.setItem("meros-quiz-name", String($(this).val() || ""));
    } catch (e) {
      /* localStorage mavjud bo‘lmasa jim davom etamiz */
    }
  });

  function initQuiz() {
    $("#quiz-question").text("Savollar yuklanmoqda...");
    $("#quiz-step").text("Savol yuklanmoqda...");
    $("#quiz-score").text("0 ball");
    $quizOptions.empty();
    $quizNext.prop("disabled", true);
    $quizResult.prop("hidden", true);
    $quizReview.prop("hidden", true).empty();
    $quizIdentity.prop("hidden", true);

    try {
      var savedName = window.localStorage.getItem("meros-quiz-name");
      if (savedName) $("#quiz-user-name").val(savedName);
    } catch (e) {
      /* jim */
    }

    loadQuizQuestions().done(function (result) {
      quizMode = result && result.mode === "api" ? "api" : "static";
      quizQuestions = result && result.questions && result.questions.length
        ? result.questions
        : quizFallbackQuestions.slice();

      if (quizMode === "api" && !quizQuestions.every(function (q) {
        return q.id !== null && q.id !== undefined;
      })) {
        quizMode = "static";
        quizQuestions = quizFallbackQuestions.slice();
      }

      quizIndex = 0;
      quizScore = 0;
      quizAnswers = [];
      quizStartedAt = Date.now();
      $quizIdentity.prop("hidden", quizMode !== "api");
      if (quizMode === "api") getQuizUserId();
      updateQuizLabels();
      renderQuiz();
    }).fail(function () {
      quizMode = "static";
      quizQuestions = quizFallbackQuestions.slice();
      quizIndex = 0;
      quizScore = 0;
      quizAnswers = [];
      quizStartedAt = Date.now();
      $quizIdentity.prop("hidden", true);
      updateQuizLabels();
      renderQuiz();
    });
  }

  initQuiz();

  /* ---------- 10. Kod oynasi ---------- */
  var codeFiles = {
    "index.html": {
      language: "HTML",
      breadcrumb: "index.html",
      code: [
        "<!DOCTYPE html>",
        '<html lang="uz" data-theme="dark">',
        "<head>",
        '  <meta charset="UTF-8">',
        '  <meta name="viewport" content="width=device-width, initial-scale=1.0">',
        "  <title>Meros — O‘zbek tili va adabiyoti</title>",
        "",
        '  <link rel="stylesheet" href="assets/css/style.css">',
        '  <link rel="stylesheet" href="assets/css/lesson6.css">',
        "",
        '  <script src="assets/vendor/jquery-3.7.1.min.js" defer></script>',
        '  <script src="assets/js/app.js" defer></script>',
        '  <script src="assets/js/lesson6.js" defer></script>',
        "</head>",
        "<body>",
        '  <main id="top">',
        '    <section class="writers" id="adiblar">',
        "      <h2>Asrlar osha yashagan <em>ovozlar</em></h2>",
        '      <div class="writers-grid" id="writers-grid">',
        '        <article class="writer-card" data-period="mumtoz">',
        '          <a class="writer-link" href="#writer-modal" data-writer="navoiy">',
        '            <img src="assets/images/adiblar/navoiy.jpg" alt="Alisher Navoiy">',
        "            <h3>Alisher Navoiy</h3>",
        "          </a>",
        "        </article>",
        "      </div>",
        "    </section>",
        "",
        '    <section class="materials" id="materiallar">',
        '      <button id="material-yuklash">Materiallarni yuklash</button>',
        '      <div id="ajax-royxat"></div>',
        "    </section>",
        "  </main>",
        "</body>",
        "</html>"
      ].join("\n")
    },
    "style.css": {
      language: "CSS",
      breadcrumb: "assets / css / style.css",
      code: [
        ":root {",
        "  --bg: #07110e;",
        "  --ink: #f5f0e4;",
        "  --gold: #e2bd76;",
        "  --emerald: #63d6a5;",
        "  --font-display: \"Fraunces\", Georgia, serif;",
        "}",
        "",
        ".glass {",
        "  background: linear-gradient(145deg, rgba(255,255,255,.075), rgba(255,255,255,.018));",
        "  border: 1px solid rgba(255, 255, 255, 0.085);",
        "  backdrop-filter: blur(26px) saturate(150%);",
        "  -webkit-backdrop-filter: blur(26px) saturate(150%);",
        "  box-shadow: inset 0 1px 0 rgba(255,255,255,.1), 0 18px 48px rgba(0,0,0,.32);",
        "}",
        "",
        ".writer-card {",
        "  border-radius: 20px;",
        "  overflow: hidden;",
        "  transition: transform .45s cubic-bezier(.16,1,.3,1);",
        "}",
        "",
        ".writer-card:hover {",
        "  transform: translateY(-7px);",
        "  border-color: rgba(226, 189, 118, 0.34);",
        "}",
        "",
        "@media (prefers-reduced-motion: reduce) {",
        "  * { animation-duration: .01ms !important; transition-duration: .01ms !important; }",
        "  .writer-card:hover { transform: none; }",
        "}"
      ].join("\n")
    },
    "app.js": {
      language: "JavaScript",
      breadcrumb: "assets / js / app.js",
      code: [
        "var THEME_KEY = \"meros-theme\";",
        "var currentTheme = document.documentElement.dataset.theme;",
        "",
        "function applyTheme(theme, persist) {",
        "  document.documentElement.setAttribute(\"data-theme\", theme);",
        "  if (persist) localStorage.setItem(THEME_KEY, theme);",
        "}",
        "",
        "$(\"#theme-toggle\").on(\"click\", function () {",
        "  var next = currentTheme === \"dark\" ? \"light\" : \"dark\";",
        "  currentTheme = next;",
        "  applyTheme(next, true);",
        "});",
        "",
        "// Adiblarni davr bo‘yicha filtrlash",
        "$(\".filter-chips\").on(\"click\", \".chip\", function () {",
        "  var period = $(this).data(\"filter\");",
        "  $(\".chip\").removeClass(\"is-active\");",
        "  $(this).addClass(\"is-active\");",
        "",
        "  $(\".writer-card\").each(function () {",
        "    var show = period === \"all\" || $(this).data(\"period\") === period;",
        "    $(this).toggleClass(\"is-hidden\", !show);",
        "  });",
        "});",
        "",
        "// Klaviatura bilan qidiruvga o‘tish",
        "$(document).on(\"keydown\", function (e) {",
        "  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === \"k\") {",
        "    e.preventDefault();",
        "    $(\"#writer-search\").trigger(\"focus\");",
        "  }",
        "});"
      ].join("\n")
    },
    "lesson6.js": {
      language: "JavaScript",
      breadcrumb: "assets / js / lesson6.js",
      code: [
        "$(function () {",
        "  var $tugma = $(\"#material-yuklash\");",
        "  var $royxat = $(\"#ajax-royxat\");",
        "  var $holat = $(\"#ajax-holat\");",
        "",
        "  function materiallarniChiqar(materiallar) {",
        "    $royxat.empty();",
        "    $.each(materiallar, function (index, material) {",
        "      var $karta = $(\"<article class=\\\"ajax-card\\\"></article>\");",
        "      $(\"<h3></h3>\").text(material.sarlavha).appendTo($karta);",
        "      $(\"<p class=\\\"ajax-card__text\\\"></p>\").text(material.qisqa).appendTo($karta);",
        "      $(\"<button class=\\\"detail-toggle\\\" type=\\\"button\\\"></button>\")",
        "        .attr(\"aria-expanded\", \"false\")",
        "        .text(\"Batafsil\")",
        "        .appendTo($karta);",
        "      $(\"<div class=\\\"ajax-detail\\\" hidden></div>\")",
        "        .append($(\"<p></p>\").text(material.batafsil))",
        "        .appendTo($karta);",
        "      $royxat.append($karta);",
        "    });",
        "  }",
        "",
        "  $tugma.on(\"click\", function () {",
        "    $tugma.prop(\"disabled\", true).text(\"Yuklanmoqda...\");",
        "    $holat.text(\"Materiallar yuklanmoqda...\");",
        "",
        "    $.ajax({",
        "      url: \"data/materiallar.json\",",
        "      method: \"GET\",",
        "      dataType: \"json\",",
        "      cache: false,",
        "      timeout: 5000",
        "    })",
        "      .done(function (javob) { materiallarniChiqar(javob); })",
        "      .fail(function (xhr, status) { console.log(status); })",
        "      .always(function () { $tugma.prop(\"disabled\", false); });",
        "  });",
        "});"
      ].join("\n")
    },
    "materiallar.json": {
      language: "JSON",
      breadcrumb: "data / materiallar.json",
      code: [
        "[",
        "  {",
        '    "sarlavha": "Navoiy va turkiy tilning qudrati",',
        '    "qisqa": "“Muhokamat ul-lug‘atayn” orqali ona tilining boyligini o‘rganamiz.",',
        '    "batafsil": "Navoiy turkiy va forsiy tillarni qiyoslab, ona tilining boyligini asoslaydi.",',
        '    "kategoriya": "Til",',
        '    "davomiylik": "8 daqiqa",',
        '    "daraja": "Boshlang‘ich"',
        "  },",
        "  {",
        '    "sarlavha": "Roman qanday o‘qiladi?",',
        '    "qisqa": "“O‘tkan kunlar” misolida syujet va konfliktni tahlil qilamiz.",',
        '    "batafsil": "Roman tahlili syujetni qayta aytishdan emas, davr va qahramon niyatini aniqlashdan boshlanadi.",',
        '    "kategoriya": "Tahlil",',
        '    "davomiylik": "12 daqiqa",',
        '    "daraja": "O‘rta"',
        "  }",
        "]"
      ].join("\n")
    }
  };

  var highlightRules = {
    html: [
      { re: /<!--.*?-->/, cls: "tok-com" },
      { re: /<!DOCTYPE[^>]*>/i, cls: "tok-tag" },
      { re: /<\/?[a-zA-Z][\w-]*/, cls: "tok-tag" },
      { re: /[a-zA-Z-]+(?=\s*=)/, cls: "tok-attr" },
      { re: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/, cls: "tok-str" },
      { re: /\/?>/, cls: "tok-punc" }
    ],
    css: [
      { re: /\/\*.*?\*\//, cls: "tok-com" },
      { re: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/, cls: "tok-str" },
      { re: /@[\w-]+/, cls: "tok-kw" },
      { re: /[a-zA-Z-]+(?=\s*:)/, cls: "tok-prop" },
      { re: /#[0-9a-fA-F]{3,8}\b|\b\d+(?:\.\d+)?(?:px|rem|em|%|s|ms|vh|vw|fr)?\b/, cls: "tok-num" },
      { re: /[\w-]+(?=\()/, cls: "tok-fn" },
      { re: /[{}:;,]/, cls: "tok-punc" }
    ],
    js: [
      { re: /\/\/.*$/, cls: "tok-com" },
      { re: /\/\*.*?\*\//, cls: "tok-com" },
      { re: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/, cls: "tok-str" },
      { re: /\b(?:const|let|var|function|return|if|else|for|while|new|try|catch|finally|throw|typeof|instanceof|class|extends|import|export|from|of|in|this|true|false|null|undefined|async|await|document|window|localStorage)\b/, cls: "tok-kw" },
      { re: /\b\d+(?:\.\d+)?\b/, cls: "tok-num" },
      { re: /[A-Za-z_$][\w$]*(?=\s*\()/, cls: "tok-fn" },
      { re: /\.[A-Za-z_$][\w$]*/, cls: "tok-prop" },
      { re: /[{}()[\];,.]/, cls: "tok-punc" }
    ],
    json: [
      { re: /"(?:[^"\\]|\\.)*"(?=\s*:)/, cls: "tok-attr" },
      { re: /"(?:[^"\\]|\\.)*"/, cls: "tok-str" },
      { re: /-?\b\d+(?:\.\d+)?\b/, cls: "tok-num" },
      { re: /\b(?:true|false|null)\b/, cls: "tok-bool" },
      { re: /[{}\[\],:]/, cls: "tok-punc" }
    ]
  };

  function escapeHtml(text) {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightLine(line, lang) {
    var rules = highlightRules[lang] || [];
    if (!rules.length) return escapeHtml(line);
    var combined = new RegExp(rules.map(function (rule) { return "(" + rule.re.source + ")"; }).join("|"), "g");
    var result = "";
    var lastIndex = 0;
    var match;

    while ((match = combined.exec(line)) !== null) {
      result += escapeHtml(line.slice(lastIndex, match.index));
      var cls = "tok-punc";
      for (var i = 1; i < match.length; i += 1) {
        if (match[i] !== undefined) {
          cls = rules[i - 1].cls;
          break;
        }
      }
      result += '<span class="' + cls + '">' + escapeHtml(match[0]) + "</span>";
      lastIndex = match.index + match[0].length;
      if (match[0].length === 0) combined.lastIndex += 1;
    }

    result += escapeHtml(line.slice(lastIndex));
    return result;
  }

  function fileLanguageKey(language) {
    if (language === "HTML") return "html";
    if (language === "CSS") return "css";
    if (language === "JSON") return "json";
    return "js";
  }

  function renderCode(fileName) {
    var file = codeFiles[fileName];
    if (!file) return;
    var lines = file.code.split("\n");
    var html = "";

    lines.forEach(function (line, index) {
      html += '<div class="code-line"><span class="ln">' + (index + 1) + '</span><span class="lc">' +
        (highlightLine(line, fileLanguageKey(file.language)) || " ") + "</span></div>";
    });

    $("#code-content").html(html);
    $("#editor-breadcrumb").html("meros-uz <span>›</span> " + escapeHtml(file.breadcrumb));
    $("#code-language").text(file.language);
    $("#code-line-count").text(lines.length);
    $("#code-window").attr("data-language", file.language);

    $(".code-tab").each(function () {
      var $tab = $(this);
      var active = $tab.data("file") === fileName;
      $tab.toggleClass("is-active", active).attr("aria-selected", String(active));
    });

    $(".tree-file[data-file]").each(function () {
      $(this).toggleClass("is-active", $(this).data("file") === fileName);
    });

    $(".code-scroll").scrollTop(0);
  }

  $(".code-tabs, .explorer-tree").on("click", "[data-file]", function () {
    renderCode($(this).data("file"));
  });

  var $copyButton = $(
    '<button class="code-copy" type="button" aria-label="Kodni nusxalash">' +
      '<svg class="icon" aria-hidden="true"><use href="#i-copy"></use></svg><span>Nusxalash</span></button>'
  );
  $(".code-titlebar .code-live").before($copyButton);

  $copyButton.on("click", function () {
    var fileName = $(".code-tab.is-active").data("file");
    var file = codeFiles[fileName];
    if (!file) return;
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      showToast("Brauzer nusxalashni qo‘llab-quvvatlamaydi.", "error");
      return;
    }
    navigator.clipboard.writeText(file.code).then(function () {
      showToast(fileName + " nusxalandi.");
    }).catch(function () {
      showToast("Nusxalashda xatolik yuz berdi.", "error");
    });
  });

  renderCode("index.html");

  /* ---------- 11. AJAX sinov maslahatlari ---------- */
  var testHints = {
    "404": "404 holati: data/materiallar.json faylini vaqtincha boshqa nomga o‘zgartiring yoki o‘chirib turing, so‘ng tugmani bosing.",
    "empty": "Bo‘sh javob: JSON fayl mazmunini [] ga o‘zgartiring. Sahifada bo‘sh holat xabari chiqishi kerak.",
    "parser": "Buzilgan JSON: fayldagi bitta vergulni olib tashlang. .fail() parsererror holatini ushlaydi va xabar ko‘rsatadi."
  };

  $(".test-pill").on("click", function () {
    var hint = $(this).data("test-hint");
    $("#ajax-test-hint").text(testHints[hint] || "");
    showToast("Sinov yo‘riqnomasi yangilandi.");
  });

  /* ---------- 12. PDF yuklab olish ---------- */
  $doc.on("click", "[data-book-download]", function () {
    var title = $(this).attr("data-book-download");
    showToast("“" + title + "” 4 betlik PDF ma’lumotnomasi yuklanmoqda.");
  });

  /* ---------- 12.1. Asarlarni API’dan sinxronlash ---------- */
  function firstBookSentence(text) {
    var match = String(text || "").match(/^.*?[.!?](?=\s|$)/);
    return match ? match[0].trim() : String(text || "").trim();
  }

  function syncBooksFromApi() {
    if (!(window.MerosApi && window.MerosApi.enabled)) return;

    window.MerosApi.books().done(function (books) {
      if (!$.isArray(books)) return;

      books.forEach(function (book) {
        if (!book.id) return;
        var $card = $('.book-card[data-book-id="' + String(book.id) + '"]');
        if (!$card.length) return;

        if (book.annotatsiya) $card.find(".book-note").text(book.annotatsiya);

        var $facts = $card.find(".book-facts li span");
        if ($facts.length >= 3) {
          $facts.eq(0).text(book.davr || "");
          $facts.eq(1).text((book.mavzular || []).slice(0, 3).join(" · "));
          $facts.eq(2).text(firstBookSentence(book.nega_oqish));
        }

        if (book.janr) $card.find(".book-genre").text(book.janr);
        if (book.muallif) $card.find(".book-info p").text(book.muallif);

        if (book.pdf_fayl) {
          $card.find(".book-download, .book-object").attr("href", book.pdf_fayl);
        }
      });
    });
  }

  syncBooksFromApi();

  /* ---------- 13. Tashqi havolalar ---------- */
  $('a[href^="http"]').attr({ target: "_blank", rel: "noopener noreferrer" });

})();
