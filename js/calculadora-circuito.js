/* Circuitos ornamentales; las coordenadas se calculan desde los controles reales.
   No realizan cálculos eléctricos ni interceptan la interacción con el formulario. */
(function(){
  'use strict';
  const background=document.getElementById('circuit-background');
  const connections=document.getElementById('circuit-connections');
  const workspace=document.getElementById('circuit-workspace');
  const chip=document.getElementById('result-chip');
  if(!background||!connections||!workspace||!chip)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let animation=0, started=0, frame=0;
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
  function getPoints(rect,index){
    const source=document.querySelector((index?'#poles-module':'#frequency-module')+' .module-terminal');
    const destination=chip.querySelectorAll('.chip-contacts span')[index];
    if(!source||!destination)return null;
    const a=source.getBoundingClientRect(),b=destination.getBoundingClientRect();
    const x1=a.x+a.width/2-rect.x,y1=a.y+a.height/2-rect.y,x2=b.x+b.width/2-rect.x,y2=b.y+b.height/2-rect.y;
    if(x2<=x1+10)return null;
    const middle=x1+(x2-x1)*.42;
    const corner=Math.min(27,Math.abs(y2-y1)/2,(x2-x1)*.20);
    const sign=Math.sign(y2-y1);
    return [[x1,y1],[middle-corner,y1],[middle+corner,y1+sign*corner*2],[middle+corner,y2-sign*corner],[middle+corner*2,y2],[x2,y2]];
  }
  function drawConnections(progress=null){
    if(matchMedia('(max-width:760px)').matches)return;
    const setupResult=setup(connections);if(!setupResult)return;
    const {ctx,rect}=setupResult;
    const valid=chip.classList.contains('is-valid');
    const light=document.body.classList.contains('light');
    const colors=light?['#aa741c','#187b9c']:['#efba4b','#6fd6fc'];
    for(let i=0;i<2;i++){
      const points=getPoints(rect,i);if(!points)continue;
      const color=valid?colors[i]:(light?'#9aadb5':'#536475');
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      line(ctx,points,12);ctx.lineWidth=5;ctx.strokeStyle=light?'#5183a333':'#32769430';ctx.shadowColor=color;ctx.shadowBlur=valid?6:0;ctx.stroke();
      line(ctx,points,12);ctx.lineWidth=2.2;ctx.strokeStyle=color;ctx.stroke();
      line(ctx,points,12);ctx.lineWidth=.6;ctx.strokeStyle=light?'#fff9':'#fff9';ctx.stroke();
      if(valid){
        const length=points.slice(1).reduce((sum,p,j)=>sum+Math.hypot(p[0]-points[j][0],p[1]-points[j][1]),0);
        const phase=progress===null?(i===0?.69:.66):progress;
        const offset=Math.min(length,phase*length);
        ctx.setLineDash([9,length+18]);ctx.lineDashOffset=-offset;
        line(ctx,points,12);ctx.lineWidth=4;ctx.strokeStyle=color;ctx.shadowBlur=13;ctx.stroke();
        line(ctx,points,12);ctx.lineWidth=2;ctx.strokeStyle='#fff8d5';ctx.shadowBlur=5;ctx.stroke();
      }
      ctx.restore();
    }
  }
  function resize(){cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{drawBoard();drawConnections();});}
  function animate(now){
    if(!started)started=now;
    const progress=Math.min(1,(now-started)/680);
    drawConnections(progress);
    if(progress<1){animation=requestAnimationFrame(animate);return;}
    animation=0;started=0;drawConnections();
  }
  document.addEventListener('rt:calculation',e=>{
    cancelAnimationFrame(animation);animation=0;started=0;
    chip.classList.remove('energized');
    if(!e.detail?.valid||reduced.matches){drawConnections();return;}
    // Reinicia una animación corta al calcular o cambiar un valor válido.
    void chip.offsetWidth;chip.classList.add('energized');
    animation=requestAnimationFrame(animate);
  });
  window.addEventListener('resize',resize);
  if(typeof ResizeObserver!=='undefined'){
    const observer=new ResizeObserver(resize);
    observer.observe(workspace);observer.observe(chip);
    observer.observe(document.getElementById('frequency-module'));observer.observe(document.getElementById('poles-module'));
  }
  if(typeof MutationObserver!=='undefined')new MutationObserver(resize).observe(document.body,{attributes:true,attributeFilter:['class']});
  resize();
})();
