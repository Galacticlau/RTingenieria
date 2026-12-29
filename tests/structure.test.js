const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {defaults,schema}=require('../server/store');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const calculator=fs.readFileSync(require('node:path').join(__dirname,'..','calculadora.html'),'utf8');
test('secciones retiradas siguen ocultas, sin anclas huérfanas ni campos de cotización eliminados',()=>{
  assert.equal(defaults.fields['ventajas.visible'],false);
  assert.equal(defaults.fields['contacto.visible'],false);
  const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
  for(const a of html.matchAll(/\bhref="#([^"]+)"/g))assert.ok(ids.has(a[1]),a[1]);
  assert.ok(ids.has('cotizacion-nombre'));assert.ok(ids.has('cotizacion-telefono'));assert.ok(ids.has('cotizacion-correo'));
  for(const id of ['cotizacion-empresa','cotizacion-region','cotizacion-urgencia','cotizacion-detalles'])assert.ok(!ids.has(id));
  for(const g of schema.groups)for(const f of g.fields){
    if(f.key==='contact.email'||f.key==='contact.whatsapp')continue;
    assert.ok((html+calculator).includes('"'+f.key+'"'),f.key);
  }
  assert.equal((html.match(/class="rt-flip-card"/g)||[]).length,6);
  assert.ok(html.includes('data-cms-collection="suministros"'));
});

test('cotizador de cuatro entradas en una columna, sin panel estirado y acciones debajo',()=>{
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
  const css=fs.readFileSync(require('node:path').join(__dirname,'..','css','ingenieria.css'),'utf8');
  assert.match(css,/\.rt-quote-fields\{display:flex;flex-direction:column/);
  assert.match(css,/\.rt-quote-actions\{display:flex;flex-direction:column/);
});
