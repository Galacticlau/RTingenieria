/* ========================================================================== */
/* Selector de tema oscuro / claro                                            */
/* ========================================================================== */

(function prepararTemasRTPOWER() {
  try {
    if (localStorage.getItem('rtpower-tema') === 'claro') {
      document.body.classList.add('tema-claro');
    }
  } catch (error) {
    /* Si el navegador bloquea localStorage, se mantiene el tema oscuro. */
  }
})();



function iniciarSelectorTemaRTPOWER() {
  const barra = document.getElementById('barra-navegacion-principal');
  const menuMovil = document.getElementById('menu-movil');

  function crearBotonTema(sufijo) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.id = `boton-cambiar-tema-${sufijo}`;
    boton.className = 'boton-cambiar-tema';
    boton.setAttribute('aria-live', 'polite');
    return boton;
  }

  const botonesTema = [];

  if (barra) {
    const enlaceCotizador = barra.querySelector('a[href="#cotizador"]');
    const contenedorAcciones = enlaceCotizador?.parentElement;

    if (contenedorAcciones && enlaceCotizador) {
      const botonEscritorio = crearBotonTema('escritorio');
      contenedorAcciones.insertBefore(botonEscritorio, enlaceCotizador);
      botonesTema.push(botonEscritorio);
    }
  }

  if (menuMovil) {
    const botonCerrar = document.getElementById('cerrar-menu-movil');
    const cabeceraMovil = botonCerrar?.parentElement;

    if (cabeceraMovil && botonCerrar) {
      const botonMovil = crearBotonTema('movil');
      botonMovil.classList.add('ml-auto', 'mr-2');
      cabeceraMovil.insertBefore(botonMovil, botonCerrar);
      botonesTema.push(botonMovil);
    }
  }

  if (!botonesTema.length) return;

  const iconoSol = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="4"></circle>
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>
    </svg>`;

  const iconoLuna = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"></path>
    </svg>`;

  function actualizarBotones() {
    const temaClaro = document.body.classList.contains('tema-claro');

    botonesTema.forEach(boton => {
      boton.innerHTML = temaClaro ? iconoLuna : iconoSol;
      boton.title = temaClaro ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro';
      boton.setAttribute(
        'aria-label',
        temaClaro ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro'
      );
    });
  }

  function alternarTema() {
    const temaClaro = document.body.classList.toggle('tema-claro');

    try {
      localStorage.setItem('rtpower-tema', temaClaro ? 'claro' : 'oscuro');
    } catch (error) {
      /* El cambio sigue funcionando aunque no se pueda guardar la preferencia. */
    }

    actualizarBotones();
  }

  botonesTema.forEach(boton => {
    boton.addEventListener('click', alternarTema);
  });

  actualizarBotones();
}


function iniciarMenuMovil() {
  const botonAbrirMenu = document.getElementById('boton-menu-movil');
  const menuMovil = document.getElementById('menu-movil');
  const botonCerrarMenu = document.getElementById('cerrar-menu-movil');
  const enlacesMenuMovil = document.querySelectorAll('.enlace-menu-movil');

  if (!botonAbrirMenu || !menuMovil) return;

  function abrirMenu() {
    menuMovil.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  function cerrarMenu() {
    menuMovil.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }

  botonAbrirMenu.addEventListener('click', abrirMenu);

  if (botonCerrarMenu) {
    botonCerrarMenu.addEventListener('click', cerrarMenu);
  }

  enlacesMenuMovil.forEach(enlace => {
    enlace.addEventListener('click', cerrarMenu);
  });
}

/* ==========================================================================
   2. Cambio visual de la barra de navegación al desplazarse
   ========================================================================== */

function iniciarBarraAlDesplazar() {
  const barraNavegacion = document.getElementById(
    'barra-navegacion-principal'
  );

  if (!barraNavegacion) return;
  const medirBarra = () => document.documentElement.style.setProperty(
    '--rt-nav-height', Math.ceil(barraNavegacion.getBoundingClientRect().height) + 'px'
  );
  medirBarra();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(medirBarra).observe(barraNavegacion);
  window.addEventListener('resize', medirBarra, {passive:true});

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      barraNavegacion.classList.add(
        'bg-slate-950/95',
        'shadow-2xl',
        'backdrop-blur-md'
      );

      barraNavegacion.classList.remove(
        'bg-transparent'
      );
    } else {
      barraNavegacion.classList.remove(
        'bg-slate-950/95',
        'shadow-2xl',
        'backdrop-blur-md'
      );

      barraNavegacion.classList.add(
        'bg-transparent'
      );
    }
  });
}


