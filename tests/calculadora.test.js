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

test('la calculadora inicia compacta con ayudas y aprendizaje desplegables', async()=>{
  const html=await fs.readFile(path.join(__dirname,'../calculadora.html'),'utf8');
  const script=await fs.readFile(path.join(__dirname,'../js/calculadora.js'),'utf8');
  assert.match(html,/<body class="rt-tools compact-layout">/);
  assert.doesNotMatch(html,/id="(?:guided|professional)"|guided-only|mode-switch/);
  assert.match(html,/<details class="field-help" id="frequency-help">/);
  assert.match(html,/<details class="field-help" id="poles-help">/);
  assert.match(html,/<details class="symbols">/);
  assert.match(html,/<details class="learning" id="learning">/);
  assert.ok(html.indexOf('id="print"')<html.indexOf('id="learning"'));
  assert.ok(html.indexOf('id="learning"')<html.indexOf('id="steps"'));
  assert.match(html,/Quiero aprender más sobre esto/);
  assert.match(html,/id="technical-details" open/);
  assert.match(script,/learning.addEventListener\('toggle'/);
  assert.match(script,/!learning.open/);
  assert.match(script,/collapseLearning\(\);/);
  assert.match(script,/engine\.calculate\(frequency\.value, poles\.value\)/);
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

test('desarrollo con fracciones verticales MathML y fuente LaTeX actualizable', async()=>{
  const html=await fs.readFile(path.join(__dirname,'../calculadora.html'),'utf8');
  const script=await fs.readFile(path.join(__dirname,'../js/calculadora.js'),'utf8');
  assert.equal((html.match(/<mfrac>/g)||[]).length,3);
  assert.equal((html.match(/<annotation encoding="application\/x-tex">/g)||[]).length,4);
  const nodes=Object.fromEntries(['step-frequency','step-poles','step-numerator','step-divisor','step-equals','step-result'].map(id=>[id,{textContent:''}]));
  const annotations={};
  for(const id of ['substitution','division','answer']) {
    annotations[id]={textContent:''};
    nodes[id]={querySelector:()=>annotations[id]};
  }
  // Evaluate the presentation helper independently from the DOM and calculation engine.
  const vm=require('node:vm');
  const helper=script.slice(script.indexOf('  const texNumber'),script.indexOf('  // Format the known expressions'));
  const {format}=require('../js/calculo-sincrono');
  const context=vm.createContext({fmt:format,$:id=>nodes[id],r:calculate(50,8)});
  vm.runInContext(helper+'\nupdateStepMath(r, fmt(r.rpm), false);',context);
  assert.equal(nodes['step-poles'].textContent,8);
  assert.equal(nodes['step-numerator'].textContent,'6.000');
  assert.equal(nodes['step-result'].textContent,'750');
  assert.equal(annotations.substitution.textContent,String.raw`n_s=\dfrac{120\cdot 50}{8}`);
  assert.equal(annotations.division.textContent,String.raw`n_s=\dfrac{6{.}000}{8}`);
  assert.equal(annotations.answer.textContent,String.raw`n_s=750\,\mathrm{rpm}`);
  context.r=calculate(50,14);
  vm.runInContext('updateStepMath(r, fmt(r.rpm), true)',context);
  assert.equal(nodes['step-equals'].textContent,'≈');
  assert.match(annotations.answer.textContent,/\\approx /);
});
