'use strict';
const http=require('node:http');
const path=require('node:path');
const crypto=require('node:crypto');
const {createFileStore}=require('./store');
const {createEngineeringModule,readBody,reply,redirect,errorResponse}=require('./engineering');
const port=Number(process.env.PORT||3000);
const production=process.env.NODE_ENV==='production';
const root=path.resolve(process.env.STORAGE_ROOT||process.env.RAILWAY_VOLUME_MOUNT_PATH||path.join(__dirname,'..','storage'));
const user=process.env.ADMIN_USER||'admin',password=process.env.ADMIN_PASSWORD||'';
if(password&&password.length<12)throw Error('ADMIN_PASSWORD debe tener al menos 12 caracteres.');
if(production&&!password)throw Error('Configura ADMIN_PASSWORD antes de publicar el servidor independiente.');
const sessions=new Map(), attempts=new Map();
const digest=s=>crypto.createHash('sha256').update(String(s)).digest();
const equal=(a,b)=>crypto.timingSafeEqual(digest(a),digest(b));
const token=()=>crypto.randomBytes(32).toString('hex');
const cookie=req=>String(req.headers.cookie||'').match(/(?:^|;\s*)rtingenieria_sid=([0-9a-f]{64})(?:;|$)/)?.[1];
const auth=req=>{const id=cookie(req),s=sessions.get(id);if(!s||s.expires<Date.now()){if(id)sessions.delete(id);return null;}return s;};
const secure=production?'; Secure':'';
function sameOrigin(req){const from=req.headers.origin;if(!from)return false;try{return new URL(from).host===req.headers.host && ['http:','https:'].includes(new URL(from).protocol)}catch{return false}}
function loginPage(error='',csrf=''){
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Acceso privado | RT POWER</title><link rel="stylesheet" href="/ingenieria/admin/admin.css"></head><body class="rt-admin-login"><main><h1>RT POWER</h1><p>Administración · Ingeniería</p>'+(error?'<p class="rt-error">'+error+'</p>':'')+'<form method="post" action="/admin/login"><input type="hidden" name="csrf" value="'+csrf+'"><label>Usuario<input name="usuario" autocomplete="username" required></label><label>Contraseña<input name="password" type="password" autocomplete="current-password" required></label><button>Ingresar</button></form><a href="/ingenieria/">Volver a la página</a></main></body></html>';
}
const loginNonces=new Map();
function showLogin(res,message='',status=200){
  if(loginNonces.size>1000)loginNonces.clear();
  const csrf=token();loginNonces.set(csrf,Date.now()+10*60*1000);
  res.setHeader('Set-Cookie','rtingenieria_login='+csrf+'; Path=/admin/login; HttpOnly; SameSite=Strict; Max-Age=600'+secure);
  res.setHeader('Cache-Control','no-store');return reply(res,status,loginPage(message,csrf),'text/html; charset=utf-8');
}
const store=createFileStore(path.join(root,'ingenieria','contenido.json'));
const mod=createEngineeringModule({store,mediaRoot:path.join(root,'ingenieria','media'),isAdmin:req=>Boolean(auth(req)),getCsrf:req=>auth(req)?.csrf||'',checkCsrf:req=>Boolean(auth(req)&&equal(req.headers['x-csrf-token']||'',auth(req).csrf)&&sameOrigin(req))});
const server=http.createServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');
  try{
    const u=new URL(req.url,'http://localhost');const p=u.pathname;
    if(p==='/'||p==='/ingenieria')return redirect(res,'/ingenieria/');
    if(p==='/health')return reply(res,200,'OK');
    if(p.startsWith('/ingenieria/')){req.url=p.slice('/ingenieria'.length)+u.search;return mod.publicHandler(req,res);}
    if(p==='/admin/login'&&req.method==='GET'){
      if(auth(req))return redirect(res,'/admin/ingenieria');
      return showLogin(res,password?'':'Configura ADMIN_PASSWORD para habilitar el acceso de prueba.');
    }
    if(p==='/admin/login'&&req.method==='POST'){
      if(!sameOrigin(req))return reply(res,403,'Origen no válido');
      const ip=req.socket.remoteAddress;const now=Date.now();
      const record=attempts.get(ip)||{count:0,until:now+10*60*1000};
      if(record.until<now){record.count=0;record.until=now+10*60*1000;}
      if(record.count>=8)return showLogin(res,'Demasiados intentos. Espera unos minutos.',429);
      record.count++;attempts.set(ip,record);
      const body=new URLSearchParams((await readBody(req,8192)).toString('utf8'));
      const nonce=String(req.headers.cookie||'').match(/(?:^|;\s*)rtingenieria_login=([0-9a-f]{64})(?:;|$)/)?.[1];
      if(!nonce||!equal(nonce,body.get('csrf'))||!(loginNonces.get(nonce)>now))return showLogin(res,'Recarga el inicio de sesión.',403);
      loginNonces.delete(nonce);
      if(!password||!equal(body.get('usuario'),user)||!equal(body.get('password'),password))return showLogin(res,'Usuario o contraseña incorrectos.',401);
      attempts.delete(ip);
      if(cookie(req))sessions.delete(cookie(req));
      const id=token();sessions.set(id,{csrf:token(),expires:now+2*60*60*1000});
      res.setHeader('Set-Cookie','rtingenieria_sid='+id+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=7200'+secure);
      return redirect(res,'/admin/ingenieria');
    }
    if(p==='/admin/logout'&&req.method==='GET'){
      sessions.delete(cookie(req));res.setHeader('Set-Cookie','rtingenieria_sid=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+secure);
      return redirect(res,'/admin/login');
    }
    if(p==='/admin'||p==='/admin/ingenieria'||p.startsWith('/admin/ingenieria/')){
      if(!auth(req)){
        if(p.includes('/api'))return reply(res,401,JSON.stringify({error:'Inicia sesión.'}),'application/json');
        return redirect(res,'/admin/login');
      }
      req.url=(p.slice('/admin/ingenieria'.length)||'/')+u.search;return mod.adminHandler(req,res);
    }
    return reply(res,404,'No encontrado');
  }catch(e){errorResponse(res,e);}
});
setInterval(()=>{const now=Date.now();for(const [k,v] of sessions)if(v.expires<now)sessions.delete(k);for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);for(const [k,v] of loginNonces)if(v<now)loginNonces.delete(k)},60000).unref();
server.listen(port,()=>console.log('RT Ingeniería en http://localhost:'+port+'/ingenieria/'));
