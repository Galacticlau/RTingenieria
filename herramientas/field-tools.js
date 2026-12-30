"use strict";
// Revisión E1: herramientas de terreno. Los modelos de ingeniería son estimaciones;
// las referencias SEC se limitan al contexto y requisitos que efectivamente cubren.
const fieldTool=(id,area,name,question,fields,formula,calculate,meaning,symbols,note="",citations=[])=>{
 f(id,name,question,fields,formula,calculate,note);
 TOOLS.at(-1).area=area;
 DIDACTIC[id]={question,meaning,symbols};
 if(citations.length)TECH_CITATIONS[id]=citations;
};
const measured=(key,label,unit,value,hint="")=>n(key,label,unit,value,0,Infinity,hint);
const loadGroups=[{q:3,p:12,h:5},{q:1,p:120,h:8},{q:1,p:80,h:5},{q:1,p:100,h:1},{q:1,p:60,h:1}];
fieldTool("FV-12","fv","Consumo diario de cargas","¿Cuánta energía consumen mis equipos?",
 [{...sel("groups","Grupos de equipos",Array.from({length:5},(_,i)=>[String(i+1),String(i+1)]),"2"),full:true},
 ...loadGroups.flatMap((g,i)=>[
  when(n("q"+i,"Grupo "+(i+1)+" · cantidad","",g.q,1,100000),d=>Number(d.groups)>i),
  when(measured("p"+i,"Grupo "+(i+1)+" · potencia unitaria","W",g.p),d=>Number(d.groups)>i),
  when(n("h"+i,"Grupo "+(i+1)+" · uso al día","h/día",g.h,0,24),d=>Number(d.groups)>i)
 ]),adv(n("days","Días de uso mensual","días",30,1,31))],
 "Edía = Σ(N × P × h) / 1000\nEmes = Edía × días",
 d=>{
  const groups=Number(d.groups);integer(d.days,...Array.from({length:groups},(_,i)=>d["q"+i]));
  const energies=Array.from({length:groups},(_,i)=>d["q"+i]*d["p"+i]*d["h"+i]/1000),total=energies.reduce((a,b)=>a+b,0);
  const installed=Array.from({length:groups},(_,i)=>d["q"+i]*d["p"+i]/1000).reduce((a,b)=>a+b,0);
  return out([r("Consumo diario estimado",total,"kWh/día"),r("Consumo mensual estimado",total*d.days,"kWh/mes"),r("Potencia conectada total",installed,"kW"),...energies.map((e,i)=>r("Grupo "+(i+1)+" · energía",e,"kWh/día"))]);
 },
 "Utiliza el consumo mensual en Dimensionamiento solar y baterías. La potencia conectada no equivale a la demanda simultánea real.",
 [["N","Cantidad de equipos iguales"],["P","Potencia eléctrica consumida en W"],["h","Horas equivalentes de uso diario"]],
 "En cargas variables utiliza potencia promedio o energía medida; para refrigeradores considera horas equivalentes de funcionamiento. Para elegir inversor verifica cargas simultáneas y arranques.");
