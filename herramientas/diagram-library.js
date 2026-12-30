"use strict";
// Original RT POWER diagrams. Normative links provide installation context, not the graphic source.
const DIAGRAM_GROUPS=[
 {id:"home",name:"Circuitos domiciliarios",subtitle:"Alumbrado",docs:[4,6,10],note:"Las referencias L, N, PE, retornos y viajeros son funcionales. El color del dibujo no define el color del aislamiento. Las protecciones, secciones, cajas y canalización se determinan según el circuito real y los RIC.",
 diagrams:[
 ["9-12","9/12 · Interruptor simple","Un punto de mando para una luminaria. El interruptor conmuta la fase, no el neutro."],
 ["9-15","9/15 · Interruptor doble","Dos teclas independientes para dos cargas de iluminación del mismo circuito."],
 ["9-24","9/24 · Interruptor de combinación","Una luz desde dos puntos, mediante dos conmutadores y dos viajeros. Identifica el común (COM) de cada mecanismo."],
 ["9-32","9/32 · Interruptor triple","Tres teclas independientes para tres cargas de iluminación del mismo circuito."]
 ]},
 {id:"motors",name:"Conexión de motores",subtitle:"Monofásicos con condensador y trifásicos",docs:[7,6],note:"Verifica el esquema del fabricante, placa, tensión de cada devanado y tipo de condensador. Los bornes y su posición real pueden variar. No todos los motores permiten reconexión. Conecta PE a la carcasa.",
 diagrams:[
 ["motor-permanente","Monofásico · Condensador permanente","La rama auxiliar permanece conectada mediante un condensador de marcha."],
 ["motor-arranque","Monofásico · Condensador de arranque","La rama auxiliar de arranque se desconecta en marcha mediante el dispositivo previsto por el fabricante; ejemplo funcional."],
 ["motor-estrella","Trifásico · Estrella (Y)","Ejemplo de seis bornes: los tres finales de devanado se unen al punto estrella. Vdev = Vlínea / √3."],
 ["motor-triangulo","Trifásico · Triángulo (Δ)","Ejemplo de seis bornes: cada final se une al inicio del siguiente devanado. Vdev = Vlínea."]
 ]},
 {id:"transformers",name:"Transformadores trifásicos",subtitle:"Combinaciones de devanados primarios y secundarios",docs:[13,6],note:"Las letras muestran la topología de los devanados, no un grupo horario completo. No representan bornes físicos universales ni autorizan modificar conexiones internas. Verificar grupo vectorial de placa, relación, polaridad, neutro, tierras y proyecto de subestación.",
 diagrams:[
 ["trafo-yy","Estrella–estrella (Yy)","Ambos lados en estrella; el neutro depende de si el punto estrella es accesible y del diseño."],
 ["trafo-dd","Triángulo–triángulo (Dd)","Ambos lados en triángulo; sin punto estrella inherente."],
 ["trafo-dy","Triángulo–estrella (Dy)","Primario en triángulo, secundario en estrella. El neutro secundario debe verificarse en el diseño."],
 ["trafo-yd","Estrella–triángulo (Yd)","Primario en estrella, secundario en triángulo. La topología no fija el desplazamiento horario."]
 ]}
];
function diagramLibraryMarkup(){
 return '<section id="diagramLibrary" class="panel diagram-library" aria-labelledby="diagramLibraryTitle">'
 +'<div class="diagram-library-head"><h2 id="diagramLibraryTitle">Diagramas de conexión eléctrica</h2><p>Esquemas funcionales de consulta rápida, elaborados por RT POWER.</p></div>'
 +'<div class="diagram-safety"><strong>Seguridad:</strong> consulta didáctica; no son planos de ejecución. No intervenir instalaciones energizadas. Aislar, verificar ausencia de tensión y seguir procedimientos de trabajo seguro por personal autorizado. En motores, contemplar la energía almacenada en condensadores; en transformadores, aislar todas las fuentes y posibles retornos.</div>'
 +'<div class="diagram-tabs" role="group" aria-label="Familia de diagramas">'+DIAGRAM_GROUPS.map((g,i)=>'<button type="button" class="diagram-tab'+(i===0?' selected':'')+'" data-family="'+g.id+'" aria-pressed="'+(i===0)+'">'+html(g.name)+'</button>').join("")+'</div>'
 +'<div id="diagramFamily"></div>'
 +'<dialog class="diagram-dialog" id="diagramDialog" aria-labelledby="diagramDetailTitle"><div class="diagram-dialog-head"><h3 id="diagramDetailTitle"></h3><button type="button" id="diagramClose" class="btn">Cerrar</button></div><div class="diagram-dialog-body"><img id="diagramDetailImage" src="" alt=""><p id="diagramDetailDescription"></p></div><div class="diagram-dialog-actions"><a id="diagramDetailDownload" class="btn" download>Descargar</a></div></dialog>'
 +'</section>';
}
function bindDiagramLibrary(){
 const family=document.querySelector("#diagramFamily"),library=document.querySelector("#diagramLibrary"),dialog=document.querySelector("#diagramDialog");
 if(!family||!library||!dialog)return;
 let opener=null;
 const show=(id)=>{
  const g=DIAGRAM_GROUPS.find(x=>x.id===id);if(!g)return;
  library.querySelectorAll(".diagram-tab").forEach(b=>{const active=b.dataset.family===id;b.classList.toggle("selected",active);b.setAttribute("aria-pressed",String(active));});
  family.innerHTML='<div class="diagram-family-meta"><h3>'+html(g.subtitle)+'</h3><div class="diagram-sources">'+g.docs.map(n=>{const d=RIC_DOCUMENTS.find(x=>x.number===n);return '<a href="'+html(d.url)+'" target="_blank" rel="noopener noreferrer">RIC '+String(n).padStart(2,"0")+'</a>';}).join("")+'</div></div><p class="diagram-note">'+html(g.note)+'</p><div class="diagram-grid">'+g.diagrams.map(([id,name,description])=>{
   const src="diagrams/"+id+".svg";
   return '<article class="diagram-card"><h4>'+html(name)+'</h4><button type="button" class="diagram-preview" data-diagram="'+html(id)+'" aria-label="Ampliar '+html(name)+'"><img loading="lazy" src="'+src+'" alt="'+html(name)+' · esquema funcional"></button><p>'+html(description)+'</p><div class="diagram-actions"><button type="button" class="btn" data-diagram="'+html(id)+'">Ampliar</button><a class="btn diagram-download" href="'+src+'" download="RT-POWER-'+html(id)+'.svg">Descargar</a></div></article>';
  }).join("")+'</div>';
 };
 library.querySelectorAll(".diagram-tab").forEach(b=>b.addEventListener("click",()=>show(b.dataset.family)));
 family.addEventListener("click",e=>{
  const b=e.target.closest("[data-diagram]");if(!b)return;
  const d=DIAGRAM_GROUPS.flatMap(g=>g.diagrams).find(d=>d[0]===b.dataset.diagram);if(!d)return;
  const [id,title,description]=d,src="diagrams/"+id+".svg";opener=b;
  document.querySelector("#diagramDetailTitle").textContent=title;
  const img=document.querySelector("#diagramDetailImage");img.src=src;img.alt=title+" · esquema funcional";
  document.querySelector("#diagramDetailDescription").textContent=description;
  const download=document.querySelector("#diagramDetailDownload");download.href=src;download.download="RT-POWER-"+id+".svg";
  dialog.showModal();document.querySelector("#diagramClose").focus();
 });
 document.querySelector("#diagramClose").addEventListener("click",()=>dialog.close());
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 dialog.addEventListener("close",()=>{if(opener?.isConnected)opener.focus();});
 show(DIAGRAM_GROUPS[0].id);
}
