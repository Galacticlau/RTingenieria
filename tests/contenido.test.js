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

test('CMS: consulta únicamente nodos enlazados y conserva texto, URL y atributos seguros',async()=>{
  const queries=[];
  function bound(attributes){
    return {
      ...element(),
      attributes:{...attributes},
      getAttributeNames(){return Object.keys(this.attributes);},
      getAttribute(name){return this.attributes[name]??null;},
      hasAttribute(name){return Object.hasOwn(this.attributes,name);},
      setAttribute(name,value){this.attributes[name]=value;},
      removeAttribute(name){delete this.attributes[name];}
    };
  }
  const title=bound({'data-cms-field':'title'});
  const link=bound({'data-cms-field-href':'link','href':'#inicio'});
  const image=bound({'data-cms-field-src':'image','data-cms-field-alt':'alt'});
  const invalid=bound({'data-cms-field-href':'bad','href':'#inicio'});
  const root=bound({});
  root.querySelectorAll=selector=>{
    queries.push(selector);
    assert.notEqual(selector,'*');
    assert.match(selector,/\[data-cms-field\]/);
    assert.match(selector,/\[data-cms-field-src\]/);
    return [title,link,image,invalid];
  };
  const document={baseURI:'https://example.test/ingenieria/',documentElement:root,querySelectorAll:()=>[]};
  const window={};
  const fields={title:'Texto editado',link:'#cotizador',image:'assets/servicios/pmgd.webp',alt:'Central eléctrica',bad:'javascript:alert(1)'};
  vm.runInNewContext(code,{document,window,location:{search:''},URL,URLSearchParams,
    fetch:async()=>({ok:true,json:async()=>({version:1,fields,collections:{}})})
  });
  await window.rtContenidoReady;
  assert.equal(queries.length,1);
  assert.equal(title.textContent,'Texto editado');
  assert.equal(link.attributes.href,'#cotizador');
  assert.equal(image.attributes.src,'assets/servicios/pmgd.webp');
  assert.equal(image.attributes.alt,'Central eléctrica');
  assert.equal(invalid.attributes.href,undefined);
});
