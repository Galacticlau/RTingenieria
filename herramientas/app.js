"use strict";
const view=document.querySelector("#view"),nav=document.querySelector("#nav"),crumb=document.querySelector("#crumb"),search=document.querySelector("#search"),searchResults=document.querySelector("#searchResults");
const byId=id=>TOOLS.find(t=>t.id===id);
const areaById=id=>AREAS.find(a=>a.id===id);
const html=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const number=v=>typeof v==="number"?(Math.abs(v)>0&&Math.abs(v)<.000001?v.toExponential(4):v.toLocaleString("es-CL",{maximumFractionDigits:6})):v;
const resultNumber=v=>typeof v!=="number"?v:Math.abs(v)>0&&Math.abs(v)<.00001?v.toExponential(3):v.toLocaleString("es-CL",{maximumFractionDigits:Math.abs(v)>=1?2:Math.abs(v)>=.01?4:6});
const val=(v,u="")=>html(resultNumber(v))+(u?" "+html(u):"");
const href=id=>"#"+encodeURIComponent(id);
const LEGACY_SOLAR_ROUTES={ba:"fv","FV-04":"fv","FV-13":"fv","FV-14":"fv","FV-15":"fv","FV-16":"fv","FV-17":"fv","FV-18":"fv","BA-12":"fv","FV-01":"BA-11","FV-03":"fv","FV-05":"fv","FV-07":"FV-08","FV-09":"FV-06","FV-10":"fv","FV-11":"fv","BA-02":"BA-01","BA-03":"BA-04","BA-05":"BA-04","BA-08":"fv","BA-09":"FV-08","BA-10":"FV-08"};
const getRoute=()=>{try{const raw=decodeURIComponent(location.hash.slice(1))||"cc";return raw==="inicio"?"cc":LEGACY_SOLAR_ROUTES[raw]||raw}catch{return "cc"}};
const NAV_AREAS=[
 {id:"cc",name:"Conductores y canalizaciones",icon:"≋",groups:["cc"],priority:["CC-01","CC-02","CC-04","CC-05"]},
 {id:"mt",name:"Motores y transformadores",icon:"Ⓜ",groups:["me","te"],priority:["ME-01","ME-02","TE-01","TE-03"]},
 {id:"fv",name:"Fotovoltaica y baterías",icon:"☀",groups:["fv"],priority:["BA-11","FV-02","BA-01","FV-08"]}
];
const navAreaOf=id=>NAV_AREAS.find(a=>a.id===id||a.groups.includes(id));
const areaTools=a=>TOOLS.filter(t=>a.groups.includes(t.area));
// One ungrouped list in the solar and battery area.
const SOLAR_ORDER=["FV-12","BA-11","FV-02","FV-06","FV-08","BA-01","BA-04","BA-06","BA-07"];
const sectionsFor=a=>a.id==="fv"
 ? [{title:a.name,tools:SOLAR_ORDER.map(byId)}]
 : a.groups.map(g=>({title:areaById(g).name,tools:TOOLS.filter(t=>t.area===g)}));

