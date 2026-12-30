const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {defaults,schema}=require('../server/store');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const compactCss=source=>source.replace(/\s*([{}:;])\s*/g,'$1').replace(/;}/g,'}').replace(/\s+!important/g,'!important').replace(/@media\s+\(/g,'@media(');
const calculator=fs.readFileSync(require('node:path').join(__dirname,'..','calculadora.html'),'utf8');
test('secciones retiradas siguen ocultas, sin anclas huérfanas ni campos de cotización eliminados',()=>{
  assert.equal(defaults.fields['ventajas.visible'],false);
  assert.equal(defaults.fields['contacto.visible'],false);
  assert.doesNotMatch(html,/<section id="(?:ventajas|contacto)"|href="#(?:ventajas|contacto)"|data-cms-visibility="contacto.whatsappSegundo"/);
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  for(const a of html.matchAll(/\bhref="#([^"]+)"/g))assert.ok(ids.has(a[1]),a[1]);
  assert.ok(ids.has('cotizacion-nombre'));assert.ok(ids.has('cotizacion-telefono'));assert.ok(ids.has('cotizacion-correo'));
  for(const id of ['cotizacion-empresa','cotizacion-region','cotizacion-urgencia','cotizacion-detalles'])assert.ok(!ids.has(id));
  for(const g of schema.groups)for(const f of g.fields){
    if(['pie.contactoExtraVisible','pie.sellosVisible','pie.resumenVisible','pie-1.4','pie-1.5','pie-1.6','pie-1.10','pie-1.11','pie-1.12','pie-1.13','pie-1.14','pie-1.18','pie-1.19'].includes(f.key))continue;
    if(f.key==='contact.email'||f.key==='contact.whatsapp'||['banner','experiencia-industrial','ventajas'].includes(g.key)||/^navegacion-(?:1\.(?:12|13|14|15)|2\.(?:11|12|15|16))$/.test(f.key)||(g.key==='contacto'&&!/^contacto-2\.[1-4]$/.test(f.key)))continue;
    assert.ok((html+calculator).includes('"'+f.key+'"'),f.key);
  }
  assert.equal((html.match(/class="rt-flip-card"/g)||[]).length,6);
  assert.ok(html.includes('data-cms-collection="suministros"'));
});

test('cotizador con cuatro entradas verticales a la izquierda y vista previa y acciones a la derecha',()=>{
  const section=html.match(/<section id="cotizador"[\s\S]*?<\/section>/)[0];
  const form=section.match(/<form id="formulario-cotizacion-proyecto"[\s\S]*?<\/form>/)[0];
  assert.deepEqual([...form.matchAll(/<(?:input|select)\b[^>]*\bid="([^"]+)"/g)].map(m=>m[1]),[
    'cotizacion-servicio','cotizacion-nombre','cotizacion-telefono','cotizacion-correo'
  ]);
  assert.equal((form.match(/class="rt-quote-field"/g)||[]).length,4);
  assert.equal((form.match(/class="rt-quote-input"/g)||[]).length,4);
  assert.ok(!/grid-cols-|col-span-/.test(form));
  assert.ok(section.indexOf('id="resumen-cotizacion"')>section.indexOf('</form>'));
  for(const channel of ['whatsapp','gmail','outlook']){
    assert.ok(section.indexOf('id="enviar-cotizacion-'+channel+'"')>section.indexOf('id="resumen-cotizacion"'));
  }
  const css=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css','ingenieria.css'),'utf8'));
  assert.match(section,/<div class="rt-quote-layout">[\s\S]*?<form id="formulario-cotizacion-proyecto" class="rt-quote-fields rt-quote-panel">/);
  assert.match(section,/<div class="rt-quote-result rt-quote-panel"/);
  assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/@media\(max-width:820px\)\{[\s\S]*?grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css,/\.rt-quote-fields\{display:flex;flex-direction:column/);
  assert.match(css,/\.rt-quote-actions\{display:flex;flex-direction:column/);
});

test('navegación omite Nosotros y Experiencia y deja la calculadora en pausa',()=>{
  assert.equal(defaults.fields['calc.navVisible'],false);
  assert.equal(defaults.fields['calc.visible'],true);
  assert.ok(!Object.hasOwn(defaults.fields,'nav.experienceHref'));
  assert.ok(!Object.hasOwn(defaults.fields,'nav.aboutHref'));
  const navs=[...html.matchAll(/<nav\b[^>]*>([\s\S]*?)<\/nav>/g)].slice(0,2);
  for(const [,nav] of navs){
    assert.doesNotMatch(nav,/href="#(?:nosotros|banner-tecnico)"/);
    assert.match(nav,/<a href="calculadora\.html"[^>]*data-cms-visibility="calc.navVisible"[^>]*rt-cms-hidden/);
    assert.ok(nav.indexOf('href="#soluciones-electricas"')<nav.indexOf('href="#soluciones-industriales"'));
    assert.ok(nav.indexOf('href="#soluciones-industriales"')<nav.indexOf('href="#suministros"'));
  }
});

test('seis fichas técnicas con foto y numeración sincronizadas, datos editables y controles accesibles',()=>{
  const cards=[...html.matchAll(/<article class="rt-flip-card"[\s\S]*?<\/article>/g)].map(m=>m[0]);
  assert.equal(cards.length,6);
  for(const card of cards){
    assert.equal((card.match(/data-cms-prop-src="image"/g)||[]).length,2);
    assert.equal((card.match(/data-cms-number=""/g)||[]).length,2);
    assert.match(card,/class="rt-flip-back" aria-hidden="true" inert=""/);
    assert.match(card,/class="rt-flip-scroll" tabindex="0" role="region"/);
    for(const field of ['backTitle','backDescription','cta'])assert.ok(card.includes('data-cms-prop="'+field+'"'),field);
    assert.match(card,/data-cms-prop-list="bullets"/);
    assert.match(card,/class="rt-flip-close" type="button"/);
  }
});

test('la vista previa permanece visible en el panel derecho y los botones aparecen debajo',()=>{
  const section=html.match(/<section id="cotizador"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(section,/<details\b/);
  assert.match(section,/<div class="rt-quote-result rt-quote-panel"[\s\S]*?id="resumen-cotizacion"[\s\S]*?class="rt-quote-actions"/);
  assert.ok(section.indexOf('id="resumen-cotizacion"')<section.indexOf('id="enviar-cotizacion-whatsapp"'));
});

test('industrial: resalta con hover y teclado, no con el foco provocado por un clic',()=>{
  const css=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css','style-soluciones.css'),'utf8'));
  assert.match(css,/\.tarjeta-industrial:hover[^}]*outline-color:/);
  assert.match(css,/\.tarjeta-industrial:focus-visible/);
  assert.doesNotMatch(css,/\.tarjeta-industrial:focus(?=[\s{,])/);
  assert.doesNotMatch(css,/\.tarjeta-industrial:focus-within/);
});

test('requerimientos convergen en cotizador, sin promesas de rapidez ni CTA comercial en experiencia',()=>{
  const supply=html.match(/<section id="suministros"[\s\S]*?<\/section>/)[0];
  assert.match(supply,/<p class="rt-supply-tagline" data-cms-field="suministros-1.7">Más que vender productos/);
  assert.doesNotMatch(supply,/rt-supply-more|Podemos responder/);
  assert.match(supply,/<a class="rt-supply-cta" href="#cotizador"[^>]*data-quote-area="Abastecimiento"/);
  assert.match(html,/<a href="#cotizador"[^>]*data-quote-area="Control y automatización industrial"/);
  assert.equal((html.match(/class="rt-flip-cta" href="#cotizador"/g)||[]).length,6);
  assert.equal(defaults.fields['suministros-1.5'],'#cotizador');
  assert.equal(defaults.fields['navegacion-2.19'],'#cotizador');
  assert.doesNotMatch(html,/<section[^>]*id="banner-tecnico"/);
  assert.equal(defaults.fields['cotizador-1.2']+' '+defaults.fields['cotizador-1.3'],'Cotiza con nosotros');
});
test('las anclas y secciones comparten la altura medida del menú fijo',()=>{
  const css=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css','ingenieria.css'),'utf8'));
  const supply=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css','suministros.css'),'utf8'));
  const js=fs.readFileSync(require('node:path').join(__dirname,'..','js','main.js'),'utf8');
  assert.match(css,/scroll-margin-top:var\(--rt-nav-height\)!important/);
  assert.match(css,/#soluciones-industriales\{\s*min-height:calc\(100svh - var\(--rt-nav-height\)\)!important/);
  assert.match(css,/--rt-card-height:clamp\(12.5rem,calc\(\(100svh - var\(--rt-nav-height\) - 18rem\)\/2\),17rem\)/);
  assert.match(supply,/min-height:calc\(100svh - var\(--rt-nav-height\)\)!important/);
  assert.match(js,/new ResizeObserver\(medirBarra\)/);
});

test('Suministros destaca en ambos menús sin perder los enlaces editables',()=>{
  for(const id of ['suministros']){
    const links=[...html.matchAll(new RegExp('<a href="#'+id+'" class="[^"]*rt-nav-highlight[^"]*" data-cms-field-href="[^"]+"','g'))];
    assert.equal(links.length,2,id);
    for(const [link] of links)assert.equal(link.includes('rt-nav-highlight--supply'),id==='suministros');
  }
  const css=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css','ingenieria.css'),'utf8'));
  assert.match(css,/#barra-navegacion-principal nav \.rt-nav-highlight\{[\s\S]*?height:2\.5rem/);
});

test('Tienda enlaza al catálogo real en escritorio y móvil con contenido editable',()=>{
  assert.equal(defaults.fields['nav.storeHref'],'https://rtpower.cl/productos');
  assert.equal(defaults.fields['nav.storeLabel'],'Tienda');
  assert.equal((html.match(/data-cms-field-href="nav.storeHref"/g)||[]).length,3);
  assert.equal((html.match(/data-cms-field="nav.storeLabel"/g)||[]).length,3);
});


test('los paneles de experiencia salen del flujo sin dejar huecos y Nosotros conserva su diseño',()=>{
  const ids=[...html.matchAll(/<section\b[^>]*id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids[0],'nosotros');
  assert.equal(ids.indexOf('soluciones-industriales'),ids.indexOf('soluciones-electricas')+1);
  assert.equal(ids.indexOf('suministros'),ids.indexOf('soluciones-industriales')+1);
  for(const id of ['banner-tecnico','experiencia-industrial'])assert.ok(!ids.includes(id));
  assert.equal((html.match(/data-rt-accent-period/g)||[]).length,1);
  assert.equal((html.match(/data-cms-field-href="nav.aboutHref"/g)||[]).length,0);
  for(const key of ['nosotros.title','nosotros.description','nosotros.mission','nosotros.vision'])assert.ok(html.includes('data-cms-field="'+key+'"'));
  assert.ok(html.includes('data-cms-field-src="nosotros.image"'));
  assert.equal(defaults.fields['nosotros.visible'],true);
  const css=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css/ingenieria.css'),'utf8'));
  assert.doesNotMatch(css,/rt-industry|rt-experience|banner-tecnico|experiencia-industrial/);
  assert.match(css,/\.rt-about-copy\{\s*max-width:min\(46rem,calc\(45vw/);
  assert.match(css,/mask-image:linear-gradient\(180deg,transparent 0%,#0005 3%,#000b 7%,#000 15%,#000 42%,#000e 55%,#0009 70%,#0004 85%,transparent 100%\)/);
});

test('retícula eléctrica más contenida en escritorio, con separación y altura responsiva',()=>{
  const css=compactCss(fs.readFileSync(require('node:path').join(__dirname,'..','css','ingenieria.css'),'utf8'));
  assert.match(css,/#soluciones-electricas>div\{max-width:80rem;padding-inline:clamp/);
  assert.match(css,/margin-top:clamp\(1.4rem,3.5vh,2rem\);gap:clamp\(1.2rem,2.6vh,1.7rem\)/);
  assert.match(css,/@media\(min-width:1024px\)\{[\s\S]*?#soluciones-electricas>div\{max-width:80rem/);
});

test('pie C: recursos editables y crédito de Austra, sin alterar el menú',()=>{
  const footer=html.match(/<footer class="rt-footer"[\s\S]*?<\/footer>/)[0];
  assert.match(footer,/rt-footer-circuit/);
  assert.match(footer,/data-cms-field-href="nav.storeHref"/);
  assert.match(footer,/data-cms-field-href="navegacion-1.10"/);
  assert.doesNotMatch(footer,/Área Comercial:|www\.rtpower\.cl|rt-footer-cta/);
  assert.match(footer,/assets\/marca\/austra.webp/);
  assert.match(footer,/Creado por <strong>Austra<\/strong>/);
  assert.match(footer,/Ideas en movimiento\./);
});
test('nuevo pie no duplica las colecciones ni los campos de contacto',()=>{
  const footer=html.match(/<footer class="rt-footer"[\s\S]*?<\/footer>/)[0];
  for(const col of ['pie-enlaces-1','pie-enlaces-2'])assert.equal(footer.split('data-cms-collection="'+col+'"').length-1,1);
  for(const i of [1,2,3,7,8,9,15,16,17,20,21,22])assert.equal(footer.split('data-cms-field="pie-1.'+i+'"').length-1+(footer.split('data-cms-field-href="pie-1.'+i+'"').length-1),1);
});
