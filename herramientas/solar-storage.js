"use strict";
// Renewable energy tools: simple energy estimates and independent electrical checks.
// All nameplate data and weather inputs are examples until replaced for the project.
const SOLAR_EXPLORER="https://solar.minenergia.cl/exploracion";
const RGR_INDEX="https://www.sec.cl/gda/norma-tecnica-e-instructivos/";
const RGR01="https://www.sec.cl/sitio-web/wp-content/uploads/2025/01/RGR-N-01-2024-V8.pdf";
const RGR02="https://www.sec.cl/sitio-web/wp-content/uploads/2025/07/RGR_N_02-2024_V11_REX_33038-1.pdf";
const RGR06="https://www.sec.cl/sitio-web/wp-content/uploads/2025/07/RGR_N_06-2024_v4_REX_33038.pdf";
const RGR_BESS="https://www.sec.cl/almacenamiento-de-energia-a-traves-de-baterias-bess/";
const SOLAR_DOCS=[
 {number:"RGR 01",title:"Comunicación de energización · TE4",url:RGR01},
 {number:"RGR 02",title:"Diseño y ejecución de instalaciones fotovoltaicas conectadas a red",url:RGR02},
 {number:"RGR 06",title:"Diseño y ejecución de sistemas de almacenamiento con baterías (BESS)",url:RGR06}
];
AREAS.push(
 {id:"fv",name:"Fotovoltaica y baterías",short:"Solar y baterías",icon:"☀",description:"Dimensionamiento, generación, inversores, conductores CC y almacenamiento."}
);
const watts=()=>n("wp","Potencia nominal de cada módulo","Wp",550,1,10000,"Potencia STC de la ficha técnica.");
const hsp=()=>n("hsp","Horas sol pico (HSP)","h/día",4.5,.01,24,"Ejemplo. Consulta la irradiación diaria sobre el plano inclinado en el Explorador Solar.");
const pr=()=>adv(n("pr","Rendimiento global (PR)","%",80,.01,100,"Ejemplo de pérdidas agregadas del sistema. No es un valor propio de todas las instalaciones."));
const days=()=>adv(n("days","Días del mes","días",30,1,31));
const count=(key,label,value=1)=>n(key,label,"",value,1,1000000);
const integer=(...values)=>check(values.every(Number.isSafeInteger),"Las cantidades y los días deben ser números enteros.");
const pos=(key,label,unit,value,max=Infinity,hint="")=>n(key,label,unit,value,.000001,max,hint);
const pct=(key,label,value,hint="")=>n(key,label,"%",value,.01,100,hint);
const plaque="Valores iniciales ilustrativos, no especificaciones de un equipo real. Reemplázalos por las fichas técnicas y las condiciones del proyecto.";
const pvNote="Estimación energética simplificada con irradiación sobre el plano de los módulos y PR constante; no sustituye una simulación horaria con sombreado, orientación, temperatura y límites del inversor. Para sistemas aislados utiliza el mes de menor recurso y analiza la autonomía.";
const battNote="Estimación de energía; reemplaza DoD, rendimiento y tensión por datos de fabricante. Verifica límites de corriente y potencia del BMS, compatibilidad con el inversor, capacidad disponible al fin de vida, temperatura y requisitos de seguridad de RGR 06.";
const dod=()=>adv(pct("dod","Profundidad de descarga utilizable (DoD)",80,"Ejemplo. Utiliza el límite de operación autorizado por el fabricante/BMS."));
const eff=()=>adv(pct("eta","Rendimiento de descarga hasta carga CA",90,"Ejemplo de rendimiento total de descarga, incluida conversión. No es rendimiento de ida y vuelta."));
const batEnergy=()=>pos("e","Capacidad nominal del banco","kWh",10);
const kw=(key,label,value)=>pos(key,label,"kW",value);
const pvRegister=(id,name,question,fields,formula,calculate,meaning,symbols,note="",source=RGR02)=>{
 f(id,name,question,fields,formula,calculate,note,source);
 TOOLS.at(-1).area="fv";
 DIDACTIC[id]={question,meaning,symbols};
};
// The most-used calculations, kept together in one area.
pvRegister("BA-11","Dimensionamiento solar y baterías","¿Cuántos paneles y qué capacidad de batería necesito?",
 [pos("e","Consumo mensual a cubrir","kWh/mes",360),watts(),hsp(),n("eback","Energía diaria de respaldo","kWh/día",6,0,Infinity,"Ingresa 0 si no necesitas baterías."),when(pos("aut","Autonomía deseada","días",1),d=>Number(d.eback)>0),pr(),days(),when(dod(),d=>Number(d.eback)>0),when(eff(),d=>Number(d.eback)>0)],
 "Pfv = E mensual / (días × HSP × PR)\nN = ⌈1000 × Pfv / Wp⌉\nEbat = E respaldo × días de autonomía / (DoD × η)",d=>{
 integer(d.days);
 const p=d.e/(d.days*d.hsp*d.pr/100),N=Math.ceil(p*1000/d.wp),installed=N*d.wp/1000,capacity=d.eback*d.aut/(d.dod/100*d.eta/100);
 return out([r("Cantidad de paneles",N,"paneles"),r("Potencia fotovoltaica instalada",installed,"kWp"),r("Batería nominal estimada",capacity,"kWh"),r("Producción mensual estimada",installed*d.days*d.hsp*d.pr/100,"kWh/mes")],
 "Pfv = "+round(d.e)+" / ("+d.days+" × "+round(d.hsp)+" × "+round(d.pr/100)+") = "+round(p)+" kWp.\nN = "+N+" módulos de "+round(d.wp)+" Wp.\nEbat = "+round(d.eback)+" × "+round(d.aut)+" / ("+round(d.dod/100)+" × "+round(d.eta/100)+") = "+round(capacity)+" kWh.",
 "Estimación inicial. El PR debe incluir las pérdidas de almacenamiento cuando corresponda. No incluye recarga acelerada después de días sin sol. Valida consumos horarios, peor mes, potencia del inversor y configuración de strings.");
 },"Entrega un tamaño de referencia para la energía mensual y la autonomía deseada. No garantiza abastecimiento continuo ni compatibilidad de equipos.",[["HSP","Horas sol pico"],["PR","Rendimiento global"],["DoD","Fracción utilizable de la batería"],["η","Rendimiento de descarga"]],pvNote+" "+battNote,SOLAR_EXPLORER);
