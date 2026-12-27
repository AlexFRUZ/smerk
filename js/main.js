/* Смерк: інтерактив сайту. Залежить від bootstrap.bundle.min.js */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Головна: повзунок опускає кулю лампи (26 кадрів) */
  const hero = $('.hero');
  if (hero) {
    const N = 26, FOCUS = 0.615;
    const WALL = ['#cbc1b8', '#cabdb4', '#c8bab0', '#c7b6aa', '#c6b1a4', '#c4ac9e', '#c2a695', '#bf9e8b', '#ba9681', '#b18b76', '#a37d69', '#927267', '#8d6c63', '#886760', '#85635c', '#825e57', '#7f5a54', '#7c5751', '#78534e', '#754f4b', '#724b47', '#6f4642', '#6c413d', '#683c38', '#653633', '#61312d'];
    const canvas = $('canvas', hero), ctx = canvas.getContext('2d');
    const range = $('input', hero), out = $('output', hero);
    const frames = [];
    let t = 0;

    const nearest = i => {
      for (let d = 0; d < N; d++) {
        if (frames[i - d]?.ready) return frames[i - d];
        if (frames[i + d]?.ready) return frames[i + d];
      }
    };
    function put(img, alpha) {
      const W = canvas.width, H = canvas.height, s = Math.max(W / img.width, H / img.height);
      const w = img.width * s, h = img.height * s;
      const x = Math.min(0, Math.max(W - w, W / 2 - w * (W < H * 1.3 ? FOCUS : 0.5)));
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, x, (H - h) * 0.75, w, h);
    }
    function draw() {
      const f = t * (N - 1), i = Math.floor(f), a = nearest(i), b = frames[Math.min(N - 1, i + 1)];
      if (a) { put(a, 1); if (b?.ready && f > i) put(b, f - i); }
      const mins = Math.round((17 * 60 + t * 360) / 5) * 5;
      const time = Math.floor(mins / 60) + ':' + String(mins % 60).padStart(2, '0');
      out.textContent = time;
      range.setAttribute('aria-valuetext', time);
      hero.classList.toggle('late', t > 0.3);
      if (WALL.length) hero.style.backgroundColor = WALL[Math.round(f)];
      hero.style.setProperty('--orb', `rgb(255,${Math.round(232 - 110 * t)},${Math.round(205 - 150 * t)})`);
    }
    function set(v) { t = Math.min(1, Math.max(0, v)); range.value = Math.round(t * 1000); draw(); }
    function size() {
      const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      canvas.width = r.width * d; canvas.height = r.height * d; draw();
    }
    let auto = 0;
    const stop = () => cancelAnimationFrame(auto);
    range.addEventListener('input', () => { stop(); t = range.value / 1000; draw(); });
    // мишею кулю можна тягнути, а клік або дотик опускає її на чверть
    let moved = false;
    canvas.addEventListener('click', () => { if (!moved) glide(t > .97 ? 0 : t + .25, 700); });
    canvas.addEventListener('pointerdown', e => {
      moved = false;
      if (e.pointerType !== 'mouse') return;
      stop();
      const y0 = e.clientY, t0 = t;
      const move = m => { if (Math.abs(m.clientY - y0) > 4) moved = true; if (moved) set(t0 + (m.clientY - y0) / 260); };
      addEventListener('pointermove', move);
      addEventListener('pointerup', () => removeEventListener('pointermove', move), { once: true });
    });
    let loaded = 0;
    for (let i = 0; i < N; i++) {
      const im = new Image();
      im.onload = () => { im.ready = true; draw(); if (++loaded === N) sunset(); };
      im.src = `img/hero/${String(i).padStart(2, '0')}.webp`;
      frames[i] = im;
    }
    // один раз після завантаження лампа сама вечоріє до 20:00
    function sunset() {
      if (range.value !== '0') return;
      if (calm) return set(0.5);
      glide(0.5, 3800);
    }
    function glide(to, ms) {
      stop();
      to = Math.min(1, to);
      if (calm) return set(to);
      const from = t, start = performance.now();
      const step = now => {
        const k = Math.max(0, Math.min(1, (now - start) / ms));
        set(from + (to - from) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2));
        if (k < 1) auto = requestAnimationFrame(step);
      };
      auto = requestAnimationFrame(step);
    }
    range.value = 0;
    addEventListener('resize', size);
    size();
  }

  /* 2. Про лампу: опис, ціна й посилання «Замовити» відповідають обраній поливі */
  $$('.swatches [data-glaze]').forEach(b => b.addEventListener('show.bs.tab', () => {
    $$('[data-about]').forEach(d => { d.hidden = d.dataset.about !== b.dataset.glaze; });
    $('#order').href = 'contacts.html?glaze=' + b.dataset.glaze + '#form';
  }));

  /* 3. Галерея: фільтр і перегляд у модальному вікні */
  const wall = $('.wall');
  if (wall) {
    const items = $$('button', wall), modal = new bootstrap.Modal('#viewer');
    const img = $('#viewer img'), cap = $('#viewer-cap'), num = $('#viewer-num');
    let cur = 0;
    const shown = () => items.filter(b => !b.hidden);
    const show = i => {
      const list = shown(); cur = (i + list.length) % list.length;
      const th = $('img', list[cur]);
      img.src = list[cur].dataset.full; img.alt = th.alt;
      cap.textContent = list[cur].dataset.cap; num.textContent = `${cur + 1} з ${list.length}`;
    };
    items.forEach(b => b.addEventListener('click', () => { show(shown().indexOf(b)); modal.show(b); }));
    $('#prev').onclick = () => show(cur - 1);
    $('#next').onclick = () => show(cur + 1);
    $('#viewer').addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
    let x0 = null;
    const stage = $('#viewer .stage');
    stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
    $$('.filters button').forEach(f => f.addEventListener('click', () => {
      $$('.filters button').forEach(o => o.setAttribute('aria-pressed', o === f));
      items.forEach(b => { b.hidden = f.dataset.f !== 'all' && b.dataset.kind !== f.dataset.f; });
      $('#count').textContent = `Показано зображень: ${shown().length}`;
    }));
  }

  /* 4. Медіа: розділи фільму */
  const film = $('#film');
  if (film) {
    const ch = $$('.chapters button');
    ch.forEach(b => b.addEventListener('click', () => { film.currentTime = +b.dataset.t; film.play(); }));
    film.addEventListener('timeupdate', () => {
      const on = ch.filter(b => film.currentTime >= +b.dataset.t - .05).pop();
      ch.forEach(b => b.classList.toggle('on', b === on));
    });
  }

  /* 5. Контакти: форма.
     Щоб листи справді надходили, впишіть адресу обробника (наприклад, Formspree).
     Поки рядок порожній, форма працює в навчальному режимі й нічого не надсилає. */
  const FORM_ENDPOINT = '';
  const form = $('#form');
  if (form) {
    const g = new URLSearchParams(location.search).get('glaze');
    if (g && $(`#glaze option[value="${CSS.escape(g)}"]`)) { $('#glaze').value = g; $('#topic').value = 'order'; }
    const glazeRow = $('#glaze-row');
    const sync = () => { glazeRow.hidden = $('#topic').value !== 'order'; };
    $('#topic').addEventListener('change', sync); sync();
    form.addEventListener('submit', async e => {
      e.preventDefault();
      form.classList.add('was-validated');
      if (!form.checkValidity()) { $(':invalid:not(fieldset)', form).focus(); return; }
      const title = $('#sent-title'), text = $('#sent-text'), btn = $('[type=submit]', form);
      const name = $('#name').value.trim();
      let ok = true;
      if (FORM_ENDPOINT) {
        btn.disabled = true;
        try {
          const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
          ok = r.ok;
        } catch { ok = false; }
        btn.disabled = false;
        title.textContent = ok ? 'Повідомлення надіслано' : 'Повідомлення не надіслано';
        text.textContent = ok ? `${name}, відповімо на ${$('#email').value} протягом двох робочих днів.`
          : 'Перевірте з’єднання та спробуйте ще раз. Текст повідомлення залишився у формі.';
      } else {
        title.textContent = 'Форму заповнено правильно';
        text.textContent = `${name}, це навчальний сайт, тому повідомлення нікуди не надсилається. На справжньому сайті відповідь надійшла б на ${$('#email').value}.`;
      }
      new bootstrap.Modal('#sent').show();
      if (ok) { form.reset(); form.classList.remove('was-validated'); sync(); }
    });
  }
})();
