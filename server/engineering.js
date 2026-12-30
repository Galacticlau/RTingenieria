'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const {schema,defaults,createMysqlStore,ValidationError}=require('./store');
// El editor refleja exclusivamente el diseño aprobado. El esquema completo
// conserva el contenido histórico para no alterar borradores ni publicaciones.
const archivedFields=new Set([
  'navegacion-1.12','navegacion-1.13','navegacion-1.14','navegacion-1.15',
  'navegacion-2.11','navegacion-2.12','navegacion-2.15','navegacion-2.16',
  'pie.contactoExtraVisible','pie.sellosVisible','pie.resumenVisible',
  'pie-1.4','pie-1.5','pie-1.6','pie-1.10','pie-1.11','pie-1.12','pie-1.13','pie-1.14','pie-1.18','pie-1.19'
]);
const whatsappLabels={
  'contacto-2.1':'Título de la ventana',
  'contacto-2.2':'Enlace de WhatsApp',
  'contacto-2.3':'Título del mensaje de contacto',
  'contacto-2.4':'Descripción del mensaje de contacto'
};
const editorSchema={...schema,groups:schema.groups
  .filter(group=>!['ventajas','calculadora','banner','experiencia-industrial'].includes(group.key))
  .map(group=>{
    if(group.key==='contacto')return {...group,label:'WhatsApp flotante',
      fields:group.fields.filter(f=>Object.hasOwn(whatsappLabels,f.key))
        .map(f=>({...f,label:whatsappLabels[f.key]})),collections:[]};
    return {...group,
      fields:group.fields.filter(f=>!archivedFields.has(f.key))};
  })};
