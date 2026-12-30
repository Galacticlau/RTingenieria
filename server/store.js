'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const defaults = require('../content/defaults.json');
const schema = require('../content/schema.json');
const clone = value => JSON.parse(JSON.stringify(value));
const initial = () => ({revision:0, publishedRevision:0, draft:clone(defaults), published:clone(defaults), updatedAt:null, publishedAt:null});
const previousFieldDefaults = {
  "industriales-1.2": "Control y automatización",
  "industriales-1.3": "para que su proceso funcione mejor.",
  "navegacion-2.19": "https://wa.me/56942584408?text=Hola%20Elizabeth,%20me%20gustar%C3%ADa%20solicitar%20una%20cotizaci%C3%B3n%20comercial.",
  "navegacion-2.20": "WhatsApp Área Comercial (Elizabeth)",
  "suministros-1.5": "https://wa.me/56942584408?text=Hola%20Elizabeth,%20quisiera%20enviar%20un%20requerimiento%20de%20suministros.",
  "ventajas-1.8": "#contacto",
  "cotizador-1.1": "Asistente de Cotización Rápida",
  "cotizador-1.2": "Cotiza tu Proyecto en",
  "cotizador-1.3": "1 Minuto",
  "cotizador-1.4": "Selecciona el tipo de solución eléctrica o industrial que necesitas. Puedes enviar la solicitud directamente a WhatsApp o por correo formal."
};
const previousElectricalImages = {
  "electricas-1": "https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80",
  "electricas-2": "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=600&q=80",
  "electricas-3": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=600&q=80",
  "electricas-4": "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80",
  "electricas-5": "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80",
  "electricas-6": "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=600&q=80"
};
const previousIndustrialFooter = {
  "pie-enlaces-2-1": "Tableros de Fuerza y Control",
  "pie-enlaces-2-2": "Instrumentación de Procesos",
  "pie-enlaces-2-3": "Desarrollo HMI y SCADA",
  "pie-enlaces-2-4": "Salas de Bombas y Motores",
  "pie-enlaces-2-5": "Mantenimiento y Termografía"
};
// Completa campos nuevos en documentos existentes, sin cambiar revisiones ni ediciones.
function withNewDefaults(state) {
  for(const key of ['draft','published']) {
    if(!state[key]?.fields)continue;
    for(const [field,oldValue] of Object.entries(previousFieldDefaults)) {
      if(state[key].fields[field]===oldValue)state[key].fields[field]=clone(defaults.fields[field]);
    }
    for(const [field,value] of Object.entries(defaults.fields)) {
      if((field.startsWith('calc.')||field.startsWith('nav.store')||field.startsWith('nosotros.')||field.startsWith('industrialIntro.'))&&!Object.hasOwn(state[key].fields,field))state[key].fields[field]=clone(value);
    }
    for(const row of state[key].collections?.electricas || []){
      if(row.image===previousElectricalImages[row.template])row.image=defaults.collections.electricas.find(x=>x.template===row.template).image;
    }
    for(const row of state[key].collections?.['pie-enlaces-2'] || []){
      if(row.title===previousIndustrialFooter[row.template])row.title=defaults.collections['pie-enlaces-2'].find(x=>x.template===row.template).title;
    }
    for(const row of state[key].collections?.suministros || []){
      const seed=defaults.collections.suministros.find(x=>x.template===row.template);
      if(!Object.hasOwn(row,'image'))row.image=seed?.image||'';
      if(!Object.hasOwn(row,'alt'))row.alt='';
    }
  }
  return state;
}
class ConflictError extends Error { constructor(){super('El contenido cambió en otra sesión. Recarga el panel antes de guardar.');this.status=409;} }
class ValidationError extends Error {constructor(message){super(message);this.status=400;}}
const fail = m => {throw new ValidationError(m);};

