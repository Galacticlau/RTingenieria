const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'..','js','contenido.js'),'utf8');

function element({id='',href='',visibility,hidden=false,calc=false}={}){
  const classes=new Set(hidden?['rt-cms-hidden']:[]);
  const el={
    id, dataset:visibility?{cmsVisibility:visibility}:{},
    getAttributeNames:()=>[],
    getAttribute:n=>n==='href'?href:null,
    hasAttribute:n=>n==='data-calc-link'&&calc,
    querySelectorAll:()=>[],
    classList:{
      contains:name=>classes.has(name),
      toggle(name,force){
        // DOMTokenList treats undefined as an omitted optional force.
        const on=force===undefined?!classes.has(name):Boolean(force);
        if(on)classes.add(name);else classes.delete(name);
        return on;
      }
    },
    closest(sel){return sel==='.rt-cms-hidden'&&classes.has('rt-cms-hidden')?this:null;}
  };
  return el;
}

async function render(fields){
  const targets=[
    element({id:'inicio'}),
    element({id:'soluciones-electricas',visibility:'electricas.visible'}),
    element({id:'cotizador',visibility:'cotizador.visible'}),
    element({id:'ventajas',visibility:'ventajas.visible',hidden:true}),
    element({id:'contacto',visibility:'contacto.visible',hidden:true})
  ];
  const links=[
    element({href:'#inicio'}),
    element({href:'#soluciones-electricas'}),
    element({href:'#cotizador'}),
    element({href:'#cotizador',visibility:'cta.visible'}),
    element({href:'#ventajas',hidden:true}),
    element({href:'#contacto',hidden:true}),
    element({href:'calculadora.html',visibility:'calc.navVisible',hidden:true,calc:true})
  ];
  const doc={
    baseURI:'https://example.test/ingenieria/',documentElement:element(),
    querySelectorAll(sel){
      if(sel==='[data-cms-visibility]')return [...targets,...links].filter(el=>el.dataset.cmsVisibility);
      if(sel==='a[href^="#"]')return links.filter(el=>el.getAttribute('href').startsWith('#'));
      return [];
    },
    getElementById:id=>targets.find(el=>el.id===id)
  };
  const window={};
  vm.runInNewContext(code,{document:doc,window,location:{search:''},URL,URLSearchParams,
    fetch:async()=>({ok:true,json:async()=>({version:1,fields,collections:{}})})
  });
  await window.rtContenidoReady;
  return links.map(a=>a.classList.contains('rt-cms-hidden'));
}

test('CMS: navegación, logo y CTA visibles al terminar la carga; secciones retiradas y piloto permanecen ocultos',async()=>{
  const visible=await render({'electricas.visible':true,'cotizador.visible':true,'ventajas.visible':false,'contacto.visible':false,'calc.navVisible':false,'calc.visible':true,'cta.visible':true});
  assert.deepEqual(visible,[false,false,false,false,true,true,true]);
});

test('CMS: solo oculta enlaces explícitamente desactivados o cuyo destino está oculto',async()=>{
  const visible=await render({'electricas.visible':false,'cotizador.visible':true,'ventajas.visible':true,'contacto.visible':false,'calc.navVisible':true,'calc.visible':false,'cta.visible':false});
  assert.deepEqual(visible,[false,true,false,true,false,true,true]);
});
