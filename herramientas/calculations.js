"use strict";
const AREAS=[{id:"cc",name:"Conductores y canalizaciones",short:"Conductores",icon:"≋",description:"Diseño y verificación de instalaciones de baja tensión."},{id:"me",name:"Motores eléctricos",short:"Motores",icon:"Ⓜ",description:"Magnitudes eléctricas y desempeño mecánico."},{id:"te",name:"Transformadores eléctricos",short:"Transformadores",icon:"◎",description:"Relaciones, carga, potencia y parámetros eléctricos."}];
const TOOLS=[];
const n=(key,label,unit,value,min=0,max=Infinity,hint="")=>({key,label,unit,value,min,max,hint,type:"number"});
const sel=(key,label,options,value)=>({key,label,type:"select",options,value:value??options[0][0]});
const txt=(key,label,value="",hint="")=>({key,label,type:"textarea",value,hint});
const sys=(value="tri")=>sel("sys","Sistema eléctrico",[["tri","Trifásico equilibrado"],["mono","Monofásico"]],value);
const V=(value=380,label="Tensión (RMS)")=>n("v",label,"V",value,0.000001);
const I=(value=25,label="Corriente")=>n("i",label,"A",value);
const FP=(value=.9,key="fp",label="Factor de potencia")=>n(key,label,"",value,.000001,1);
const P=(value=15,label="Potencia activa")=>n("p",label,"kW",value);
const S=(value=100,label="Potencia aparente")=>n("s",label,"kVA",value,.000001);
const eta=(value=92)=>n("eta","Rendimiento","%",value,.000001,100);
const length=(value=50)=>n("l","Longitud unidireccional","m",value,.000001);
const temp=(value=70)=>({...sel("temp","Temperatura del conductor",[["30","30 °C"],["70","70 °C"]],String(value)),hint:"Temperatura del cable para el cálculo resistivo, no temperatura ambiente."});
const adv=field=>({...field,advanced:true});
const when=(field,predicate)=>({...field,when:predicate});
const reactance=()=>adv(n("x","Reactancia por conductor","Ω/km",.08,0,Infinity,"Valor orientativo. Usar la reactancia real del fabricante cuando esté disponible."));
const section=(value=6)=>n("a","Sección nominal","mm²",value,.000001);
const freq=()=>adv(n("f","Frecuencia","Hz",50,.000001,Infinity,"50 Hz por defecto; modificar si el equipo tiene otra frecuencia."));
const poles=()=>n("poles","Número de polos","",4,2,100,"Número par de polos.");
const speed=()=>n("rpm","Velocidad mecánica","rpm",1450,.000001);
const transV=(key="v",label="Tensión del lado considerado",value=400)=>n(key,label,"V",value,.000001,Infinity,"Tensión entre fases en trifásica.");
const phaseV=(key,label,val)=>n(key,label,"V",val,.000001,Infinity,"Tensión en cada devanado, no necesariamente tensión línea-línea.");
const mult=d=>d.sys==="tri"?Math.sqrt(3):1;
const dropMult=d=>d.sys==="tri"?Math.sqrt(3):2;
const rho=d=>.017241*(1+.00393*(Number(d.temp)-20));
const sin=fp=>Math.sqrt(Math.max(0,1-fp*fp));
const r=(label,value,unit="")=>({label,value,unit});
const out=(results,steps="",note="")=>({results,steps,note});
const round=x=>Number(x.toPrecision(7)).toLocaleString("es-CL",{maximumFractionDigits:6});
const f=(id,name,desc,fields,formula,calculate,note="",source="")=>TOOLS.push({id,area:id.slice(0,2).toLowerCase(),name,desc,fields,formula,calculate,note,source});
const check=(condition,message)=>{if(!condition)throw Error(message)};
const sizes=[1.5,2.5,4,6,10,16,25,35,50,70,95,120,150,185,240,300,400,500,630,800,1000];
const drop=(d,a=d.a)=>dropMult(d)*d.i*(rho(d)*1000/a*d.fp+d.x*sin(d.fp))*d.l/1000;
const RIC03="https://www.sec.cl/sitio-web/wp-content/uploads/2021/03/RIC-N03-Alimentadores-y-demanda-de-una-instalacion-V1.1-1.pdf";
const SEC="https://www.sec.cl/sitio-web/wp-content/uploads/2021/01/RIC-N04-Conductores-y-Canalizaciones.pdf";
const balanced="Modelo CA sinusoidal, carga equilibrada en trifásica y FP en atraso. Valores RMS; tensión entre fases para trifásica.";
const trafo="Modelo idealizado y régimen permanente. No sustituye la ficha técnica ni el ensayo del fabricante.";
const motor="Modelo en régimen permanente con FP y rendimiento suministrados por el usuario. Contrastar con placa y ficha del motor.";
const voltageNote="Estimación para conductor de cobre en régimen permanente. La temperatura de 30 °C representa un cable relativamente frío; usar 70 °C como referencia de servicio para PVC. Verificar resistencia y reactancia reales del fabricante; no constituye verificación integral.";
const dropFields=[sys(),V(),I(),length(),section(),temp(),FP(),reactance(),adv(n("lim","Caída máxima de diseño","%",3,.000001,3,"RIC 03, 5.1.3: máximo 3 %; comprobar también 5 % total hasta la carga."))];
// RIC N°04, tabla 4.4, servicio 70 °C, ambiente 30 °C. Secciones métricas comunes.
// A1: monopolares en ducto embutido. B1: monopolares en ducto/bandeja adosada.
// E: multiconductores al aire. Hasta tres conductores cargados, sin armadura ni sol directo.
const ric70=[
 [1.5,14,16,19],[2.5,18,21,24],[4,24,28,31],[6,31,36,43],
 [10,42,50,60],[16,56,68,80],[25,73,89,101],[35,89,110,126],
 [50,108,134,153],[70,136,171,196],[95,164,207,238],[120,188,239,276],
 [150,216,262,319],[185,245,296,364],[240,286,346,430],[300,328,394,497]
];
const methodField=()=>({...sel("method","Método de instalación (RIC 04)",[["B1","B1 · Ducto adosado a pared"],["A1","A1 · Ducto embutido en pared"],["E","E · Cable multiconductor al aire"],["manual","Otro · Ampacidades manuales"]],"B1"),full:true,hint:"A1/B1: conductores monopolares. E: multiconductor al aire. Seleccionar el método real."});
const ampSource=d=>{
 if(d.method==="manual"){
  if(!d.amp.trim())return null;
  return d.amp.trim().split(/\n+/).map(line=>{let [a,b,...rest]=line.trim().split(/[:;\t]+/);const s=Number((a||"").replace(",",".")),iz=Number((b||"").replace(",","."));check(!rest.length&&s>0&&iz>0&&Number.isFinite(s)&&Number.isFinite(iz),"Formato no válido. Usa una línea por sección: 6:40");return {s,iz};}).sort((a,b)=>a.s-b.s);
 }
 check(d.v<=1000,"La tabla RIC 04 integrada aplica hasta 1 kV CA. Usa otra fuente de ampacidades para el método manual.");
 const col={A1:1,B1:2,E:3}[d.method];
 return ric70.map(row=>({s:row[0],iz:row[col]}));
};
f("CC-01","Dimensionamiento de conductores","Predimensiona la sección comercial de cobre por corriente de carga, caída de tensión y sección mínima del circuito.",
[sys(),V(),I(25,"Corriente de carga"),length(),FP(),temp(),methodField(),sel("circuit","Tipo de tramo",[["feeder","Alimentador (mín. 4 mm²)"],["sub","Subalimentador (mín. 2,5 mm²)"],["light","Iluminación (mín. 1,5 mm²)"],["socket","Enchufes o mixto (mín. 2,5 mm²)"],["other","Otro circuito · mínimo de proyecto"]],"feeder"),
 reactance(),adv(n("lim","Caída máxima de diseño","%",3,.000001,3,"RIC 03, 5.1.3: máximo 3 %; comprobar también 5 % total hasta la carga.")),
 when(adv(n("min","Sección mínima de proyecto","mm²",2.5,.000001,Infinity,"Verificar RIC específico del circuito.")),d=>d.circuit==="other"),
 adv(n("in","Calibre de protección definido","A",0,0,Infinity,"0 = pendiente de definir. Si conoces la protección del proyecto, ingresa su calibre o ajuste.")),
 adv(sel("fault","Verificación de cortocircuito",[["no","Pendiente · sin datos de falla"],["yes","Verificar con datos reales"]],"no")),
 when(adv(n("isc","Corriente de cortocircuito real","kA","",.000001,Infinity,"Según estudio de cortocircuito del proyecto.")),d=>d.fault==="yes"),
 when(adv(n("t","Tiempo de despeje real","s","",.000001,5,"Según protección y corriente de falla. Si hay limitación de corriente, verificar I²t real.")),d=>d.fault==="yes"),
 when(adv(n("k","Constante adiabática k","A√s/mm²",115,.000001,Infinity,"Referencia cobre/PVC hasta 300 mm²; confirmar aislamiento y temperaturas.")),d=>d.fault==="yes"),
 adv(n("ft","Factor temperatura ambiente","",1,.000001,2,"1,00 supone ambiente de 30 °C para la tabla RIC integrada.")),
 adv(n("fg","Factor agrupamiento","",1,.000001,1,"1,00 supone hasta tres conductores cargados; verificar agrupamiento.")),
 when(adv(txt("amp","Capacidad de corriente manual (mm²: A)","","Introduce valores verificados por línea: sección:capacidad en A.")),d=>d.method==="manual")],
"ΔV = m · I · L · (R·FP + X·senφ)\nΔV% = 100 · ΔV / V\nSección según capacidad de corriente y mínimo normativo (RIC 04).",d=>{
 const protectionDefined=d.in>0,faultChecked=d.fault==="yes";
 check(!protectionDefined||d.in>=d.i,"El calibre de protección ingresado debe ser al menos igual a la corriente de carga.");
 if(faultChecked)check(Number.isFinite(d.isc)&&d.isc>0&&Number.isFinite(d.t)&&d.t>0&&d.t<=5&&Number.isFinite(d.k)&&d.k>0,"Ingresa la corriente de falla, el tiempo de despeje y la constante térmica reales.");
 const minSection=({feeder:4,sub:2.5,light:1.5,socket:2.5})[d.circuit]??d.min;
 const table=ampSource(d),limit=d.v*d.lim/100,requiredCurrent=protectionDefined?d.in:d.i;
 const kFor=a=>a>300&&d.k===115?103:d.k;
 const scFor=a=>faultChecked?d.isc*1000*Math.sqrt(d.t)/kFor(a):0;
 // A missing fault study must not set the preliminary section, nor be reported as verified.
 const pending=[!protectionDefined?"calibre y coordinación de la protección":"",!faultChecked?"cortocircuito y tiempo de despeje":""].filter(Boolean);
 const warning="Predimensionamiento, no selección definitiva. "+(pending.length?"Pendiente de verificar: "+pending.join("; ")+". ":"Verificar coordinación completa de la protección e I²t de fabricante. ")+(faultChecked?"El criterio térmico aplicado es adiabático (I²t aproximada); confirmar energía pasante, k y condiciones de protección. ":"")+"Confirma aislamiento, factores de instalación y el resto de requisitos antes de utilizar la sección."+(Number(d.temp)===30?" Caída calculada con conductor frío; verificar también a 70 °C.":"");
 if(!table)return out([r("Selección pendiente","Ingresa capacidad de corriente manual")],"",warning);
 const candidates=table.filter(a=>a.s>=minSection&&(!faultChecked||a.s>=scFor(a.s))&&drop(d,a.s)<=limit&&a.iz*d.ft*d.fg>=requiredCurrent);
 const pass=candidates[0];
 if(!pass)return out([r("Sin candidato","Revisa longitud, corriente y condiciones de instalación")],"",warning);
 const dv=drop(d,pass.s);
 const results=[r("Sección comercial preliminar",pass.s,"mm²"),r("Caída de tensión",dv/d.v*100,"%"),r("Sección mínima del circuito",minSection,"mm²")];
 const alternatives=[...new Set(candidates.slice(1).map(a=>a.s))].filter(a=>a>pass.s).slice(0,4);
 if(alternatives.length)results.push(r("Otras secciones candidatas",alternatives.map(a=>round(a)).join(" · ")+" mm²"));
 if(faultChecked)results.push(r("Sección térmica por falla",scFor(pass.s),"mm²"));
 results.push(r("Protección",protectionDefined?"Calibre considerado":"Pendiente"),r("Cortocircuito",faultChecked?"Criterio térmico considerado":"Pendiente"));
 return out(results,"",warning);
},"La tabla integrada cubre secciones métricas de 1,5–300 mm², cables de cobre sin armadura, servicio 70 °C, hasta 1 kV CA, sin radiación solar directa; ofrece A1, B1 y E. Otros montajes requieren tabla manual. RIC 04, 5.4: mínimo según tipo de circuito; RIC 03, 5.1.2–5.1.3: mínimo 4 mm² alimentador y 2,5 mm² subalimentador; comprueba también la caída total hasta el punto más desfavorable. El cálculo no verifica coordinación completa, resistencia mecánica, neutro/PE ni cumplimiento integral.",SEC);
f("CC-02","Selección del tipo de conductor","Tipos de cable de cobre de referencia según RIC 04, tabla 4.2.",[
 sel("use","Uso del cable",[["branch","Circuito fijo interior seco"],["feeder","Alimentador o subalimentador fijo"],["out","Exterior fijo"],["buried","Subterráneo"],["mobile","Conexión móvil / flexible"],["special","Ambiente húmedo, corrosivo o especial"]]),
 sel("fire","Condición frente a incendio",[["normal","Uso general"],["low","Baja emisión de humos / libre de halógenos"],["resistant","Circuito de seguridad resistente al fuego"]])
],"RIC 04 · tabla 4.2 y sección 7.9.6",d=>{
 let type,detail;
 if(d.fire==="resistant"&&d.use!=="mobile"&&d.use!=="special"){type="RZ1-K (AS+)";detail="Verificar resistencia al fuego exigida al sistema completo."}
 else if(d.use==="branch"){type=d.fire==="low"?"H07Z1-K":"H07V-K / H07Z1-K";detail="Para circuito fijo seco en ducto o moldura apropiada; H07Z1 no para alimentadores ni subalimentadores."}
 else if(["feeder","out","buried"].includes(d.use)){type=d.fire==="low"?"RZ1-K":"RV-K / RZ1-K";detail="Cable con cubierta para instalación fija; confirmar aptitud específica de exposición, montaje y tensión."+(d.use==="buried"?" No utilizar H07V, H07Z1, THHN ni THWN de uso seco/húmedo en el caso general (7.9.6).":"")}
 else {type="Selección específica del fabricante"; detail="Consultar condiciones de uso de tabla 4.2, flexibilidad, cubierta y certificados."}
 return out([r("Tipo de cable a evaluar",type),r("Criterio de uso",detail)],"Seleccionar designación según condiciones de uso de la tabla 4.2. Comprobar tensión asignada, sección y canalización compatible.","La recomendación no sustituye certificación del cable, condiciones de uso de cada variante ni las exigencias especiales de incendio.");
},"Se muestran familias de referencia, no una aprobación de producto. Revisar RIC específicos del emplazamiento.",SEC);
// RIC 04: dimensiones tabuladas. Filas: calibre, diámetro exterior del cable,
// área ocupada del cable, diámetro nominal mínimo del ducto para 1..5 cables.
const ductMetricHome=[
[1.5,3,7,16,16,16,20,20],[2.5,3.7,11,16,16,20,20,20],[4,4.2,14,16,16,20,20,25],
[6,4.7,18,16,16,20,25,25],[10,6.2,30,16,20,25,32,32],[16,7.3,41,20,25,32,40,40],
[25,9,64,20,32,40,40,50],[35,10.1,80,25,32,40,50,50],[50,11.9,112,32,40,50,63,63],
[70,13.9,151,32,50,63,63,75],[95,15.9,198,40,50,63,75,100],[120,17.6,243,40,63,75,100,100],
[150,19.6,301,50,63,75,100,100],[185,22,380,50,75,100,100,125],[240,24.7,478,63,100,100,125,125]];
const ductMetricPower=[
[1.5,5.7,26,16,16,16,20,25],[2.5,6.2,30,16,20,20,32,32],[4,6.6,35,16,25,25,32,40],
[6,7.2,41,16,25,32,32,40],[10,8.2,53,20,32,32,40,50],[16,9.3,67,25,32,40,50,50],
[25,10.9,94,25,40,50,50,63],[35,12,113,32,40,50,63,63],[50,13.6,145,32,50,63,63,75],
[70,15.7,192,40,50,63,75,75],[95,17.4,238,40,63,75,100,100],[120,19.3,292,50,63,75,100,100],
[150,21.4,360,50,75,100,100,125],[185,23.8,443,63,75,100,125,125],[240,26.4,545,63,100,125,125,150]];
const ductBuried=[
[1.5,5.7,26,25,25,25,32,32],[2.5,6.2,30,25,25,32,32,40],[4,6.6,35,25,32,40,40,40],
[6,7.2,41,32,32,50,50,50],[10,8.2,53,40,50,63,63,63],[16,9.3,67,50,50,63,63,63],
[25,10.9,94,63,63,75,75,75],[35,12,113,63,75,75,90,90],[50,13.6,145,75,75,90,90,110],
[70,15.7,192,90,90,110,110,110],[95,17.4,238,110,110,110,140,140],[120,19.3,292,140,140,160,160,160],
[150,21.4,360,160,160,180,180,180],[185,23.8,443,180,180,180,180,200],[240,26.4,545,225,225,225,225,250]];
const ductAwgHome=[
["14",3,6.9,16,16,16,20,20],["12",3.5,9.4,16,16,20,20,20],["10",4.3,14.8,16,16,20,20,25],
["8",5.5,23.9,16,25,25,25,32],["6",6.4,32.4,16,25,25,32,32],["4",8.3,53.7,20,32,32,40,50],
["2",9.7,73.9,25,32,40,50,50],["1",11.1,96.8,25,40,50,50,63],["1/0",12.1,114.4,32,40,50,63,63],
["2/0",13.1,135.6,32,50,63,63,75],["3/0",14.3,161.2,32,50,63,75,75],["4/0",15.7,193.5,40,50,63,75,100],
["250",17.4,237.6,40,63,75,100,100],["300",18.6,271.1,50,63,75,100,100],
["350",19.8,308.4,50,63,75,100,100],["400",20.9,343.3,50,75,100,100,125],["500",23.1,418.4,63,75,100,125,125],
["600",27.1,575.9,63,100,125,125,150],["750",29.4,677.4,75,100,125,150,150]];
const ductAwgPower=[
["14",5.5,24,16,16,20,25,32],["12",5.9,27,16,20,25,32,32],["10",6.6,34,16,25,32,32,40],
["8",7.4,43,20,25,32,40,40],["6",8.4,55,20,32,40,40,50],["4",10,79,25,32,40,50,50],
["2",11.5,104,32,40,50,63,63],["1",12.6,125,32,40,50,63,63],["1/0",13.7,147,32,50,63,63,75],
["2/0",15.1,179,40,50,63,75,75],["3/0",16.3,209,40,63,75,75,100],["4/0",18.2,260,50,63,75,100,100],
["250",19.4,296,50,63,100,100,100],["300",20.7,335,50,75,100,100,125],["350",22.9,412,63,75,100,125,125],
["400",24.4,468,63,100,100,125,125],["500",27.9,611,63,100,125,125,150],["600",30,707,75,100,125,150,150],
["750",32.9,850,75,125,150,150,175],["1000",38.8,1182,100,125,150,175,200]];
const ductTables={
 home:{num:"4.17",rows:ductMetricHome},awgHome:{num:"4.18",rows:ductAwgHome},
 power:{num:"4.19",rows:ductMetricPower},awgPower:{num:"4.20",rows:ductAwgPower},
 buried:{num:"4.29",rows:ductBuried}
};
const ductMode=sel("mode","Tipo de cálculo",[
 ["home","Tubería · H07V / H07Z1 (mm²)"],["power","Tubería · RV / RZ1 (mm²)"],
 ["awgHome","Tubería · THHN / THWN (AWG)"],["awgPower","Tubería · RV / RZ1 (AWG / kcmil)"],
 ["buried","Tubería subterránea · sección métrica"],["real","Verificar tubería · diámetros reales"],
 ["buriedReal","Verificar tubería subterránea · diámetros reales"],["cabinet","Unión de gabinetes ≤ 1 m · diámetros reales"],
 ["tray","Bandeja o moldura · ocupación real"]
],"home");
const isMetric=d=>["home","power","buried"].includes(d.mode);
const isAwg=d=>["awgHome","awgPower"].includes(d.mode);
const isActual=d=>!ductTables[d.mode];
const metricSize=sel("a","Sección del conductor",ductMetricHome.map(x=>[String(x[0]),round(x[0])+" mm²"]),"6");
const awgSize=sel("awg","Calibre del conductor",ductAwgPower.map(x=>[x[0],x[0]+(Number(x[0])>=250?" kcmil":" AWG")]),"10");
const ductScope="La selección por tablas usa cables de igual sección y familia, de 1 a 5 unidades. Contar también PE y neutro si están en el ducto. Verificar diámetro interior real, datos de fabricante, tendido, radios de curvatura y corrección térmica. Para tuberías en tramos rectos respetar registros cada 15 m (7.16.1.7); condiciones de uso de tablas según 7.16.1.13. Para más cables o diámetros distintos usar verificación geométrica, sin sustituir las tablas cuando apliquen.";
f("CC-03","Selección del tipo de canalización","Cruza compatibilidad del cable y situación del montaje (RIC 04, tablas 4.8 y 4.9).",[
 sel("cable","Tipo de conductor",[["single","Aislado sin cubierta exterior"],["unipolar","Unipolar con cubierta exterior"],["multi","Multipolar con cubierta exterior"]]),
 sel("situation","Situación de instalación",[["surface","Montaje superficial"],["embedded","Empotrado en estructuras"],["shaft","Shaft accesible"],["hidden","Shaft no accesible"],["channel","Canaleta"],["buried","Subterránea"],["air","Aérea"]])
],"Cruce de admisibilidad: RIC 04, tablas 4.8 y 4.9",d=>{
 // Subconjunto de sistemas usuales para cables aislados, no barras ni líneas desnudas.
 const cable={single:["duct","molding","pillar","insulators"],unipolar:["fixed","duct","molding","pillar","tray","supports"],multi:["loose","fixed","duct","molding","pillar","tray","supports"]}[d.cable];
 const situation={surface:["fixed","duct","molding","pillar","tray","insulators"],embedded:["loose","fixed","duct"],shaft:["loose","fixed","duct","molding","tray"],hidden:["loose","duct"],channel:["loose","fixed","duct","molding","tray"],buried:["loose","duct"],air:["supports","insulators"]}[d.situation];
 const names={loose:"Sin fijación",fixed:"Fijación directa",duct:"Tubería eléctrica",molding:"Moldura o bandeja liviana",pillar:"Pilar de servicio",tray:"Escalerilla / bandeja pesada / canastillo",supports:"Cables sobre soportes",insulators:"Conductores sobre aisladores"};
 let common=situation.filter(x=>cable.includes(x));
 // En suelo no se aceptan cables solo para ambientes secos/húmedos (7.9.6).
 if(d.situation==="buried"&&d.cable==="single")common=[];
 // 7.6.1 limita los cables sobre soportes a multiconductores específicos.
 if(d.cable!=="multi")common=common.filter(x=>x!=="supports");
 const preferred=common.includes("duct")?"duct":common.includes("tray")?"tray":common[0];
 const other=common.filter(x=>x!==preferred).map(x=>names[x]).join(" · ");
 const caveat=d.situation==="buried"?"Usar cable certificado para enterramiento; ducto según 7.16.7 y tabla 4.28, diámetro mínimo 25 mm.":d.cable==="single"?"En moldura usar cierre y protección IP exigidos por la nota de tabla 4.8. Para aisladores, consultar 7.3.":d.situation==="air"?"En cables sobre soportes, usar multiconductores RV, RV-K o RZ1-K según 7.6.1.":"Comprobar condiciones de montaje y ambiente antes de elegir.";
 return out([r("Alternativa a evaluar",preferred?names[preferred]:"Sin alternativa dentro del alcance"),...(other?[r("Otras alternativas según tablas",other)]:[]),r("Base normativa","RIC 04 · tablas 4.8 y 4.9")],"Se intersectan los sistemas admisibles por el cable y por su situación. "+caveat,"No constituye certificación: revisar condiciones particulares de los capítulos 7.2–7.16, exposición ambiental, fuego, sujeción, protección mecánica y exigencias de otros RIC.");
}, "Selección de sistemas comunes para cables aislados. No abarca instalaciones especiales ni líneas de conductores desnudos.",SEC);
f("CC-04","Dimensionamiento de canalización","Selecciona diámetro nominal de tubería por tablas RIC o comprueba ocupación con dimensiones reales.",[
 {...ductMode,full:true},when(metricSize,isMetric),when(awgSize,d=>d.mode==="awgPower"),when(sel("awgHome","Calibre del conductor",ductAwgHome.map(x=>[x[0],x[0]+(Number(x[0])>=250?" kcmil":" AWG")]),"10"),d=>d.mode==="awgHome"),
 n("count","Cantidad de cables","",3,1,10000,"Incluye todos los cables del haz, incluido PE si corresponde."),
 when(n("dia","Diámetro exterior de cada cable","mm",8,.001),isActual),
 when(adv(n("count2","Cantidad adicional de cables","",0,0,10000,"Solo si hay cables de otro diámetro.")),isActual),
 when(adv(n("dia2","Diámetro exterior del segundo grupo","mm",5,.001)),d=>isActual(d)&&Number(d.count2)>0),
 when(n("duct","Diámetro interior real del ducto","mm",25,.001),d=>isActual(d)&&d.mode!=="tray"),
 when(n("width","Ancho útil de bandeja","mm",100,.001),d=>d.mode==="tray"),
 when(n("height","Altura útil de bandeja","mm",50,.001),d=>d.mode==="tray")
],"Ac = Σ(N × π × d² / 4)\nOcupación = 100 × Ac / Aútil\nAútil mínima = Ac / (f/100)",d=>{
 check(Number.isInteger(d.count),"La cantidad de cables debe ser entera.");
 const tab=ductTables[d.mode];
 if(tab){
  check(d.count<=5,"Las tablas integradas tienen columnas para 1 a 5 cables. Para más cables, usa verificación geométrica con diámetros reales.");
  const key=isMetric(d)?d.a:d.mode==="awgHome"?d.awgHome:d.awg,row=tab.rows.find(x=>String(x[0])===String(key));
  check(row,"Calibre no incluido en esta tabla; usa otra tabla o verificación con dimensiones reales.");
  const area=row[2]*d.count,fill=d.count===1?50:33;
  const min=Math.max(d.mode==="buried"?25:0,Math.sqrt(4*area/(Math.PI*fill/100)));
  return out([r("Diámetro nominal mínimo según tabla",row[2+d.count],"mm"),r("Tabla aplicada","RIC 04 · "+tab.num),r("Límite de ocupación (tabla 4.21)",fill,"%"),r("Diámetro interior mínimo por ocupación",min,"mm")],
   "Tabla "+tab.num+": sección/calibre "+key+"; "+d.count+" cables → Ø nominal "+row[2+d.count]+" mm.\nÁrea ocupada = "+d.count+" × "+round(row[2])+" = "+round(area)+" mm².\nØ interior mínimo por ocupación = "+round(min)+" mm.",
   "El diámetro nominal de tabla no es el diámetro interior. Comprueba el diámetro útil del producto y el diámetro exterior real de los cables; es posible necesitar un ducto mayor.");
 }
 check(Number.isInteger(d.count2),"La cantidad adicional debe ser entera.");
 const count=d.count+d.count2,area=Math.PI/4*(d.count*d.dia**2+d.count2*d.dia2**2);
 const tray=d.mode==="tray",buried=d.mode==="buriedReal",mixed=d.count2>0;
 const limit=tray?40:d.mode==="cabinet"?60:buried&&(count>10||mixed)?25:count===1?50:33;
 const source=tray?"7.7.9 / 7.10.19":buried&&(count>10||mixed)?"tabla 4.29 (nota)":"tabla 4.21";
 const useful=tray?d.width*d.height:Math.PI*d.duct**2/4,occupied=100*area/useful,minArea=area/(limit/100);
 const minD=Math.max(buried?25:0,Math.sqrt(4*minArea/Math.PI));
 const ok=occupied<=limit&&(!buried||d.duct>=25);
 return out([r("Ocupación geométrica",occupied,"%"),r("Límite RIC 04",limit,"%"),
 r(tray?"Área útil mínima":"Diámetro interior mínimo",tray?minArea:minD,tray?"mm²":"mm"),
 r("Criterio dimensional",ok?"Dentro del criterio de ocupación":"Supera el criterio dimensional"),r("Base normativa","RIC 04 · "+source)],
 "Área de cables = "+round(area)+" mm².\nOcupación = 100 × "+round(area)+" / "+round(useful)+" = "+round(occupied)+" %.\nLímite aplicable: "+limit+" %.",
 (tray?"Aplicable a molduras y bandejas, no escalerillas (7.11.16). ":"")+ (buried?"En ductos subterráneos, comprobar diámetro interior mínimo de 25 mm y tabla 4.29. ":"")+"Comprobación geométrica, no de tendido completo; verificar las dimensiones tabuladas y las condiciones del producto y montaje.");
},ductScope,SEC);
f("CC-05","Caída de tensión","Calcula caída de tensión en circuitos CA con R, X y temperatura.",dropFields,"ΔV = m·I·L·(R·FP + X·senφ)\nΔV% = 100·ΔV / V",d=>{const dv=drop(d);return out([r("Caída de tensión",dv/d.v*100,"%"),r("Caída en tensión",dv,"V"),r("Tensión estimada al final",d.v-dv,"V"),r("Criterio de caída del tramo",dv/d.v*100<=d.lim?"Dentro del límite seleccionado":"Excede el límite seleccionado")],"R = "+round(rho(d)*1000/d.a)+" Ω/km; L = "+round(d.l/1000)+" km.\nΔV = "+round(dropMult(d))+" × "+round(d.i)+" × "+round(d.l/1000)+" × ("+round(rho(d)*1000/d.a)+" × "+round(d.fp)+" + "+round(d.x)+" × "+round(sin(d.fp))+") = "+round(dv)+" V.",dv>=d.v?"Caída estimada igual o superior a la tensión de origen; el modelo lineal no es válido en esta condición.":"");},voltageNote+" RIC 03, 5.1.3: límite del tramo 3 % y caída total hasta el punto más desfavorable 5 %. Verificar acumulación de caídas.",RIC03);
function powerTool(id,name,system){f(id,name,"Calcula potencia activa, aparente y reactiva.",[V(system==="tri"?380:220),I(),FP()],(system==="tri"?"S = √3·V·I / 1000":"S = V·I / 1000")+"\nP = S·FP\nQ = S·√(1−FP²)",d=>{const m=system==="tri"?Math.sqrt(3):1,s=m*d.v*d.i/1000;return out([r("Potencia activa",s*d.fp,"kW"),r("Potencia aparente",s,"kVA"),r("Potencia reactiva (magnitud)",s*sin(d.fp),"kvar")],"S = "+round(m)+" × "+round(d.v)+" × "+round(d.i)+" / 1000 = "+round(s)+" kVA.\nP = "+round(s)+" × "+round(d.fp)+" = "+round(s*d.fp)+" kW.");},balanced)}
powerTool("CC-06","Potencia monofásica","mono");powerTool("CC-07","Potencia trifásica","tri");
f("CC-08","Corriente eléctrica","Obtiene corriente de diseño a partir de potencia activa.",[sel("sys","Sistema eléctrico",[["tri","Trifásico"],["mono","Monofásico"],["dc","Corriente continua"]]),V(),P(),when(FP(),d=>d.sys!=="dc")],"I = 1000·P / (m·V·FP)\nm = √3 en trifásico; 1 en monofásico y CC",d=>{const fp=d.sys==="dc"?1:d.fp;return out([r("Corriente",d.p*1000/(mult(d)*d.v*fp),"A")],"I = "+round(d.p*1000)+" / ("+round(mult(d))+" × "+round(d.v)+" × "+round(fp)+") A.");},"En CC se usa FP = 1; para potencia mecánica de un motor, utiliza la calculadora ME-01.");
const ambBands=[["5","5–10 °C"],["11","11–15 °C"],["16","16–20 °C"],["21","21–25 °C"],["26","26–30 °C"],["31","31–35 °C"],["36","36–40 °C"],["41","41–45 °C"],["46","46–50 °C"],["51","51–55 °C"],["56","56–60 °C"]];
const factors70=[1.22,1.17,1.12,1.06,1,.94,.87,.79,.71,.61,.50],factors90=[1.15,1.12,1.08,1.04,1,.96,.91,.87,.82,.76,.71];
const factorN=count=>count<=3?1:count<=6?.8:count<=24?.7:count<=42?.6:.5;
f("CC-09","Factores de corrección de conductores","Calcula ampacidad corregida en ducto o cable con RIC 04, tablas 4.6 y 4.7.",[
 n("iz","Ampacidad de referencia (tabla 4.4)","A",50,.000001),
 n("active","Conductores activos","",4,1,1000,"No contar PE; neutro de trifásico según 6.2.4."),
 sel("service","Temperatura de servicio del cable",[["70","70 °C"],["90","90 °C"]],"70"),
 sel("ambient","Temperatura ambiente",ambBands,"26")
],"Ic = It × fn × ft",d=>{
 check(Number.isInteger(d.active),"El número de conductores activos debe ser entero.");
 const index=ambBands.findIndex(x=>x[0]===d.ambient),fn=factorN(d.active),ft=(d.service==="70"?factors70:factors90)[index],iz=d.iz*fn*ft;
 return out([r("Ampacidad corregida",iz,"A"),r("Factor por cantidad de conductores (4.6)",fn),r("Factor de temperatura (4.7)",ft)],"Ic = "+round(d.iz)+" × "+round(fn)+" × "+round(ft)+" = "+round(iz)+" A.");
},"Aplicable a métodos no subterráneos de tabla 4.7 (70 °C: A1/B1/E; 90 °C: A1/A2/B1/B2/E), con agrupación en ducto o cable. Verificar método y restricciones de tabla 4.4.",SEC);
f("CC-10","Resistencia de conductores","Calcula resistencia teórica del cobre a partir de sección, longitud y temperatura.",[section(),length(),temp()],"R = ρ20·[1 + α·(T−20)]·L/S",d=>out([r("Resistencia de un conductor",rho(d)*d.l/d.a,"Ω"),r("Resistencia por km",rho(d)*1000/d.a,"Ω/km"),r("Resistividad a temperatura ingresada",rho(d),"Ω·mm²/m")],"R = "+round(rho(d))+" × "+round(d.l)+" / "+round(d.a)+" Ω."),"Modelo de resistividad idealizada en CC. Para cables reales emplear resistencia máxima del fabricante a la temperatura de operación.",SEC);
f("CC-11","Conversión de secciones","Convierte entre mm², AWG y kcmil.",[sel("mode","Unidad de entrada",[["mm","mm²"],["awg","AWG"],["kcmil","kcmil"]]),n("value","Valor de entrada","",6,-3,100000,"En AWG: 0 = 1/0, −1 = 2/0, −2 = 3/0, −3 = 4/0.")],"A(mm²) = 0,012668·92^((36−AWG)/19,5)\n1 kcmil ≈ 0,506707 mm²",d=>{check(d.mode==="awg"?d.value>=-3&&d.value<=40&&Number.isInteger(d.value):d.value>0,"Usa sección positiva o calibre AWG entero entre −3 y 40.");let a=d.mode==="mm"?d.value:d.mode==="kcmil"?d.value*.506707:.012668*92**((36-d.value)/19.5);const awg=36-19.5*Math.log(a/.012668)/Math.log(92);return out([r("Sección equivalente",a,"mm²"),r("Equivalencia",a/.506707,"kcmil"),r("AWG teórico",awg>=-3&&awg<=40?awg:"Fuera del rango AWG"),r("Calibre AWG comercial igual o mayor",awg>=-3&&awg<=40?(Math.floor(awg+1e-6)<=0?(1-Math.floor(awg+1e-6))+"/0":String(Math.floor(awg+1e-6))):"Fuera del rango")],"Conversión geométrica; no implica equivalencia de capacidad de corriente.");},"Los valores AWG teóricos no equivalen a una designación comercial certificada.");
f("CC-12","Pérdidas eléctricas en conductores","Estima pérdidas Joule en todos los conductores activos.",[sel("sys","Circuito",[["tri","Trifásico equilibrado"],["mono","Monofásico / CC (ida y retorno)"]]),I(),section(),length(),temp()],"R = ρ(T)·L/S\nPérdidas = N · I² · R",d=>{let res=rho(d)*d.l/d.a, N=d.sys==="tri"?3:2,p=N*d.i*d.i*res;return out([r("Pérdidas por efecto Joule",p,"W"),r("Pérdidas totales",p/1000,"kW"),r("Resistencia por conductor",res,"Ω")],"Pérdidas = "+N+" × "+round(d.i)+"² × "+round(res)+" = "+round(p)+" W.");},"Modelo resistivo en régimen permanente con conductores iguales. No incluye otros efectos de CA.");
f("ME-01","Corriente nominal","Estima corriente nominal a partir de potencia mecánica de placa.",[sys(),V(),P(15,"Potencia mecánica de salida"),eta(),FP()],"In = 1000·Pmec / (m·V·η·FP)",d=>{const a=d.p*1000/(mult(d)*d.v*d.eta/100*d.fp);return out([r("Corriente nominal estimada",a,"A"),r("Potencia activa de entrada",d.p/(d.eta/100),"kW")],"In = "+round(d.p*1000)+" / ("+round(mult(d))+" × "+round(d.v)+" × "+round(d.eta/100)+" × "+round(d.fp)+") = "+round(a)+" A.");},motor);
f("ME-02","Corriente de arranque","Estima la corriente a partir de la relación de arranque suministrada.",[I(30,"Corriente nominal de placa"),n("ratio","Factor Iarr / In","×",6,.000001,Infinity,"Ingresar relación de corriente de línea real para el método elegido, según fabricante o ensayo.")],"Iarr = In · Karr",d=>out([r("Corriente de arranque estimada",d.i*d.ratio,"A")],"Iarr = "+round(d.i)+" × "+round(d.ratio)+" = "+round(d.i*d.ratio)+" A."),"Usa el factor de corriente de línea del método real, indicado por fabricante o ensayo. El valor 6 es un ejemplo, no un valor universal.");
f("ME-03","Potencia activa","Calcula potencia eléctrica de entrada con tensión, corriente y FP.",[sys(),V(),I(),FP()],"P = m·V·I·FP / 1000",d=>out([r("Potencia activa eléctrica",mult(d)*d.v*d.i*d.fp/1000,"kW")],"P = "+round(mult(d))+" × "+round(d.v)+" × "+round(d.i)+" × "+round(d.fp)+" / 1000."),balanced);
f("ME-04","Potencia reactiva","Calcula magnitud de potencia reactiva de un motor.",[sys(),V(),I(),FP()],"Q = m·V·I·√(1−FP²) / 1000",d=>out([r("Potencia reactiva (magnitud)",mult(d)*d.v*d.i*sin(d.fp)/1000,"kvar")],"Q = "+round(mult(d))+" × "+round(d.v)+" × "+round(d.i)+" × "+round(sin(d.fp))+" / 1000."),balanced);
f("ME-05","Potencia aparente","Potencia aparente de alimentación del motor.",[sys(),V(),I()],"S = m·V·I / 1000",d=>out([r("Potencia aparente",mult(d)*d.v*d.i/1000,"kVA")],"S = "+round(mult(d))+" × "+round(d.v)+" × "+round(d.i)+" / 1000."),balanced);
function pfTool(id,name){f(id,name,"Determina FP a partir de las potencias activa y aparente.",[P(15),S(18)],"FP = P / S",d=>{check(d.p<=d.s,"La potencia activa no puede superar la potencia aparente.");return out([r("Factor de potencia",d.p/d.s),r("Ángulo de desfase (modelo sinusoidal)",Math.acos(d.p/d.s)*180/Math.PI,"°")],"FP = "+round(d.p)+" / "+round(d.s)+" = "+round(d.p/d.s)+".");},"El ángulo es válido para régimen sinusoidal; no distingue adelanto o atraso.")}
pfTool("ME-06","Factor de potencia");
f("ME-07","Velocidad del motor (RPM)","Calcula la velocidad síncrona y estima las revoluciones por minuto del eje de un motor de CA.",[
 sel("motorType","Tipo de motor",[["induction","Asíncrono (inducción)"],["synchronous","Síncrono"]],"induction"),
 n("f","Frecuencia de alimentación del motor","Hz",50,.000001,Infinity,"En Chile, 50 Hz es el valor de red habitual. Con variador, ingresa la frecuencia de salida hacia el motor."),
 poles(),
 when(n("slip","Deslizamiento del motor","%",3,0,100,"El 3 % es un ejemplo. Usa el deslizamiento correspondiente a la carga, indicado por fabricante o calculado a partir de la velocidad de placa."),d=>d.motorType==="induction")
],"ns = 120 · f / p\nn = ns · (1 − s/100)\nMotor síncrono en régimen: s = 0",d=>{
 check(Number.isInteger(d.poles)&&d.poles%2===0&&d.poles>=2&&d.poles<=100,"El número de polos debe ser entero, par y entre 2 y 100.");
 check(Number.isFinite(d.f)&&d.f>0,"Ingresa una frecuencia mayor que cero.");
 const ns=120*d.f/d.poles;
 const slip=d.motorType==="synchronous"?0:d.slip;
 check(Number.isFinite(slip)&&slip>=0&&slip<=100,"El deslizamiento debe estar entre 0 y 100 %.");
 const rpm=ns*(1-slip/100);
 return out([r(d.motorType==="synchronous"?"Velocidad del eje (síncrona)":"RPM estimadas del eje",rpm,"rpm"),r("Velocidad síncrona del campo",ns,"rpm"),r("Diferencia de velocidad",ns-rpm,"rpm")],
 "ns = 120 × "+round(d.f)+" / "+d.poles+" = "+round(ns)+" rpm. n = "+round(ns)+" × (1 − "+round(slip)+"/100) = "+round(rpm)+" rpm.",
 slip===100?"Deslizamiento de 100 %: rotor detenido; no representa operación normal.":"");
},"La velocidad del motor de inducción depende de la carga y del deslizamiento real. La estimación no sustituye la lectura de placa ni la medición con tacómetro. En un motor síncrono, el eje gira a la velocidad del campo cuando está sincronizado.");
f("ME-08","Deslizamiento","Compara la velocidad mecánica con la velocidad síncrona.",[freq(),poles(),speed()],"ns = 120·f/p\ns = (ns − n) / ns × 100",d=>{check(Number.isInteger(d.poles)&&d.poles%2===0,"El número de polos debe ser entero y par.");const ns=120*d.f/d.poles;return out([r("Deslizamiento",100*(ns-d.rpm)/ns,"%"),r("Velocidad síncrona",ns,"rpm"),r("Diferencia de velocidad",ns-d.rpm,"rpm")],"ns = "+round(ns)+" rpm; s = ("+round(ns)+" − "+round(d.rpm)+") / "+round(ns)+" × 100.",d.rpm>ns?"Deslizamiento negativo: operación supersíncrona, no corresponde a motorización asíncrona normal.":"");},"Modelo de máquina asíncrona.");
f("ME-09","Torque nominal","Calcula el par mecánico a partir de potencia de eje y rpm.",[P(15,"Potencia mecánica de eje"),speed()],"T = 1000·P / (2π·n/60)",d=>out([r("Torque de eje",d.p*1000/(2*Math.PI*d.rpm/60),"N·m")],"T = "+round(d.p*1000)+" / (2π × "+round(d.rpm)+" / 60)."),"La potencia debe ser la mecánica entregada por el eje, no la potencia eléctrica absorbida.");
f("ME-10","Rendimiento del motor","Determina rendimiento en función de las potencias de entrada y salida.",[n("pin","Potencia eléctrica de entrada","kW",16.3,.000001),n("pout","Potencia mecánica de salida","kW",15)],"η = 100·Psalida / Pentrada",d=>{check(d.pout<=d.pin,"La potencia de salida no puede superar a la de entrada.");return out([r("Rendimiento",100*d.pout/d.pin,"%"),r("Pérdidas totales",d.pin-d.pout,"kW")],"η = "+round(d.pout)+" / "+round(d.pin)+" × 100.");},"Rendimiento para el punto de operación indicado.");
f("ME-11","Potencia mecánica y eléctrica","Convierte potencia de eje entre kW y HP y estima potencia de entrada.",[sel("unit","Unidad de potencia de eje",[["kw","kW"],["hp","HP mecánico"]]),n("power","Potencia de eje","",15),eta()],"1 HP ≈ 0,7457 kW\nPentrada = Peje / η",d=>{const kw=d.unit==="hp"?d.power*.745699872:d.power;return out([r("Potencia mecánica",kw,"kW"),r("Potencia mecánica",kw/.745699872,"HP"),r("Potencia eléctrica de entrada",kw/(d.eta/100),"kW")],"Pentrada = "+round(kw)+" / "+round(d.eta/100)+" kW.");},"HP mecánico, no caballo de vapor métrico (CV).");
f("ME-12","Compensación del factor de potencia","Estima potencia reactiva capacitiva para corregir FP.",[P(30),FP(.8,"fpi","Factor de potencia inicial"),FP(.95,"fpf","Factor de potencia objetivo")],"Qc = P·[tan(arccos(FPi)) − tan(arccos(FPf))]",d=>{check(d.fpf>=d.fpi,"El FP objetivo debe ser igual o superior al inicial.");const q=d.p*(Math.tan(Math.acos(d.fpi))-Math.tan(Math.acos(d.fpf)));return out([r("Compensación capacitiva teórica",q,"kvar"),r("Potencia aparente antes",d.p/d.fpi,"kVA"),r("Potencia aparente después",d.p/d.fpf,"kVA")],"Qc = "+round(d.p)+" × ("+round(Math.tan(Math.acos(d.fpi)))+" − "+round(Math.tan(Math.acos(d.fpf)))+").");},"Estimación en régimen sinusoidal para carga inductiva. Evitar sobrecompensación y verificar diseño, maniobra y protección del banco.");
f("ME-13","Caída de tensión durante el arranque","Estima caída de tensión del tramo de cable durante el arranque.",[sys(),V(),I(150,"Corriente de línea de arranque"),length(),section(16),temp(),FP(.35,"fp","FP durante arranque"),reactance()],"ΔVarr = m·Iarr·L·(R·FP + X·senφ)",d=>{const dv=drop(d);return out([r("Caída de tensión estimada",dv/d.v*100,"%"),r("Caída en tensión",dv,"V"),r("Tensión de llegada estimada",d.v-dv,"V")],"R = "+round(rho(d)*1000/d.a)+" Ω/km; ΔVarr = "+round(dropMult(d))+" × "+round(d.i)+" × "+round(d.l/1000)+" × ("+round(rho(d)*1000/d.a)+" × "+round(d.fp)+" + "+round(d.x)+" × "+round(sin(d.fp))+").");},"Solo caída del tramo de cable de cobre con corriente y FP de arranque especificados. No incluye impedancia de red, caída del transformador ni comportamiento dinámico.");
f("ME-14","Consumo energético","Estima energía y costo de operación a potencia constante.",[P(15,"Potencia activa eléctrica"),n("h","Horas de operación por día","h",8,0,24),n("days","Días de operación","días",22,0,100000),adv(n("tariff","Tarifa de energía","CLP/kWh",150))],"E = P·h·d\nCosto = E·tarifa",d=>{const e=d.p*d.h*d.days;return out([r("Consumo energético",e,"kWh"),r("Energía diaria",d.p*d.h,"kWh"),r("Costo de energía",e*d.tariff,"CLP")],"E = "+round(d.p)+" × "+round(d.h)+" × "+round(d.days)+" = "+round(e)+" kWh.");},"No incluye cargos por demanda, impuestos, pérdidas adicionales ni variaciones de carga o tarifas.");
function transCurrent(id,name,side,v){f(id,name,"Obtiene corriente nominal a partir de kVA y tensión del devanado.",[sys(),S(500,"Potencia nominal del transformador"),transV("v","Tensión "+side,v)],"I = 1000·S / (m·V)",d=>out([r("Corriente nominal "+side,1000*d.s/(mult(d)*d.v),"A")],"I = "+round(d.s*1000)+" / ("+round(mult(d))+" × "+round(d.v)+") A."),trafo);}
transCurrent("TE-01","Corriente nominal primaria","primaria",13200);
transCurrent("TE-02","Corriente nominal secundaria","secundaria",400);
f("TE-03","Relación de transformación","Calcula relación ideal entre tensiones de devanado y espiras.",[phaseV("v1","Tensión devanado primario",13200),phaseV("v2","Tensión devanado secundario",400)],"a = V1 / V2 = N1 / N2",d=>out([r("Relación de transformación",round(d.v1/d.v2)+" : 1"),r("Relación inversa",d.v2/d.v1)],"a = "+round(d.v1)+" / "+round(d.v2)+" = "+round(d.v1/d.v2)+"."),"Usa tensión por devanado. En tres fases considerar conexión estrella o triángulo; la relación de tensiones de línea no siempre coincide con la relación de espiras.");
function winding(id,name,key){const primary=key==="primary";f(id,name,"Estima número de espiras según relación ideal de tensiones.",[phaseV("v1","Tensión devanado primario",13200),phaseV("v2","Tensión devanado secundario",400),n("turns",primary?"Espiras conocidas secundario":"Espiras conocidas primario","espiras",primary?60:1980,1)],primary?"N1 = N2·V1/V2":"N2 = N1·V2/V1",d=>{check(Number.isInteger(d.turns),"El número de espiras conocido debe ser entero.");const turns=d.turns*(primary?d.v1/d.v2:d.v2/d.v1);return out([r("Número teórico de espiras",turns,"espiras"),r("Entero más cercano",Math.round(turns),"espiras"),r("Relación ideal V1/V2",d.v1/d.v2)],"N = "+round(d.turns)+" × "+round(primary?d.v1/d.v2:d.v2/d.v1)+" = "+round(turns)+".");},"Relación ideal de devanados. No es un diseño constructivo: verificar densidad de flujo, aislamiento, frecuencia, regulación y conexión.");}
winding("TE-04","Devanado primario","primary");winding("TE-05","Devanado secundario","secondary");
f("TE-06","Potencia activa","Potencia activa asociada a los kVA de carga.",[S(500,"Potencia aparente de carga"),FP()],"P = S · FP",d=>out([r("Potencia activa",d.s*d.fp,"kW")],"P = "+round(d.s)+" × "+round(d.fp)+" = "+round(d.s*d.fp)+" kW."),balanced);
f("TE-07","Potencia reactiva","Potencia reactiva asociada a la carga del transformador.",[S(500,"Potencia aparente de carga"),FP()],"Q = S·√(1−FP²)",d=>out([r("Potencia reactiva (magnitud)",d.s*sin(d.fp),"kvar")],"Q = "+round(d.s)+" × "+round(sin(d.fp))+" kvar."),balanced);
f("TE-08","Potencia aparente","Calcula kVA a partir de tensión y corriente de carga.",[sys(),transV(),I(250)],"S = m·V·I / 1000",d=>out([r("Potencia aparente",mult(d)*d.v*d.i/1000,"kVA")],"S = "+round(mult(d))+" × "+round(d.v)+" × "+round(d.i)+" / 1000."),balanced);
pfTool("TE-09","Factor de potencia");
f("TE-10","Corriente de cortocircuito","Estima Icc simétrica en bornes secundarios, con red ideal.",[sys(),S(500,"Potencia nominal"),transV("v","Tensión secundaria en vacío",400),n("z","Impedancia de cortocircuito","%",5,.000001,100)],"In = 1000·S / (m·V)\nIcc = In · 100 / Z%",d=>{const a=d.s*1000/(mult(d)*d.v);return out([r("Icc simétrica aproximada",a/d.z/10,"kA"),r("Corriente nominal de referencia",a,"A")],"In = "+round(a)+" A; Icc = "+round(a)+" × 100 / "+round(d.z)+" = "+round(a*100/d.z)+" A.");},"Fuente aguas arriba ideal, sin impedancia de red ni cables, sin aportes de otras fuentes o motores. No determina capacidad de corte definitiva ni corrientes de falla asimétricas.");
f("TE-11","Impedancia del transformador","Convierte impedancia porcentual a ohmios referidos al lado elegido.",[S(500,"Potencia nominal"),transV(),n("z","Impedancia de placa","%",5,.000001,100)],"Zbase = V² / (1000·S)\nZ = Zbase·Z% / 100",d=>out([r("Impedancia referida",d.v*d.v/(1000*d.s)*d.z/100,"Ω"),r("Impedancia base",d.v*d.v/(1000*d.s),"Ω")],"Z = "+round(d.v)+"² / "+round(d.s*1000)+" × "+round(d.z/100)+" Ω."),"En trifásico corresponde a impedancia equivalente por fase con V línea-línea y S total; no separa R y X.");
f("TE-12","Regulación de tensión","Compara tensión secundaria sin carga y a carga especificada.",[n("v0","Tensión secundaria en vacío","V",410,.000001),n("vload","Tensión secundaria bajo carga","V",400,.000001)],"Regulación = (Vvacío − Vcarga) / Vcarga × 100",d=>out([r("Regulación de tensión",100*(d.v0-d.vload)/d.vload,"%"),r("Diferencia de tensión",d.v0-d.vload,"V")],"Regulación = ("+round(d.v0)+" − "+round(d.vload)+") / "+round(d.vload)+" × 100."),"Comparar tensiones medidas en las mismas condiciones de excitación primaria, frecuencia y tomas.");
f("TE-13","Rendimiento del transformador","Calcula rendimiento con potencia de salida y pérdidas de carga y vacío.",[P(400,"Potencia activa de salida"),n("p0","Pérdidas en vacío","kW",1),n("pc","Pérdidas bajo carga","kW",5)],"η = 100·Pout / (Pout + P0 + Pc)",d=>{const pin=d.p+d.p0+d.pc;check(pin>0,"Introduce una potencia o pérdidas mayor que cero.");return out([r("Rendimiento",100*d.p/pin,"%"),r("Potencia de entrada",pin,"kW"),r("Pérdidas totales",d.p0+d.pc,"kW")],"η = "+round(d.p)+" / ("+round(d.p)+" + "+round(d.p0)+" + "+round(d.pc)+") × 100.");},"Usar pérdidas correspondientes al punto de carga y temperatura evaluados.");
f("TE-14","Pérdidas en cobre y hierro","Estima pérdidas por carga a partir de datos nominales de ensayo.",[n("p0","Pérdidas de vacío a tensión nominal","W",1000),n("pc","Pérdidas de carga a corriente nominal","W",5000),n("load","Carga respecto a nominal","%",75,0,300)],"Pcu ≈ Pcu,n·(carga/100)²\nPtotal ≈ P0 + Pcu",d=>{const pc=d.pc*(d.load/100)**2;return out([r("Pérdidas totales estimadas",d.p0+pc,"W"),r("Pérdidas bajo carga estimadas",pc,"W"),r("Pérdidas de vacío",d.p0,"W")],"Pcu ≈ "+round(d.pc)+" × ("+round(d.load/100)+")² = "+round(pc)+" W.");},"Aproximación cuadrática a temperatura constante y tensión/frecuencia nominales; las pérdidas de carga incluyen otros efectos. No autoriza sobrecarga.");
f("TE-15","Porcentaje de cargabilidad","Compara potencia aparente de servicio con potencia nominal.",[S(500,"Potencia nominal"),n("load","Potencia aparente de carga","kVA",375)],"Cargabilidad = 100·Scarga / Snom",d=>out([r("Cargabilidad",100*d.load/d.s,"%"),r("Margen respecto a potencia nominal",d.s-d.load,"kVA"),r("Comparación con placa",d.load<=d.s?"Igual o inferior al valor nominal":"Excede potencia nominal")],"Cargabilidad = "+round(d.load)+" / "+round(d.s)+" × 100."),"La comparación con placa no determina por sí sola la cargabilidad térmica permisible.");
for(const t of TOOLS){
 if(["CC-01","CC-02","CC-05","CC-10","CC-12","ME-13"].includes(t.id))t.fixedMaterial="Cobre (Cu)";
}
if(typeof module!=="undefined")module.exports={TOOLS,AREAS};
