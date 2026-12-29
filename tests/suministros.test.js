const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {paths,measure,position,enableHoverDetails}=require('../js/suministros');
const {initial,defaults,validateContent,createFileStore}=require('../server/store');

test('circuito de cinco tarjetas: todas las líneas parten del marco y acaban en el centro superior de su tarjeta',()=>{
  const source={x:500,y:78};
  const cards=Array.from({length:5},(_,i)=>({left:15+i*200,top:192,width:180}));
  const routes=paths(source,cards);
  assert.equal(routes.length,5);
  for(const [i,line] of routes.entries()){
    const card=cards[i];assert.deepEqual(line[0],source);
    assert.deepEqual(line.at(-1),{x:card.left+card.width/2,y:card.top});
    assert.ok(measure(line)>0);assert.deepEqual(position(line,0),source);assert.deepEqual(position(line,1),line.at(-1));
    assert.ok(line.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }
  assert.deepEqual(paths(source,[]),[]);
});
test('circuito móvil y múltiples filas: usa la espina exterior y no cruza tarjetas de filas previas',()=>{
  const source={x:180,y:125},cards=[
    {left:15,top:205,width:160},{left:185,top:205,width:160},
    {left:15,top:430,width:160},{left:185,top:430,width:160},
    {left:15,top:655,width:160}
  ],routes=paths(source,cards);
  assert.equal(routes.length,cards.length);
  for(const [i,line] of routes.entries()){
    assert.deepEqual(line.at(-1),{x:cards[i].left+cards[i].width/2,y:cards[i].top});
    if(i>=2)assert.ok(line.some(p=>p.x<15),'canal exterior a las tarjetas');
  }
  const one=paths(source,[{left:15,top:205,width:330}])[0];
  assert.deepEqual(one.at(-1),{x:180,y:205});
});
test('CMS: acepta imágenes del diseño y carga registros anteriores conservando contenido, revisiones y visibilidad',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rt-supply-'));
  try{
    const file=path.join(dir,'data.json'),previous=initial();previous.revision=6;previous.publishedRevision=3;
    for(const key of ['draft','published'])for(const row of previous[key].collections.suministros){delete row.image;delete row.alt;}
    previous.draft.collections.suministros[0].title='Título del cliente';
    previous.draft.collections.suministros[1].visible=false;
    previous.draft.collections.suministros.reverse();
    await fs.writeFile(file,JSON.stringify(previous));
    const store=createFileStore(file),state=await store.get();
    assert.equal(state.revision,6);assert.equal(state.publishedRevision,3);
    assert.equal(state.draft.collections.suministros[4].title,'Título del cliente');
    assert.equal(state.draft.collections.suministros[3].visible,false);
    assert.equal(state.draft.collections.suministros[4].image,defaults.collections.suministros[0].image);
    state.draft.collections.suministros[4].image='';
    state.draft.collections.suministros.push({...defaults.collections.suministros[2],id:'nuevo-equipo',image:'https://example.com/foto.webp'});
    await store.write(6,'draft',state.draft);
    const pub=await store.write(7,'publish');assert.equal(pub.published.collections.suministros[4].image,'');
    assert.equal(pub.published.collections.suministros.length,6);
    const invalid=structuredClone(pub.draft);invalid.collections.suministros[0].image='assets/suministros/../../server/app.js';
    assert.throws(()=>validateContent(invalid),{status:400});
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});

test('abastecimiento abre al pasar el ratón y cierra al salir; teclado y toque conservan el detalle nativo',()=>{
  const events=new Map(), summaryEvents=new Map();
  const summary={addEventListener:(name,fn)=>summaryEvents.set(name,fn),focus(){this.focused=true;}};
  const detail={
    open:false,
    querySelector(sel){return sel==='summary'?summary:null;},
    addEventListener:(name,fn)=>events.set(name,fn),
    contains:()=>false,matches:()=>false
  };
  const fire=(map,name,properties={})=>{
    const event={...properties,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};
    map.get(name)?.(event);
    return event;
  };
  const click=(properties)=>{
    if(!fire(summaryEvents,'click',properties).defaultPrevented)detail.open=!detail.open;
  };
  enableHoverDetails(detail);
  fire(events,'pointerenter',{pointerType:'mouse'});assert.equal(detail.open,true);
  fire(summaryEvents,'pointerdown',{pointerType:'mouse'});
  click({detail:1,pointerType:'mouse'});assert.equal(detail.open,true);
  fire(events,'pointerleave',{pointerType:'mouse'});assert.equal(detail.open,false);
  fire(events,'pointerenter',{pointerType:'touch'});assert.equal(detail.open,false);
  fire(summaryEvents,'pointerdown',{pointerType:'touch'});
  click({detail:1,pointerType:'touch'});assert.equal(detail.open,true);
  click({detail:1,pointerType:'touch'});assert.equal(detail.open,false);
  click({detail:0});assert.equal(detail.open,true);
  fire(events,'keydown',{key:'Escape'});assert.equal(detail.open,false);assert.equal(summary.focused,true);
});
