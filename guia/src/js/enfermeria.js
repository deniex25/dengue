/* CódigoDENGUE · herramientas de enfermería: calculador de goteo con metrónomo, planificador de frascos y verificador Tap-to-Drop. */
(() => {
'use strict';
const { $, esc, f, leerNumero, ui } = CD;
const num=leerNumero;
const hhmm=d=>String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
const ddmm=d=>String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear();
const dur=h=>{let m=Math.round(h*60);return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' min'};
/* --- calculador de goteo --- */
let G=null;
function eqVal(){return +document.querySelector('input[name=gEq]:checked').value}
$('gEq').addEventListener('change',()=>{$('gEq').querySelectorAll('label').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked));gCalc()});
['gVol','gTie','gTieU'].forEach(id=>$(id).addEventListener('input',gCalc));
function gCalc(){
  const v=num('gVol'),t=num('gTie'),eq=eqVal();
  if(!(v>0)||!(t>0)){G=null;$('gRes').innerHTML='';$('gMetroCard').classList.add('hidden');stopMetro();return}
  const min=$('gTieU').value==='h'?t*60:t, mlh=v/(min/60), gtt=v*eq/min;
  G={v,min,mlh,gtt,eq};
  let h='<div class="res"><div class="gx">'+f(gtt)+' <small>gotas/min</small></div><div class="sx">'+f(mlh,1)+' ml/h · 1 gota cada '+f(60/gtt,1)+' s</div></div>';
  if(mlh>500)h+='<div class="alert"><b>Sugerencia: Usar Catéter N° 18G o 16G.</b> El flujo supera los 500 ml/h.</div>';
  if(gtt>180)h+='<div class="alert amber">Más de 180 gotas/min es difícil de contar a simple vista'+(eq===60?'.':'; considere usar macrogotero.')+'</div>';
  h+='<div class="bar"><button class="btn" type="button" id="gMetro">Calibrar con metrónomo</button><button class="btn sec" type="button" id="gToF">Planificar frascos</button><button class="btn sec" type="button" id="gToT">Verificar goteo</button></div>';
  $('gRes').innerHTML=h;
  $('mTxt').textContent=f(gtt)+' gotas/min';
  if(metroOn)startMetro();
}
$('gRes').addEventListener('click',e=>{
  if(!G)return;
  if(e.target.id==='gMetro'){$('gMetroCard').classList.remove('hidden');$('gMetroCard').scrollIntoView({behavior:'smooth',block:'center'});if(!metroOn)startMetro()}
  if(e.target.id==='gToF'){const mlh=Math.round(G.mlh*10)/10,eq=String(G.eq);ui.irA('frascoView');$('fFlu').value=mlh;$('fFluU').value='mlh';$('fEq').value=eq;fCalc()}
  if(e.target.id==='gToT'){const gt=Math.round(G.gtt),eq=String(G.eq);ui.irA('tapView');$('tMeta').value=gt;$('tEq').value=eq;tapRender()}
});
/* metrónomo */
let metroOn=false,mTimer=null,actx=null,mNext=0;
function tick(){
  if(!$('mSnd').checked)return;
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();if(actx.state==='suspended')actx.resume();
    const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;
    o.frequency.value=1200;g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(0.4,t+0.004);g.gain.exponentialRampToValueAtTime(0.0001,t+0.05);
    o.connect(g);g.connect(actx.destination);o.start(t);o.stop(t+0.06);}catch(e){}
}
function beat(){
  if(!metroOn||!G)return;
  const dot=$('mDot');dot.classList.add('on');setTimeout(()=>dot.classList.remove('on'),Math.min(120,30000/G.gtt));tick();
  const per=60000/G.gtt;mNext+=per;const now=performance.now();if(mNext<now)mNext=now+per;
  mTimer=setTimeout(beat,mNext-now);
}
function startMetro(){if(!G)return;clearTimeout(mTimer);metroOn=true;mNext=performance.now();$('mBtn').textContent='Detener metrónomo';
  try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();actx.resume&&actx.resume()}catch(e){}beat()}
function stopMetro(){metroOn=false;clearTimeout(mTimer);const b=$('mBtn');if(b)b.textContent='Iniciar metrónomo';$('mDot').classList.remove('on')}
$('mBtn').addEventListener('click',()=>metroOn?stopMetro():startMetro());
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMetro()});
ui.detenerMetronomo=stopMetro;

