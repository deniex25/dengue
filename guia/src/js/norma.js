/* CódigoDENGUE · Norma Técnica: lectura de la NTS N.° 211 con índice, buscador y visor de páginas originales. */
(() => {
'use strict';
const { $, esc, ui } = CD;
const IMGBASE='norma/';
let nLoaded=false,nHtml='',marks=[],cur=-1,fs=16;
const nb=$('normaBody');
function openNorma(){
  if(nLoaded)return;nLoaded=true;
  nHtml=$('normaTpl').innerHTML.replace(/src="norma\//g,'src="'+IMGBASE);
  nb.innerHTML=nHtml;
  let toc=[];
  try{
    const raw=JSON.parse($('normaToc').textContent);
    toc=Array.isArray(raw)?raw:(Array.isArray(raw&&raw.value)?raw.value:[]);
  }catch(e){}
  $('toc').innerHTML=toc.length?toc.map(([l,t,i])=>'<a href="#'+i+'" class="l'+l+'" data-id="'+i+'">'+esc(t)+'</a>').join(''):'<p class="small">No se pudo cargar el índice.</p>';
}
$('toc').addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;e.preventDefault();
  const el=document.getElementById(a.dataset.id);$('toc').classList.add('hidden');$('nTocBtn').setAttribute('aria-expanded','false');
  if(el)scrollToEl(el)});
$('nTocBtn').addEventListener('click',()=>{const h=$('toc').classList.toggle('hidden');$('nTocBtn').setAttribute('aria-expanded',String(!h))});
function scrollToEl(el){const y=el.getBoundingClientRect().top+window.scrollY-70;window.scrollTo({top:y,behavior:'smooth'})}
/** Enlace «Ver en la norma (pág. N)» del vademécum: abre la norma en esa página. */
CD.irANormaPagina=p=>{
  ui.irA('normaView');
  setTimeout(()=>{const el=nb.querySelector('.pg[data-p="'+p+'"]');if(el)scrollToEl(el)},60);
};
const fold=s=>s.split('').map(ch=>ch.normalize('NFD').charAt(0).toLowerCase()).join('');
let st=null;
$('nBus').addEventListener('input',()=>{clearTimeout(st);st=setTimeout(search,300)});
$('nBus').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();step(e.shiftKey?-1:1)}});
function search(){
  const q=fold($('nBus').value.trim());
  nb.innerHTML=nHtml;marks=[];cur=-1;
  if(q.length<3){$('nCnt').textContent='';return}
  nb.querySelectorAll('details').forEach(d=>d.open=true);
  const walker=document.createTreeWalker(nb,NodeFilter.SHOW_TEXT,null);
  const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
    const txt=node.nodeValue,ft=fold(txt);let i=ft.indexOf(q);if(i<0)continue;
    const frag=document.createDocumentFragment();let last=0;
    while(i>=0&&marks.length<800){
      frag.appendChild(document.createTextNode(txt.slice(last,i)));
      const m=document.createElement('mark');m.textContent=txt.slice(i,i+q.length);frag.appendChild(m);marks.push(m);
      last=i+q.length;i=ft.indexOf(q,last);
    }
    frag.appendChild(document.createTextNode(txt.slice(last)));node.parentNode.replaceChild(frag,node);
    if(marks.length>=800)break;
  }
  $('nCnt').textContent=marks.length?marks.length+(marks.length>=800?'+':'')+' resultados':'Sin resultados';
  if(marks.length)step(1);
}
function step(d){if(!marks.length)return;if(cur>=0)marks[cur].classList.remove('cur');cur=(cur+d+marks.length)%marks.length;
  marks[cur].classList.add('cur');scrollToEl(marks[cur]);$('nCnt').textContent=(cur+1)+' de '+marks.length}
$('nNext').addEventListener('click',()=>step(1));$('nPrev').addEventListener('click',()=>step(-1));
$('nMas').addEventListener('click',()=>{fs=Math.min(22,fs+1);nb.style.fontSize=fs+'px'});
$('nMenos').addEventListener('click',()=>{fs=Math.max(13,fs-1);nb.style.fontSize=fs+'px'});
/* visor de imágenes */
const lb=$('lb');
function openLb(src){lb.querySelector('img').src=src;lb.classList.remove('hidden','zoom');document.body.style.overflow='hidden'}
function closeLb(){if(lb.classList.contains('hidden'))return;lb.classList.add('hidden');document.body.style.overflow=''}
nb.addEventListener('click',e=>{
  const im=e.target.closest('figure.pimg img');if(im){openLb(im.src);return}
  const b=e.target.closest('.orig');if(b)openLb(IMGBASE+b.dataset.img);
});
lb.addEventListener('click',e=>{if(e.target.classList.contains('x')||e.target===lb)closeLb();else if(e.target.tagName==='IMG')lb.classList.toggle('zoom')});
ui.cerrarVisor=closeLb;
CD.alEntrar('normaView',openNorma);
CD.alSalir('normaView',()=>{
  $('nBus').value='';if(nLoaded&&marks.length)nb.innerHTML=nHtml;marks=[];cur=-1;$('nCnt').textContent='';
  $('toc').classList.add('hidden');$('nTocBtn').setAttribute('aria-expanded','false');closeLb();
});
})();