const ROOT=path.resolve(__dirname,'..');
const MAX_JSON=750000, MAX_IMAGE=5*1024*1024;
const MIME={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8'};
const assets = new Set([
  // Documentos públicos
  'index.html',
  'calculadora.html',
  // Estilos
  'css/calculadora.css',
  'css/calculadora-circuito.css',
  'css/style-soluciones.css',
  'css/temas.css',
  'css/ingenieria.css',
  'css/suministros.css',
  // Scripts
  'js/calculadora-circuito.js',
  'js/calculo-sincrono.js',
  'js/calculadora.js',
  'js/suministros.js',
  'js/main.js',
  'js/contenido.js',
  // Contenido y editor
  'content/defaults.json',
  'admin/admin.css',
  'admin/admin.js',
  // Fotos, texturas y marca
  'assets/suministros/volumen.webp',
  'assets/suministros/herramientas.webp',
  'assets/suministros/componentes.webp',
  'assets/suministros/equipos.webp',
  'assets/suministros/repuestos.webp',
  'assets/suministros/fondo.webp',
  'assets/servicios/pmgd.webp',
  'assets/servicios/sitr.webp',
  'assets/servicios/pmu.webp',
  'assets/servicios/slrp.webp',
  'assets/servicios/sincronizacion.webp',
  'assets/servicios/scada.webp',
  'assets/marca/austra.webp',
  'assets/paneles/nosotros.webp',
  'assets/paneles/industrial.webp',
]);
const toolAssets=new Set([
  'herramientas/app.js',
  'herramientas/calculations.js',
  'herramientas/diagram-library.js',
  'herramientas/diagrams/9-12.svg',
  'herramientas/diagrams/9-15.svg',
  'herramientas/diagrams/9-24.svg',
  'herramientas/diagrams/9-32.svg',
  'herramientas/diagrams/motor-arranque.svg',
  'herramientas/diagrams/motor-estrella.svg',
  'herramientas/diagrams/motor-permanente.svg',
  'herramientas/diagrams/motor-triangulo.svg',
  'herramientas/diagrams/trafo-dd.svg',
  'herramientas/diagrams/trafo-dy.svg',
  'herramientas/diagrams/trafo-yd.svg',
  'herramientas/diagrams/trafo-yy.svg',
  'herramientas/didactic.js',
  'herramientas/field-tools.js',
  'herramientas/font-license.txt',
  'herramientas/index.html',
  'herramientas/pdf-fonts.js',
  'herramientas/pdf-report.js',
  'herramientas/ric-references.js',
  'herramientas/rt-circuit.css',
  'herramientas/rt-suite.css',
  'herramientas/rt-math.js',
  'herramientas/solar-storage.js',
  'herramientas/style.css',
  'herramientas/technical-references.js',
]);
const safeHtml=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function reply(res,code,body,type='text/plain; charset=utf-8'){
  res.statusCode=code;res.setHeader('Content-Type',type);res.end(body);
}
function json(res,code,object){res.setHeader('Cache-Control','no-store');return reply(res,code,JSON.stringify(object),MIME['.json']);}
function redirect(res,url){res.statusCode=303;res.setHeader('Location',url);res.end();}
function errorResponse(res,error){if(res.headersSent){res.end();return;}const status=error.status||500;if(status===500)console.error('RT Ingeniería:',error.message);json(res,status,{error:status===500?'No fue posible completar la operación.':error.message});}
async function file(res,filename,cache='no-cache'){
  try{const data=await fs.readFile(filename);res.setHeader('Cache-Control',cache);res.setHeader('X-Content-Type-Options','nosniff');reply(res,200,data,MIME[path.extname(filename)]||'application/octet-stream');}
  catch(e){if(e.code==='ENOENT')reply(res,404,'No encontrado');else throw e;}
}
async function readBody(req,max){
  if(Number(req.headers['content-length'])>max){req.resume();throw Object.assign(Error('Archivo o solicitud demasiado grande.'),{status:413});}
  let size=0,chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>max)throw Object.assign(Error('Solicitud demasiado grande.'),{status:413});chunks.push(chunk)}
  return Buffer.concat(chunks);
}
async function readJson(req){
  if(req.body && typeof req.body==='object' && !Buffer.isBuffer(req.body))return req.body; // Express existente
  if(!String(req.headers['content-type']).startsWith('application/json'))throw new ValidationError('La solicitud debe ser JSON.');
  try {return JSON.parse((await readBody(req,MAX_JSON)).toString('utf8'));} catch(e){if(e.status)throw e;throw new ValidationError('JSON inválido.');}
}
function imageType(buffer){
  if(buffer.length<12)return null;
  if(buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff)return 'jpg';
  if(buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';
  if(buffer.subarray(0,4).toString()==='RIFF'&&buffer.subarray(8,12).toString()==='WEBP')return 'webp';
  return null;
}
function editorMarkup(csrf){
  return '<link rel="stylesheet" href="/ingenieria/admin/admin.css"><section id="rt-ingenieria-admin" data-csrf="'+safeHtml(csrf)+'" data-api="/admin/ingenieria/api" data-landing="/ingenieria/"><div class="rt-admin-loading">Cargando editor de Ingeniería…</div></section><script src="/ingenieria/admin/admin.js?v=20261230-1" defer></script>';
}
function adminPage(csrf){
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ingeniería | RT POWER · Admin</title><link rel="stylesheet" href="/ingenieria/admin/admin.css"></head><body class="rt-admin-standalone"><header class="rt-admin-top"><strong>RT POWER <span>Administración</span></strong><a href="/admin/logout">Salir</a></header><main>'+editorMarkup(csrf)+'</main></body></html>';
}
function createEngineeringModule({store,mediaRoot,isAdmin,getCsrf,checkCsrf}){
  if(!store||!mediaRoot||!isAdmin||!getCsrf||!checkCsrf)throw Error('Falta configuración del módulo.');
  async function publicHandler(req,res,next){
    try{
      const u=new URL(req.url,'http://localhost');const p=u.pathname;
      if(req.method!=='GET'&&req.method!=='HEAD'){if(next)return next();return reply(res,405,'Método no permitido');}
      if(p==='/api/contenido'){
        const preview=u.searchParams.get('preview')==='1';
        if(preview&&!isAdmin(req))return json(res,401,{error:'Inicia sesión para ver el borrador.'});
        const state=await store.get();
        return json(res,200,{content:preview?state.draft:state.published, revision:preview?state.revision:state.publishedRevision});
      }
      if(/^\/media\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(p))return await file(res,path.join(mediaRoot,path.basename(p)),'public, max-age=31536000, immutable');
      const asset=p==='/'?'index.html':p==='/herramientas/'?'herramientas/index.html':p.slice(1);
      if(p==='/herramientas')return redirect(res,'/ingenieria/herramientas/');
      if(asset==='index.html'){
        const state=await store.get();
        const content=u.searchParams.get('preview')==='1'&&isAdmin(req)?state.draft:state.published;
        let html=await fs.readFile(path.join(ROOT,'index.html'),'utf8');
        // Metadatos editables también para rastreadores: escapar el contenido, nunca inyectar HTML.
        html=html.replace(/(<title data-cms-field="seo\.1">)[\s\S]*?(<\/title>)/,(_,a,b)=>a+safeHtml(content.fields['seo.1'])+b);
        html=html.replace(/<meta\b[^>]*data-cms-field-content="(seo\.\d+)"[^>]*>/g,(tag,key)=>tag.replace(/content="[^"]*"/,()=> 'content="'+safeHtml(content.fields[key])+'"'));
        res.setHeader('Cache-Control','no-store');return reply(res,200,html,MIME['.html']);
      }
      if(asset==='calculadora.html'||toolAssets.has(asset)){
        const state=await store.get();
        const content=u.searchParams.get('preview')==='1'&&isAdmin(req)?state.draft:state.published;
        if(content.fields['calc.visible']===false)return reply(res,404,'Herramienta no disponible.');
      }
      if(assets.has(asset)||toolAssets.has(asset))return await file(res,path.join(ROOT,asset));
      if(next)return next();
      return reply(res,404,'No encontrado');
    }catch(e){errorResponse(res,e);}
  }
  async function adminHandler(req,res,next){
    try{
      if(!isAdmin(req))return json(res,401,{error:'Inicia sesión como administrador.'});
      const p=new URL(req.url,'http://localhost').pathname;
      if(req.method==='GET'&&p==='/api'){
        const state=await store.get();return json(res,200,{...state,schema:editorSchema,defaults,csrf:getCsrf(req,res)});
      }
      if(req.method==='GET'&&(p==='/'||p==='')){res.setHeader('Cache-Control','no-store');return reply(res,200,adminPage(getCsrf(req,res)),MIME['.html']);}
      if(!['POST','PUT'].includes(req.method)){if(next)return next();return reply(res,405,'Método no permitido');}
      if(!checkCsrf(req,res))return json(res,403,{error:'Sesión o token de seguridad no válido. Recarga el editor.'});
      if(p==='/api/draft'&&req.method==='PUT'){
        const payload=await readJson(req);
        if(!payload||typeof payload!=='object')throw new ValidationError('Contenido inválido.');
        return json(res,200,await store.write(payload.revision,'draft',payload.content));
      }
      if(p==='/api/publish'&&req.method==='POST'){
        const payload=await readJson(req);return json(res,200,await store.write(payload.revision,'publish'));
      }
      if(p==='/api/image'&&req.method==='POST'){
        const buffer=await readBody(req,MAX_IMAGE);
        const kind=imageType(buffer);
        if(!kind||String(req.headers['content-type']).split(';')[0]!==MIME['.'+kind])throw new ValidationError('Solo se permiten imágenes JPG, PNG o WEBP válidas.');
        await fs.mkdir(mediaRoot,{recursive:true});
        const name=crypto.randomUUID()+'.'+kind;
        await fs.writeFile(path.join(mediaRoot,name),buffer,{flag:'wx',mode:0o644});
        return json(res,201,{url:'/ingenieria/media/'+name});
      }
      return reply(res,404,'No encontrado');
    }catch(e){errorResponse(res,e);}
  }
  return {publicHandler,adminHandler,editorMarkup};
}

/* Integración futura: montar después de sesiones, express.json y CSRF global de RTPower.
   El GET del editor lo renderiza admin_layout.ejs del proyecto anfitrión.
   No toca ni reemplaza la autenticación o el catálogo de RTPower. */
function mountEngineering(app,{pool,storageRoot,requireAdmin,csrfProtection,renderAdmin}){
  if(typeof requireAdmin!=='function'||typeof csrfProtection!=='function'||typeof renderAdmin!=='function')throw Error('El anfitrión debe proporcionar autenticación, CSRF y layout de administrador.');
  const store=createMysqlStore(pool);
  const module=createEngineeringModule({store,mediaRoot:path.join(storageRoot,'ingenieria','media'),isAdmin:req=>Boolean(req.session?.isAdmin),getCsrf:(req,res)=>res.locals.csrfToken||'',checkCsrf:req=>typeof req.headers['x-csrf-token']==='string'&&req.headers['x-csrf-token'].length>0}); // CSRF validado por csrfProtection del anfitrión
  app.get('/ingenieria',(req,res,next)=>req.path.endsWith('/')?next():res.redirect('/ingenieria/'));
  app.use('/ingenieria',module.publicHandler);
  app.get('/admin/ingenieria',requireAdmin,(req,res)=>renderAdmin(req,res,module.editorMarkup(res.locals.csrfToken||'')));
  app.use('/admin/ingenieria',requireAdmin,csrfProtection,module.adminHandler);
  return store;
}

module.exports={createEngineeringModule,mountEngineering,editorMarkup,readBody,reply,json,redirect,errorResponse};