pvRegister("FV-02","Generación solar","¿Cuánta energía producirá un arreglo fotovoltaico?",
 [count("n","Cantidad de módulos",12),watts(),hsp(),pr(),days()],
 "Pfv = N × Wp/1000\nEdía ≈ Pfv × HSP × PR\nEmes ≈ Edía × días",d=>{
 integer(d.n,d.days);
 const p=d.n*d.wp/1000,e=p*d.hsp*d.pr/100;
 return out([r("Generación mensual estimada",e*d.days,"kWh/mes"),r("Generación diaria estimada",e,"kWh/día"),r("Potencia nominal CC",p,"kWp"),r("Generación sin pérdidas por mes",p*d.hsp*d.days,"kWh/mes")],
 "Pfv = "+d.n+" × "+round(d.wp)+"/1000 = "+round(p)+" kWp.\nEdía = "+round(p)+" × "+round(d.hsp)+" × "+round(d.pr/100)+" = "+round(e)+" kWh.");
 },"Compara la producción con el consumo del mismo mes. El valor sin pérdidas es una referencia, no una producción garantizada.",[["N","Cantidad de módulos"],["PR","Rendimiento global"]],pvNote,SOLAR_EXPLORER);
pvRegister("FV-06","Potencia del inversor (DC/AC)","¿Qué relación existe entre kWp de paneles y kW nominales del inversor?",
 [count("n","Cantidad de módulos",12),watts(),kw("pac","Potencia nominal activa CA del inversor",5),pos("dcmax","Potencia FV máxima admitida según ficha","kWp",7.5)],
 "PCC = N × Wp/1000\nRelación DC/AC = PCC / PCA",d=>{
 integer(d.n);const p=d.n*d.wp/1000;
 return out([r("Relación DC/AC",p/d.pac,""),r("Potencia instalada CC",p,"kWp"),r("Potencia nominal CA",d.pac,"kW"),r("Comparación con potencia FV máxima",p<=d.dcmax?"No supera el dato ingresado":"Supera el dato ingresado")],"PCC = "+round(p)+" kWp.\nDC/AC = "+round(p)+" / "+round(d.pac)+" = "+round(p/d.pac)+".");
 },"Una relación superior a 1 puede ser válida según el inversor y el sitio, pero puede generar recorte de potencia. Deben cumplirse además límites por entrada, temperatura y corriente.",[],plaque);
