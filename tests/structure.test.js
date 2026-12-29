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
