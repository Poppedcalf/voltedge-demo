/* VoltEdge Energy — fictional energy concept by Local Edge. The page talks to nothing; the calculator runs in the browser. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  $$('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

  /* ---------- Menu & reveal ---------- */
  const menuBtn = $('.menu-btn'), nav = $('#site-nav');
  if (menuBtn && nav) {
    const setOpen = open => { nav.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', String(open)); };
    menuBtn.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); menuBtn.focus(); } });
    window.addEventListener('resize', () => { if (innerWidth >= 900) setOpen(false); });
  }
  const reveals = $$('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' });
    reveals.forEach(el => io.observe(el));
  } else reveals.forEach(el => el.classList.add('in'));

  /* ---------- Backup calculator ---------- */
  const C = window.VECalc;
  const list = $('#appl-list');
  if (!C || !list) return;
  const A = C.ASSUMPTIONS;
  let rows = [];
  let customId = 0;
  let estimate = '';

  function applyPreset(key) {
    const p = C.PRESETS[key];
    rows = C.CATALOGUE.map(c => ({ key: c.id, name: c.name, unit: c.unit || '', note: c.note || '', watts: c.watts, hours: c.hours, surge: Boolean(c.surge), qty: p && p.items[c.id] ? p.items[c.id] : 1, on: Boolean(p && p.items[c.id]), custom: false }));
    if (p) $('#outage').value = p.outage;
    $$('.preset').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === key)));
    renderRows();
    update();
  }
  function rowHTML(r) {
    const n = esc(r.name);
    return `<div class="appl${r.on ? '' : ' off'}" data-key="${r.key}">
      <input class="a-on" type="checkbox"${r.on ? ' checked' : ''} aria-label="Keep ${n} on during an outage">
      <div class="a-name">${n}${r.unit ? ` <small>${esc(r.unit)}</small>` : ''}${r.note ? `<small>${esc(r.note)}</small>` : ''}</div>
      <div class="a-nums">
        <label><span>Qty</span><input type="number" inputmode="numeric" data-f="qty" min="0" max="99" value="${r.qty}" aria-label="${n}: how many"></label>
        <label><span>Watts</span><input type="number" inputmode="numeric" data-f="watts" min="0" max="20000" value="${r.watts}" aria-label="${n}: running watts"></label>
        <label><span>Hours</span><input type="number" inputmode="decimal" data-f="hours" min="0" max="24" step="0.5" value="${r.hours}" aria-label="${n}: hours on during the outage"></label>
      </div>
      ${r.custom ? `<button class="a-del" type="button" aria-label="Remove ${n}">×</button>` : '<span class="a-del-sp" aria-hidden="true"></span>'}
    </div>`;
  }
  function renderRows() { list.innerHTML = rows.map(rowHTML).join(''); }

  function readState() {
    return {
      outageHours: Number($('#outage').value),
      chemistry: $('input[name="chem"]:checked').value,
      items: rows.map(r => ({ name: r.name, watts: r.watts, hours: r.hours, qty: r.qty, on: r.on, surge: r.surge })),
      solar: { on: $('#solar-on').checked, psh: Number($('#psh').value) }
    };
  }
  const fmtW = w => `${Math.round(w).toLocaleString('en-GB')} W`;
  let liveTimer = null;
  function update() {
    const r = C.compute(readState());
    $('#m-peak').textContent = fmtW(r.peakW);
    $('#m-energy').textContent = `${r.energyKWh.toFixed(2)} kWh`;
    $('#m-inverter').textContent = r.inverterKW ? `${r.inverterKW} kW` : (r.peakW > 0 ? 'Multiple' : '–');
    $('#m-inverter-s').textContent = r.peakW > 0 ? `${r.needKW.toFixed(2)} kW needed with ${Math.round((A.headroom - 1) * 100)}% headroom` : 'Tick at least one appliance';
    $('#m-battery').textContent = r.batteryKWh > 0 ? `${r.batteryKWh.toFixed(1)} kWh` : '–';
    $('#m-battery-s').textContent = r.batteryKWh > 0 ? `About ${r.batteryAh} Ah at ${A.systemVoltage} V · ${r.usableKWh.toFixed(1)} kWh usable` : '';
    const solarWrap = $('#m-solar-wrap');
    solarWrap.hidden = !r.solar;
    if (r.solar) { $('#m-solar').textContent = `${r.solar.kwp.toFixed(2)} kWp`; $('#m-solar-s').textContent = `${r.solar.panels} × ${A.panelW} W panels at ${r.solar.psh} sun hours`; }
    const share = Math.min(1, r.loadShare || 0);
    $('#lb-fill').style.width = `${share * 100}%`;
    $('#lb-cap').textContent = r.inverterKW ? `Inverter loading at peak: ${Math.round(r.loadShare * 100)}% of ${r.inverterKW} kW (the line marks 80%)` : 'Inverter loading appears once appliances are ticked';
    $('#o-inv-t').textContent = r.inverterKW ? `${r.inverterKW} kW` : '–';
    $('#o-load-t').textContent = fmtW(r.peakW);
    $('#o-bat-t').textContent = r.batteryKWh > 0 ? `${r.batteryKWh.toFixed(1)} kWh` : 'BATTERY';
    $('#o-pv-t').textContent = r.solar ? `PV ${r.solar.kwp.toFixed(2)} kWp` : 'PV (optional)';
    $('#o-pv').classList.toggle('dim', !r.solar);
    $('#warnings').innerHTML = r.warnings.map(w => `<li>${esc(w)}</li>`).join('');
    estimate = C.summary(r);
    $('#attach-preview').textContent = $('#q-attach').checked && r.count ? estimate : '';
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => { $('#calc-live').textContent = estimate; }, 600);
  }

  // Assumptions are shown exactly as the calculator uses them.
  $('#assumptions').innerHTML = [
    `<b>Inverter:</b> continuous rating at least ${Math.round(A.headroom * 100)}% of the peak running load, rounded up to a common size (${A.inverterSizesKW[0]} to ${A.inverterSizesKW[A.inverterSizesKW.length - 1]} kW).`,
    `<b>Energy:</b> watts × quantity × the hours each appliance runs during the outage. Hours longer than the outage are capped.`,
    `<b>Battery:</b> usable depth of discharge ${A.dod.lithium * 100}% for lithium and ${A.dod.leadacid * 100}% for lead-acid, with ${A.efficiency * 100}% round-trip efficiency. Amp-hours are shown for a ${A.systemVoltage} V bank.`,
    `<b>Solar (optional):</b> enough panels to recharge one outage's energy each day: energy ÷ (peak sun hours × ${Math.round((1 - A.losses) * 100)}%), allowing ${Math.round(A.losses * 100)}% for heat, wiring and dust, using ${A.panelW} W panels.`,
    `<b>Wattages</b> are typical figures. The label on your own appliance gives a better number.`,
    `<b>Appliances of ${A.highPowerW.toLocaleString('en-GB')} W or more</b> are flagged, because they're usually kept off backup systems.`
  ].map(t => `<li>${t}</li>`).join('');

  list.addEventListener('input', e => {
    const row = e.target.closest('.appl'); if (!row) return;
    const r = rows.find(x => x.key === row.dataset.key);
    if (e.target.classList.contains('a-on')) { r.on = e.target.checked; row.classList.toggle('off', !r.on); }
    else if (e.target.dataset.f) {
      const v = Number(e.target.value);
      if (!Number.isFinite(v) || v < 0) return;
      const max = { qty: 99, watts: 20000, hours: 24 }[e.target.dataset.f];
      r[e.target.dataset.f] = Math.min(max, v);
    }
    $$('.preset').forEach(b => b.setAttribute('aria-pressed', 'false'));
    update();
  });
  list.addEventListener('change', e => {
    if (e.target.dataset.f) { const r = rows.find(x => x.key === e.target.closest('.appl').dataset.key); e.target.value = r[e.target.dataset.f]; }
  });
  list.addEventListener('click', e => {
    const del = e.target.closest('.a-del'); if (!del) return;
    const key = del.closest('.appl').dataset.key;
    rows = rows.filter(r => r.key !== key);
    renderRows(); update();
    $('#c-name').focus();
  });
  $$('.preset').forEach(b => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
  ['#outage', '#psh'].forEach(s => $(s).addEventListener('input', update));
  $$('input[name="chem"]').forEach(i => i.addEventListener('change', update));
  $('#solar-on').addEventListener('change', e => { $('#solar-psh-wrap').hidden = !e.target.checked; update(); });
  $('#c-add').addEventListener('click', () => {
    const name = $('#c-name').value.trim(), watts = Number($('#c-watts').value), hours = Number($('#c-hours').value);
    const err = $('#c-err');
    const problem = !name ? 'Give the appliance a name.' : !(watts > 0 && watts <= 20000) ? 'Enter its running watts (1 to 20,000).' : !(hours >= 0 && hours <= 24 && $('#c-hours').value !== '') ? 'Enter the hours it runs during an outage (0 to 24).' : '';
    err.hidden = !problem; err.textContent = problem;
    if (problem) return;
    rows.push({ key: `custom-${++customId}`, name, unit: '', note: '', watts, hours, surge: false, qty: 1, on: true, custom: true });
    renderRows(); update();
    ['#c-name', '#c-watts', '#c-hours'].forEach(s => { $(s).value = ''; });
    $('#calc-live').textContent = `${name} added.`;
  });
  $('#calc-form').addEventListener('submit', e => e.preventDefault());
  $('#send-estimate').addEventListener('click', () => {
    $('#q-attach').checked = true; update();
    $('#quote').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    setTimeout(() => $('#q-name').focus({ preventScroll: true }), 450);
  });
  $$('[data-requirement]').forEach(a => a.addEventListener('click', () => {
    const radio = $(`input[name="for"][value="${a.dataset.requirement}"]`); if (radio) radio.checked = true;
  }));
  $('#q-attach').addEventListener('change', update);
  applyPreset('home');

  /* ---------- Quote request (demonstration: never sends) ---------- */
  const form = $('#quote-form'), panel = $('#demo-panel'), summary = $('#err-summary');
  const F = n => form.elements.namedItem(n);
  const setError = (input, msg) => { input.setAttribute('aria-invalid', msg ? 'true' : 'false'); const err = document.getElementById(input.id + '-err'); if (err) { err.textContent = msg || ''; err.hidden = !msg; } };
  form.addEventListener('input', e => { if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target, ''); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const errors = [];
    const check = (input, msg) => { setError(input, msg); if (msg) errors.push([input, msg]); };
    check(F('name'), F('name').value.trim().length >= 2 ? '' : 'Tell us your name.');
    const c = F('contact').value.trim();
    check(F('contact'), /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c) || c.replace(/\D/g, '').length >= 7 ? '' : 'Enter an email address, or a phone number with its country code.');
    if (errors.length) {
      summary.hidden = false;
      summary.innerHTML = `<p>Please check ${errors.length === 1 ? 'one thing' : errors.length + ' things'}:</p>`;
      const ul = document.createElement('ul');
      errors.forEach(([input, msg]) => { const li = document.createElement('li'); const a = document.createElement('a'); a.href = '#' + input.id; a.textContent = msg; a.addEventListener('click', ev => { ev.preventDefault(); input.focus(); }); li.append(a); ul.append(li); });
      summary.append(ul); summary.focus();
      return;
    }
    summary.hidden = true;
    const lines = ['Hello VoltEdge,', '', "I'd like a quotation.", `Enquiry for: ${form.querySelector('input[name="for"]:checked').value}`, `Main requirement: ${F('need').value}`];
    if ($('#q-attach').checked && estimate && estimate !== 'No appliances selected yet.') lines.push('', `Calculator estimate: ${estimate}`, '(An estimate only; please confirm with a site assessment.)');
    if (F('message').value.trim()) lines.push('', F('message').value.trim());
    lines.push('', `Name: ${F('name').value.trim()}`, `Reply to: ${c}`);
    $('#demo-msg').textContent = lines.join('\n');
    form.hidden = true; panel.hidden = false; panel.focus();
  });
  $('#demo-edit').addEventListener('click', () => { form.hidden = false; panel.hidden = true; F('name').focus(); });
})();