pvRegister("FV-08","Cableado CC: caída de tensión y ampacidad","¿Qué sección de cobre necesito según caída de tensión y corriente?",
 [sel("type","Circuito",[["pv","Paneles / strings FV"],["bess","Batería / PCE"],["max","Otro tramo · corriente máxima calculada"]],"pv"),
 pos("v","Tensión CC de trabajo","V",330),
 when(pos("isc","Isc de cada módulo (ficha)","A",14),d=>d.type==="pv"),when(count("np","Strings en paralelo",1),d=>d.type==="pv"),
 when(pos("i","Corriente máxima del circuito / PCE","A",100,Infinity,"Usa la máxima de diseño, no la corriente media."),d=>d.type!=="pv"),
 length(40),section(6),temp(70)],
 "Imax FV = 1,25 × Np × Isc\nIz mínima = 1,25 × Imax\nΔV = 2ρ(T) × L × Imax / A\nΔV% = 100 × ΔV/V",d=>{
 if(d.type==="pv")integer(d.np);const imax=d.type==="pv"?1.25*d.np*d.isc:d.i;
 const volt=2*rho(d)*d.l*imax/d.a,dropPct=100*volt/d.v,amin=2*rho(d)*d.l*imax/(d.v*.015),candidate=sizes.find(s=>s>amin);
 return out([r("Caída de tensión estimada",dropPct,"%"),r("Criterio de caída (inferior a 1,5 %)",dropPct<1.5?"Dentro del límite":"Supera o iguala el límite"),r("Sección orientativa solo por caída",candidate??"Fuera de rango","mm²"),r("Ampacidad corregida mínima",1.25*imax,"A"),r("Corriente máxima del circuito",imax,"A"),r("Caída de tensión",volt,"V")],
 (d.type==="pv"?"Imax = 1,25 × "+d.np+" × "+round(d.isc)+" = "+round(imax)+" A.\n":"Imax = "+round(imax)+" A.\n")+"Iz ≥ "+round(1.25*imax)+" A.\nΔV = 2 × "+round(rho(d))+" × "+round(d.l)+" × "+round(imax)+" / "+round(d.a)+" = "+round(volt)+" V.\nΔV% = "+round(dropPct)+" %. Por caída, A debe ser mayor que "+round(amin)+" mm².",
 dropPct>=100?"La caída teórica supera o iguala la tensión de trabajo. La configuración ingresada no es viable en este modelo.":"");
 },"La sección sugerida comprueba solo la caída, de forma conservadora con Imax. El cable debe tener además ampacidad corregida suficiente y protección apropiada.",[["ρ(T)","Resistividad del cobre a la temperatura seleccionada"],["L / A","Longitud de ida / sección"],["Iz","Ampacidad corregida mínima"]],"RGR 02 (secciones 10–11) y RGR 06: verificar caída inferior a 1,5 % y ampacidad mínima 1,25 × corriente máxima del circuito o PCE según corresponda. En salidas FV agrupadas, obtén la corriente máxima conforme a la sección 10 y usa el modo Otro tramo. Verifica cable certificado, montaje, temperatura real, protecciones y fichas.",RGR_INDEX);
TOOLS.at(-1).fixedMaterial="Cobre (Cu)";
pvRegister("BA-01","Capacidad y autonomía de batería","¿De cuántos kWh debe ser la batería o cuánto durará?",
 [sel("mode","Calcular",[["capacity","Capacidad requerida (kWh)"],["autonomy","Autonomía disponible (horas)"]],"capacity"),
 kw("p","Potencia media de las cargas CA",1),when(pos("h","Autonomía deseada","h",8),d=>d.mode==="capacity"),when(batEnergy(),d=>d.mode==="autonomy"),dod(),eff()],
 "Capacidad nominal = P × t / (DoD × η)\nAutonomía = E nominal × DoD × η / P",d=>{
 const factor=d.dod/100*d.eta/100;
 if(d.mode==="capacity"){
  const load=d.p*d.h,e=load/factor;
  return out([r("Capacidad nominal mínima estimada",e,"kWh"),r("Energía requerida en CA",load,"kWh")],"Ecarga = "+round(d.p)+" × "+round(d.h)+" = "+round(load)+" kWh.\nE nominal = "+round(load)+" / "+round(factor)+" = "+round(e)+" kWh.");
 }
 const u=d.e*factor,h=u/d.p;
 return out([r("Autonomía estimada",h,"h"),r("Energía útil disponible en CA",u,"kWh"),r("Energía extraíble en CC",d.e*d.dod/100,"kWh")],"E útil = "+round(d.e)+" × "+round(factor)+" = "+round(u)+" kWh.\nAutonomía = "+round(u)+" / "+round(d.p)+" = "+round(h)+" h.");
 },"Dimensiona por energía y carga media; verifica por separado corriente, potencia simultánea y picos reales. Se supone inicio en el SOC superior del intervalo utilizable, sin aporte solar.",[["DoD","Profundidad de descarga utilizable"],["η","Rendimiento de descarga hasta las cargas"]],battNote,RGR06);