const toolName=t=>t.area==="me"&&["ME-01","ME-02"].includes(t.id)?t.name+" · motor":t.name;
let state={},lastCatalog="cc";
function topNav(route,t,a){
 const active=t?navAreaOf(t.area)?.id:a?.id||route;
 if(a&&!t)lastCatalog=a.id;
 const back=document.querySelector(".catalog-heading .catalog-back");
 back.hidden=route!=="referencias";back.href=href(lastCatalog);back.setAttribute("aria-label","Volver al catálogo de "+navAreaOf(lastCatalog).name);
 const tabs=[...NAV_AREAS,{id:"referencias",name:"Referencias técnicas",icon:"▤"}];
 nav.innerHTML=tabs.map(item=>{
  const count=item.groups?areaTools(item).length:0;
  const icon=item.id==="mt"?'<span class="motor-mark"><i></i></span>':item.id==="cc"?'<span class="catalog-wave">∿</span>':item.id==="fv"?'<span class="solar-mark"><i></i></span>':'<span class="pdf-icon"></span>';
  return '<a class="catalog-tab '+(active===item.id?"active":"")+'" href="'+href(item.id)+'" '+(active===item.id?'aria-current="page"':"")+'><span class="catalog-chip-pins" aria-hidden="true"></span><span class="catalog-tab-face"><span class="module-icon" aria-hidden="true">'+icon+'</span><span class="category-copy"><strong>'+html(item.name)+'</strong><small>'+(count?count+' cálculos':'Normativa y diagramas')+'</small></span><span class="category-status" aria-hidden="true"></span></span><span class="catalog-terminal" aria-hidden="true"></span></a>';
 }).join("");
 const context=document.querySelector("#contextBar"),toolSwitch=document.querySelector("#toolSwitch");
 document.body.classList.toggle("tool-route",Boolean(t));document.body.classList.toggle("catalog-route",!t);if(!t)document.body.classList.remove("dense-tool"); context.hidden=!t;
 document.querySelector(".catalog-heading h1").textContent=route==="referencias"?"Referencias técnicas":"Calculadoras eléctricas";
 document.querySelector(".catalog-heading p").textContent=route==="referencias"?"Consulta la normativa y los diagramas eléctricos.":"Selecciona un área y encuentra el cálculo que necesitas.";
 toolSwitch.innerHTML=t?'<label for="switchCalc">Cambiar cálculo</label><select id="switchCalc" aria-label="Cambiar cálculo">'+sectionsFor(navAreaOf(t.area)).map(g=>'<optgroup label="'+html(g.title)+'">'+g.tools.map(x=>'<option value="'+x.id+'" '+(x.id===t.id?"selected":"")+'>'+html(x.name)+'</option>').join("")+'</optgroup>').join("")+'</select>':"";
 if(t)document.querySelector("#switchCalc").addEventListener("change",e=>{location.hash=href(e.target.value)});
}
const note=message=>'<div class="note">'+html(message)+'</div>';
function catalogSymbol(t){
 const symbols={"CC-01":"mm²","CC-02":"≋","CC-03":"◎","CC-04":"⌀","CC-05":"ΔV","CC-06":"P","CC-07":"3∼","CC-08":"A","CC-09":"k","CC-10":"Ω","CC-11":"⇄","CC-12":"ΔP","ME-07":"rpm","ME-08":"s","ME-09":"T","TE-03":"a","FV-12":"Wh","BA-11":"☀","FV-02":"kWh","FV-06":"CC/CA","FV-08":"A","BA-01":"kWh","BA-04":"V","BA-06":"A","BA-07":"h"};
 if(symbols[t.id])return symbols[t.id];
 const name=t.name.toLowerCase();
 if(name.includes("corriente"))return "A";if(name.includes("reactiva"))return "Q";if(name.includes("aparente"))return "S";if(name.includes("potencia"))return "P";
 if(name.includes("tensión"))return "V";if(name.includes("rendimiento"))return "η";if(name.includes("factor"))return "cos φ";
 if(name.includes("devanado"))return "N";if(name.includes("impedancia"))return "Z";if(name.includes("carga"))return "%";if(name.includes("energ"))return "kWh";
 return areaById(t.area).icon;
}
function showArea(a){
 crumb.textContent="Calculadora eléctrica / "+a.name;
 const areaResources=a.id==="fv"?'<aside class="area-resources" aria-label="Recursos fotovoltaicos"><strong>Recursos de consulta</strong><div class="resource-links"><a href="'+SOLAR_EXPLORER+'" target="_blank" rel="noopener noreferrer">Explorador Solar · HSP <span aria-hidden="true">↗</span></a><a href="'+RGR02+'" target="_blank" rel="noopener noreferrer">RGR 02 · Fotovoltaica <span aria-hidden="true">↗</span></a><a href="'+RGR06+'" target="_blank" rel="noopener noreferrer">RGR 06 · Baterías <span aria-hidden="true">↗</span></a></div></aside>':"";
 const toolsGrid=(tools)=>'<div class="area-tool-grid">'+tools.map(t=>'<a class="area-tool board-module" data-tool="'+t.id+'" href="'+href(t.id)+'"><span class="module-icon tool-symbol" aria-hidden="true">'+html(catalogSymbol(t))+'</span><span class="card-port" aria-hidden="true"></span><div class="module-copy"><h3>'+html(t.name)+'</h3><p>'+html(DIDACTIC[t.id]?.question||t.desc)+'</p></div><span class="open-module" aria-hidden="true">↗</span></a>').join("")+'</div>';
 const sections=sectionsFor(a),showTitles=sections.length>1;
 view.innerHTML='<div class="catalog-section-heading"><h2>'+html(a.name)+'</h2><span>'+areaTools(a).length+' herramientas</span></div>'+areaResources+'<div class="'+(a.groups.length>1?"combined-area":"single-area")+(a.id==="fv"?" solar-catalog":"")+'">'+sections.map(g=>'<section class="calc-area-group">'+(showTitles?'<div class="section-head"><h3>'+html(g.title)+'</h3></div>':"")+toolsGrid(g.tools)+'</section>').join("")+'</div>';

}
function fieldMarkup(f,value,toolId){
 const id="field-"+f.key; const hint=f.hint||({fp:"Usa un valor entre 0 y 1.",eta:"Rendimiento de placa, en porcentaje.",l:"Distancia entre origen y carga; no dobles esta longitud.",in:"Valor nominal o ajuste del interruptor.",i:f.label.includes("diseño")?"Corriente máxima prevista de la carga.":""}[f.key]||"");
 let tag;
 if(f.type==="select")tag='<select id="'+id+'" name="'+f.key+'">'+f.options.map(([v,t])=>'<option value="'+html(v)+'" '+(v===value?"selected":"")+'>'+html(t)+'</option>').join("")+'</select>';
 else if(f.type==="textarea")tag='<textarea id="'+id+'" name="'+f.key+'" spellcheck="false" rows="4">'+html(value)+'</textarea>';
 else tag='<input id="'+id+'" name="'+f.key+'" type="number" inputmode="decimal" step="any" '+(Number.isFinite(f.min)?'min="'+f.min+'" ':"")+(Number.isFinite(f.max)?'max="'+f.max+'" ':"")+'value="'+html(value)+'" required>'+(f.unit?'<span class="unit">'+html(f.unit)+'</span>':"");
 tag=tag.replace(' id="'+id+'"',' id="'+id+'" aria-describedby="'+id+'-error'+(hint?' '+id+'-hint':'')+'"');
 const icon=f.key==="poles"?'<div class="module-icon motor-icon" aria-hidden="true"><span class="motor-mark"><i></i></span></div>':f.unit==="Hz"?'<div class="module-icon wave-icon" aria-hidden="true"><span>∿</span></div>':'<div class="module-icon generic-icon" aria-hidden="true">'+html(({V:"V",A:"A",kW:"P",kVA:"S","%":"%",m:"↔",rpm:"↻","Ω":"Ω","mm²":"A",h:"◷"})[f.unit]|| (f.type==="select"?"≡":"±"))+'</div>';
 return '<div class="field circuit-field '+(f.type==="textarea"||f.full?"full":"")+'">'+icon+'<div class="module-controls"><label for="'+id+'">'+html(f.label)+'</label><div class="field-box input-unit">'+tag+'</div>'+(hint?'<details class="hint" id="'+id+'-hint"><summary>¿Qué significa este dato?</summary><p>'+html(hint)+'</p></details>':"")+'<div class="field-error" id="'+id+'-error" hidden></div></div><span class="module-terminal" aria-hidden="true"></span></div>';
}
function activeField(f,d){return !f.when||f.when(d)}
function readFields(t,form){
 const rawData=Object.fromEntries(t.fields.map(f=>[f.key,form.elements[f.key].value]));
 const data={};
 for(const f of t.fields){
  const input=form.elements[f.key],active=activeField(f,rawData);
  input.disabled=!active;input.closest(".field").hidden=!active;input.removeAttribute("aria-invalid");const error=input.closest(".field").querySelector(".field-error");error.hidden=true;error.textContent="";
 }
 const assumptions=form.querySelector(".assumption-box");
 if(assumptions)assumptions.hidden=!t.fields.some(f=>f.advanced&&activeField(f,rawData));
 let firstError="";
 for(const f of t.fields){
  const input=form.elements[f.key],raw=input.value;
  if(input.disabled){data[f.key]=f.value;continue;}
  if(f.type==="number"){
   const v=Number(raw),message=raw.trim()===""?"Ingresa un valor.":!Number.isFinite(v)||v<f.min||v>f.max?"Ingresa un valor dentro del rango permitido.":"";
   if(message){input.setAttribute("aria-invalid","true");const el=input.closest(".field").querySelector(".field-error");el.textContent=message;el.hidden=false;if(!firstError)firstError="Revisa "+f.label.toLowerCase()+".";}
   data[f.key]=v;
  } else data[f.key]=raw;
 }
 if(firstError)throw Error(firstError);
 return data;
}
function displayField(f,value){
 if(f.type==="select")return f.options.find(([v])=>String(v)===String(value))?.[1]??value;
 return number(value)+(f.unit?" "+f.unit:"");
}
function assumptionsText(t,d){
 const shorthand={pr:"PR",dod:"DoD",eta:"Rendimiento",days:"Días del mes",x:"X",lim:"ΔV máx.",min:"Sección mín.",isc:"Icc real",t:"Despeje real",k:"k",ft:"Factor ambiente",fg:"Factor agrup."};
 return t.fields.filter(f=>f.advanced&&f.type!=="textarea"&&activeField(f,d)).map(f=>'<span><b>'+html(shorthand[f.key]||f.label)+'</b> '+html(t.id==="CC-01"&&f.key==="in"&&Number(d[f.key])===0?"Pendiente":displayField(f,d[f.key]))+'</span>').join("");
}
function bars(title,items,unit){
 const max=Math.max(0,...items.map(i=>i.value));
 if(max<=0||items.some(i=>i.value<0||!Number.isFinite(i.value)))return "";
 return '<div class="comparison"><h3>'+html(title)+'</h3>'+items.map((i,index)=>'<div class="compare-row"><span>'+html(i.label)+'</span><strong>'+val(i.value,unit)+'</strong><div class="compare-track"><div class="compare-fill '+(i.kind||"")+'" style="width:'+Math.min(100,i.value/max*100).toFixed(2)+'%"></div></div></div>').join("")+'</div>';
}
function percentComparison(label,value,limit){
 const max=Math.max(100,value,limit,1);
 const within=value<=limit;
 return '<div class="comparison gauge"><div class="gauge-heading"><span>'+html(label)+'</span><span class="criterion '+(within?"within":"exceeds")+'">'+(within?"Dentro del límite aplicable":"Supera el límite aplicable")+'</span></div><div class="gauge-track"><div class="gauge-fill '+(within?"":"over")+'" style="width:'+Math.min(100,Math.max(0,value/max*100))+'%"></div><div class="gauge-limit" style="left:'+Math.min(100,limit/max*100)+'%"></div></div><div class="gauge-labels"><span>0 %</span><span>Límite: '+val(limit,"%")+'</span><span>'+val(max,"%")+'</span></div></div>';
}
function powerTriangle(p,s,q){
 if(![p,s,q].every(Number.isFinite)||p<0||q<0||s<=0)return "";
 const width=p/s*150,height=q/s*150,angle=Math.atan2(q,p)*180/Math.PI;
 return '<div class="power-visual"><h3>Triángulo de potencias</h3><div class="triangle-wrap" role="img" aria-label="Potencia activa '+val(p,"kW")+', aparente '+val(s,"kVA")+', reactiva '+val(q,"kvar")+'"><div class="triangle-box"><div class="triangle" style="width:'+width+'px;height:'+height+'px"><div class="triangle-hyp" style="width:150px;transform:rotate(-'+angle+'deg)"></div></div></div><div class="triangle-key"><div><i class="key-line p"></i><span>P · Activa</span><strong>'+val(p,"kW")+'</strong></div><div><i class="key-line q"></i><span>Q · Reactiva</span><strong>'+val(q,"kvar")+'</strong></div><div><i class="key-line s"></i><span>S · Aparente</span><strong>'+val(s,"kVA")+'</strong></div></div></div></div>';
}
function visualization(t,d,calc){
 const rs=calc.results, first=rs[0].value, get=label=>rs.find(x=>x.label===label)?.value;
 switch(t.id){
 case "CC-04":{
 if(rs[0].label==="Ocupación geométrica")return percentComparison("Ocupación de canalización",first,get("Límite RIC 04"));
 return "";
 }
 case "CC-05":case "ME-13":{
  const dv=rs[1].value,load=rs[2].value;
  return '<div class="comparison"><h3>Recorrido de la tensión</h3><div class="circuit-line"><div><span>Origen</span><strong>'+val(d.v,"V")+'</strong></div><div class="cable-segment"><span>'+val(d.l,"m")+'</span><div></div><small>Pérdida: '+val(dv,"V")+'</small></div><div><span>Carga</span><strong>'+val(load,"V")+'</strong></div></div></div>'+(t.id==="CC-05"?bars("Caída estimada frente al límite",[{label:"Caída calculada",value:first,kind:first>d.lim?"over":"accent"},{label:"Límite ingresado",value:d.lim,kind:"reference"}],"%"):"");
 }
 case "CC-06":case "CC-07":return powerTriangle(rs[0].value,rs[1].value,rs[2].value);
 case "CC-09":return bars("Efecto de los factores de corrección",[{label:"Corriente de referencia",value:d.iz,kind:"reference"},{label:"Corriente corregida",value:first,kind:"accent"}],"A");
 case "ME-01":{
  const pin=rs[1].value;return bars("Potencias del motor",[{label:"Entrada eléctrica",value:pin,kind:"reference"},{label:"Salida mecánica",value:d.p,kind:"accent"}],"kW");
 }
 case "ME-02":return bars("Corriente nominal y de arranque",[{label:"Nominal",value:d.i,kind:"reference"},{label:"Durante el arranque",value:first,kind:"accent"}],"A");
 case "ME-07":return d.motorType==="induction"?bars("Velocidad del campo y del rotor",[{label:"Campo magnético",value:rs[1].value,kind:"reference"},{label:"Rotor estimado",value:first,kind:"accent"}],"rpm"):"";
 case "ME-08":return bars("Velocidades",[{label:"Campo magnético",value:rs[1].value,kind:"reference"},{label:"Rotor",value:d.rpm,kind:"accent"}],"rpm");
 case "ME-10":return bars("Potencia de entrada y salida",[{label:"Entrada eléctrica",value:d.pin,kind:"reference"},{label:"Salida de eje",value:d.pout,kind:"accent"},{label:"Pérdidas",value:rs[1].value,kind:"loss"}],"kW");
 case "ME-12":return bars("Potencia aparente antes y después",[{label:"Antes",value:rs[1].value,kind:"reference"},{label:"Después",value:rs[2].value,kind:"accent"}],"kVA");
 case "TE-03":case "TE-04":case "TE-05":return '<div class="comparison"><h3>Tensiones por devanado</h3><div class="transformer-visual"><div><span>Primario</span><strong>'+val(d.v1,"V")+'</strong></div><div class="transformer-core" aria-hidden="true"><i></i><i></i></div><div><span>Secundario</span><strong>'+val(d.v2,"V")+'</strong></div></div><div class="small muted">Relación ideal por devanado: '+val(d.v1/d.v2)+' : 1</div></div>';
 case "TE-06":case "TE-07":return powerTriangle(d.s*d.fp,d.s,d.s*Math.sqrt(Math.max(0,1-d.fp*d.fp)));
 case "TE-12":return bars("Tensiones del secundario",[{label:"Sin carga",value:d.v0,kind:"reference"},{label:"Con carga",value:d.vload,kind:"accent"}],"V");
 case "TE-13":return bars("Balance de potencia",[{label:"Entrada",value:rs[1].value,kind:"reference"},{label:"Salida",value:d.p,kind:"accent"},{label:"Pérdidas",value:rs[2].value,kind:"loss"}],"kW");
 case "TE-14":return bars("Componentes de las pérdidas",[{label:"Vacío",value:rs[2].value,kind:"reference"},{label:"Carga",value:rs[1].value,kind:"accent"}],"W");
 case "FV-02":return bars("Producción mensual",[{label:"Sin pérdidas",value:rs[3].value,kind:"reference"},{label:"Estimada",value:first,kind:"accent"}],"kWh");
 case "FV-08":return bars("Caída frente al límite",[{label:"Calculada",value:first,kind:first>=1.5?"over":"accent"},{label:"Límite (estricto)",value:1.5,kind:"reference"}],"%");
 case "BA-01":return d.mode==="autonomy"?bars("Balance de energía",[{label:"Nominal del banco",value:d.e,kind:"reference"},{label:"Disponible en CA",value:rs[1].value,kind:"accent"}],"kWh"):"";
 case "BA-11":return bars("Balance de energía mensual",[{label:"Meta de consumo",value:d.e,kind:"reference"},{label:"Producción estimada",value:rs[3].value,kind:"accent"}],"kWh");
 case "TE-15":return percentComparison("Carga respecto de la potencia nominal",first,100);
 default:return "";
 }
}
function formulaText(t,calc){
 if(t.id==="CC-01"&&calc?.results?.some(r=>r.label==="Sección térmica por falla"))return t.formula+"\nScc = Icc × 1000 · √t / k (Icc en kA)";
 return t.id==="CC-04"&&calc?.results[0]?.label==="Diámetro nominal mínimo según tabla"?"Dnom = consulta de tabla por calibre y cantidad\nAocup = N × área tabulada del cable\nDinterior = √(4 × Aocup / (π × f/100))":t.formula;
}
function formulaMarkup(t,calc){
 const guide=DIDACTIC[t.id]||{},qualitative=["CC-02","CC-03"].includes(t.id);
 const symbols=guide.symbols?.length?'<details class="symbol-legend"><summary>Significado de las variables</summary><dl>'+guide.symbols.map(([a,b])=>'<div><dt>'+html(a)+'</dt><dd>'+html(b)+'</dd></div>').join("")+'</dl></details>':"";
 const equations='<div class="formula">'+rtFormula(t.id,formulaText(t,calc))+'</div>';
 return '<div class="formula-title"><h3>'+(qualitative?"Criterio técnico":"Fórmula utilizada")+'</h3>'+(officialReferences(t).length?'<a href="#technical" data-scroll-citations>Ver fuentes</a>':"")+'</div>'+equations+symbols;
}
function learningMarkup(t,d,calc){
 const guide=DIDACTIC[t.id]||{};
 const qualitative=["CC-02","CC-03"].includes(t.id),motor=t.id==="ME-07";
 const replacement=motor?'<div class="math-step">'+rtMath(RT_TEX`n_s=\frac{120·${number(d.f)}}{${number(d.poles)}}=${resultNumber(calc.results[1].value)}\text{ rpm}`)+'</div><div class="math-step">'+rtMath(RT_TEX`n=${resultNumber(calc.results[1].value)}·(1−\frac{${d.motorType==="synchronous"?0:number(d.slip)}}{100})=${resultNumber(calc.results[0].value)}\text{ rpm}`)+'</div>':calc.steps?rtSteps(calc.steps):"";
 return '<div class="learning-method"><div id="formulaView" class="formula-card formula-view">'+formulaMarkup(t,calc)+'</div>'+(replacement?'<div class="development"><h3>'+(qualitative?"Cómo se aplica el criterio":"Sustitución de valores y desarrollo")+'</h3>'+replacement+'</div>':"")+'</div>'+(guide.meaning?'<div class="interpretation"><h3>¿Cómo interpreto el resultado?</h3><p>'+html(guide.meaning)+'</p></div>':"")+visualization(t,d,calc);
}