function validateValue(value, field) {
  const {kind,label}=field;
  if(kind==='boolean'){if(typeof value!=='boolean')fail(label+' debe ser verdadero o falso.');return value;}
  if(kind==='list'){
    if(!Array.isArray(value)||value.length>20||value.some(v=>typeof v!=='string'||v.length>1200))fail(label+': máximo 20 elementos de 1200 caracteres.');
    return value.map(x=>x.trim()).filter(Boolean);
  }
  if(typeof value!=='string'||value.length>(kind==='textarea'?6000:kind==='image'||kind==='url'?2048:500))fail(label+': texto inválido o demasiado largo.');
  const v=value.trim();
  if(kind==='url'||kind==='image'){
    if(!v)return v;
    if(/[\x00-\x1f\\]/.test(v)||v.startsWith('//'))fail(label+': enlace inválido.');
    if(kind==='image'){
      if(!/^https?:\/\//i.test(v)&&!/^\/ingenieria\/media\/[a-f0-9-]+\.(jpg|png|webp)$/i.test(v)&&!/^assets\/(?:suministros\/(?:volumen|herramientas|componentes|equipos|repuestos)|paneles\/(?:nosotros|industrial)|servicios\/(?:pmgd|sitr|pmu|slrp|sincronizacion|scada))\.webp$/.test(v))fail(label+': usa una URL HTTP(S) o sube una imagen.');
    }else if(!/^(https?:\/\/|mailto:|tel:|#[-\w]+$|\/(?!\/))/i.test(v))fail(label+': enlace no permitido.');
    if(/^https?:\/\//i.test(v)){try{const u=new URL(v);if(!u.hostname||u.username||u.password)throw Error();}catch{fail(label+': URL inválida.');}}
  }
  if(kind==='phone'&&!/^\d{8,15}$/.test(v))fail(label+': usa entre 8 y 15 dígitos.');
  if(kind==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))fail(label+': correo inválido.');
  if(kind==='icon'&&!/^[a-z0-9-]{1,60}$/.test(v))fail(label+': icono inválido.');
  return v;
}

function validateContent(value) {
  if(!value||value.version!==1||typeof value.fields!=='object'||!value.fields||typeof value.collections!=='object'||!value.collections)fail('Formato de contenido inválido.');
  const cleaned={version:1,fields:{},collections:{}};
  for(const group of schema.groups){
    for(const field of group.fields)cleaned.fields[field.key]=validateValue(value.fields[field.key],field);
    for(const col of group.collections){
      const rows=value.collections[col.key];
      if(!Array.isArray(rows)||rows.length>50)fail(col.label+': máximo 50 tarjetas.');
      const ids=new Set();
      cleaned.collections[col.key]=rows.map(row=>{
        if(!row||typeof row.id!=='string'||!/^[-a-zA-Z0-9_]{1,100}$/.test(row.id)||ids.has(row.id))fail(col.label+': identificador inválido o duplicado.');
        ids.add(row.id);
        if(!col.templates.some(t=>t.key===row.template)||typeof row.visible!=='boolean')fail(col.label+': plantilla o visibilidad inválida.');
        const out={id:row.id,template:row.template,visible:row.visible};
        for(const field of col.fields)out[field.key]=validateValue(row[field.key],field);
        if(!out.title)fail(col.label+': cada tarjeta necesita un título.');
        return out;
      });
    }
  }
  if(cleaned.fields['cotizador.visible'] && !cleaned.collections.areas.some(x=>x.visible))fail('El cotizador visible debe tener al menos un área activa.');
  return cleaned;
}

function update(state,revision,command,content) {
  if(!Number.isSafeInteger(revision)||revision!==state.revision)throw new ConflictError();
  const next=clone(state);
  next.revision++;
  next.updatedAt=new Date().toISOString();
  if(command==='draft') next.draft=validateContent(content);
  else if(command==='publish'){
    next.published=validateContent(next.draft);next.publishedAt=next.updatedAt;next.publishedRevision=next.revision;
  }else throw Error('Operación desconocida');
  return next;
}

// Persistencia de pruebas: un archivo atómico. No usa localStorage ni modifica Git.
function createFileStore(file) {
  let queue=Promise.resolve();
  async function get(){
    try{return withNewDefaults(JSON.parse(await fs.readFile(file,'utf8')))}
    catch(e){if(e.code==='ENOENT')return initial();throw e}
  }
  function write(revision,command,content){
    const task=queue.then(async()=>{
      const next=update(await get(),revision,command,content);
      await fs.mkdir(path.dirname(file),{recursive:true});
      const tmp=file+'.'+crypto.randomUUID()+'.tmp';
      try {await fs.writeFile(tmp,JSON.stringify(next,null,2),{mode:0o600});await fs.rename(tmp,file);}
      finally {await fs.rm(tmp,{force:true}).catch(()=>{});}
      return next;
    });
    queue=task.catch(()=>{});return task;
  }
  return {get,write};
}

// Adaptador destinado al pool mysql2/promise de RTPower. Aislamiento con tabla propia.
function createMysqlStore(pool) {
  let ready;
  async function init(){
    await pool.query('CREATE TABLE IF NOT EXISTS rt_ingenieria_contenido (id TINYINT UNSIGNED PRIMARY KEY, revision INT UNSIGNED NOT NULL, documento LONGTEXT NOT NULL)');
    const first=initial();
    await pool.execute('INSERT IGNORE INTO rt_ingenieria_contenido (id,revision,documento) VALUES (1,0,?)',[JSON.stringify(first)]);
  }
  function ensure(){return ready||(ready=init().catch(e=>{ready=null;throw e}));}
  async function get(){
    await ensure();
    const [rows]=await pool.execute('SELECT documento FROM rt_ingenieria_contenido WHERE id=1');
    if(!rows.length)throw Error('No se encontró contenido de ingeniería');
    return withNewDefaults(JSON.parse(rows[0].documento));
  }
  async function write(revision,command,content){
    const next=update(await get(),revision,command,content);
    const [result]=await pool.execute('UPDATE rt_ingenieria_contenido SET revision=?, documento=? WHERE id=1 AND revision=?',[next.revision,JSON.stringify(next),revision]);
    if(result.affectedRows!==1)throw new ConflictError();
    return next;
  }
  return {get,write,init:ensure};
}

module.exports={createFileStore,createMysqlStore,validateContent,initial,defaults,schema,ConflictError,ValidationError};
