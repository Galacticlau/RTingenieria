const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const net=require('node:net');
const {spawn}=require('node:child_process');
async function getPort(){return new Promise(r=>{const s=net.createServer().listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>r(p));});});}
test('servidor independiente: acceso, CSRF, borrador privado, publicación e imágenes',async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rt-http-'));
  const testPassword=require('node:crypto').randomBytes(24).toString('hex');
  const port=await getPort(),base='http://127.0.0.1:'+port;
  const child=spawn(process.execPath,['server/app.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,NODE_ENV:'test',PORT:String(port),STORAGE_ROOT:dir,ADMIN_USER:'test',ADMIN_PASSWORD:testPassword},stdio:'ignore'});
  const response=(url,opts={})=>fetch(base+url,{redirect:'manual',...opts});
  try{
    for(let i=0;i<50;i++){try{if((await response('/health')).ok)break}catch{}await new Promise(r=>setTimeout(r,40));}
    assert.equal((await response('/admin/ingenieria/api')).status,401);
    assert.equal((await response('/ingenieria/api/contenido?preview=1')).status,401);
    const page=await response('/admin/login');assert.equal(page.status,200);
    const nonce=page.headers.get('set-cookie').match(/rtingenieria_login=([a-f0-9]+)/)[1];
    const login=await response('/admin/login',{method:'POST',headers:{cookie:'rtingenieria_login='+nonce,origin:base,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({usuario:'test',password:''+testPassword+'',csrf:nonce})});
    assert.equal(login.status,303);
    const cookie=login.headers.get('set-cookie').split(';')[0];
    const headers={cookie,origin:base,'Content-Type':'application/json'};
    const init=await(await response('/admin/ingenieria/api',{headers})).json();
    assert.ok(init.csrf);assert.equal(init.revision,0);
    assert.deepEqual(init.schema.groups.map(g=>g.key),['navegacion','nosotros','electricas','industriales','suministros','cotizador','contacto','pie','seo']);
    const group=key=>init.schema.groups.find(g=>g.key===key);
    assert.equal(group('banner'),undefined);
    assert.ok(group('nosotros').fields.some(f=>f.key==='nosotros.mission'&&f.kind==='textarea'));
    assert.equal(group('experiencia-industrial'),undefined);
    assert.equal(group('contacto').label,'WhatsApp flotante');
    assert.deepEqual(group('contacto').fields.map(f=>f.key),['contacto-2.1','contacto-2.2','contacto-2.3','contacto-2.4']);
    assert.deepEqual(group('contacto').collections,[]);
    for(const key of ['nav.aboutHref','nav.aboutLabel','nav.experienceHref','nav.experienceLabel','nav.experienceMobileLabel','navegacion-1.12','navegacion-1.13','navegacion-1.14','navegacion-1.15','navegacion-2.11','navegacion-2.12','navegacion-2.15','navegacion-2.16']) {
      assert.ok(!group('navegacion').fields.some(f=>f.key===key));
    }
    for(const key of ['pie.contactoExtraVisible','pie.sellosVisible','pie.resumenVisible','pie-1.4','pie-1.5','pie-1.6','pie-1.10','pie-1.11','pie-1.12','pie-1.13','pie-1.14','pie-1.18','pie-1.19']) {
      assert.ok(!group('pie').fields.some(f=>f.key===key));
    }
    assert.ok(group('navegacion').fields.some(f=>f.key==='nav.storeHref'));
    assert.ok(group('pie').fields.some(f=>f.key==='pie-1.16'));
    assert.equal(group('suministros').collections[0].key,'suministros');
    assert.equal(init.draft.fields['calc.visible'],true);
    assert.equal(init.draft.fields['ventajas.visible'],false);
    const draft=init.draft;draft.collections.electricas[0].title='Servicio editado';draft.fields['nosotros.mission']='Misión modificada';
    const body=JSON.stringify({revision:0,content:draft});
    assert.equal((await response('/admin/ingenieria/api/draft',{method:'PUT',headers,body})).status,403);
    headers['X-CSRF-Token']=init.csrf;
    assert.equal((await response('/admin/ingenieria/api/draft',{method:'PUT',headers,body})).status,200);
    const public1=await(await response('/ingenieria/api/contenido')).json();
    assert.notEqual(public1.content.collections.electricas[0].title,'Servicio editado');
    const preview=await(await response('/ingenieria/api/contenido?preview=1',{headers})).json();
    assert.equal(preview.content.collections.electricas[0].title,'Servicio editado');
    assert.equal(preview.content.fields['nosotros.mission'],'Misión modificada');
    assert.notEqual(public1.content.fields['nosotros.mission'],'Misión modificada');
    assert.equal((await response('/admin/ingenieria/api/publish',{method:'POST',headers,body:JSON.stringify({revision:1})})).status,200);
    const public2=await(await response('/ingenieria/api/contenido')).json();
    assert.equal(public2.content.collections.electricas[0].title,'Servicio editado');
    assert.equal(public2.content.fields['industrialIntro.title'],init.published.fields['industrialIntro.title']);
    assert.equal(public2.content.fields['banner-1.2'],init.published.fields['banner-1.2']);
    assert.equal(public2.content.fields['nosotros.mission'],'Misión modificada');
    assert.deepEqual(public2.content.collections.ventajas,init.published.collections.ventajas);
    assert.equal(public2.content.fields['ventajas.visible'],false);
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aK2sAAAAASUVORK5CYII=','base64');
    const bad=await response('/admin/ingenieria/api/image',{method:'POST',headers:{...headers,'Content-Type':'image/png'},body:'not a png'});
    assert.equal(bad.status,400);
    const uploaded=await response('/admin/ingenieria/api/image',{method:'POST',headers:{...headers,'Content-Type':'image/png'},body:png});
    assert.equal(uploaded.status,201);const {url}=await uploaded.json();assert.equal((await response(url)).status,200);
    const landing=await response('/ingenieria/');assert.equal(landing.status,200);assert.match(await landing.text(),/rt-flip-card/);
    const creditLogo=await response('/ingenieria/assets/marca/austra.webp');assert.equal(creditLogo.status,200);assert.equal(creditLogo.headers.get('content-type'),'image/webp');
    assert.equal((await response('/ingenieria/css/suministros.css')).status,200);
    assert.equal((await response('/ingenieria/js/suministros.js')).status,200);
    for(const name of ['volumen','herramientas','componentes','equipos','repuestos','fondo']){
      const asset=await response('/ingenieria/assets/suministros/'+name+'.webp');
      assert.equal(asset.status,200);assert.equal(asset.headers.get('content-type'),'image/webp');
      const bytes=Buffer.from(await asset.arrayBuffer());assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
    }
    for(const name of ['nosotros','industrial']){
      const asset=await response('/ingenieria/assets/paneles/'+name+'.webp');assert.equal(asset.status,200);assert.equal(asset.headers.get('content-type'),'image/webp');
      assert.equal(Buffer.from(await asset.arrayBuffer()).toString('ascii',8,12),'WEBP');
    }
    assert.equal((await response('/ingenieria/assets/suministros/no-existe.webp')).status,404);
    assert.equal((await response('/ingenieria/calculadora.html')).status,200);
    assert.equal((await response('/ingenieria/css/calculadora.css')).status,200);
    const e9=await response('/ingenieria/herramientas/');assert.equal(e9.status,200);assert.match(await e9.text(),/RT Calculadora/);
    assert.equal((await response("/ingenieria/herramientas/rt-suite.css")).status,200);
    assert.equal((await response('/ingenieria/herramientas/rt-math.js')).status,200);
    assert.equal((await response('/ingenieria/herramientas/pdf-fonts.js')).status,200);
    const svg=await response('/ingenieria/herramientas/diagrams/9-12.svg');assert.equal(svg.status,200);assert.equal(svg.headers.get('content-type'),'image/svg+xml');
    assert.equal((await response('/ingenieria/herramientas/private.js')).status,404);
    assert.equal((await response('/ingenieria/css/calculadora-circuito.css')).status,200);
    assert.equal((await response('/ingenieria/js/calculadora-circuito.js')).status,200);
    assert.equal((await response('/ingenieria/js/calculo-sincrono.js')).status,200);
    assert.equal((await response('/ingenieria/js/calculadora.js')).status,200);
    const calcInit=await(await response('/admin/ingenieria/api',{headers})).json();
    const calcDraft=calcInit.draft;calcDraft.fields['calc.visible']=false;
    assert.equal((await response('/admin/ingenieria/api/draft',{method:'PUT',headers,body:JSON.stringify({revision:calcInit.revision,content:calcDraft})})).status,200);
    assert.equal((await response('/ingenieria/calculadora.html')).status,200);
    assert.equal((await response('/ingenieria/calculadora.html?preview=1',{headers})).status,404);
    assert.equal((await response('/admin/ingenieria/api/publish',{method:'POST',headers,body:JSON.stringify({revision:calcInit.revision+1})})).status,200);
    assert.equal((await response('/ingenieria/calculadora.html')).status,404);
    assert.equal((await response('/ingenieria/herramientas/')).status,404);
  }finally{child.kill();await fs.rm(dir,{recursive:true,force:true});}
});