function sourceMarkup(entries){
 return '<ul class="citation-list">'+entries.map(c=>'<li><span class="citation-kind">'+html(c.kind)+'</span><div><strong>'+html(c.author)+'</strong><p>'+(c.url?'<a class="citation-link" href="'+html(c.url)+'" target="_blank" rel="noopener noreferrer">'+html(c.title)+'</a>':html(c.title))+'</p><p class="citation-detail">'+html(c.detail)+'</p></div></li>').join("")+'</ul>';
}
function citationMarkup(t){
 const entries=officialReferences(t);return entries.length?'<h3>Fuentes de este cálculo</h3>'+sourceMarkup(entries):"";
}
function renderResults(t,form){
 const dest=document.querySelector("#results"),technical=document.querySelector("#technical"),learning=document.querySelector("#learning-content");
 try{
  const d=readFields(t,form);state[t.id]=d;
  const assumptions=document.querySelector("#assumptionValues");if(assumptions)assumptions.innerHTML=assumptionsText(t,d);
  const advancedStatus=document.querySelector("#advancedStatus");
  if(advancedStatus&&t.id==="CC-01")advancedStatus.textContent="Protección: "+(d.in>0?"calibre ingresado":"pendiente")+" · Cortocircuito: "+(d.fault==="yes"?"datos ingresados":"pendiente");

  const calc=t.calculate(d);if(!calc||!calc.results||calc.results.some(r=>typeof r.value==="number"&&!Number.isFinite(r.value)))throw Error("Resultado fuera del rango numérico. Revisa los datos.");
  const [main,...secondary]=calc.results;
  let values='<div class="chip-shell is-valid" id="result-chip"><div class="chip-pins chip-pins-top" aria-hidden="true"></div><div class="chip-pins chip-pins-bottom" aria-hidden="true"></div><div class="chip-contacts" aria-hidden="true"><span></span><span></span></div><div class="chip-face"><div class="result-hero"><span class="chip-screw tl"></span><span class="chip-screw tr"></span><span class="chip-screw bl"></span><span class="chip-screw br"></span><div class="r-label">'+html(main.label)+'</div><div class="result-number '+(typeof main.value==="string"?"result-text":"")+'"><span>'+html(resultNumber(main.value))+'</span>'+(main.unit?' <span class="unit">'+html(main.unit)+'</span>':"")+'</div></div></div></div>';
  const safety=["CC-01","TE-10"].includes(t.id)?'<div class="inline-warning">'+(t.id==="CC-01"?"Predimensionamiento: la sección no es definitiva. Verifica la protección, el cortocircuito y las condiciones reales.":t.id==="TE-10"?"Estimación simplificada; no define capacidad de corte.":"Orientación inicial; comprobar los requisitos aplicables.")+'</div>':"";
  if(secondary.length)values+='<div class="secondary-grid">'+secondary.map(r=>'<div class="secondary-card"><span>'+html(r.label)+'</span><strong>'+val(r.value,r.unit)+'</strong></div>').join("")+'</div>';
  // Highlight the interpretation and comparison, not just the number.
  dest.innerHTML=values+safety+(calc.note&&t.id!=="CC-01"?'<div class="inline-warning">'+html(calc.note)+'</div>':"");
  if(t.note)dest.insertAdjacentHTML("beforeend",'<div class="result-scope"><p><strong>Alcance:</strong> '+html(t.note)+'</p>'+(officialReferences(t).length?'<a href="#technical" data-scroll-citations>Ver fuentes</a>':"")+'</div>');
  learning.innerHTML=learningMarkup(t,d,calc);
  for(const link of view.querySelectorAll("[data-scroll-citations]"))link.onclick=e=>{e.preventDefault();const panel=technical.closest("details");if(panel)panel.open=true;(panel||technical).scrollIntoView({behavior:"smooth",block:"start"})};
  const inputs=(t.fixedMaterial?"Material: "+html(t.fixedMaterial)+" · ":"")+t.fields.filter(f=>activeField(f,d)&&(f.type!=="textarea"||(d.method==="manual"&&d[f.key]))).map(f=>html(f.label)+": "+html(t.id==="CC-01"&&f.key==="in"&&Number(d[f.key])===0?"Pendiente":displayField(f,d[f.key]))).join(" · ");
  technical.innerHTML=(calc.note?note(calc.note):"")+(t.note?note(t.note):"")+citationMarkup(t)+'<div class="print-only"><p>Datos: '+inputs+'</p></div>';
  document.querySelector("#pdf").disabled=false;
  requestAnimationFrame(drawToolCircuit);
 }catch(e){dest.innerHTML='<div class="error">'+html(e.message)+'</div>';learning.innerHTML='<p class="learning-empty">Completa los datos válidos para consultar el desarrollo del cálculo.</p>';technical.innerHTML=(t.note?note(t.note):"")+citationMarkup(t);document.querySelector("#pdf").disabled=true;requestAnimationFrame(drawToolCircuit);}
}
function calculationReport(t,d,calc){
 const guide=DIDACTIC[t.id]||{};
 const inputs=t.fields.filter(f=>activeField(f,d)&&(f.type!=="textarea"||(d.method==="manual"&&d[f.key]))).map(f=>[f.label,t.id==="CC-01"&&f.key==="in"&&Number(d[f.key])===0?"Pendiente":displayField(f,d[f.key])]);
 if(t.fixedMaterial)inputs.unshift(["Material",t.fixedMaterial]);
 const math=rtFormulaData(t.id,formulaText(t,calc));
 const steps=t.id==="ME-07"?[[{tex:RT_TEX`n_s=\frac{120·${number(d.f)}}{${number(d.poles)}}=${resultNumber(calc.results[1].value)}\text{ rpm}`}],[{tex:RT_TEX`n=${resultNumber(calc.results[1].value)}·(1−\frac{${d.motorType==="synchronous"?0:number(d.slip)}}{100})=${resultNumber(calc.results[0].value)}\text{ rpm}`}]]:calc.steps?rtStepParts(calc.steps):[];
 const safety=t.id==="CC-01"?"Predimensionamiento: la sección no es definitiva. Verifica la protección, el cortocircuito y las condiciones reales.":t.id==="TE-10"?"Estimación simplificada; no define capacidad de corte.":"";
 return {id:t.id,name:t.name,area:navAreaOf(t.area).name+" · Rev. E9",date:new Date().toLocaleDateString("es-CL",{timeZone:"America/Santiago"}),inputs,results:calc.results.map(r=>[r.label,String(resultNumber(r.value))+(r.unit?" "+r.unit:"")]),formula:formulaText(t,calc),formulaTex:math.formulas,formulaNotes:math.notes,steps,formulaHeading:["CC-02","CC-03"].includes(t.id)?"Criterio técnico":"Fórmula utilizada",notes:[safety,guide.meaning,calc.note,t.note].filter(Boolean),references:officialReferences(t)};
}
function downloadReport(report){
 const data=buildCalculationPdf(report),url=URL.createObjectURL(new Blob([data],{type:"application/pdf"}));
 const a=document.createElement("a");a.href=url;a.download="RT-Calculadora-"+report.id+".pdf";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}

