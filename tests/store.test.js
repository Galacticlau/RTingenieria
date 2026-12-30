const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {createFileStore,validateContent,defaults,initial}=require('../server/store');
const copy=o=>JSON.parse(JSON.stringify(o));
test('contenido de origen válido, ocho colecciones y cinco tarjetas de suministro',()=>{
  const content=validateContent(defaults);
  assert.equal(Object.keys(content.collections).length,8);
  assert.equal(content.collections.suministros.length,5);
  assert.equal(content.collections.electricas.length,6);
  assert.deepEqual(content.collections.areas.map(x=>x.title),['Energía','Control y automatización industrial','Abastecimiento']);
});
test('CRUD borrador, publicación, persistencia y conflicto de edición',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rt-cms-test-'));
  try{
    const file=path.join(dir,'contenido.json'),store=createFileStore(file);
    const state=await store.get();
    const draft=copy(state.draft);
    const a=draft.collections.electricas;
    a.unshift({...a[0],id:'test-nueva',title:'Prueba nueva'});
    a[1].title='Edición';a[2].visible=false;a.pop();
    const saved=await store.write(0,'draft',draft);
    assert.equal(saved.revision,1);assert.equal(saved.draft.collections.electricas[0].title,'Prueba nueva');
    assert.equal(saved.published.collections.electricas[0].title,defaults.collections.electricas[0].title);
    await assert.rejects(()=>store.write(0,'draft',draft),{status:409});
    const published=await store.write(1,'publish');
    assert.equal(published.published.collections.electricas[0].title,'Prueba nueva');
    assert.equal(published.published.collections.electricas[2].visible,false);
    const reopened=createFileStore(file);
    assert.equal((await reopened.get()).revision,2);
    assert.equal((await reopened.get()).published.collections.electricas[0].id,'test-nueva');
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('rechaza enlaces activos maliciosos, duplicados, datos de contacto inválidos y cotizador sin áreas',()=>{
  for(const mutate of [
    d=>d.collections.electricas[0].image='javascript:alert(1)',
    d=>d.collections['pie-enlaces-1'][0].href='javascript:alert(1)',
    d=>d.collections.electricas.push(copy(d.collections.electricas[0])),
    d=>d.fields['contact.whatsapp']='hola',
    d=>d.collections.areas.forEach(r=>r.visible=false)
  ]){const d=copy(initial().draft);mutate(d);assert.throws(()=>validateContent(d),{status:400});}
});

test('los dos paneles nuevos migran contenido publicado y borradores sin sobrescribir cambios',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rt-panels-'));
  try{
    const file=path.join(dir,'contenido.json'),state=initial();
    state.revision=9;state.publishedRevision=6;
    for(const key of ['draft','published'])for(const f of Object.keys(state[key].fields))if(/^(nosotros\.|industrialIntro\.|nav\.about)/.test(f))delete state[key].fields[f];
    state.draft.fields['banner-1.2']='Experiencia personalizada';
    state.draft.fields['nosotros.mission']='Misión previamente editada';
    await fs.writeFile(file,JSON.stringify(state));
    const store=createFileStore(file),next=await store.get();
    assert.equal(next.revision,9);assert.equal(next.publishedRevision,6);
    assert.equal(next.draft.fields['banner-1.2'],'Experiencia personalizada');
    assert.equal(next.draft.fields['nosotros.mission'],'Misión previamente editada');
    assert.equal(next.published.fields['nosotros.image'],'assets/paneles/nosotros.webp');
    assert.equal(next.published.fields['industrialIntro.visible'],true);
    validateContent(next.draft);validateContent(next.published);
    await store.write(9,'draft',next.draft);
    await store.write(10,'publish');
    assert.equal((await store.get()).published.fields['nosotros.mission'],'Misión previamente editada');
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
