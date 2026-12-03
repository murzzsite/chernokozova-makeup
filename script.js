const LEAD_ENDPOINT = 'https://lead-relay.leestygpt.workers.dev/lead/78BHXQRG7M';
(() => {
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const safe = fn => { try { fn(); } catch (e) { console.error(e); } };
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const go = el => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 70, behavior: reduce ? 'auto' : 'smooth' });

  const bar = $('#bar');
  const fb = () => bar.classList.toggle('show', scrollY > 20);
  addEventListener('scroll', fb, { passive: true }); fb();

  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const h = a.getAttribute('href'); if (h.length < 2) return;
    const t = $(h); if (!t) return;
    e.preventDefault(); go(t);
  }));

  // entrance for section parts (rAF check is more reliable than IO on fast jumps)
  safe(() => {
    if (reduce) return;
    const els = $$('main h2, .come__lede, .build__head p, .come__pic, .price__pic, .price__sum, .order__text p, .faq__list, .form, .steps__strip, .dial, .topics');
    els.forEach((el, i) => { el.classList.add('rise'); });
    const check = () => {
      const vh = innerHeight;
      els.forEach(el => { if (!el.classList.contains('up') && el.getBoundingClientRect().top < vh * 0.95) el.classList.add('up'); });
    };
    addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); check();
  });

  // "not a course" mirror scene
  safe(() => {
    const sec = $('#not-course'), items = $$('#pairs li'), got = $('#got');
    items.forEach(li => { const g = document.createElement('li'); g.textContent = $('.to', li).textContent; got.append(g); });
    const gots = $$('li', got);
    if (reduce) { gots.forEach(g => g.remove()); return; }
    sec.classList.add('is-live');
    let last = -1;
    const upd = () => {
      const r = sec.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
      const idx = Math.min(items.length - 1, Math.floor(p * items.length * 1.08));
      if (idx === last) return; last = idx;
      items.forEach((li, i) => { li.classList.toggle('on', i === idx); li.classList.toggle('past', i < idx); });
      gots.forEach((g, i) => g.classList.toggle('in', i <= idx));
    };
    let tick = false;
    const on = () => { if (!tick) { tick = true; requestAnimationFrame(() => { tick = false; upd(); }); } };
    addEventListener('scroll', on, { passive: true }); addEventListener('resize', on); upd();
  });

  // lesson builder
  const PRACTICE = 40, MIN = 180, MAX = 300;
  const C = 2 * Math.PI * 92;
  const boxes = $$('#topics input');
  const fmt = h => (Number.isInteger(h) ? String(h) : String(h).replace('.', ','));
  const word = h => (h >= 5 ? 'часов' : 'часа');
  function plan() {
    const on = boxes.filter(b => b.checked);
    const total = on.reduce((s, b) => s + (+b.dataset.min), PRACTICE);
    return { on, total, names: on.map(b => b.closest('.topic').querySelector('b').textContent) };
  }
  safe(() => {
    const ok = $('#dialOk'), fill = $('#dialFill'), hrs = $('#hrs'), msg = $('#dialMsg'), unit = $('.dial__num span');
    ok.style.strokeDasharray = `${C * (1 - MIN / MAX)} ${C}`;
    ok.style.strokeDashoffset = String(-C * (MIN / MAX));
    const render = () => {
      const { total } = plan();
      fill.style.strokeDasharray = `${C * Math.min(total, MAX) / MAX} ${C}`;
      msg.classList.remove('warn');
      if (total > MAX) {
        hrs.textContent = '5+'; unit.textContent = 'часов';
        msg.textContent = 'Больше 5 часов за одну встречу не выйдет. Оставьте главное.';
        msg.classList.add('warn');
      } else {
        const h = Math.max(3, Math.round(Math.max(total, MIN) / 30) / 2);
        hrs.textContent = fmt(h); unit.textContent = word(h);
        msg.textContent = total < MIN ? 'Уложимся в 3 часа и успеем повторить всё ещё раз своими руками.' : 'Примерно столько и займёт ваш урок.';
      }
    };
    boxes.forEach(b => b.addEventListener('change', render)); render();
    $('#toForm').addEventListener('click', e => {
      e.preventDefault();
      const { names } = plan();
      const c = $('#comment');
      const text = names.length ? 'Хочу разобрать: ' + names.join(', ').toLowerCase() + '.' : '';
      if (!c.value.trim() || c.dataset.auto === '1') { c.value = text; c.dataset.auto = '1'; }
      go($('#form'));
      setTimeout(() => { try { $('#leadForm [name="name"]').focus({ preventScroll: true }); } catch (err) {} }, reduce ? 0 : 700);
    });
    $('#comment').addEventListener('input', e => { e.target.dataset.auto = '0'; });
  });

  // form
  const form = $('#leadForm');
  form && form.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = form.querySelector('button[type="submit"]'), orig = btn.textContent, msg = $('#msg');
    const payload = {}; new FormData(form).forEach((v, k) => { payload[k] = String(v); });
    if (payload._gotcha) return;
    delete payload._gotcha;
    msg.textContent = '';
    if (!payload.name.trim() || !payload.contact.trim()) { msg.textContent = 'Укажите имя и телефон или ник для связи.'; return; }
    if (!form.consent.checked) { msg.textContent = 'Отметьте согласие на обработку персональных данных.'; return; }
    payload.phone = payload.contact;
    payload.service = 'Урок макияжа для себя';
    payload.comment = 'Откуда: ' + payload.from + (payload.days ? '. Удобные дни: ' + payload.days : '') + (payload.comment ? '. ' + payload.comment : '');
    delete payload.consent;
    btn.disabled = true; btn.textContent = 'Отправляем...';
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      msg.textContent = 'Заявка отправлена. Скоро свяжусь с вами, чтобы договориться о дне урока.'; form.reset();
    } catch (err) {
      console.error(err);
      msg.textContent = 'Заявка не отправилась: похоже, пропала связь. Проверьте интернет и нажмите «Записаться на урок» ещё раз.';
    } finally {
      clearTimeout(timer); btn.disabled = false; btn.textContent = orig;
    }
  });
})();