let circuitObserver;
const background=document.getElementById("circuit-background");
  function setup(canvas){
    const rect=canvas.getBoundingClientRect(),ratio=Math.min(devicePixelRatio||1,2);
    if(!rect.width||!rect.height)return null;
    const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext('2d');if(!ctx)return null;
    ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,rect.width,rect.height);
    return {ctx,rect};
  }
  function line(ctx,points,radius=0){
    ctx.beginPath();ctx.moveTo(...points[0]);
    for(let i=1;i<points.length-1;i++){
      const a=points[i-1],b=points[i],c=points[i+1];
      const ba=Math.hypot(a[0]-b[0],a[1]-b[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
      const r=Math.min(radius,ba/2,bc/2);
      if(!r){ctx.lineTo(...b);continue;}
      ctx.lineTo(b[0]+(a[0]-b[0])*r/ba,b[1]+(a[1]-b[1])*r/ba);
      ctx.quadraticCurveTo(...b,b[0]+(c[0]-b[0])*r/bc,b[1]+(c[1]-b[1])*r/bc);
    }
    ctx.lineTo(...points[points.length-1]);
  }
  function drawBoard(){
    const setupResult=setup(background);if(!setupResult)return;
    const {ctx,rect:{width:w,height:h}}=setupResult;
    const light=document.body.classList.contains('light');
    // Cada grupo reproduce pistas de placa en las orillas, sin interferir con los controles.
    const gap=10, scale=Math.min(w/1250,1.3);
    const groups=[
      {n:4,anchor:[.54*w,0],points:[[0,0],[35,32],[182,32],[215,-1]]},
      {n:5,anchor:[w,.29*h],points:[[0,0],[-29,0],[-49,22],[-49,98],[-86,136],[-143,136]]},
      {n:4,anchor:[0,.25*h],points:[[0,0],[14,-14],[14,-55],[39,-80],[39,-112]]},
      {n:5,anchor:[0,.76*h],points:[[0,0],[18,18],[18,65],[53,100],[201,100],[243,58],[270,58]]},
      {n:4,anchor:[.48*w,h],points:[[0,0],[39,-37],[140,-37],[177,0]]},
      {n:3,anchor:[w,.86*h],points:[[0,0],[-26,24],[-95,24],[-133,62],[-190,62]]}
    ];
    for(const g of groups){
      for(let i=0;i<g.n;i++){
        const d=i*gap*scale;
        const p=g.points.map(([x,y],j)=>[g.anchor[0]+x*scale+(g.anchor[0]===w?-d:d),g.anchor[1]+y*scale+(g.anchor[1]===h?-d:d)]);
        line(ctx,p,2);ctx.lineWidth=5;ctx.strokeStyle=light?'#648ca318':'#1c41524a';ctx.stroke();
        line(ctx,p,2);ctx.lineWidth=1.3;ctx.strokeStyle=light?'#4d829c45':'#4f829f60';ctx.stroke();
        const tip=p[p.length-1];ctx.beginPath();ctx.arc(...tip,2.5,0,2*Math.PI);ctx.fillStyle=light?'#78a6bb66':'#416b83a0';ctx.fill();
      }
    }
  }

// Las pistas SVG conservan la geometría al redibujar y animan la luz sin
// repintar el fondo ni consultar posiciones en cada cuadro.
function drawToolCircuit(){
 drawBoard();
 const workspace=document.querySelector(".didactic-workspace"),svg=workspace?.querySelector(".tool-circuit");
 if(!svg)return;
 const chip=workspace.querySelector(".chip-shell"),rect=workspace.getBoundingClientRect();
 const all=[...workspace.querySelectorAll(".input-panel form>.fields>.field")];
 const visible=all.filter(f=>!f.hidden);
 const rightmost=Math.max(...visible.map(f=>f.getBoundingClientRect().right));
 const edge=visible.filter(f=>Math.abs(f.getBoundingClientRect().right-rightmost)<2);
 const numeric=edge.filter(f=>f.querySelector("input[type=number]"));
 const fields=chip&&innerWidth>1000?(numeric.length>=2?numeric:edge).slice(0,2):[];
 all.forEach(field=>field.classList.toggle("wired",fields.includes(field)));
 const paths=fields.flatMap((field,i)=>{
  const terminal=field.querySelector(".module-terminal"),contact=chip.querySelectorAll(".chip-contacts span")[i];
  if(!terminal||!contact)return [];
  const a=terminal.getBoundingClientRect(),b=contact.getBoundingClientRect();
  const x1=a.x+a.width/2-rect.left,y1=a.y+a.height/2-rect.top,x2=b.x+b.width/2-rect.left,y2=b.y+b.height/2-rect.top;
  if(x2-x1<15)return [];
  const mid=x1+(x2-x1)*(.40+i*.17),radius=Math.min(25,(x2-x1)*.20,Math.abs(y2-y1)/2);
  // Curvas tangentes: cuando las alturas son casi iguales, se usa una S suave.
  const d=Math.abs(y2-y1)<32
   ? `M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`
   : `M ${x1} ${y1} H ${mid-radius} Q ${mid} ${y1} ${mid} ${y1+Math.sign(y2-y1)*radius} V ${y2-Math.sign(y2-y1)*radius} Q ${mid} ${y2} ${mid+radius} ${y2} H ${x2}`;
  return [{d,i}];
 });
 const key=JSON.stringify([rect.width,rect.height,paths]);
 if(svg.dataset.geometry===key)return;
 svg.dataset.geometry=key;
 svg.setAttribute("viewBox",`0 0 ${rect.width} ${rect.height}`);
 svg.innerHTML='<defs><filter id="wire-bloom" filterUnits="userSpaceOnUse" x="-25" y="-25" width="'+(rect.width+50)+'" height="'+(rect.height+50)+'"><feGaussianBlur stdDeviation="3.2"/></filter><filter id="wire-soft" filterUnits="userSpaceOnUse" x="-25" y="-25" width="'+(rect.width+50)+'" height="'+(rect.height+50)+'"><feGaussianBlur stdDeviation="1.2"/></filter></defs>'+paths.map(({d,i})=>'<g class="wire wire-'+i+'">'+['halo','edge','core','pulse-glow','pulse-soft','pulse-core'].map(layer=>'<path class="wire-'+layer+'" pathLength="100" d="'+d+'"/>').join("")+'</g>').join("");
}

function showTool(t){
 circuitObserver?.disconnect();
 document.body.classList.toggle('dense-tool',t.fields.filter(f=>!f.advanced).length>=4);
 const a=areaById(t.area);crumb.textContent=navAreaOf(t.area).name+" / "+(["me","te"].includes(t.area)?a.short+" / ":"")+t.name;
 const values=state[t.id]||Object.fromEntries(t.fields.map(f=>[f.key,f.value]));
 const advanced=t.fields.filter(f=>f.advanced);
 const guide=DIDACTIC[t.id]||{};
 const fixed=t.fixedMaterial?'<div class="fixed-material"><span>Material fijo</span><strong>'+html(t.fixedMaterial)+'</strong></div>':"";
 const extra=advanced.length?'<div class="assumption-box"><button id="openAdvanced" type="button" class="advanced-trigger" aria-haspopup="dialog"><span>Parámetros adicionales</span><span>Editar ↗</span></button><p id="advancedStatus" class="advanced-status">'+(t.id==="CC-01"?"Protección y cortocircuito: pendientes si no ingresas datos reales.":"Valores de referencia editables.")+'</p><dialog id="advanced" class="parameter-dialog" aria-labelledby="advancedTitle"><div class="parameter-dialog-header"><div><h2 id="advancedTitle">Parámetros adicionales</h2><p>Revisa los valores de referencia y ajusta los datos de tu proyecto.</p></div><button class="close-parameters" id="closeAdvanced" type="button" aria-label="Cerrar parámetros">×</button></div><div id="assumptionValues" class="assumption-values">'+assumptionsText(t,values)+'</div><div class="fields advanced-fields">'+advanced.map(f=>fieldMarkup(f,values[f.key],t.id)).join("")+'</div><div class="parameter-dialog-actions"><button type="button" id="doneAdvanced" class="gold-button">Listo</button></div></dialog></div>':"";
 view.innerHTML='<div class="page-title calc-title intro circuit-intro"><div class="intro-copy"><div class="title-row"><h1>'+html(t.name)+'</h1><a class="catalog-back" href="'+href(navAreaOf(t.area).id)+'" aria-label="Volver al catálogo de '+html(navAreaOf(t.area).name)+'">← Volver</a></div><p>'+html(guide.question||t.desc)+'</p></div></div><div class="tool-grid didactic-workspace workspace circuit-workspace"><svg class="tool-circuit circuit-connections" aria-hidden="true" focusable="false"></svg><section class="panel inputs input-panel"><h2 class="sr-only">Datos de entrada</h2><form id="calcForm" class="'+(t.id==="FV-12"?"load-form":"")+'" novalidate>'+fixed+'<div class="fields">'+t.fields.filter(f=>!f.advanced).map(f=>fieldMarkup(f,values[f.key],t.id)).join("")+'</div>'+extra+'<div class="calculation-actions"><button class="gold-button" type="submit"><span class="calc-icon" aria-hidden="true"></span> Calcular</button><div class="result-actions action-pdf"><button type="button" class="print-button" id="pdf" title="Descargar informe de cálculo en formato PDF"><span class="pdf-icon" aria-hidden="true"></span> Guardar PDF</button></div></div><div class="entry-meta"><p class="sample-note">Valores de ejemplo. Sustitúyelos por los datos de tu equipo.</p><button type="button" class="subtle-btn" id="reset">Restablecer</button></div></form></section><section class="panel output result-panel"><h2 class="sr-only" id="resultTitle">Resultado</h2><div id="results" aria-live="polite"></div></section></div><details class="learning"><summary class="learning-trigger"><span>Quiero aprender más sobre esto</span><span class="learning-chevron" aria-hidden="true"></span></summary><div id="learning-content"></div></details><details class="technical-section"><summary>Alcance técnico'+(officialReferences(t).length?" y referencias":"")+'</summary><div id="technical"></div></details>';
 const form=document.querySelector("#calcForm");const apply=()=>renderResults(t,form);
 const advDialog=form.querySelector("#advanced");
 const openAdvanced=()=>{if(advDialog&&!advDialog.open)advDialog.showModal()};
 const closeAdvanced=()=>{if(advDialog?.open)advDialog.close()};
 if(advDialog){
  form.querySelector("#openAdvanced").onclick=openAdvanced;
  form.querySelector("#closeAdvanced").onclick=closeAdvanced;
  form.querySelector("#doneAdvanced").onclick=closeAdvanced;
 }

 if(form.elements.poles){const poles=form.elements.poles,group=document.createElement("div");group.className="quick-poles";group.setAttribute("aria-label","Número de polos habitual");for(const n of [2,4,6,8]){const b=document.createElement("button");b.type="button";b.textContent=n;b.addEventListener("click",()=>{poles.value=n;poles.dispatchEvent(new Event("input",{bubbles:true}))});group.append(b)}poles.closest(".field-box").after(group);const sync=()=>{for(const b of group.children)b.setAttribute("aria-pressed",String(Number(poles.value)===Number(b.textContent)))};form.addEventListener("input",sync);form.addEventListener("reset",sync);sync();}

 form.addEventListener("input",e=>{if(e.target.name==="method"&&e.target.value==="manual")openAdvanced();apply()});form.addEventListener("submit",e=>{e.preventDefault();apply();const invalid=form.querySelector("[aria-invalid=true]");if(invalid){const details=invalid.closest("details");if(details)details.open=true;if(invalid.closest("dialog"))openAdvanced();invalid.focus();return;}if(window.matchMedia("(max-width: 900px)").matches)document.querySelector(".result-panel").scrollIntoView({behavior:"smooth",block:"start"});});
 document.querySelector("#reset").onclick=()=>{for(const f of t.fields)form.elements[f.key].value=f.value;closeAdvanced();form.dispatchEvent(new Event("input"));};
 document.querySelector("#pdf").onclick=()=>{try{const d=readFields(t,form),calc=t.calculate(d);if(!calc?.results?.length||calc.results.some(r=>typeof r.value==="number"&&!Number.isFinite(r.value)))throw Error("Revisa los datos.");downloadReport(calculationReport(t,d,calc))}catch(e){alert("No se pudo generar el PDF. "+e.message)}};apply();
 circuitObserver=new ResizeObserver(()=>requestAnimationFrame(drawToolCircuit));circuitObserver.observe(document.querySelector(".didactic-workspace"));
}
function showReferences(){
 crumb.textContent="Calculadora eléctrica / Referencias técnicas";
 const docLink=(label,doc)=>'<a class="ric-doc" href="'+html(doc.url)+'" target="_blank" rel="noopener noreferrer"><span class="ric-number">'+html(label)+'</span><span class="ric-title">'+html(doc.title)+'</span><span class="ric-download">PDF <span aria-hidden="true">↗</span></span></a>';
 const rows=RIC_DOCUMENTS.map(doc=>docLink("RIC "+String(doc.number).padStart(2,"0"),doc)).join("");
 const solarRows=SOLAR_DOCS.map(doc=>docLink(doc.number,doc)).join("");
 view.innerHTML='<div class="reference-heading"><div><h2>Biblioteca técnica</h2><p>Documentos oficiales y esquemas de consulta de RT POWER.</p></div><a class="reference-link" href="'+SEC_RIC_INDEX+'" target="_blank" rel="noopener noreferrer">Catálogo oficial SEC <span aria-hidden="true">↗</span></a></div>'
 +'<div class="reference-toolbar"><div class="reference-tabs" role="group" aria-label="Tipo de referencia"><button type="button" data-ref="ric" aria-pressed="true">Pliegos RIC <span>19</span></button><button type="button" data-ref="rgr" aria-pressed="false">Instructivos RGR <span>'+SOLAR_DOCS.length+'</span></button><button type="button" data-ref="diagrams" aria-pressed="false">Diagramas eléctricos</button></div><label class="reference-search"><span aria-hidden="true">⌕</span><input id="referenceSearch" type="search" placeholder="Buscar documento…" aria-label="Buscar documento técnico"></label></div>'
 +'<section class="panel ric-panel reference-pane" data-pane="ric"><div class="ric-panel-head"><div><h3>Pliegos técnicos RIC</h3><p>Reglamento de seguridad de las instalaciones de consumo de energía eléctrica · Chile</p></div><span class="document-count" aria-live="polite">19 documentos</span></div><div class="ric-grid">'+rows+'</div><p class="reference-empty" hidden>No encontramos documentos con esa búsqueda.</p><p class="ric-footnote">Fuente: Superintendencia de Electricidad y Combustibles (SEC). Cada PDF se abre en una pestaña nueva. Consulta el catálogo oficial para verificar modificaciones posteriores.</p></section>'
 +'<section class="panel ric-panel reference-pane" data-pane="rgr" hidden><div class="ric-panel-head"><div><h3>Fotovoltaica y baterías · instructivos RGR</h3><p>Documentación técnica de la SEC.</p></div><a class="reference-link" href="'+RGR_INDEX+'" target="_blank" rel="noopener noreferrer">Catálogo SEC TE4 ↗</a></div><div class="ric-grid">'+solarRows+'</div><p class="reference-empty" hidden>No encontramos documentos con esa búsqueda.</p><div class="solar-links resource-links"><a href="'+SOLAR_EXPLORER+'" target="_blank" rel="noopener noreferrer">Explorador Solar · Ministerio de Energía ↗</a><a href="'+RGR_BESS+'" target="_blank" rel="noopener noreferrer">Portal SEC de almacenamiento (BESS) ↗</a></div><p class="ric-footnote">Fuente: SEC. RGR 01/2024 v.8, RGR 02/2024 v.11 y RGR 06/2024 v.4. Revisa el alcance de cada documento y sus modificaciones posteriores.</p></section>'
 +'<div class="reference-pane" data-pane="diagrams" hidden>'+diagramLibraryMarkup()+'</div>';
 bindDiagramLibrary();
 const searchBox=view.querySelector("#referenceSearch"),searchLabel=searchBox.closest("label"),buttons=[...view.querySelectorAll("[data-ref]")],panes=[...view.querySelectorAll("[data-pane]")];
 let active="ric";
 const filter=()=>{
  const pane=panes.find(p=>p.dataset.pane===active),q=normalized(searchBox.value.trim());
  if(active==="diagrams")return;
  const docs=[...pane.querySelectorAll(".ric-doc")];let count=0;
  for(const doc of docs){doc.hidden=!normalized(doc.textContent).includes(q);if(!doc.hidden)count++}
  pane.querySelector(".reference-empty").hidden=count>0;
  const label=pane.querySelector(".document-count");if(label)label.textContent=count+" de "+docs.length+" documentos";
 };
 for(const button of buttons)button.onclick=()=>{
  active=button.dataset.ref;
  buttons.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
  panes.forEach(p=>p.hidden=p.dataset.pane!==active);
  searchBox.value="";searchLabel.hidden=active==="diagrams";filter();
 };
 searchBox.addEventListener("input",filter);
 view.insertAdjacentHTML("beforeend",'<details class="panel reference ric-scope"><summary>Propiedad intelectual y uso de referencias</summary><p>Las herramientas de cálculo y su presentación son desarrolladas por RT POWER SpA. Los documentos normativos de la SEC y el Explorador Solar del Ministerio de Energía se proporcionan mediante enlaces a sus fuentes originales. Las referencias normativas se identifican por pliego, numeral o tabla cuando corresponde; las fórmulas generales son modelos de cálculo y no constituyen certificaciones.</p><p>Los resultados constituyen herramientas de apoyo a la ingeniería y no sustituyen la verificación normativa vigente ni el criterio del profesional responsable. Esta plataforma no está certificada ni patrocinada por la SEC.</p></details>');
}

function route(){circuitObserver?.disconnect();let r=getRoute();if(!byId(r)&&!navAreaOf(r)&&r!=="referencias"){r="cc";history.replaceState(null,"","#cc");}const t=byId(r),a=navAreaOf(r);topNav(r,t,a);if(t)showTool(t);else if(a)showArea(a);else if(r==="referencias")showReferences();searchResults.hidden=true;search.value="";document.title=(t?t.name:a?a.name:"Herramientas")+" | RT Calculadora";window.scrollTo({top:0,behavior:"instant"});requestAnimationFrame(drawToolCircuit);}
window.addEventListener("hashchange",route);
const normalized=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
search.addEventListener("input",()=>{const q=normalized(search.value.trim());if(!q){searchResults.hidden=true;return;}const matches=TOOLS.filter(t=>normalized(t.name+" "+t.id+" "+areaById(t.area).name+" "+t.desc+" "+(DIDACTIC[t.id]?.question||"")).includes(q));searchResults.innerHTML=matches.length?matches.map(t=>'<a class="search-result" href="'+href(t.id)+'">'+html(t.name)+'<small>'+html(areaById(t.area).name)+' · '+t.id+'</small></a>').join(""):'<div class="search-result">Sin coincidencias.</div>';searchResults.hidden=false;});
search.addEventListener("keydown",e=>{if(e.key==="Escape")searchResults.hidden=true;if(e.key==="Enter"){const first=searchResults.querySelector("a");if(first){e.preventDefault();location.hash=first.getAttribute("href");searchResults.hidden=true;search.blur();}}});
document.addEventListener("click",e=>{if(!e.target.closest(".search-shell"))searchResults.hidden=true;});
document.addEventListener("keydown",e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();search.focus();}if(e.key==="Escape")searchResults.hidden=true});
const themeToggle=document.querySelector("#theme-toggle");
const setTheme=light=>{document.documentElement.classList.toggle("light",light);document.body.classList.toggle("light",light);themeToggle.textContent=light?"☾":"☀";themeToggle.setAttribute("aria-label",light?"Cambiar a tema oscuro":"Cambiar a tema claro");try{localStorage.setItem("rt-tools-theme",light?"light":"dark")}catch{}};
let light=false;try{light=localStorage.getItem("rt-tools-theme")==="light"}catch{}setTheme(light);
themeToggle.addEventListener("click",()=>{setTheme(!document.documentElement.classList.contains("light"));drawToolCircuit()});
window.addEventListener("resize",drawToolCircuit);
route();
