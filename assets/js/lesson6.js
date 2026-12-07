/* ==========================================================================
   MEROS — 7-amaliy ish
   jQuery hodisalari, animatsiya, delegatsiya va AJAX
   Bloklar tartibi: 01 → 02 → 03 → 04 → 05 → 06 → 07
   ========================================================================== */

// 01 HTML tayyor bo'lganda ishlash
$(function () {
  const $yordamTugmasi = $('#yordam-tugmasi');
  const $yordam = $('#jquery-yordam');
  const $yuklash = $('#material-yuklash');
  const $holat = $('#ajax-holat');
  const $royxat = $('#ajax-royxat');
  const $bolim = $('#ajax-materiallar');
  const $count = $('#ajax-count');
  const $empty = $('#ajax-empty');
  const harakat = window.matchMedia('(prefers-reduced-motion: reduce)');
  const yuklashMatni = $yuklash.html();

  // 02 Bitta funksiyada panel va animatsiyani boshqarish
  function panelniAlmashtir($tugma, $panel) {
    const ochiq = $tugma.attr('aria-expanded') === 'true';
    $tugma.attr('aria-expanded', String(!ochiq));
    let davomiylik = 220;
    if (harakat.matches) {
      davomiylik = 0;
    }
    $panel.stop(true, true).slideToggle(davomiylik);
  }

  $yordamTugmasi.on('click', function () {
    panelniAlmashtir($yordamTugmasi, $yordam);
  });

  // 03 JSON tuzilishini tekshirish
  function malumotMos(malumotlar) {
    if (!Array.isArray(malumotlar)) {
      return false;
    }
    return malumotlar.every(function (element) {
      return element !== null &&
        typeof element.sarlavha === 'string' &&
        typeof element.qisqa === 'string' &&
        typeof element.batafsil === 'string';
    });
  }

  // Holat qatorini rang va matn bilan yangilash (qo'shimcha qulaylik)
  function holatYoz(matn, tur) {
    $holat
      .removeClass('is-loading is-success is-error')
      .addClass('is-' + tur)
      .empty()
      .append($('<span class="status-dot"></span>'))
      .append(document.createTextNode(' ' + matn));
  }

  // Yuklanish paytida skelet kartochkalar
  function skeletlarniChiqar() {
    $royxat.empty();
    for (let i = 0; i < 2; i += 1) {
      const $skelet = $('<div>').addClass('ajax-card ajax-skeleton').attr('aria-hidden', 'true');
      $skelet.append(
        $('<div class="sk-line sk-line--sm"></div>'),
        $('<div class="sk-line sk-line--lg"></div>'),
        $('<div class="sk-line sk-line--md"></div>'),
        $('<div class="sk-line sk-line--md"></div>')
      );
      $royxat.append($skelet);
    }
  }

  // 04 Javobdan yangi elementlar yaratish
  function materiallarniChiqar(malumotlar) {
    $royxat.empty();
    $empty.prop('hidden', true);
    $count.text(malumotlar.length + ' / 6');

    if (malumotlar.length === 0) {
      $empty.prop('hidden', false);
      holatYoz('Material topilmadi.', 'error');
      return;
    }

    $.each(malumotlar, function (indeks, element) {
      const nishon = 'ajax-batafsil-' + indeks;
      const $karta = $('<article>').addClass('ajax-card');

      const $top = $('<div>').addClass('ajax-card__top');
      $('<span>').addClass('ajax-badge').text(element.kategoriya || 'Material').appendTo($top);
      $('<span>').addClass('ajax-meta')
        .text(String(indeks + 1).padStart(2, '0') + ' · ' + (element.davomiylik || '') + ' · ' + (element.daraja || ''))
        .appendTo($top);

      const $sarlavha = $('<h3>').text(element.sarlavha);
      const $qisqa = $('<p>').addClass('ajax-card__text').text(element.qisqa);
      const $tugma = $('<button>')
        .addClass('detail-toggle')
        .attr('type', 'button')
        .attr('aria-expanded', 'false')
        .attr('aria-controls', nishon)
        .append(document.createTextNode('Batafsil '))
        .append($('<span class="chevron" aria-hidden="true"></span>'));
      const $batafsil = $('<p>')
        .addClass('ajax-detail')
        .attr('id', nishon)
        .text(element.batafsil);

      $karta.append($top, $sarlavha, $qisqa, $tugma, $batafsil);
      $royxat.append($karta);
    });

    holatYoz(malumotlar.length + ' ta material yuklandi.', 'success');
  }

  // 05 Keyin yaratilgan tugmalarga hodisa bog'lash (delegatsiya)
  $royxat.on('click', '.detail-toggle', function () {
    const $tugma = $(this);
    panelniAlmashtir($tugma, $tugma.next('.ajax-detail'));
  });

  // 06 AJAX so'rovini yuborish va javob holatlari
  $yuklash.on('click', function () {
    if (window.location.protocol === 'file:') {
      holatYoz('AJAX uchun saytni Live Server orqali oching.', 'error');
      return;
    }

    $yuklash.prop('disabled', true).addClass('is-loading').text('Yuklanmoqda...');
    $bolim.attr('aria-busy', 'true');
    $empty.prop('hidden', true);
    $count.text('0 / 6');
    holatYoz('Materiallar yuklanmoqda...', 'loading');
    skeletlarniChiqar();

    $.ajax({
      url: 'data/materiallar.json',
      method: 'GET',
      dataType: 'json',
      timeout: 5000,
      cache: false
    })
      .done(function (malumotlar) {
        if (!malumotMos(malumotlar)) {
          $royxat.empty();
          $count.text('0 / 6');
          $empty.prop('hidden', true);
          holatYoz('JSON tuzilmasi topshiriqqa mos emas.', 'error');
          return;
        }
        materiallarniChiqar(malumotlar);
      })
      .fail(function (xhr, holat) {
        $royxat.empty();
        $empty.prop('hidden', true);
        $count.text('0 / 6');
        if (holat === 'parsererror') {
          holatYoz('JSON yozilishida xato bor.', 'error');
        } else if (holat === 'timeout') {
          holatYoz('So‘rov vaqti tugadi. Qayta urinib ko‘ring.', 'error');
        } else {
          holatYoz('Yuklash bajarilmadi. HTTP holati: ' + xhr.status, 'error');
        }
      })
      .always(function () {
        $yuklash.prop('disabled', false).removeClass('is-loading').html(yuklashMatni);
        $bolim.attr('aria-busy', 'false');
      });
  });

// 07 Tayyorlik funksiyasining yakuni
});
