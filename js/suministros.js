/* Red de abastecimiento: geometría independiente y dibujo decorativo accesible. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.RTSupply=api;
})(typeof globalThis==='undefined'?this:globalThis,function(){
  'use strict';
  const point=(x,y)=>({x,y});
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const same=(a,b)=>distance(a,b)<.01;
  function chamfer(points,radius=12){
    const p=points.filter((v,i)=>!i||!same(v,points[i-1]));
    const out=[p[0]];
    for(let i=1;i<p.length-1;i++){
      const a=p[i-1],b=p[i],c=p[i+1],ab=distance(a,b),bc=distance(b,c);
      const r=Math.min(radius,ab/2,bc/2);
      if(!r){out.push(b);continue;}
      out.push(point(b.x+(a.x-b.x)*r/ab,b.y+(a.y-b.y)*r/ab),point(b.x+(c.x-b.x)*r/bc,b.y+(c.y-b.y)*r/bc));
    }
    if(p.length>1)out.push(p.at(-1));
    return out;
  }
  function paths(source,cards){
    if(!cards.length)return [];
    const rows=[];
    for(const card of [...cards].sort((a,b)=>a.top-b.top||a.left-b.left)){
      let row=rows.find(r=>Math.abs(r.top-card.top)<4);
      if(!row){row={top:card.top,cards:[]};rows.push(row);}
      row.cards.push(card);
    }
    const firstBus=source.y+(rows[0].top-source.y)*.48;
    // Las filas adicionales se conectan por una espina exterior, nunca sobre las fotos.
    const spine=Math.min(...cards.map(c=>c.left))-9;
    return rows.flatMap((row,index)=>row.cards.map(card=>{
      const target=point(card.left+card.width/2,card.top);
      const bus=index===0?firstBus:row.top-25;
      const pts=index===0
        ?[source,point(source.x,bus),point(target.x,bus),target]
        :[source,point(source.x,firstBus),point(spine,firstBus),point(spine,bus),point(target.x,bus),target];
      return chamfer(pts);
    }));
  }
  function measure(path){return path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0);}
  function position(path,progress){
    let remain=Math.max(0,Math.min(1,progress))*measure(path);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],len=distance(a,b);
      if(remain<=len&&len>0)return point(a.x+(b.x-a.x)*remain/len,a.y+(b.y-a.y)*remain/len);
      remain-=len;
    }
    return path.at(-1);
  }
  // <details> retiene su comportamiento nativo para teclado, toque y lápiz.
  // El ratón abre/cierra al entrar/salir, sin fijar la tarjeta mediante un clic.
  function enableHoverDetails(detail){
    const summary=detail.querySelector('summary');
    if(!summary)return;
    let hoverOpened=false,pointerType='';
    detail.addEventListener('pointerenter',event=>{
      if(event.pointerType!=='mouse')return;
      if(!detail.open){hoverOpened=true;detail.open=true;}
    });
    detail.addEventListener('pointerleave',event=>{
      if(event.pointerType!=='mouse'||!hoverOpened)return;
      hoverOpened=false;
      if(!detail.querySelector(':focus-visible'))detail.open=false;
    });
    summary.addEventListener('pointerdown',event=>{
      pointerType=event.pointerType;
      if(pointerType==='mouse')event.preventDefault();
    });
    summary.addEventListener('click',event=>{
      if(event.detail>0&&(event.pointerType||pointerType)==='mouse'){
        event.preventDefault();
        hoverOpened=true;detail.open=true;
      }else{hoverOpened=false;}
    });
    detail.addEventListener('focusout',event=>{
      if(!detail.contains(event.relatedTarget)&&!detail.matches(':hover'))detail.open=false;
    });
    detail.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&detail.open){
        event.preventDefault();hoverOpened=false;detail.open=false;summary.focus();
      }
    });
  }
  function init(doc=document){
    const network=doc.querySelector('.rt-supply-network'),canvas=network?.querySelector('.rt-supply-circuit');
    if(!canvas||!network)return;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    const highlight=network.querySelector('.rt-supply-highlight'),grid=network.querySelector('.rt-supply-grid');
    if(!highlight||!grid)return;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let lines=[],size={w:0,h:0},ratio=1,frame=0,visible=true,last=0,light=false;
    // Native <details> is keyboard/touch accessible; preserve photos as decorative fallback.
    for(const img of grid.querySelectorAll('.rt-supply-photo')){
      const fail=()=>img.classList.add('rt-photo-failed');
      img.addEventListener('error',fail);
      if(img.complete&&img.hasAttribute('src')&&!img.naturalWidth)fail();
    }
    // Habilitar hover sin alterar las fotos, el circuito ni la interacción táctil.
    grid.querySelectorAll('.rt-supply-detail').forEach(enableHoverDetails);
    const more=network.parentElement.querySelector('.rt-supply-more');
    if(more)enableHoverDetails(more);
    // Limita la vista a un detalle abierto.
    grid.addEventListener('toggle',event=>{
      const detail=event.target;
      if(detail.matches?.('.rt-supply-detail[open]')){
        for(const other of grid.querySelectorAll('.rt-supply-detail[open]'))if(other!==detail)other.open=false;
      }
    },true);
    function paint(now=0,animate=false){
      if(!size.w||!size.h)return;
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,size.w,size.h);
      if(!lines.length)return;
      ctx.beginPath();ctx.lineWidth=1.35;ctx.strokeStyle=light?'#b3843dbb':'#e4c78bc9';
      ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor=light?'#d4a95766':'#e6b56555';ctx.shadowBlur=4;
      for(const line of lines){ctx.moveTo(line[0].x,line[0].y);for(const p of line.slice(1))ctx.lineTo(p.x,p.y);}
      ctx.stroke();ctx.shadowBlur=0;
      function dot(p,alpha,r){
        ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=light?'#c28a36':'#fff1cf';
        ctx.shadowColor=light?'#c28a36':'#ffc771';ctx.shadowBlur=light?6:11;
        ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.restore();
      }
      dot(lines[0][0],.95,3);
      if(!animate)return;
      for(const [i,line] of lines.entries()){
        // Pulsos de baja intensidad, con pausas y fases diferentes por ramal.
        if(i>=12&&i%3!==0)continue;
        const len=measure(line),travel=len/52*1000,cycle=travel+2600;
        const elapsed=(now+i*730)%cycle;
        if(elapsed<travel&&travel>0){
          const phase=elapsed/travel,alpha=Math.min(1,phase*15,(1-phase)*12);
          const p=position(line,phase),tail=position(line,Math.max(0,phase-7/len));
          dot(tail,alpha*.24,2);dot(p,alpha*.96,2.6);
        }
      }
    }
    function tick(now){
      frame=0;
      if(!visible||reduced.matches||doc.hidden||!lines.length)return;
      if(now-last>=1000/32){paint(now,true);last=now;}
      frame=requestAnimationFrame(tick);
    }
    function syncMotion(){
      if(frame){cancelAnimationFrame(frame);frame=0;}
      paint();
      if(visible&&!reduced.matches&&!doc.hidden&&lines.length)frame=requestAnimationFrame(tick);
    }
    function layout(){
      const base=network.getBoundingClientRect(),origin=highlight.getBoundingClientRect();
      size={w:base.width,h:base.height};
      if(!size.w||!size.h){lines=[];syncMotion();return;}
      // Mantiene el área del canvas acotada incluso con muchas tarjetas.
      ratio=Math.min(devicePixelRatio||1,2,8192/size.w,8192/size.h,Math.sqrt(12000000/(size.w*size.h)));
      canvas.width=Math.max(1,Math.round(size.w*ratio));canvas.height=Math.max(1,Math.round(size.h*ratio));
      const cards=[...grid.querySelectorAll('.rt-supply-tile')].map(c=>c.getBoundingClientRect()).filter(r=>r.width&&r.height)
        .map(r=>({left:r.left-base.left,top:r.top-base.top,width:r.width}));
      lines=paths(point(origin.left+origin.width/2-base.left,origin.bottom-base.top),cards);
      light=doc.body.classList.contains('tema-claro');syncMotion();
    }
    let scheduled=0;
    const schedule=()=>{if(!scheduled)scheduled=requestAnimationFrame(()=>{scheduled=0;layout();});};
    if(typeof ResizeObserver!=='undefined'){
      const observer=new ResizeObserver(schedule);observer.observe(network);observer.observe(highlight);observer.observe(grid);
    }
    if(typeof IntersectionObserver!=='undefined'){
      const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;syncMotion();});
      observer.observe(network);
    }
    if(typeof MutationObserver!=='undefined')new MutationObserver(schedule).observe(doc.body,{attributes:true,attributeFilter:['class']});
    window.addEventListener('resize',schedule);
    doc.addEventListener('visibilitychange',syncMotion);
    reduced.addEventListener?.('change',syncMotion);
    doc.fonts?.ready.then(schedule).catch(()=>{});
    layout();
  }
  return {paths,measure,position,enableHoverDetails,init};
});
