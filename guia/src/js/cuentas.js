
/* CódigoDENGUE · cuentas: ingreso, cambio de clave, tuerca y administración de cuentas.
   Modo independiente (artefacto o versión sin internet): cuentas en la base compartida del artefacto o en este navegador.
   Modo integrado (?embebido=1 dentro de la aplicación Angular): la sesión la maneja el servidor; esta pantalla no pide ingreso. */
(() => {
'use strict';
const { $, esc, ui } = CD;
const params=new URLSearchParams(location.search);
const EMBEBIDO=params.get('embebido')==='1'&&window.parent!==window;
const EN_SITIO_APP=()=>/\/guia\//i.test(location.pathname);
const avisarApp=accion=>window.parent.postMessage({fuente:'codigodengue',accion},location.origin);
function sesionApp(){
  try{const t=sessionStorage.getItem('dengue_sesion');return t?JSON.parse(t):null}catch(e){return null}
}
/** Sesión del aplicativo Angular (mismo origen): en iframe usa la pestaña padre. */
function sesionDesdeApp(){
  if(EMBEBIDO){
    try{const t=window.parent.sessionStorage.getItem('dengue_sesion');return t?JSON.parse(t):null}catch(e){return null}
  }
  return sesionApp();
}
function irLoginApp(){
  const url=(location.origin||'')+'/login';
  try{if(EMBEBIDO&&window.parent&&window.parent!==window)window.parent.location.replace(url);else location.replace(url)}catch(e){location.replace(url)}
}
function irBuzonApp(vista){
  const q=vista?'?vista='+encodeURIComponent(vista):'';
  const dest=(location.origin||'')+'/sugerencias'+q;
  if(window.top&&window.top!==window)window.top.location.href=dest;else location.href=dest;
}
async function apiSug(metodo,ruta,cuerpo){
  const s=sesionApp();
  if(!s||!s.token)throw new Error('sin_sesion');
  const ops={method:metodo,headers:{Authorization:'Bearer '+s.token}};
  if(cuerpo!==undefined){ops.headers['Content-Type']='application/json';ops.body=JSON.stringify(cuerpo)}
  const r=await fetch('/api/sugerencias'+ruta,ops);
  let det=null;
  try{det=await r.json()}catch(e){det=null}
  if(!r.ok){
    let msg='No se pudo completar la operación.';
    const d=det?.detail;
    if(typeof d==='string')msg=d;
    else if(Array.isArray(d))msg=d.map(x=>x?.msg||String(x)).join(' ');
    throw new Error(msg+' (HTTP '+r.status+')');
  }
  return det;
}
const SEED={dni:'admin',rol:'admin',salt:'a7c91e04b2d85f36',hash:'e1b7e5c5fe1d25dda65e49ab04715a42e0d0a877813667e20a02a054f2f2b191',mustChange:false,activo:true,creado:'inicial',creadoPor:'sistema'};
/* ---- SHA-256 (JS puro, funciona en cualquier contexto) ---- */
function sha256(str){
  const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  const b=new TextEncoder().encode(str),l=b.length,n=((l+9+63)>>6)<<6,m=new Uint8Array(n);
  m.set(b);m[l]=0x80;const dv=new DataView(m.buffer);dv.setUint32(n-8,Math.floor(l*8/4294967296));dv.setUint32(n-4,(l*8)>>>0);
  let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];const w=new Array(64);
  const R=(x,k)=>(x>>>k)|(x<<(32-k));
  for(let o=0;o<n;o+=64){
    for(let i=0;i<16;i++)w[i]=dv.getUint32(o+i*4);
    for(let i=16;i<64;i++){const s0=R(w[i-15],7)^R(w[i-15],18)^(w[i-15]>>>3),s1=R(w[i-2],17)^R(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0}
    let [a,b2,c,d,e,f,g,hh]=h;
    for(let i=0;i<64;i++){const S1=R(e,6)^R(e,11)^R(e,25),ch=(e&f)^(~e&g),t1=(hh+S1+ch+K[i]+w[i])>>>0,S0=R(a,2)^R(a,13)^R(a,22),mj=(a&b2)^(a&c)^(b2&c),t2=(S0+mj)>>>0;hh=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b2;b2=a;a=(t1+t2)>>>0}
    h=[(h[0]+a)>>>0,(h[1]+b2)>>>0,(h[2]+c)>>>0,(h[3]+d)>>>0,(h[4]+e)>>>0,(h[5]+f)>>>0,(h[6]+g)>>>0,(h[7]+hh)>>>0];
  }
  return h.map(x=>x.toString(16).padStart(8,'0')).join('');
}
function newSalt(){const a=new Uint8Array(8);try{crypto.getRandomValues(a)}catch(e){for(let i=0;i<8;i++)a[i]=Math.floor(Math.random()*256)}return Array.from(a).map(x=>x.toString(16).padStart(2,'0')).join('')}
const hashPw=(salt,pw)=>sha256(salt+':'+pw);
/* ---- almacenamiento: base de datos compartida del artefacto o, si no existe, este navegador ---- */
let store=null,modo='local';
function unwrap(r){if(!r)return null;if(typeof r.exists==='boolean'&&!r.exists)return null;if(typeof r.data==='function')return r.data()||null;if(r.data!==undefined&&typeof r.data==='object')return r.data;return(typeof r==='object'&&Object.keys(r).length)?r:null}
function localStore(){
  const K='dengue_cuentas_v1';
  let memoria={}; /* si el navegador no permite localStorage, las cuentas viven en memoria */
  const rd=()=>{try{return JSON.parse(localStorage.getItem(K)||'{}')}catch(e){return memoria}};
  const wr=o=>{try{localStorage.setItem(K,JSON.stringify(o))}catch(e){memoria=o}};
  return{
    async get(p){return rd()[p]||null},
    async set(p,v){const o=rd();o[p]=v;wr(o)}
  };
}
async function initStore(){
  try{
    if(window.claude&&claude.use){
      const db=await Promise.race([claude.use('db'),new Promise(r=>setTimeout(()=>r(null),6000))]);
      if(db){
        const test=await db.doc('cuentasIdx/lista').get();
        store={async get(p){return unwrap(await db.doc(p).get())},async set(p,v){await db.doc(p).set(v)}};
        modo='compartido';
        const idx=unwrap(test);
        if(!idx){ /* base vacía: crear el administrador inicial */
          await store.set('cuentas/admin',SEED);await store.set('cuentasIdx/lista',{ids:['admin']});
        }
        return;
      }
    }
  }catch(e){}
  store=localStore();modo='local';
  if(!(await store.get('cuentasIdx/lista'))){await store.set('cuentas/admin',SEED);await store.set('cuentasIdx/lista',{ids:['admin']})}
}
async function getIds(){const i=await store.get('cuentasIdx/lista');return(i&&i.ids)||[]}
async function addId(id){for(let i=0;i<6;i++){const ids=await getIds();if(ids.includes(id))return;ids.push(id);await store.set('cuentasIdx/lista',{ids});await new Promise(r=>setTimeout(r,150+Math.random()*350));if((await getIds()).includes(id))return}}
/* ---- estado de sesión ---- */
let ME=null,forced=false;
let sesionMemoria=null;
const sess={get(){try{return sessionStorage.getItem('dengue_ses')}catch(e){return sesionMemoria}},set(v){try{v?sessionStorage.setItem('dengue_ses',v):sessionStorage.removeItem('dengue_ses')}catch(e){sesionMemoria=v}}};
window.appShow=w=>show(w);
function show(which){
  const tgt=which==='appMain'?ui.vistaActual:which;
  ['authView','pwView','adminView','sugView',...CD.VISTAS].forEach(v=>$(v).classList.toggle('hidden',v!==tgt));
  if(ME&&!EMBEBIDO)$('hdAcciones').classList.remove('hidden');
  else if(!ME&&!EMBEBIDO)$('hdAcciones').classList.add('hidden');
  ui.cerrarMenu();
  if(tgt!=='gotaView')ui.detenerMetronomo();
  ui.marcarMenu(['adminView','pwView'].includes(which)?'':tgt);
  $('gmenu').classList.add('hidden');$('gear').setAttribute('aria-expanded','false');
  $('gApp').classList.toggle('hidden',which==='appMain');
  $('gAdm').classList.toggle('hidden',!(ME&&ME.rol==='admin')||which==='adminView');
  window.scrollTo(0,0);
}
ui.mostrar=show;
function setMsg(el,t,k){el.innerHTML=t?'<div class="msg '+k+'">'+t+'</div>':''}
function enter(acc){
  ME=acc;if(!EMBEBIDO)sess.set(acc.dni);
  $('gwho').innerHTML='<b>'+esc(acc.dni)+'</b>'+(acc.rol==='admin'?'Administrador':'Usuario');
  if(acc.mustChange){openPw(true)}else show('appMain');
}
/* ---- ingreso ---- */
const fails={};
$('loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const u=$('lgUser').value.trim().toLowerCase(),p=$('lgPass').value;
  const m=$('lgMsg');
  if(!u||!p){m.className='msg err';m.textContent='Ingrese usuario y clave.';return}
  const f=fails[u]||{n:0,t:0};
  if(f.n>=5&&Date.now()<f.t){m.className='msg err';m.textContent='Demasiados intentos. Espere unos segundos e intente de nuevo.';return}
  $('lgBtn').disabled=true;
  try{
    const acc=await store.get('cuentas/'+u);
    if(!acc||hashPw(acc.salt,p)!==acc.hash){
      f.n++;if(f.n>=5)f.t=Date.now()+30000;fails[u]=f;
      m.className='msg err';m.textContent='Usuario o clave incorrectos.';$('lgBtn').disabled=false;return}
    if(!acc.activo){m.className='msg err';m.textContent='La cuenta está desactivada. Comuníquese con el administrador.';$('lgBtn').disabled=false;return}
    fails[u]={n:0,t:0};
    acc.ultimoAcceso=new Date().toISOString();
    try{await store.set('cuentas/'+u,acc)}catch(e2){}
    $('lgPass').value='';$('lgUser').value='';m.className='msg info';m.textContent='';
    enter(acc);
  }catch(err){m.className='msg err';m.textContent='No se pudo verificar la cuenta. Intente de nuevo.'}
  $('lgBtn').disabled=false;
});
/* ---- cambio de clave ---- */
function openPw(isForced){
  forced=!!isForced;
  $('pwTitle').textContent=forced?'Cambie su clave':'Cambiar clave';
  $('pwForced').classList.toggle('hidden',!forced);
  $('pwOldBox').classList.toggle('hidden',forced);
  $('pwCancel').classList.toggle('hidden',forced);
  ['pwOld','pwNew','pwNew2'].forEach(i=>$(i).value='');setMsg($('pwMsg'),'');
  show('pwView');
}
$('pwForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const o=$('pwOld').value,n=$('pwNew').value,n2=$('pwNew2').value;
  const acc=await store.get('cuentas/'+ME.dni);
  if(!forced&&(!acc||hashPw(acc.salt,o)!==acc.hash)){setMsg($('pwMsg'),'La clave actual no es correcta.','err');return}
  if(n.length<8){setMsg($('pwMsg'),'La nueva clave debe tener al menos 8 caracteres.','err');return}
  if(n!==n2){setMsg($('pwMsg'),'Las dos claves nuevas no coinciden.','err');return}
  if(n===ME.dni){setMsg($('pwMsg'),'La nueva clave no puede ser igual al DNI.','err');return}
  if(acc&&hashPw(acc.salt,n)===acc.hash){setMsg($('pwMsg'),'La nueva clave debe ser distinta de la actual.','err');return}
  try{
    const salt=newSalt();
    const upd=Object.assign({},acc,{salt,hash:hashPw(salt,n),mustChange:false,clavCambio:new Date().toISOString()});
    await store.set('cuentas/'+ME.dni,upd);ME=upd;forced=false;
    setMsg($('pwMsg'),'Clave actualizada.','ok');
    setTimeout(()=>show('appMain'),700);
  }catch(err){setMsg($('pwMsg'),'No se pudo guardar la clave. Intente de nuevo.','err')}
});
$('pwCancel').onclick=()=>show('appMain');
/* ---- menú de la tuerca ---- */
$('gear').onclick=e=>{e.stopPropagation();const h=$('gmenu').classList.toggle('hidden');$('gear').setAttribute('aria-expanded',String(!h))};
document.addEventListener('click',e=>{if(!$('gearWrap').contains(e.target)){$('gmenu').classList.add('hidden');$('gear').setAttribute('aria-expanded','false')}});
$('gPw').onclick=()=>EMBEBIDO?avisarApp('cambiar-clave'):openPw(false);
$('gApp').onclick=()=>show('appMain');
function vistaMenuActual(){
  const mapa={appMain:'MANEJO',vadeView:'VADEMECUM',gotaView:'ENFERMERIA',frascoView:'FRASCOS',tapView:'TAP',normaView:'NORMA'};
  return mapa[ui.vistaActual]||'';
}
const etiquetaVista=v=>({MANEJO:'Manejo Dengue',VADEMECUM:'Vademécum',ENFERMERIA:'Calculador de Enfermería',FRASCOS:'Planificador de Frascos',TAP:'Verificador Tap-to-Drop',NORMA:'Norma Técnica',DATOS:'Manejo Dengue · 1 · Datos',CLASIFICACION:'Manejo Dengue · 2 · Clasificación',PLAN:'Manejo Dengue · 3 · Plan de manejo'})[v]||v;
$('gSug').onclick=()=>{
  const vista=vistaMenuActual();
  if(EMBEBIDO)return window.parent.postMessage({fuente:'codigodengue',accion:'sugerencias',vista},location.origin);
  if(EN_SITIO_APP())return irBuzonApp(vista);
  if(vista)$('sugVista').value=vista;
  abrirSug();
};
$('gAdm').onclick=()=>{if(EMBEBIDO)return avisarApp('admin-usuarios');renderAdmin();show('adminView')};
$('gOut').onclick=()=>{
  CD.limpiarTodo();
  if(EMBEBIDO)return avisarApp('salir');
  ME=null;sess.set(null);$('lgMsg').className='msg info';$('lgMsg').textContent='';show('authView');
};
/* ---- buzón de sugerencias (servidor en sitio IIS; solo local en artefacto offline) ---- */
let sugFiltroDesde='',sugFiltroHasta='';
async function leerSugLocal(){const l=await store.get('sugerencias/lista');return Array.isArray(l)?l:[]}
function qsFechaSug(){
  const p=new URLSearchParams();
  if(sugFiltroDesde)p.set('desde',sugFiltroDesde);
  if(sugFiltroHasta)p.set('hasta',sugFiltroHasta);
  const q=p.toString();
  return q?'?'+q:'';
}
async function listarSugServidor(){
  return await apiSug('GET',qsFechaSug());
}
let sugFilasExport=[];
function exportarSugExcel(){
  const filas=sugFilasExport;
  if(!filas.length)return;
  const celda=v=>'<Cell><Data ss:Type="String">'+esc(v==null?'':v)+'</Data></Cell>';
  const fecha=iso=>{const d=new Date(iso);if(isNaN(d.getTime()))return String(iso||'');const p=n=>String(n).padStart(2,'0');return p(d.getDate())+'/'+p(d.getMonth()+1)+'/'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())};
  const encabezado=['Fecha','Usuario','Menú','Sugerencia','Estado'].map(celda).join('');
  const cuerpo=filas.map(s=>'<Row>'+[fecha(s.fecha),s.usuario,etiquetaVista(s.vista),s.texto,s.leida?'Leída':'Nueva'].map(celda).join('')+'</Row>').join('');
  const xml='<?xml version="1.0" encoding="UTF-8"?>\n<?mso-application progid="Excel.Sheet"?>\n<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n<Worksheet ss:Name="Sugerencias"><Table>\n<Row>'+encabezado+'</Row>\n'+cuerpo+'\n</Table></Worksheet></Workbook>';
  const blob=new Blob([xml],{type:'application/vnd.ms-excel'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='sugerencias-'+new Date().toISOString().slice(0,10)+'.xls';
  a.click();
  URL.revokeObjectURL(a.href);
}
function renderFiltroSug(){
  return '<div class="grid2" style="margin-top:10px"><div><label>Desde</label><input type="date" id="sugDesde" value="'+esc(sugFiltroDesde)+'"></div><div><label>Hasta</label><input type="date" id="sugHasta" value="'+esc(sugFiltroHasta)+'"></div></div><div class="bar" style="margin-top:10px"><button class="btn" type="button" id="sugBuscar">Buscar</button><button class="btn sec" type="button" id="sugTodas">Ver todas</button><button class="btn sec" type="button" id="sugExcel" style="margin-left:auto" disabled>Exportar a Excel</button></div>';
}
function engancharFiltroSug(box){
  const b$=id=>box.querySelector('#'+id);
  if(b$('sugBuscar'))b$('sugBuscar').onclick=()=>{sugFiltroDesde=b$('sugDesde').value;sugFiltroHasta=b$('sugHasta').value;renderSug()};
  if(b$('sugTodas'))b$('sugTodas').onclick=()=>{sugFiltroDesde='';sugFiltroHasta='';renderSug()};
  if(b$('sugExcel'))b$('sugExcel').onclick=exportarSugExcel;
}
async function renderSug(){
  const box=$('sugLista');
  const esAdmin=ME&&(ME.rol==='admin'||String(sesionApp()?.rol||'').toUpperCase()==='ADMIN');
  if(!esAdmin){box.innerHTML='';return}
  const viaServidor=EN_SITIO_APP()&&sesionApp();
  if(viaServidor){
    box.innerHTML='<div class="card"><h2>Recibidas</h2><div class="small" style="color:var(--mut)">Sugerencias guardadas en el servidor. Opcionalmente filtre por fechas.</div>'+renderFiltroSug()+'<div id="sugTbl">Cargando…</div></div>';
    engancharFiltroSug(box);
    try{
      const rows=await listarSugServidor();
      sugFilasExport=rows;
      const bx=$('sugExcel');if(bx)bx.disabled=!rows.length;
      if(!rows.length){$('sugTbl').innerHTML='<div class="small" style="color:var(--mut);margin-top:8px">No hay sugerencias registradas.</div>';return}
      let h='<div class="tblwrap"><table class="cta"><tr><th>Fecha</th><th>Usuario</th><th>Menú</th><th>Sugerencia</th><th>Estado</th></tr>';
      rows.forEach(s=>{
        h+='<tr><td>'+esc(new Date(s.fecha).toLocaleString('es-PE'))+'</td><td><b>'+esc(s.usuario)+'</b></td><td>'+esc(etiquetaVista(s.vista))+'</td><td>'+esc(s.texto)+'</td><td><span class="pill '+(s.leida?'on':'warn')+'">'+(s.leida?'Leída':'Nueva')+'</span> <button class="smallbtn" type="button" data-sug="'+esc(String(s.id))+'" data-leida="'+esc(String(s.leida))+'">'+(s.leida?'Marcar como nueva':'Marcar leída')+'</button></td></tr>';
      });
      $('sugTbl').innerHTML=h+'</table></div>';
      $('sugTbl').querySelectorAll('button[data-sug]').forEach(b=>b.onclick=()=>marcarSugServidor(b.dataset.sug,b.dataset.leida==='true'));
    }catch(err){
      const msg=String(err&&err.message==='sin_sesion'?'Ingrese por la página principal (/login) con su usuario del servidor.':(err&&err.message)||err);
      $('sugTbl').innerHTML='<div class="msg err">'+esc(msg)+'</div>';
    }
    return;
  }
  const rows=(await leerSugLocal()).slice().reverse();
  sugFilasExport=rows;
  if(!rows.length){box.innerHTML='<div class="card"><h2>Recibidas</h2><div class="small" style="color:var(--mut)">No hay sugerencias (solo en este navegador).</div></div>';return}
  let h='<div class="card"><h2>Recibidas</h2><div class="small" style="color:var(--warn)">Modo local: no se guardan en la base de datos del servidor.</div><div class="bar"><button class="btn sec" type="button" id="sugExcel">Exportar a Excel</button></div><div class="tblwrap"><table class="cta"><tr><th>Fecha</th><th>Usuario</th><th>Vista</th><th>Sugerencia</th><th>Estado</th></tr>';
  rows.forEach(s=>{
    h+='<tr><td>'+esc(new Date(s.fecha).toLocaleString('es-PE'))+'</td><td><b>'+esc(s.usuario)+'</b></td><td>'+esc(etiquetaVista(s.vista))+'</td><td>'+esc(s.texto)+'</td><td><span class="pill '+(s.leida?'on':'warn')+'">'+(s.leida?'Leída':'Nueva')+'</span> <button class="smallbtn" type="button" data-sug="'+esc(String(s.id))+'">'+(s.leida?'Marcar como nueva':'Marcar leída')+'</button></td></tr>';
  });
  box.innerHTML=h+'</table></div></div>';
  const bx=box.querySelector('#sugExcel');if(bx)bx.onclick=exportarSugExcel;
  box.querySelectorAll('button[data-sug]').forEach(b=>b.onclick=()=>marcarSugLocal(b.dataset.sug));
}
async function marcarSugServidor(id,leida){
  try{await apiSug('PATCH','/'+id+'/lectura',{leida:!leida});renderSug()}catch(err){alert(String(err&&err.message||err))}
}
async function marcarSugLocal(id){
  const rows=await leerSugLocal();
  const s=rows.find(x=>String(x.id)===String(id));
  if(!s)return;
  s.leida=!s.leida;
  await store.set('sugerencias/lista',rows);
  renderSug();
}
function abrirSug(){
  if(EN_SITIO_APP())return irBuzonApp(vistaMenuActual());
  $('sugTxt').value='';setMsg($('sugMsg'),'');renderSug();show('sugView');
}
$('sugForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const vista=$('sugVista').value,t=$('sugTxt').value.trim().replace(/\s+/g,' ');
  if(!vista){setMsg($('sugMsg'),'Indique la opción del menú a la que se refiere la sugerencia.','err');return}
  if(t.length<10){setMsg($('sugMsg'),'La sugerencia debe tener al menos 10 caracteres.','err');return}
  if(t.length>2000){setMsg($('sugMsg'),'La sugerencia admite hasta 2000 caracteres.','err');return}
  if(EN_SITIO_APP()){
    if(!sesionApp()){setMsg($('sugMsg'),'Para guardar en el servidor ingrese por <a href="/login">/login</a> (usuario del sistema), no por el ingreso de la guía local.','err');return}
    try{
      await apiSug('POST','',{texto:t,vista});
      $('sugTxt').value='';
      setMsg($('sugMsg'),'Sugerencia enviada y guardada en el servidor. El administrador la revisará.','ok');
      renderSug();
    }catch(err){setMsg($('sugMsg'),esc(String(err&&err.message||err)),'err')}
    return;
  }
  const rows=await leerSugLocal();
  rows.push({id:Date.now(),fecha:new Date().toISOString(),usuario:ME.dni,vista,texto:t,leida:false});
  try{
    await store.set('sugerencias/lista',rows);
    $('sugTxt').value='';
    setMsg($('sugMsg'),'Sugerencia guardada solo en este navegador (no en el servidor).','ok');
    renderSug();
  }catch(err){setMsg($('sugMsg'),'No se pudo guardar la sugerencia.','err')}
});
/* ---- administración ---- */
let pend=null;
const okDni=d=>/^\d{8}$/.test(d);
$('adGo').onclick=async()=>{
  setMsg($('adMsg'),'');$('adConfirm').classList.add('hidden');
  const d=$('adDni').value.trim(),r=$('adRol').value;
  if(!okDni(d)){setMsg($('adMsg'),'El DNI debe tener 8 dígitos.','err');return}
  if(await store.get('cuentas/'+d)){setMsg($('adMsg'),'Ya existe una cuenta con ese DNI.','err');return}
  pend={d,r};
  $('adConfirm').innerHTML='<div class="msg info"><b>Confirme el dato:</b> DNI <b>'+esc(d)+'</b> · Rol <b>'+(r==='admin'?'Administrador':'Usuario')+'</b>.<br>Al confirmar, la cuenta se activa con usuario y clave iguales al DNI.</div><div class="bar" style="margin-top:8px"><button class="btn" id="adOk" type="button">Confirmar y activar</button><button class="btn sec" id="adNo" type="button">Corregir</button></div>';
  $('adConfirm').classList.remove('hidden');
  $('adOk').onclick=confirmCreate;
  $('adNo').onclick=()=>{pend=null;$('adConfirm').classList.add('hidden')};
};
async function confirmCreate(){
  if(!pend)return;const{d,r}=pend;pend=null;
  try{
    if(await store.get('cuentas/'+d)){setMsg($('adMsg'),'Ya existe una cuenta con ese DNI.','err');return}
    const salt=newSalt();
    await store.set('cuentas/'+d,{dni:d,rol:r,salt,hash:hashPw(salt,d),mustChange:true,activo:true,creado:new Date().toISOString(),creadoPor:ME.dni});
    await addId(d);
    $('adConfirm').classList.add('hidden');$('adDni').value='';
    setMsg($('adMsg'),'Cuenta activada para el DNI '+esc(d)+'. Usuario y clave iniciales: el mismo DNI (se cambia en el primer ingreso).','ok');
    renderAdmin();
  }catch(err){setMsg($('adMsg'),'No se pudo crear la cuenta. Intente de nuevo.','err')}
}
async function renderAdmin(){
  const t=$('adTable');t.innerHTML='<tr><td>Cargando…</td></tr>';
  const ids=await getIds();const rows=[];
  for(const id of ids){const a=await store.get('cuentas/'+id);if(a)rows.push(a)}
  rows.sort((a,b)=>(a.rol===b.rol?a.dni.localeCompare(b.dni):(a.rol==='admin'?-1:1)));
  let h='<tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Último acceso</th><th>Acciones</th></tr>';
  rows.forEach(a=>{
    const me=a.dni===ME.dni;
    h+='<tr><td><b>'+esc(a.dni)+'</b>'+(a.mustChange?'<div class="small" style="color:var(--mut)">cambio de clave pendiente</div>':'')+'</td><td><span class="pill '+(a.rol==='admin'?'adm':'on')+'">'+(a.rol==='admin'?'Administrador':'Usuario')+'</span></td><td><span class="pill '+(a.activo?'on':'off')+'">'+(a.activo?'Activa':'Desactivada')+'</span></td><td>'+(a.ultimoAcceso?esc(new Date(a.ultimoAcceso).toLocaleString('es-PE')):'—')+'</td><td>'+
      ((me||!okDni(a.dni))?'':'<button class="smallbtn warn" data-act="reset" data-id="'+esc(a.dni)+'" type="button">Resetear clave</button>')+
      (me?'':'<button class="smallbtn" data-act="toggle" data-id="'+esc(a.dni)+'" type="button">'+(a.activo?'Desactivar':'Activar')+'</button>')+'</td></tr>';
  });
  t.innerHTML=h;
  t.querySelectorAll('button[data-act]').forEach(b=>b.onclick=()=>adminAct(b));
}
async function adminAct(b){
  const id=b.dataset.id,act=b.dataset.act;
  if(b.dataset.arm!=='1'){b.dataset.arm='1';b.dataset.t=b.textContent;b.textContent='¿Confirmar?';setTimeout(()=>{if(b.isConnected){b.dataset.arm='';b.textContent=b.dataset.t}},4000);return}
  const a=await store.get('cuentas/'+id);if(!a)return;
  try{
    if(act==='reset'){
      const salt=newSalt();
      await store.set('cuentas/'+id,Object.assign({},a,{salt,hash:hashPw(salt,a.dni),mustChange:true}));
      setMsg($('adMsg2'),'Clave de '+esc(id)+' restablecida: usuario y clave vuelven a ser el DNI y deberá cambiarla al ingresar.','ok');
    }else{
      await store.set('cuentas/'+id,Object.assign({},a,{activo:!a.activo}));
      setMsg($('adMsg2'),'Cuenta '+esc(id)+(a.activo?' desactivada.':' activada.'),'ok');
    }
    renderAdmin();
  }catch(err){setMsg($('adMsg2'),'No se pudo completar la acción.','err')}
}
/* ---- arranque ---- */
if(EMBEBIDO){
  document.querySelector('header').classList.add('hidden');
  const s=sesionDesdeApp();
  if(!s||!s.token){irLoginApp();return}
  const rol=s.rol==='ADMIN'?'admin':'usuario';
  enter({dni:s.usuario||'',rol,mustChange:!!s.debe_cambiar_clave,activo:true});
}else{
  (async()=>{
    /* En el sitio publicado (/guia/…), el ingreso oficial es /login (Angular + API); no mostrar ingreso local ni avisos. */
    if(EN_SITIO_APP()&&!EMBEBIDO){
      location.replace((location.origin||'')+'/login');
      return;
    }
    await initStore();
    const m=$('lgMsg');
    m.className='msg info';m.textContent='';
    m.classList.add('hidden');
    $('lgBtn').disabled=false;
    const s=sess.get();
    if(s){try{const a=await store.get('cuentas/'+s);if(a&&a.activo)enter(a)}catch(e){}}
  })();
}
})();