// Marca únicamente la sección visible; conserva los colores del menú.
function iniciarIndicadorSeccion() {
  const links = [...document.querySelectorAll('#barra-navegacion-principal a[href^="#"], #menu-movil a[href^="#"]')]
    .filter(a => a.hash && a.hash !== '#inicio' && !a.classList.contains('rt-cms-hidden'));
  const sections = [...new Set(links.map(a=>document.getElementById(a.hash.slice(1))).filter(el=>el?.matches('section') && !el.classList.contains('rt-cms-hidden')))];
  let pending=false;
  function update() {
    pending=false;
    const line=window.innerHeight*.36;
    const active=sections.find(el=>{const r=el.getBoundingClientRect();return r.top<=line && r.bottom>line;});
    for(const link of links){
      const current=!!active && link.hash==='#'+active.id;
      link.classList.toggle('rt-nav-current',current);
      if(current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
    }
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(update);}}
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  update();
}

function iniciarSelectorWhatsApp() {
  const botonFlotante = document.getElementById(
    'boton-whatsapp-flotante'
  );

  const selector = document.getElementById(
    'selector-whatsapp'
  );

  const botonCerrarSelector = document.getElementById(
    'cerrar-selector-whatsapp'
  );

  if (!botonFlotante || !selector) return;

  botonFlotante.addEventListener('click', evento => {
    evento.stopPropagation();

    selector.classList.toggle('hidden');
  });

  if (botonCerrarSelector) {
    botonCerrarSelector.addEventListener('click', () => {
      selector.classList.add('hidden');
    });
  }

  /*
   * Cierra la ventana cuando se hace clic en cualquier lugar
   * que no sea el botón ni la propia ventana.
   */
  document.addEventListener('click', evento => {
    const clicFueraDelSelector =
      !selector.contains(evento.target);

    const clicFueraDelBoton =
      !botonFlotante.contains(evento.target);

    if (clicFueraDelSelector && clicFueraDelBoton) {
      selector.classList.add('hidden');
    }
  });
}


/* RT Ingeniería: interacciones públicas. El contenido se carga antes de inicializar iconos y tarjetas. */
document.addEventListener('DOMContentLoaded', async () => {
  await window.rtContenidoReady;
  iniciarSelectorTemaRTPOWER();
  iniciarMenuMovil();
  iniciarBarraAlDesplazar();
  iniciarIndicadorSeccion();
  iniciarTarjetasReversibles();
  iniciarTarjetasIndustriales();
  window.RTSupply?.init();
  iniciarCotizadorProyecto();
  iniciarSelectorWhatsApp();
  iniciarFormularioContacto();
  iniciarApariciones();
  try { window.lucide?.createIcons(); } catch (e) { console.warn('Iconos no disponibles',e); }
});

function iniciarTarjetasReversibles() {
  const hover = matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('.rt-flip-card').forEach(card => {
    const front=card.querySelector('.rt-flip-front'), back=card.querySelector('.rt-flip-back');
    const open=card.querySelector('.rt-flip-open'), close=card.querySelector('.rt-flip-close');
    if (!front || !back || !open || !close) return;
    let pinned=false, pointerInside=false;
    function flip(on, focus=false) {
      card.dataset.flipped=String(on);
      const shown=on?back:front, hidden=on?front:back;
      shown.inert=false;
      shown.setAttribute('aria-hidden','false');
      open.setAttribute('aria-expanded',String(on));
      // Move the focus before making its previous container inert.
      if(focus) (on?close:open).focus({preventScroll:true});
      hidden.inert=true;
      hidden.setAttribute('aria-hidden','true');
      if(!on) {const scroll=back.querySelector('.rt-flip-scroll');if(scroll)scroll.scrollTop=0;}
    }
    card.addEventListener('pointerenter', event => {if(hover.matches && event.pointerType==='mouse'){pointerInside=true;if(!pinned && !front.contains(document.activeElement))flip(true);}});
    card.addEventListener('pointerleave', event => {if(hover.matches && event.pointerType==='mouse'){pointerInside=false;if(!pinned && !back.contains(document.activeElement))flip(false);}});
    open.addEventListener('click',()=>{pinned=true;flip(true,true);});
    close.addEventListener('click',()=>{pinned=false;flip(false,true);});
    card.addEventListener('keydown',e=>{if(e.key==='Escape' && card.dataset.flipped==='true'){e.preventDefault();pinned=false;flip(false,true);}});
    card.addEventListener('focusout',e=>{if(!card.contains(e.relatedTarget) && (pinned || !pointerInside)){pinned=false;flip(false);}});
  });
}

// Desktop usa solo hover/foco de teclado. En pantallas de toque, tocar revela la ficha.
function iniciarTarjetasIndustriales() {
  const cards=[...document.querySelectorAll('.tarjeta-industrial')];
  const clear=except=>cards.forEach(card=>{if(card!==except)delete card.dataset.touchOpen;});
  for(const card of cards){
    let pointerType='';
    card.addEventListener('pointerdown',e=>{pointerType=e.pointerType;});
    card.addEventListener('click',e=>{
      if(e.detail===0 || !['touch','pen'].includes(e.pointerType||pointerType))return;
      const open=card.dataset.touchOpen==='true';
      clear(card);
      if(open)delete card.dataset.touchOpen;else card.dataset.touchOpen='true';
    });
    card.addEventListener('keydown',e=>{if(e.key==='Escape'){delete card.dataset.touchOpen;card.blur();}});
    card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')clear();});
  }
  document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.tarjeta-industrial'))clear();});
}

