(function () {
  'use strict';
  const engine = window.RTSynchronous;
  const $ = id => document.getElementById(id);
  const frequency = $('frequency'), poles = $('poles'), form = $('calc-form');
  const learning = $('learning');
  let state = null, theme = 'oscuro';
  const fmt = engine.format;
  const storage = { get(key) { try { return localStorage.getItem(key); } catch { return null; } }, set(key, value) { try { localStorage.setItem(key, value); } catch {} } };
  function applyTheme(next) {
    theme = next;
    document.body.classList.toggle('light', theme === 'claro');
    const btn = $('theme-toggle');
    btn.textContent = theme === 'claro' ? '☾' : '☀';
    btn.setAttribute('aria-label', theme === 'claro' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro');
    storage.set('rtpower-tema', theme);
    drawChart();
  }
  // LaTeX source is kept alongside native MathML, avoiding a runtime math library.
  const texNumber = value => fmt(value).replace(/[.,]/g, '{$&}');
  function updateStepMath(r, rendered, approximate) {
    const values = {
      'step-frequency': fmt(r.frequency), 'step-poles': r.poles,
      'step-numerator': fmt(r.numerator), 'step-divisor': r.poles,
      'step-equals': approximate ? '≈' : '=', 'step-result': rendered
    };
    for (const [id, value] of Object.entries(values)) $(id).textContent = value;
    const tex = {
      substitution: String.raw`n_s=\dfrac{120\cdot ${texNumber(r.frequency)}}{${r.poles}}`,
      division: String.raw`n_s=\dfrac{${texNumber(r.numerator)}}{${r.poles}}`,
      answer: String.raw`n_s${approximate ? '\\approx ' : '='}${texNumber(r.rpm)}\,\mathrm{rpm}`
    };
    for (const [id, source] of Object.entries(tex)) $(id).querySelector('annotation').textContent = source;
  }

  // Format the known expressions in the CMS prose without interpreting editor HTML.
  function formatFundamentals() {
    const paragraph = document.querySelector('[data-cms-field="calc.fundamentals"]');
    const expressions = {
      'p/2': ['<mfrac><mi>p</mi><mn>2</mn></mfrac>', String.raw`\frac{p}{2}`],
      'f/(p/2)': ['<mfrac><mi>f</mi><mfrac><mi>p</mi><mn>2</mn></mfrac></mfrac>', String.raw`\frac{f}{\frac{p}{2}}`],
      'nₛ = 120f/p': ['<mrow><msub><mi>n</mi><mi>s</mi></msub><mo>=</mo><mfrac><mrow><mn>120</mn><mi>f</mi></mrow><mi>p</mi></mfrac></mrow>', String.raw`n_s=\frac{120f}{p}`]
    };
    const parts = paragraph.textContent.split(/(f\/\(p\/2\)|nₛ = 120f\/p|p\/2)/g);
    paragraph.replaceChildren(...parts.map(part => {
      if (!Object.hasOwn(expressions, part)) return document.createTextNode(part);
      const [markup, source] = expressions[part];
      const xml = new DOMParser().parseFromString(
        '<math xmlns="http://www.w3.org/1998/Math/MathML"><semantics>' + markup +
        '<annotation encoding="application/x-tex">' + source + '</annotation></semantics></math>',
        'application/xml'
      );
      return document.importNode(xml.documentElement, true);
    }));
  }

  function update() {
    state = engine.calculate(frequency.value, poles.value);
    for (const field of [frequency, poles]) {
      const err = $(field.id + '-error');
      err.textContent = state.errors?.[field.id] || '';
      err.hidden = !err.textContent;
      field.setAttribute('aria-invalid', String(!err.hidden));
    }
    document.querySelectorAll('[data-poles]').forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.poles) === Number(poles.value))));
    const isExample = Number(frequency.value) === engine.defaults.frequency && Number(poles.value) === engine.defaults.poles;
    $('sample-state').textContent = isExample ? 'Valores de ejemplo. Sustitúyelos por los datos de tu equipo.' : 'Datos ingresados · verifica que correspondan a tu caso.';
    $('print').disabled = !state.ok;
    $('steps').hidden = !state.ok;
    $('compact-calculation').hidden = !state.ok;
    $('result-chip').classList.toggle('invalid-result', !state.ok);
    $('result-chip').classList.toggle('is-valid', state.ok);
    if (state.ok) {
      const r = state;
      $('result').textContent = fmt(r.rpm);
      $('result-caption').textContent = 'Revoluciones por minuto del campo magnético.';
      const rendered = fmt(r.rpm);
      // The display may round; the engine keeps the full precision.
      const approximate = Number(rendered.replace(/\./g,'').replace(',','.')) !== r.rpm;
      updateStepMath(r, rendered, approximate);
      $('compact-frequency').textContent = fmt(r.frequency);
      $('compact-poles').textContent = r.poles;
      $('compact-equals').textContent = approximate ? '≈' : '=';
      $('compact-result').textContent = rendered;
      $('compact-calculation').setAttribute('aria-label', '120 por ' + fmt(r.frequency) + ' dividido por ' + r.poles + (approximate ? ' aproximadamente ' : ' igual a ') + rendered + ' rpm');
      $('chart-current').textContent = 'f = ' + fmt(r.frequency) + ' Hz';
    } else {
      $('result').textContent = '—';
      $('result-caption').textContent = 'Corrige los datos para ver un resultado válido.';
      $('chart-current').textContent = 'Datos no válidos';
    }
    if (learning.open) {
      updateTable();
      drawChart();
    }
    document.dispatchEvent(new CustomEvent('rt:calculation', { detail: { valid: state.ok } }));
    return state;
  }
  function updateTable() {
    const body = $('comparison');
    body.replaceChildren();
    if (!state?.ok) return;
    const items = [...new Set([2,4,6,8,10,12,state.poles])].sort((a,b)=>a-b);
    for (const p of items) {
      const row = document.createElement('tr');
      if (p === state.poles) row.className = 'selected-row';
      const th = document.createElement('th'); th.scope = 'row'; th.textContent = p + (p === state.poles ? ' · actual' : '');
      const td = document.createElement('td'); td.textContent = fmt(engine.calculate(state.frequency,p).rpm);
      row.append(th,td); body.append(row);
    }
  }
  function drawChart() {
    const canvas = $('chart');
    if (!canvas || !learning.open || !canvas.clientWidth) return;
    const width = canvas.clientWidth, height = canvas.clientHeight, ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    const c = canvas.getContext('2d');
    c.scale(ratio,ratio);
    const dark = theme !== 'claro', ink = dark ? '#aabbd0' : '#536779', grid = dark ? '#26394e' : '#dae3ec', gold = dark ? '#efbf68' : '#a46b0e';
    c.font = '11px system-ui'; c.fillStyle = ink;
    if (!state?.ok) { c.textAlign = 'center'; c.fillText('Ingresa datos válidos para comparar.', width / 2, height / 2); return; }
    const maxP = Math.max(12,state.poles), top = 23, left = 66, right = width - 16, bottom = height - 43;
    const maxR = engine.calculate(state.frequency,2).rpm;
    const x = p => left + (p-2)/(maxP-2)*(right-left), y = rpm => bottom - (rpm/maxR)*(bottom-top);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    for (let i=0;i<=4;i++) {
      const yy = bottom-(bottom-top)*i/4;
      c.strokeStyle = grid; c.beginPath(); c.moveTo(left,yy); c.lineTo(right,yy); c.stroke();
      c.fillStyle = ink; c.fillText(fmt(maxR*(i/4)),left-7,yy);
    }
    const ticks = maxP <= 12 ? [2,4,6,8,10,12] : [...new Set([2, Math.round(maxP/6)*2, Math.round(maxP/3)*2, maxP])].filter(p=>p>=2&&p<=maxP);
    c.textAlign = 'center'; c.textBaseline = 'top';
    for (const p of ticks) { c.fillStyle = ink; c.fillText(p,x(p),bottom+8); }
    c.fillText('Número de polos', (left+right)/2,height-14);
    c.textAlign = 'left'; c.fillText('rpm', left,3);
    c.strokeStyle = gold; c.lineWidth = 1.6; c.beginPath();
    for (let p=2;p<=maxP;p+=2) {
      const py = y(engine.calculate(state.frequency,p).rpm);
      if (p===2) c.moveTo(x(p),py); else c.lineTo(x(p),py);
    }
    c.stroke(); c.fillStyle = gold;
    for (let p=2;p<=maxP;p+=2) {
      c.beginPath(); c.arc(x(p),y(engine.calculate(state.frequency,p).rpm),p===state.poles ? 6 : 2.8,0,Math.PI*2); c.fill();
    }
    c.strokeStyle = dark ? '#fff' : '#26394e'; c.lineWidth = 2;
    c.beginPath(); c.arc(x(state.poles),y(state.rpm),6,0,Math.PI*2); c.stroke();
    canvas.setAttribute('aria-label','Velocidad síncrona a ' + fmt(state.frequency) + ' Hz. Punto seleccionado: ' + state.poles + ' polos, ' + fmt(state.rpm) + ' rpm. Los valores también están en la tabla.');
  }
  form.addEventListener('input',update);
  form.addEventListener('submit',e=>{e.preventDefault();const current=update();if(!current.ok){$(Object.keys(current.errors)[0]).focus();return;}if(matchMedia('(max-width:760px)').matches)$('result-panel').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
  document.querySelectorAll('[data-poles]').forEach(btn=>btn.addEventListener('click',()=>{poles.value=btn.dataset.poles;update();}));
  $('reset').addEventListener('click',()=>{frequency.value=engine.defaults.frequency;poles.value=engine.defaults.poles;update();});
  learning.addEventListener('toggle', () => {
    if (learning.open) {
      updateTable();
      drawChart();
    }
  });
  $('theme-toggle').addEventListener('click',()=>applyTheme(theme==='claro'?'oscuro':'claro'));
  $('print').addEventListener('click',()=>{if(state?.ok)window.print();});
  if (typeof ResizeObserver!=='undefined') new ResizeObserver(drawChart).observe($('chart').parentElement);
  window.addEventListener('resize',drawChart);
  window.addEventListener('beforeprint',drawChart);
  const preview = new URLSearchParams(location.search).get('preview')==='1';
  if (preview) document.querySelectorAll('[data-calc-back]').forEach(a=>a.href='./?preview=1');
  Promise.resolve(window.rtContenidoReady).then(()=>{
    formatFundamentals();
    if (window.rtContenido?.fields['calc.visible']===false) {$('pilot').hidden=true;$('unavailable').hidden=false;}
  });
  applyTheme(storage.get('rtpower-tema')==='claro'?'claro':'oscuro');
  function collapseLearning() {
    for (const id of ['learning', 'frequency-help', 'poles-help']) $(id).open = false;
    document.querySelector('.symbols').open = false;
    $('technical-details').open = true;
  }
  collapseLearning();
  window.addEventListener('pageshow', event => {
    if (event.persisted) collapseLearning();
  });
  update();
})();
