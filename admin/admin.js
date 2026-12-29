/* Editor de Ingeniería, reutilizable dentro de admin_layout.ejs. */
(function(){
  'use strict';
  const root=document.getElementById('rt-ingenieria-admin');
  if(!root)return;
  const api=root.dataset.api,landing=root.dataset.landing;
  let csrf=root.dataset.csrf,state,working,baseSchema,original,active,dirty=false,busy=false;
  let openCard=null,statusNode,contentNode,saveButton,publishButton,previewButton,summaryNode;
  const clone=o=>JSON.parse(JSON.stringify(o));
  const imagePreviewUrl=v=>/^assets\/suministros\/(volumen|herramientas|componentes|equipos|repuestos)\.webp$/.test(v)?new URL(v,new URL(landing,location.origin)).href:/^(https?:\/\/|\/ingenieria\/media\/)/i.test(v)?v:'';

  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);
    if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
  };
  const button=(label,cls,handler)=>{
    const b=el('button',cls,label);b.type='button';b.addEventListener('click',handler);return b;
  };
  const show=(message,error=false)=>{
    statusNode.textContent=message;statusNode.classList.toggle('rt-error',error);
  };
  function setBusy(value){busy=value;updateButtons();}
  function markDirty(){dirty=true;updateButtons();show('Cambios sin guardar.');}
  function updateButtons(){
    if(!saveButton)return;
    saveButton.disabled=busy||!dirty;
    previewButton.disabled=busy||dirty;
    const unpublished=JSON.stringify(state.draft)!==JSON.stringify(state.published);
    publishButton.disabled=busy||dirty||!unpublished;
    summaryNode.textContent=dirty?'Cambios sin guardar':unpublished?'Borrador pendiente de publicar':'Contenido publicado';
    summaryNode.dataset.status=dirty?'dirty':unpublished?'draft':'published';
  }
  async function request(url,options={}){
    const headers=new Headers(options.headers||{});
    if(options.method&&options.method!=='GET')headers.set('X-CSRF-Token',csrf);
    const res=await fetch(url,{credentials:'same-origin',cache:'no-store',...options,headers});
    const data=await res.json().catch(()=>({error:'No fue posible leer la respuesta.'}));
    if(!res.ok)throw Error(data.error||'No fue posible completar la operación.');
    return data;
  }
  async function initialLoad(){
    const data=await request(api);
    state=data;working=clone(data.draft);baseSchema=data.schema;original=data.defaults;csrf=data.csrf||csrf;
    active=baseSchema.groups[0].key;renderShell();
  }
  function renderShell(){
    root.replaceChildren();
    const header=el('div','rt-editor-header'), h=el('div','rt-editor-heading');
    h.append(el('div','rt-editor-kicker','Contenido web'),el('h1','','Ingeniería'),el('p','','Administra las secciones sin modificar el diseño ni el código.'));
    header.append(h);
    const actions=el('div','rt-editor-actions');
    summaryNode=el('div','rt-editor-state');actions.append(summaryNode);
    saveButton=button('Guardar borrador','rt-btn rt-btn-outline',save);
    previewButton=button('Vista previa','rt-btn rt-btn-outline',()=>window.open(landing+'?preview=1','_blank','noopener,noreferrer'));
    publishButton=button('Publicar cambios','rt-btn rt-btn-primary',publish);
    actions.append(saveButton,previewButton,publishButton);
    header.append(actions);root.append(header);
    statusNode=el('div','rt-status','');statusNode.setAttribute('role','status');root.append(statusNode);
    const layout=el('div','rt-editor-layout'),nav=el('nav','rt-editor-nav');nav.setAttribute('aria-label','Secciones de Ingeniería');
    for(const group of baseSchema.groups){
      const b=button(group.label,'rt-section-link',()=>{active=group.key;openCard=null;renderSection();});
      b.dataset.section=group.key;nav.append(b);
    }
    contentNode=el('div','rt-editor-content');layout.append(nav,contentNode);root.append(layout);
    const footer=el('div','rt-editor-footer');
    const link=el('a','','Ver página publicada');link.href=landing;link.target='_blank';link.rel='noopener noreferrer';
    footer.append(link,el('span','','Los cambios solo se ven públicamente después de publicar.'));root.append(footer);
    renderSection();updateButtons();
  }
  function renderSection(){
    const group=baseSchema.groups.find(x=>x.key===active);contentNode.replaceChildren();
    root.querySelectorAll('.rt-section-link').forEach(b=>{const selected=b.dataset.section===active;b.classList.toggle('rt-active',selected);b.setAttribute('aria-current',selected?'page':'false');});
    const title=el('div','rt-section-title');title.append(el('h2','',group.label));
    if(group.key==='ventajas')title.append(el('p','rt-note','Esta sección es opcional y está oculta por defecto. Corresponde al bloque «Un solo equipo para diferentes necesidades»: certificación SEC, evaluación técnica, diseño, soporte y documentación. Solo aparece en la página si activas Mostrar sección de diferenciadores y publicas los cambios.'));
    if(group.key==='suministros')title.append(el('p','rt-note','Edita las fotos, títulos y descripciones; el circuito se adapta al número y orden de las tarjetas visibles.'));
    if(group.key==='cotizador')title.append(el('p','rt-note','Estos canales se usan para generar el mensaje rápido y las solicitudes de cotización. Las demás vías de contacto se editan en Contacto y Navegación.'));
    contentNode.append(title);
    // Collections first: client can quickly find the cards.
    for(const col of group.collections)contentNode.append(renderCollection(col));
    if(group.fields.length){
      const box=el('section','rt-panel');
      box.append(el('h3','','Textos y configuración'));
      const fields=el('div','rt-fields');
      for(const f of group.fields){
        const initial=original.fields[f.key];
        const hint=typeof initial==='string'&&initial.length?initial.slice(0,100):'';
        fields.append(renderField(f,working.fields[f.key],v=>{working.fields[f.key]=v;markDirty();},hint));
      }
      box.append(fields);contentNode.append(box);
    }
  }
  function renderCollection(col){
    const panel=el('section','rt-panel'),head=el('div','rt-panel-head');
    const title=el('div','');title.append(el('h3','',col.label),el('p','rt-muted',working.collections[col.key].length+' elementos'));
    head.append(title);
    const addWrap=el('div','rt-new-controls');
    let template=col.templates[0].key;
    if(col.key==='contactos'){
      const type=el('select','rt-input');type.setAttribute('aria-label','Tipo de tarjeta de contacto');
      col.templates.forEach((t,i)=>{const opt=el('option','',i===2?'Institucional':i===0?'Persona (dorado)':'Persona (azul)');opt.value=t.key;type.append(opt);});
      type.addEventListener('change',()=>template=type.value);addWrap.append(type);
    }
    addWrap.append(button('+ Agregar','rt-btn rt-btn-small rt-btn-primary',()=>{
      if(working.collections[col.key].length>=50){show('Máximo 50 elementos por sección.',true);return;}
      const model=original.collections[col.key].find(x=>x.template===template)||original.collections[col.key][0];
      const row={id:globalThis.crypto?.randomUUID?.()||'nuevo-'+Date.now()+'-'+Math.random().toString(36).slice(2),template:model.template,visible:true};
      for(const f of col.fields){
        row[f.key]=f.kind==='list'?[]:f.kind==='boolean'?false:f.kind==='icon'?model[f.key]||'package':'';
        if(f.key==='cta')row[f.key]=model[f.key]||'Solicitar cotización';
      }
      row.title='Nueva tarjeta';working.collections[col.key].push(row);
      openCard=row.id;markDirty();renderSection();
    }));
    head.append(addWrap);panel.append(head);
    const rows=working.collections[col.key];
    if(!rows.length)panel.append(el('p','rt-empty','No hay elementos. Puedes agregar uno nuevo.'));
    rows.forEach((row,index)=>panel.append(renderCard(col,row,index)));
    return panel;
  }
  function renderCard(col,row,index){
    const list=working.collections[col.key],card=el('details','rt-edit-card');card.open=openCard===row.id;
    const summary=el('summary','rt-card-summary');
    if(row.image&&imagePreviewUrl(row.image)){const img=el('img','rt-thumb');img.src=imagePreviewUrl(row.image);img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';summary.append(img);}
    summary.append(el('strong','rt-card-title',row.title||'Sin título'));
    const stateTag=el('span','rt-tag '+(row.visible?'rt-tag-visible':'rt-tag-hidden'),row.visible?'Visible':'Oculta');
    summary.append(stateTag,el('span','rt-chevron','⌄'));card.append(summary);
    card.addEventListener('toggle',()=>{if(card.open)openCard=row.id;else if(openCard===row.id)openCard=null;});
    const body=el('div','rt-card-body'),bar=el('div','rt-card-controls');
    const vis=el('label','rt-check');const input=el('input','');input.type='checkbox';input.checked=row.visible;
    input.addEventListener('change',()=>{row.visible=input.checked;stateTag.textContent=row.visible?'Visible':'Oculta';stateTag.className='rt-tag '+(row.visible?'rt-tag-visible':'rt-tag-hidden');markDirty();});vis.append(input,el('span','','Mostrar en la página'));
    const move=delta=>{const n=index+delta;if(n<0||n>=list.length)return;[list[index],list[n]]=[list[n],list[index]];openCard=row.id;markDirty();renderSection();};
    const up=button('↑ Subir','rt-btn rt-btn-small rt-btn-outline',()=>move(-1));up.disabled=index===0;
    const down=button('↓ Bajar','rt-btn rt-btn-small rt-btn-outline',()=>move(1));down.disabled=index===list.length-1;
    const del=button('Eliminar','rt-btn rt-btn-small rt-btn-danger',()=>{if(!confirm('¿Eliminar “'+row.title+'” del borrador?'))return;list.splice(index,1);openCard=null;markDirty();renderSection();});
    bar.append(vis,up,down,del);body.append(bar);
    const fields=el('div','rt-fields');
    const institution=col.key==='contactos'&&row.template===col.templates[2].key;
    for(const f of col.fields){
      if(col.key==='contactos'&&((institution&&['name','email','emailHref','phone','phoneHref'].includes(f.key))||(!institution&&['coverage','site','siteHref','schedule'].includes(f.key))))continue;
      fields.append(renderField(f,row[f.key],v=>{row[f.key]=v;if(f.key==='title')summary.querySelector('.rt-card-title').textContent=v||'Sin título';markDirty();}));
    }
    body.append(fields);card.append(body);return card;
  }
  function renderField(f,value,change,hint=''){
    const wrapper=el('div','rt-field'+(['textarea','list','image'].includes(f.kind)?' rt-field-wide':''));
    const label=el('label','rt-label');
    if(f.kind==='boolean'){
      label.classList.add('rt-check');const c=el('input','');c.type='checkbox';c.checked=value===true;c.addEventListener('change',()=>change(c.checked));label.append(c,el('span','',f.label));wrapper.append(label);return wrapper;
    }
    label.append(el('span','',f.label));
    let input;
    if(f.kind==='textarea'||f.kind==='list'){
      input=el('textarea','rt-input');input.rows=f.kind==='list'?4:3;
      input.value=f.kind==='list'?(value||[]).join('\n'):value||'';
    }else if(f.kind==='icon'){
      input=el('select','rt-input');const icons=['package','shopping-cart','wrench','shield-check','settings','search-check','briefcase','globe','zap','factory','truck','cpu','check','tool-case','phone','mail','clipboard-check','map-pin'];
      for(const i of [...new Set([value,...icons].filter(Boolean))]){const opt=el('option','',i);opt.value=i;input.append(opt);}input.value=value||'package';
    }else{
      input=el('input','rt-input');input.type=f.kind==='email'?'email':'text';input.value=value||'';
      if(f.kind==='phone')input.inputMode='numeric';
      if(f.kind==='url'||f.kind==='image')input.placeholder=f.kind==='image'?'https://… o subir archivo':'https://… / #sección / tel: / mailto:';
    }
    input.addEventListener('input',()=>change(f.kind==='list'?input.value.split('\n'):input.value));
    label.append(input);wrapper.append(label);
    if(hint&&f.kind!=='image')wrapper.append(el('small','rt-field-hint','Original: '+hint));
    if(f.kind==='image'){
      const tools=el('div','rt-image-tools');const preview=el('img','rt-image-preview');preview.alt='Vista previa de la imagen';preview.referrerPolicy='no-referrer';
      function updatePreview(){const url=imagePreviewUrl(input.value.trim());preview.hidden=!url;if(url)preview.src=url;else preview.removeAttribute('src');}
      updatePreview();input.addEventListener('input',updatePreview);
      const fileLabel=el('label','rt-upload-label','Subir JPG, PNG o WEBP (máx. 5 MB)');const file=el('input','');file.type='file';file.accept='image/jpeg,image/png,image/webp';fileLabel.append(file);
      file.addEventListener('change',async()=>{
        const f=file.files[0];if(!f)return;
        if(f.size>5*1024*1024){show('La imagen supera los 5 MB.',true);file.value='';return;}
        file.disabled=true;show('Subiendo imagen…');
        try{const uploaded=await request(api+'/image',{method:'POST',headers:{'Content-Type':f.type},body:f});input.value=uploaded.url;change(uploaded.url);updatePreview();show('Imagen subida. Guarda el borrador para asociarla al contenido.');}
        catch(e){show(e.message,true);}finally{file.disabled=false;file.value='';}
      });
      tools.append(preview,fileLabel);wrapper.append(tools);
    }
    return wrapper;
  }
  async function save(){
    if(!dirty||busy)return;setBusy(true);
    show('Guardando borrador…');
    try{
      const newState=await request(api+'/draft',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:state.revision,content:working})});
      state={...state,...newState};working=clone(newState.draft);dirty=false;renderSection();show('Borrador guardado. Puedes previsualizarlo o publicarlo.');
    }catch(e){show(e.message,true);}finally{setBusy(false);}
  }
  async function publish(){
    if(dirty||busy||!confirm('¿Publicar el borrador? Será visible para todos los visitantes de Ingeniería.'))return;
    setBusy(true);show('Publicando…');
    try{
      const newState=await request(api+'/publish',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision:state.revision})});
      state={...state,...newState};working=clone(newState.draft);show('Contenido publicado correctamente.');
    }catch(e){show(e.message,true);}finally{setBusy(false);}
  }
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
  initialLoad().catch(e=>{root.replaceChildren(el('p','rt-error','No se pudo cargar el editor: '+e.message));});
})();