pvRegister("BA-04","Banco de baterías (serie y paralelo)","¿Cuántos módulos hay y qué capacidad nominal tiene la configuración?",
 [pos("v","Tensión nominal de cada módulo","V",51.2),pos("ah","Capacidad de cada módulo","Ah",100),count("ns","Módulos en serie por rama",1),count("np","Ramas idénticas en paralelo",2),dod(),eff()],
 "V banco = Ns × V módulo\nAh banco = Np × Ah módulo\nE nominal = V banco × Ah banco/1000\nE útil CA = E nominal × DoD × η",d=>{
 integer(d.ns,d.np);const v=d.v*d.ns,ah=d.ah*d.np,e=v*ah/1000;
 return out([r("Capacidad nominal del banco",e,"kWh"),r("Cantidad total de módulos",d.ns*d.np),r("Tensión nominal del banco",v,"V"),r("Capacidad nominal del banco",ah,"Ah"),r("Energía útil estimada en CA",e*d.dod/100*d.eta/100,"kWh")],"V banco = "+d.ns+" × "+round(d.v)+" = "+round(v)+" V.\nAh banco = "+d.np+" × "+round(d.ah)+" = "+round(ah)+" Ah.\nE nominal = "+round(v)+" × "+round(ah)+"/1000 = "+round(e)+" kWh.");
 },"En serie sumas voltajes; en paralelo, capacidad en Ah. Solo es un modelo aritmético considerando módulos iguales.",[], "No conectar módulos en serie o paralelo salvo aprobación expresa del fabricante y del BMS para esa configuración. Verificar tensión/corriente máximas, protección y reglas RGR 06. "+battNote,RGR06);
pvRegister("BA-06","Corriente de descarga","¿Qué corriente CC demanda el inversor bajo una carga de potencia dada?",
 [kw("p","Potencia activa simultánea de las cargas CA",5),pos("v","Tensión mínima de operación de batería","V",44),adv(pct("eta","Rendimiento del inversor",92,"Ejemplo: usar ficha a la potencia y tensión de trabajo.")),pos("bms","Límite continuo de descarga del banco/BMS","A",100)],
 "P CC ≈ P CA / η\nI CC ≈ 1000 × P CA / (V CC × η)",d=>{
 const i=1000*d.p/(d.v*d.eta/100);
 return out([r("Corriente de descarga estimada",i,"A"),r("Comparación con límite continuo ingresado",i<=d.bms?"No excede el límite":"Excede el límite"),r("Potencia de entrada CC",d.p/(d.eta/100),"kW"),r("Potencia CA teórica al límite del BMS",d.bms*d.v*d.eta/100/1000,"kW")],"I CC = 1000 × "+round(d.p)+" / ("+round(d.v)+" × "+round(d.eta/100)+") = "+round(i)+" A.");
 },"Con una misma potencia, la corriente aumenta a menor tensión de batería. Verifica además la potencia y los picos admitidos por inversor, batería y BMS.",[],plaque+" Para el cálculo de conductores usa la corriente máxima del PCE de ficha, no una corriente media.",RGR06);
pvRegister("BA-07","Tiempo de recarga","¿Cuánto tarda en recuperar energía una batería con una potencia de carga conocida?",
 [batEnergy(),n("soc1","Estado de carga inicial (SOC)","%",20,0,100),n("soc2","Estado de carga final (SOC)","%",90,0,100),kw("p","Potencia de carga disponible a la entrada",2),adv(pct("eta","Rendimiento total de recarga",90,"Ejemplo. Usar energía efectivamente almacenada / energía de entrada."))],
 "ΔE = E nominal × (SOC final − SOC inicial)/100\nTiempo ≈ ΔE / (P carga × η)",d=>{
 check(d.soc2>d.soc1,"El SOC final debe ser mayor que el inicial.");
 const e=d.e*(d.soc2-d.soc1)/100, ein=e/(d.eta/100);
 return out([r("Tiempo ideal de recarga",ein/d.p,"h"),r("Energía a almacenar",e,"kWh"),r("Energía requerida a la entrada",ein,"kWh")],"ΔE = "+round(d.e)+" × ("+round(d.soc2)+" − "+round(d.soc1)+")/100 = "+round(e)+" kWh.\nTiempo = "+round(ein)+" / "+round(d.p)+" = "+round(ein/d.p)+" h.");
 },"El tiempo real puede ser mayor por reducción de corriente al final de la carga, temperatura, BMS y variación de generación solar.",[],battNote,RGR06);
