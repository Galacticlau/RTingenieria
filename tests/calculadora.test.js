const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {calculate,defaults}=require('../js/calculo-sincrono');
const {initial,createFileStore}=require('../server/store');

test('ME-07: relación 120 f/p y valores de ejemplo',()=>{
  assert.equal(calculate(defaults.frequency,defaults.poles).rpm,1500);
  assert.equal(calculate(60,4).rpm,1800);
  assert.equal(calculate(50,2).rpm,3000);
  assert.equal(calculate(50,8).rpm,750);
  assert.equal(calculate(50,100).rpm,60);
  assert.equal(calculate(0.000001,100).rpm,0.0000012);
  assert.equal(calculate(50,6).numerator,6000);
});
test('ME-07: rechaza campos vacíos, infinitos, frecuencia no positiva y polos no pares',()=>{
  for(const frequency of ['',0,-50,Infinity,NaN,Number.MAX_VALUE])assert.equal(calculate(frequency,4).ok,false);
  for(const poles of ['',0,-2,2.5,3,101,102,Infinity])assert.equal(calculate(50,poles).ok,false);
});
test('CMS: carga registros previos al piloto sin perder cambios ni revisiones',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rt-calc-'));
  try{
    const file=path.join(dir,'data.json');
    const before=initial();before.revision=7;before.publishedRevision=4;
    for(const key of ['draft','published'])for(const f of Object.keys(before[key].fields))if(f.startsWith('calc.'))delete before[key].fields[f];
    before.draft.collections.electricas[0].title='Editado antes';
    await fs.writeFile(file,JSON.stringify(before));
    const store=createFileStore(file),state=await store.get();
    assert.equal(state.revision,7);assert.equal(state.publishedRevision,4);
    assert.equal(state.draft.collections.electricas[0].title,'Editado antes');
    assert.equal(state.published.fields['calc.visible'],true);
    state.draft.fields['calc.question']='Pregunta editada';
    await store.write(7,'draft',state.draft);
    assert.notEqual((await store.get()).published.fields['calc.question'],'Pregunta editada');
    await store.write(8,'publish');
    assert.equal((await store.get()).published.fields['calc.question'],'Pregunta editada');
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});

test('la calculadora inicia en Directo y permite elegir Estudiante sin cambiar el motor', async()=>{
  const html=await fs.readFile(path.join(__dirname,'../calculadora.html'),'utf8');
  const script=await fs.readFile(path.join(__dirname,'../js/calculadora.js'),'utf8');
  assert.match(html,/<body class="rt-tools professional-mode">/);
  assert.match(html,/<button id="professional" type="button" aria-pressed="true">Directo<\/button>/);
  assert.match(html,/<button id="guided" type="button" aria-pressed="false">Estudiante<\/button>/);
  assert.ok(html.indexOf('id="professional"')<html.indexOf('id="guided"'));
  assert.match(script,/selectMode\('professional'\);\s*update\(\);/);
  assert.doesNotMatch(script,/storage\.get\('rtpower-calculator-mode'\)/);
  assert.match(script,/\$\('guided'\)\.addEventListener\('click',\(\)=>selectMode\('guided'\)\)/);
  assert.match(script,/engine\.calculate\(frequency\.value, poles\.value\)/);
  assert.match(html,/class="panel explore guided-only"/);
  assert.match(html,/id="technical-details"/);
});

test('el circuito decorativo usa los módulos reales y la fórmula compacta conserva la precisión del motor',async()=>{
  const html=await fs.readFile(path.join(__dirname,'../calculadora.html'),'utf8');
  const script=await fs.readFile(path.join(__dirname,'../js/calculadora.js'),'utf8');
  const circuit=await fs.readFile(path.join(__dirname,'../js/calculadora-circuito.js'),'utf8');
  for(const id of ['frequency-module','poles-module','result-chip','compact-frequency','compact-poles','compact-result','compact-equals','circuit-connections']) {
    assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
  }
  assert.match(html,/<canvas class="circuit-connections" id="circuit-connections" aria-hidden="true"/);
  assert.match(script,/\$\('compact-calculation'\)\.hidden = !state.ok/);
  assert.match(script,/\$\('compact-equals'\)\.textContent = approximate \? '≈' : '='/);
  assert.match(circuit,/getBoundingClientRect\(\)/);
  assert.match(circuit,/prefers-reduced-motion: reduce/);
  assert.match(circuit,/rt:calculation/);
});