/* --- planificador de frascos --- */
function nowFill(force){const d=new Date();if(force||!$('fFec').value)$('fFec').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');if(force||!$('fIni').value)$('fIni').value=hhmm(d)}
$('fAhora').addEventListener('click',()=>{nowFill(true);fCalc()});
['fFlu','fFluU','fEq','fFra','fFec','fIni','fTur'].forEach(id=>$(id).addEventListener('input',fCalc));
let rotTxt='';
function fCalc(){
  const fl=num('fFlu'),eq=+$('fEq').value,sz=+$('fFra').value,tur=+$('fTur').value;
  if(!(fl>0)){$('fOut').innerHTML='';return}
  const mlh=$('fFluU').value==='mlh'?fl:fl*60/eq, gtt=mlh*eq/60, h=sz/mlh;
  let o='';
  const fe=$('fFec').value,hi=$('fIni').value;
  if(fe&&hi){
    const st=new Date(fe+'T'+hi+':00'),en=new Date(st.getTime()+h*3600000);
    const otroDia=en.toDateString()!==st.toDateString();
    o+='<div class="res"><div class="sx">El frasco de '+f(sz)+' ml se termina a las</div><div class="gx">'+hhmm(en)+'</div><div class="sx">'+(otroDia?'del '+ddmm(en)+' · ':'')+'Duración: '+dur(h)+'</div></div>';
    rotTxt='FECHA: '+ddmm(st)+'\nHORA INICIO: '+hhmm(st)+'\nHORA TÉRMINO: '+hhmm(en)+(otroDia?' ('+ddmm(en)+')':'')+'\nGOTAS/MIN: '+f(gtt)+' ('+(eq===20?'macrogotero':'microgotero')+')\nVOLUMEN: '+f(sz)+' ml · '+f(mlh,1)+' ml/h';
  }else{
    o+='<div class="res"><div class="sx">Duración del frasco de '+f(sz)+' ml</div><div class="gx">'+dur(h)+'</div><div class="sx">Ingrese la hora de inicio para saber a qué hora se termina.</div></div>';rotTxt='';
  }
  const vt=mlh*tur,nf=vt/sz;
  o+='<div class="alert info">Para un turno de '+tur+' horas necesitarás <b>'+f(nf,1)+' frascos ('+f(vt)+' ml)</b>: deje listos '+Math.ceil(nf-1e-9)+' frasco'+(Math.ceil(nf-1e-9)===1?'':'s')+' de '+f(sz)+' ml.</div>';
  o+='<div class="small">Flujo: '+f(mlh,1)+' ml/h = '+f(gtt)+' gotas/min con '+(eq===20?'macrogotero':'microgotero')+'.</div>';
  if(rotTxt)o+='<h3 style="margin:14px 0 4px;color:var(--navy)">Rótulo para el frasco</h3><div class="rotulo" id="fRot">'+esc(rotTxt)+'</div><div class="bar"><button class="btn sec" type="button" id="fCopy">Copiar rótulo</button><span id="fCopyMsg" class="small"></span></div>';
  $('fOut').innerHTML=o;
}
$('fOut').addEventListener('click',async e=>{
  if(e.target.id!=='fCopy')return;
  let ok=false;try{await navigator.clipboard.writeText(rotTxt);ok=true}catch(err){}
  if(!ok){const r=document.createRange();r.selectNodeContents($('fRot'));const s=getSelection();s.removeAllRanges();s.addRange(r);try{ok=document.execCommand('copy')}catch(err){}}
  $('fCopyMsg').textContent=ok?'Copiado.':'Seleccione el texto del recuadro y cópielo.';
});
CD.alEntrar('frascoView',()=>{nowFill(false);fCalc()});

/* --- verificador tap-to-drop --- */
let taps=[];
function tapRender(){
  const n=taps.length;$('tapN').textContent=n?n:'';
  const meta=num('tMeta'),eq=+$('tEq').value;
  if(n<5){$('tOut').innerHTML=n?'<p style="text-align:center">Siga tocando: faltan '+(5-n)+' toque'+(5-n===1?'':'s')+'.</p>':'';return}
  const L=taps.slice(-8),rate=60000*(L.length-1)/(L[L.length-1]-L[0]),mlh=rate*60/eq;
  let cls='',msg='';
  if(meta>0){const d=(rate-meta)/meta*100;
    if(Math.abs(d)<=10)msg='<div class="alert info"><b>Dentro de la meta</b> ('+(d>=0?'+':'')+f(d)+' % frente a '+f(meta)+' gotas/min).</div>';
    else if(d<0){cls='amber';msg='<div class="alert amber"><b>Más lento que la meta ('+f(d)+' %).</b> Revise si hay obstrucción, acodadura de la línea o vía infiltrada, y ajuste la llave reguladora.</div>'}
    else{cls='warn';msg='<div class="alert"><b>Más rápido que la meta (+'+f(d)+' %).</b> Reduzca el goteo con la llave reguladora.</div>'}}
  $('tOut').innerHTML='<div class="res '+cls+'"><div class="sx">Goteo real medido</div><div class="gx">'+f(rate)+' <small>gotas/min</small></div><div class="sx">'+f(mlh)+' ml/h</div></div>'+msg+'<p class="small">Se usan los últimos '+L.length+' toques. Se considera dentro de la meta una diferencia de hasta 10 %.</p>';
}
function doTap(){
  const t=performance.now();if(taps.length&&t-taps[taps.length-1]>10000)taps=[];
  taps.push(t);const b=$('tapBtn');b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),90);tapRender();
}
$('tapBtn').addEventListener('pointerdown',e=>{e.preventDefault();doTap()});
$('tapBtn').addEventListener('keydown',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)doTap()}});
$('tReset').addEventListener('click',()=>{taps=[];tapRender()});
['tMeta','tEq'].forEach(id=>$(id).addEventListener('input',tapRender));

/* --- al salir de cada herramienta sus datos se borran --- */
CD.alSalir('gotaView',()=>{
  $('gVol').value='';$('gTie').value='';$('gTieU').value='h';document.querySelector('input[name=gEq][value="20"]').checked=true;
  $('gEq').querySelectorAll('label').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked));gCalc();
});
CD.alSalir('frascoView',()=>{
  ['fFlu','fFec','fIni'].forEach(id=>$(id).value='');$('fFluU').value='mlh';$('fEq').value='20';$('fFra').value='1000';$('fTur').value='6';$('fOut').innerHTML='';rotTxt='';
});
CD.alSalir('tapView',()=>{$('tMeta').value='';$('tEq').value='20';taps=[];tapRender()});
})();
