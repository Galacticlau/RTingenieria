/* RT Ingeniería: aplica contenido validado a plantillas HTML. Nunca inserta HTML del admin. */
(function () {
  'use strict';
  const base = new URL('.', document.baseURI);
  const endpoint = new URL('api/contenido', base);
  const fallback = new URL('content/defaults.json', base);
  const preview = new URLSearchParams(location.search).get('preview') === '1';
  if (preview) document.querySelectorAll('[data-calc-link]').forEach(a => a.href = 'calculadora.html?preview=1');

  function safeUrl(value, image = false) {
    const v = String(value ?? '').trim();
    if (!v) return '';
    if (v.startsWith('//') || /[\x00-\x1F\\]/.test(v)) return '';
    if (image) return /^https?:\/\//i.test(v) || /^\/ingenieria\/media\/[a-f0-9-]+\.(jpg|png|webp)$/i.test(v) || /^assets\/(?:suministros\/(?:volumen|herramientas|componentes|equipos|repuestos)|paneles\/(?:nosotros|industrial)|servicios\/(?:pmgd|sitr|pmu|slrp|sincronizacion|scada))\.webp$/.test(v) ? v : '';
    return /^(https?:\/\/|mailto:|tel:|#[-\w]+$|\/(?!\/))/i.test(v) ? v : '';
  }

  function applyProperty(el, attr, value) {
    if (attr === 'list') {
      const prefix = el.classList.contains('detalles-tarjeta-industrial') ? '• ' : '';
      el.replaceChildren(...(Array.isArray(value) ? value : []).map(v => {
        const li = document.createElement('li'); li.textContent = prefix + v; return li;
      }));
    } else if (attr === 'href' || attr === 'src') {
      const url = safeUrl(value, attr === 'src');
      if (url) el.setAttribute(attr, url); else el.removeAttribute(attr);
    } else if (attr === 'data-lucide') {
      if (/^[a-z0-9-]{1,60}$/.test(value)) el.setAttribute(attr, value);
    } else if (attr === '') {
      const text = String(value ?? '');
      if (el.hasAttribute('data-rt-accent-period') && text.endsWith('.')) {
        const dot=document.createElement('span');dot.className='rt-title-dot';dot.textContent='.';
        el.replaceChildren(document.createTextNode(text.slice(0,-1)),dot);
      } else el.textContent = text;
    } else if (['alt', 'placeholder', 'content', 'value'].includes(attr)) {
      el.setAttribute(attr, String(value ?? ''));
    }
  }

  function applyBindings(root, prefix, values) {
    const attributes = ['', 'href', 'src', 'list', 'data-lucide', 'alt', 'placeholder', 'content', 'value'];
    const selector = attributes.map(attr => '[' + prefix + (attr ? '-' + attr : '') + ']').join(',');
    const els = [root, ...root.querySelectorAll(selector)];
    for (const el of els) {
      for (const name of el.getAttributeNames?.() || []) {
        if (name !== prefix && !name.startsWith(prefix + '-')) continue;
        const key = el.getAttribute(name);
        if (!Object.hasOwn(values, key)) continue;
        applyProperty(el, name === prefix ? '' : name.slice(prefix.length + 1), values[key]);
      }
    }
  }

  function applyContent(content) {
    if (!content || content.version !== 1 || !content.fields || !content.collections) return;
    window.rtContenido = content;
    applyBindings(document.documentElement, 'data-cms-field', content.fields);
    document.querySelectorAll('[data-cms-visibility]').forEach(el => {
      el.classList.toggle('rt-cms-hidden', content.fields[el.dataset.cmsVisibility] === false || (el.hasAttribute('data-calc-link') && content.fields['calc.visible'] === false));
    });
    for (const parent of document.querySelectorAll('[data-cms-collection]')) {
      const key = parent.dataset.cmsCollection;
      const items = content.collections[key];
      if (!Array.isArray(items)) continue;
      const templates = new Map([...parent.children].filter(c => c.dataset.cmsItem).map(c => [c.dataset.cmsItem, c]));
      const newItems = [];
      for (const row of items.filter(r => r.visible !== false)) {
        const tpl = templates.get(row.template) || templates.values().next().value;
        if (!tpl) continue;
        const clone = tpl.cloneNode(true);
        clone.dataset.cmsItem = row.id;
        applyBindings(clone, 'data-cms-prop', row);
        clone.querySelectorAll('[data-cms-number]').forEach(e => e.textContent = String(newItems.length + 1).padStart(2, '0'));
        clone.querySelectorAll('[data-cms-letter]').forEach(e => e.textContent = newItems.length < 26 ? String.fromCharCode(65 + newItems.length) : String(newItems.length + 1));
        clone.querySelector('.rt-flip-open')?.setAttribute('aria-label', 'Ver información de ' + row.title);
        newItems.push(clone);
      }
      parent.replaceChildren(...newItems);
      if (key === 'areas' && !newItems.length) parent.disabled = true;
    }
    document.querySelectorAll('a[href^="#"]').forEach(a => {
      const target = document.getElementById(a.getAttribute('href').slice(1));
      // La visibilidad debe ser siempre true o false. Cuando el enlace no tenía
      // data-cms-visibility, la expresión anterior devolvía undefined y toggle()
      // invertía el estado (ocultaba incluso logo, navegación y llamadas a cotizar).
      const hiddenByTarget = Boolean(target?.closest('.rt-cms-hidden'));
      const hiddenByField = Boolean(a.dataset.cmsVisibility && content.fields[a.dataset.cmsVisibility] === false);
      a.classList.toggle('rt-cms-hidden', hiddenByTarget || hiddenByField);
    });
  }

  async function load() {
    try {
      if (preview) endpoint.searchParams.set('preview', '1');
      const response = await fetch(endpoint, {cache:'no-store', credentials:'same-origin'});
      if (!response.ok) throw Error('API no disponible');
      const data = await response.json();
      applyContent(data.content || data);
      if (preview) {
        const badge = document.createElement('div');
        badge.className = 'rt-preview-indicator';
        badge.setAttribute('role', 'status');
        badge.textContent = 'Vista previa del borrador · no publicada';
        document.body.append(badge);
      }
    } catch (err) {
      if (preview) {
        const badge=document.createElement('div');
        badge.className='rt-preview-indicator';
        badge.textContent='No se pudo cargar el borrador. Se muestra el contenido publicado de referencia.';
        document.body.append(badge);
      }
      try {
        if (preview) {
          const published = new URL('api/contenido', base);
          const r = await fetch(published, {cache:'no-store'});
          if(r.ok){const data=await r.json();applyContent(data.content||data);return;}
        }
        const r=await fetch(fallback);
        if (r.ok) applyContent(await r.json());
      } catch {}
      // Incluso si el servidor no está disponible, se conserva el HTML original.
    }
  }
  window.rtContenidoReady = load();
})();
