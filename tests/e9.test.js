const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..','herramientas');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const context=vm.createContext({TextEncoder,atob,console});
for(const f of ['calculations.js','didactic.js','ric-references.js','solar-storage.js','technical-references.js','field-tools.js','pdf-fonts.js','pdf-report.js','rt-math.js'])vm.runInContext(read(f),context,{filename:f});
const evaluate=code=>vm.runInContext(code,context);
const {rtFormula,rtSteps}=require('../herramientas/rt-math');
test('E9: las 50 herramientas calculan con sus datos de ejemplo y conservan referencias',()=>{
 const ids=evaluate('TOOLS.map(t=>t.id)');
 assert.equal(ids.length,50);assert.equal(new Set(ids).size,50);
 for(const id of ids){
  const result=evaluate(`(()=>{const t=TOOLS.find(t=>t.id==="${id}"),d=Object.fromEntries(t.fields.map(f=>[f.key,f.value]));return {calc:t.calculate(d),formula:t.formula,refs:officialReferences(t)}})()`);
  assert.ok(result.calc.results.length,id);
  assert.ok(result.calc.results.every(r=>typeof r.value!=='number'||Number.isFinite(r.value)),id);
  const formula=rtFormula(id,result.formula);
  assert.ok(formula.length,id);
  if(result.formula.includes('/')&&!['CC-02','CC-03'].includes(id))assert.match(formula,/<mfrac>/,id);
  if(result.calc.steps)assert.ok(rtSteps(result.calc.steps).includes('math-step'),id);
 }
});
test('E9: mantiene velocidad síncrona y diferencia con el rotor',()=>{
 const out=evaluate('TOOLS.find(t=>t.id==="ME-07").calculate({motorType:"synchronous",f:5,poles:8,slip:3})');
 assert.equal(out.results[0].value,75);
 const induction=evaluate('TOOLS.find(t=>t.id==="ME-07").calculate({motorType:"induction",f:50,poles:4,slip:3})');
 assert.equal(induction.results[0].value,1455);
 assert.throws(()=>evaluate('TOOLS.find(t=>t.id==="ME-07").calculate({motorType:"induction",f:50,poles:3,slip:3})'));
});
test('E9: el PDF renovado genera los 50 documentos sin errores',()=>{
 for(const id of evaluate('TOOLS.map(t=>t.id)')){
  const pdf=evaluate(`(()=>{const t=TOOLS.find(t=>t.id==="${id}"),d=Object.fromEntries(t.fields.map(f=>[f.key,f.value])),calc=t.calculate(d);return buildCalculationPdf({id:t.id,name:t.name,area:t.area,date:"30/12/2026",inputs:t.fields.map(f=>[f.label,String(d[f.key])]),results:calc.results.map(r=>[r.label,String(r.value)+" "+(r.unit||"")]),formula:t.formula,formulaTex:rtFormulaData(t.id,t.formula).formulas,formulaNotes:rtFormulaData(t.id,t.formula).notes,steps:calc.steps?rtStepParts(calc.steps):[],formulaHeading:"Fórmula",notes:[calc.note,t.note].filter(Boolean),references:officialReferences(t)})})()`);
  assert.equal(Buffer.from(pdf).subarray(0,5).toString(),'%PDF-',id);
 }
});
test('E9: las fórmulas conservan LaTeX y fracciones verticales',()=>{
 const f=rtFormula('ME-07','ns = 120 · f / p');
 assert.match(f,/<mfrac>/);assert.match(f,/application\/x-tex/);assert.match(f,/\\frac\{120·f\}\{p\}/);
 assert.match(rtSteps('ns = 120 × 5 / 8 = 75 rpm.'),/<mfrac>/);
});
test('E9: sustituciones conservan productos, potencias y fracciones anidadas en LaTeX',()=>{
 assert.match(rtSteps('T = 15.000 / (2π × 1.450 / 60).'),/\\frac\{15\.000\}\{\\frac\{2π×1\.450\}\{60\}\}/);
 assert.match(rtSteps('Z = 400² / 500.000 × 0,05 Ω.'),/\\frac\{400\^2\}\{500\.000\}×0,05/);
 assert.match(rtSteps('ΔE = 10 × (90 − 20)/100 = 7 kWh.'),/\\frac\{10×\(90−20\)\}\{100\}/);
});
