/* ==========================================================================
   Шиномонтаж на Сумской — скрипты
   ========================================================================== */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ----------------------------- Мобильное меню ------------------------- */
  function menu() {
    var btn = $('.burger');
    var nav = $('#mnav');
    if (!btn || !nav) return;

    function set(open) {
      btn.setAttribute('aria-expanded', String(open));
      nav.setAttribute('data-open', String(open));
    }

    btn.addEventListener('click', function () {
      set(btn.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) set(false);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        set(false);
        btn.focus();
      }
    });

    // закрыть при переходе на десктоп
    var mq = window.matchMedia('(min-width: 900px)');
    var onChange = function (e) { if (e.matches) set(false); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
  }

  /* ----------------------------- Табы прайса ---------------------------- */
  function priceTabs() {
    var tabs = $$('.ptab');
    if (!tabs.length) return;

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var id = tab.getAttribute('data-tab');
        tabs.forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });
        $$('.pgroup').forEach(function (g) {
          g.setAttribute('data-active', String(g.id === id));
        });
      });
    });
  }

  /* ----------------------------- Сегодня в часах ------------------------ */
  function today() {
    $$('.hours').forEach(function (table) {
      var jsDay = new Date().getDay();          // 0 = воскресенье
      var idx = (jsDay + 6) % 7;                 // 0 = понедельник
      var rows = table.querySelectorAll('tbody tr');
      if (rows[idx]) rows[idx].setAttribute('data-today', 'true');
    });

    // статус «открыто / закрыто» по времени 10:00–22:00
    $$('[data-status]').forEach(function (el) {
      var now = new Date();
      var mins = now.getHours() * 60 + now.getMinutes();
      var open = mins >= 600 && mins < 1320;
      el.textContent = '';
      var i = document.createElement('i');
      el.appendChild(i);
      el.appendChild(document.createTextNode(
        open ? 'Сейчас открыто · до 22:00' : 'Сейчас закрыто · откроемся в 10:00'
      ));
      if (!open) {
        el.style.color = '#8a5a12';
        el.style.background = 'rgba(180,120,20,.09)';
        el.style.borderColor = 'rgba(180,120,20,.24)';
        i.style.background = '#b47c14';
      }
    });
  }

  /* ----------------------------- Маска телефона ------------------------- */
  function maskTel(input) {
    input.addEventListener('input', function () {
      var d = input.value.replace(/\D/g, '');
      if (d.charAt(0) === '8') d = '7' + d.slice(1);
      if (d.charAt(0) !== '7') d = '7' + d;
      d = d.slice(0, 11);

      var out = '+7';
      if (d.length > 1) out += ' (' + d.slice(1, 4);
      if (d.length >= 4) out += ') ' + d.slice(4, 7);
      if (d.length >= 7) out += '-' + d.slice(7, 9);
      if (d.length >= 9) out += '-' + d.slice(9, 11);
      input.value = out;
    });
  }

  /* ----------------------------- Калькулятор ---------------------------- */
  /* Реальная арифметика по прайсу: тип работ × диаметр × число колёс.      */
  var CALC = {
    // базовая цена за одно колесо по диаметру (снятие, разбортовка, балансировка)
    base: {
      '13-15': 400,
      '16-17': 500,
      '18-19': 650,
      '20+':   850
    },
    // надбавка за тип диска
    rim: {
      steel: 0,
      alloy: 120
    },
    // коэффициент за сезонную загрузку
    season: {
      normal: 1,
      peak:   1.25
    },
    // сопутствующие работы: цена за одно колесо или фиксированная
    extra: {
      valve:   { price: 100, per: 'wheel' },
      wash:    { price: 100, per: 'wheel' },
      nitrogen:{ price: 150, per: 'wheel' },
      repair:  { price: 400, per: 'fixed' }
    }
  };

  function money(n) {
    return n.toLocaleString('ru-RU').replace(/,/g, ' ') + ' \u20BD';
  }

  function calculator() {
    var root = $('#calc');
    if (!root) return;

    var diam  = $('#calc-diam');
    var rim   = $('#calc-rim');
    var count = $('#calc-count');
    var peak  = $('#calc-peak');
    var out   = $('#calc-out');
    var outDetail = $('#calc-detail');
    if (!diam || !rim || !count || !out) return;

    function recalc() {
      var n = parseInt(count.value, 10) || 4;
      var perWheel = CALC.base[diam.value] + CALC.rim[rim.value];
      var mult = peak && peak.checked ? CALC.season.peak : 1;

      var lines = [];
      var work = perWheel * n;
      lines.push({
        label: 'Шиномонтаж и балансировка · ' + getLabel(diam) + ' · ' + n + ' шт.',
        sum: work
      });

      var extras = 0;
      $$('.calc-extra:checked', root).forEach(function (cb) {
        var cfg = CALC.extra[cb.value];
        if (!cfg) return;
        var units = cfg.per === 'wheel' ? n : 1;
        var amount = cfg.price * units;
        extras += amount;
        lines.push({
          label: getLabel(cb, 'data-name') + (units > 1 ? ' · ' + n + ' шт.' : ''),
          sum: amount
        });
      });

      var subtotal = work + extras;
      var total = Math.round(subtotal * mult);

      if (mult > 1) {
        lines.push({ label: 'Сезонная надбавка (пик)', sum: Math.round(subtotal * (mult - 1)) });
      }

      out.textContent = 'от ' + money(total);

      if (outDetail) {
        outDetail.innerHTML = lines.map(function (l) {
          return '<div class="calc__line"><span>' + l.label + '</span><b>' + money(l.sum) + '</b></div>';
        }).join('');
      }
    }

    function getLabel(el, attr) {
      if (attr) return el.getAttribute(attr) || '';
      var opt = el.options ? el.options[el.selectedIndex] : null;
      return opt ? opt.getAttribute('data-name') || opt.textContent.trim() : '';
    }

    [diam, rim, count, peak].forEach(function (el) {
      if (el) el.addEventListener('change', recalc);
    });
    $$('.calc-extra', root).forEach(function (cb) {
      cb.addEventListener('change', recalc);
    });

    recalc();
  }

  /* ----------------------------- Формы ---------------------------------- */
  function forms() {
    $$('form[data-demo]').forEach(function (form) {
      var tel = form.querySelector('input[type="tel"]');
      if (tel) maskTel(tel);

      function clearError(el) {
        var f = el.closest('.fld');
        if (f) f.removeAttribute('data-err');
      }

      $$('input, select, textarea', form).forEach(function (el) {
        el.addEventListener('input', function () { clearError(el); });
        el.addEventListener('change', function () { clearError(el); });
      });

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var firstBad = null;

        $$('[required]', form).forEach(function (el) {
          var ok;
          if (el.type === 'checkbox') {
            ok = el.checked;
          } else if (el.type === 'tel') {
            ok = el.value.replace(/\D/g, '').length === 11;
          } else {
            ok = el.value.trim().length > 0;
          }
          var f = el.closest('.fld');
          if (f) {
            if (ok) f.removeAttribute('data-err');
            else f.setAttribute('data-err', 'true');
          }
          if (!ok && !firstBad) firstBad = el;
        });

        if (firstBad) { firstBad.focus(); return; }

        var done = form.parentElement.querySelector('.done');
        form.style.display = 'none';
        if (done) {
          done.setAttribute('data-on', 'true');
          done.setAttribute('tabindex', '-1');
          done.focus();
        }
      });
    });
  }

  /* ----------------------------- Год в подвале -------------------------- */
  function year() {
    $$('[data-year]').forEach(function (el) {
      el.textContent = String(new Date().getFullYear());
    });
  }

  /* ----------------------------- Запуск --------------------------------- */
  function boot() {
    menu();
    priceTabs();
    today();
    calculator();
    forms();
    year();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