function iniciarApariciones() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const targets = [
    ...document.querySelectorAll('#soluciones-electricas .rt-flip-card'),
    ...document.querySelectorAll('#soluciones-industriales .tarjeta-industrial'),
    ...document.querySelectorAll('#suministros .rt-supply-tile'),
    ...document.querySelectorAll('#ventajas [data-cms-item]'),
    ...document.querySelectorAll('#contacto [data-cms-item]'),
    ...document.querySelectorAll('#cotizador > div > div:first-child')
  ];
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries)if(e.isIntersecting){e.target.classList.add('rt-visible');observer.unobserve(e.target);}
  },{threshold:0.09,rootMargin:'0px 0px -18px 0px'});
  targets.forEach((el,i)=>{
    if(el.getBoundingClientRect().top<innerHeight*.94)return;
    el.style.setProperty('--rt-reveal-delay', (i%3)*75+'ms');
    el.classList.add('rt-reveal');observer.observe(el);
  });
  // Respaldo: al navegar con teclado, mostrar el contenido de inmediato.
  document.addEventListener('focusin',e=>e.target.closest('.rt-reveal')?.classList.add('rt-visible'));
}

function contactoOperativo() {
  const f=window.rtContenido?.fields || {};
  return {whatsapp: f['contact.whatsapp'] || '56942584408', email:f['contact.email'] || 'elisabet.tobar@rtpower.cl'};
}

function iniciarCotizadorProyecto() {
  const form=document.getElementById('formulario-cotizacion-proyecto');
  const preview=document.getElementById('resumen-cotizacion');
  if(!form||!preview)return;
  const campo=id=>document.getElementById('cotizacion-'+id);
  const area=campo('servicio');
  const generar=()=>{
    const nombre=campo('nombre')?.value.trim() || 'Por completar';
    const telefono=campo('telefono')?.value.trim() || 'Por completar';
    const correo=campo('correo')?.value.trim() || 'Por completar';
    const servicio=area?.selectedOptions[0]?.textContent.trim() || 'Por seleccionar';
    const texto=['SOLICITUD DE COTIZACIÓN - RT POWER','', 'Área requerida: '+servicio,'Nombre: '+nombre,'Teléfono: '+telefono,'Correo: '+correo,'','Enviado desde RT POWER Ingeniería'].join('\n');
    return {nombre,servicio,texto};
  };
  const actualizar=()=>preview.textContent=generar().texto;
  form.addEventListener('input',actualizar);form.addEventListener('change',actualizar);
  form.addEventListener('submit',e=>{e.preventDefault();actualizar();});
  actualizar();
  document.querySelectorAll('[data-quote-area]').forEach(a=>a.addEventListener('click',()=>{
    const option=[...area.options].find(o=>o.textContent.trim()===a.dataset.quoteArea);
    if(option){area.value=option.value;actualizar();}
  }));
  const enviar=(id,build)=>{
    const button=document.getElementById(id);
    if(!button)return;
    if(!area?.options.length)button.disabled=true;
    button.addEventListener('click',e=>{
      e.preventDefault();
      if(!area?.options.length||!form.reportValidity())return;
      window.open(build(generar(),contactoOperativo()),'_blank','noopener,noreferrer');
    });
  };
  enviar('enviar-cotizacion-whatsapp',(m,c)=>'https://wa.me/'+c.whatsapp+'?text='+encodeURIComponent(m.texto));
  enviar('enviar-cotizacion-gmail',(m,c)=>'https://mail.google.com/mail/?view=cm&fs=1&'+new URLSearchParams({to:c.email,su:'Cotización RT POWER: '+m.servicio+' - '+m.nombre,body:m.texto}));
  enviar('enviar-cotizacion-outlook',(m,c)=>'https://outlook.live.com/mail/0/deeplink/compose?'+new URLSearchParams({to:c.email,subject:'Cotización RT POWER: '+m.servicio+' - '+m.nombre,body:m.texto}));
}

function iniciarFormularioContacto() {
  const form=document.getElementById('formulario-contacto-principal'),alerta=document.getElementById('alerta-contacto');
  if(!form||!alerta)return;
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    const d=new FormData(form);
    const msg=['CONSULTA - RT POWER INGENIERÍA','Nombre: '+d.get('nombre'),'Correo: '+d.get('correo'),'Teléfono: '+d.get('telefono'),'','Mensaje: '+d.get('mensaje')].join('\n');
    // No se declara enviado: el visitante confirma el envío en WhatsApp.
    window.open('https://wa.me/'+contactoOperativo().whatsapp+'?text='+encodeURIComponent(msg),'_blank','noopener,noreferrer');
    alerta.classList.remove('hidden');
  });
}
