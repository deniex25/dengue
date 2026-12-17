/* CódigoDENGUE · vademécum: medicamentos con dosis para el paciente con dengue y calculadora por peso. */
(() => {
'use strict';
const { $, f, leerNumero } = CD;
const T=()=>$('vdTipo').value, W=()=>{const v=leerNumero('vdPeso');return v>0?v:null};
const need='<p class="small">Ingrese el peso arriba para calcular.</p>';
const tbl=(head,rows)=>'<div class="tw"><table><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table></div>';

const D=[
{id:'para',n:'Paracetamol (acetaminofén)',c:'Analgésico y antipirético',e:'ind',p:38,
 ind:'Fiebre que no cede con medios físicos (baño con agua tibia 2 °C menos que la temperatura del paciente, 10 a 15 minutos). Se da solo si hay fiebre. Es el antipirético de la norma para adultos, niños y gestantes.',
 dos:['<b>Adultos:</b> 500 a 1000 mg VO cada 6 a 8 horas. Dosis máxima: 4 g en 24 horas.','<b>Niños:</b> 10 a 15 mg/kg/dosis VO cada 4 a 6 horas. No más de 5 dosis en 24 horas; máximo 75 mg/kg/día.','<b>Neonatos (Anexo 20):</b> 28–32 semanas de edad gestacional: 10–12 mg/kg/dosis cada 6–8 h, máximo 40 mg/kg/día. 33–37 semanas o a término menores de 10 días: 10–15 mg/kg/dosis cada 6 h, máximo 60 mg/kg/día. A término de 10 días o más: 10–15 mg/kg/dosis cada 6–8 h, máximo 75 mg/kg/día.'],
 pres:'Tabletas 500 mg · Jarabe 120 mg/5 mL · Gotas 100 mg/mL.',
 prec:'Precaución en enfermedad hepática (con o sin insuficiencia) y renal: espaciar las dosis. Evitar la automedicación.',
 ram:'Náuseas y vómitos (frecuentes); prurito; estreñimiento o diarrea; aumento de transaminasas, hepatotoxicidad y falla hepática aguda; oliguria; anemia; agitación; en raros casos reacciones graves de piel (Stevens-Johnson, necrólisis epidérmica tóxica) y anafilaxia (Anexo 21).',
 calc(w,t){
  if(t==='nino'){if(!w)return need;
   let lo=10*w,hi=15*w,cap=false;if(hi>1000){hi=1000;cap=true}if(lo>1000)lo=1000;
   const mx=Math.min(75*w,4000);
   return '<div>Dosis por toma: <span class="big">'+f(lo)+'–'+f(hi)+' mg</span> cada 4 a 6 horas</div>'+
    tbl(['Presentación','Volumen por toma'],[['Jarabe 120 mg/5 mL',f(lo/24,1)+'–'+f(hi/24,1)+' mL'],['Gotas 100 mg/mL',f(lo/100,1)+'–'+f(hi/100,1)+' mL']])+
    '<p>Máximo en 24 horas: <b>'+f(mx)+' mg</b> y no más de 5 tomas.'+(cap?' La dosis por toma se limitó a 1000 mg, la dosis máxima de adulto.':'')+'</p>';}
  return '<div>Dosis por toma: <span class="big">500–1000 mg</span> (1 a 2 tabletas de 500 mg) cada 6 a 8 horas</div><p>Máximo 4000 mg (8 tabletas) en 24 horas.</p>';}},

{id:'paraiv',n:'Paracetamol endovenoso',c:'Analgésico y antipirético · frasco 1000 mg/100 mL (10 mg/mL)',e:'esp',src:'Ficha técnica de paracetamol 10 mg/mL solución para perfusión (AEMPS, España). La NTS 211 solo describe el paracetamol por vía oral.',srcUrl:'https://cima.aemps.es/cima/dochtml/ft/74477/FichaTecnica_74477.html',
 ind:'Fiebre cuando no es posible la vía oral (por ejemplo, vómitos persistentes o intolerancia oral), por tiempo corto. Al tolerar la vía oral, pasar a paracetamol oral.',
 dos:['<b>Hasta 10 kg:</b> 7,5 mg/kg por dosis (0,75 mL/kg). Máximo 30 mg/kg/día.','<b>Más de 10 a 33 kg:</b> 15 mg/kg por dosis (1,5 mL/kg). Máximo 60 mg/kg/día, sin pasar de 2 g.','<b>Más de 33 a 50 kg:</b> 15 mg/kg por dosis (1,5 mL/kg). Máximo 60 mg/kg/día, sin pasar de 3 g.','<b>Más de 50 kg:</b> 1 g por dosis (100 mL). Máximo 4 g/día; 3 g/día si hay factores de riesgo de daño hepático.','Intervalo mínimo de 4 horas entre dosis y no más de 4 dosis en 24 horas. Insuficiencia renal: cada 6 horas como mínimo si la depuración de creatinina es de 10 a 50 mL/min, y cada 8 horas si es menor de 10 mL/min (hemodiálisis).'],
 pres:'Frasco de 1000 mg en 100 mL (10 mg/mL). <b>Verifique siempre que la etiqueta diga 1000 mg/100 mL o 10 mg/mL.</b>',
 warn:'<b>Antes de administrar, revise la etiqueta del frasco:</b> debe decir <b>1000 mg/100 mL</b> o <b>10 mg/mL</b>. Si dice otra concentración, no use esta calculadora. No confunda mg con mL.',
 prec:'Infundir en 15 minutos. En pacientes de hasta 10 kg no colgar el frasco: extraer la dosis con jeringa, diluirla 1 en 10 con cloruro de sodio 0,9 % o dextrosa 5 % y pasarla en 15 minutos. En adultos con hepatopatía, alcoholismo crónico, desnutrición, <b>deshidratación</b> o menos de 50 kg, no pasar de 3 g al día. Contraindicado en insuficiencia hepatocelular grave. Sumar todo el paracetamol que reciba (oral y endovenoso) para no superar el máximo diario. En dengue suele haber transaminasas elevadas: vigilar.',
 ram:'Frecuente: dolor o ardor en el sitio de infusión. Raras: hipotensión, malestar, aumento de transaminasas. Muy raras: trombocitopenia, leucopenia, reacciones alérgicas graves (anafilaxia, broncoespasmo) y reacciones graves de la piel.',
 calc(w){if(!w)return need;
  let mg,mx,txt='';
  if(w<=10){mg=7.5*w;mx=30*w}else if(w<=33){mg=15*w;mx=Math.min(60*w,2000)}else if(w<=50){mg=15*w;mx=Math.min(60*w,3000)}else{mg=1000;mx=4000}
  let h='<div>Dosis por vez: <span class="big">'+f(mg)+' mg = '+f(mg/10,1)+' mL</span> del frasco de 1000 mg/100 mL, en 15 minutos</div><p>Intervalo mínimo de 4 horas y no más de 4 dosis en 24 horas. Máximo diario: <b>'+f(mx)+' mg</b>'+(w>50?' (3000 mg si hay factores de riesgo de daño hepático, como deshidratación o desnutrición)':'')+'.</p>';
  if(w<=10)h+='<div class="alert amber"><b>En pacientes de hasta 10 kg no colgar el frasco: extraer la dosis con jeringa.</b></div>';
  else if(mg<1000)h+='<p>Extraiga los '+f(mg/10,1)+' mL con jeringa (o retire el excedente del frasco).</p>';
  if(w<=10)h+='<p>Diluir los '+f(mg/10,1)+' mL hasta '+f(mg/10*10,1)+' mL con cloruro de sodio 0,9 % o dextrosa 5 %.</p>';
  return h;}},
{id:'crist',n:'Lactato de Ringer / Cloruro de sodio 0,9 %',c:'Soluciones cristaloides isotónicas',e:'ind',p:40,
 ind:'Hidratación endovenosa: mantenimiento en el grupo B1 si no tolera la vía oral, carga en el grupo B2 (signos de alarma) y bolos en el grupo C (choque). De preferencia, soluciones balanceadas como Lactato de Ringer.',
 dos:['<b>B1, mantenimiento endovenoso (si no tolera la vía oral):</b> adultos 2 a 4 mL/kg/h (Anexo 16); niños de 10 kg o más, Holliday-Segar del Anexo 18 (4 mL/kg/h los primeros 10 kg, 2 mL/kg/h los siguientes 10 kg y 1 mL/kg/h por cada kg adicional); menores de 10 kg, 150 mL/kg/día. Gestante: según su edad, ajustado de forma individualizada.','<b>B2, carga inicial:</b> adulto y gestante 10 mL/kg en 1 hora; niño 5 a 7 mL/kg en 1 hora; adulto mayor o con comorbilidad 5 mL/kg en 1 hora.','<b>C, bolo inicial:</b> adulto y niño 20 mL/kg en 15 a 30 minutos; gestante 10 mL/kg en 15 a 30 minutos; adulto mayor o con comorbilidad 250 mL en 15 a 30 minutos.','El descenso escalonado completo y las cargas siguientes se calculan en <b>Manejo Dengue</b>.'],
 pres:'Lactato de Ringer (solución de lactato sódico compuesta) 1 L · Cloruro de sodio 9 ‰ 1000 mL y 500 mL.',
 prec:'Vigilar sobrecarga de volumen (insuficiencia cardiaca o renal, adulto mayor, gestante, niño). En enfermedad renal crónica, evaluar el Lactato de Ringer por su contenido de potasio. Grandes volúmenes de cloruro de sodio 0,9 % causan hipercloremia; al corregirla se usa Lactato de Ringer. No usar soluciones hipotónicas para reanimar.',
 ram:'',
 calc(w,t){if(!w&&t!=='am')return need;
  const r=[];
  if(t==='nino'){const md=w<10?150*w:(4*Math.min(w,10)+2*Math.min(Math.max(w-10,0),10)+Math.max(w-20,0))*24;r.push(['B1 mantenimiento IV',w<10?'150 mL/kg/día':'Holliday-Segar (Anexo 18)',f(md/24)+' mL/h ('+f(md)+' mL en 24 h)']);r.push(['B2 carga','5–7 mL/kg en 1 h',f(5*w)+'–'+f(7*w)+' mL en 1 h']);r.push(['C bolo','20 mL/kg en 15–30 min',f(20*w)+' mL ('+f(40*w)+'–'+f(80*w)+' mL/h)'])}
  else if(t==='gest'){r.push(['B1 mantenimiento','2–4 mL/kg/h',f(2*w)+'–'+f(4*w)+' mL/h']);r.push(['B2 carga','10 mL/kg en 1 h',f(10*w)+' mL en 1 h']);r.push(['C bolo','10 mL/kg en 15–30 min',f(10*w)+' mL ('+f(20*w)+'–'+f(40*w)+' mL/h)'])}
  else if(t==='am'){r.push(['B1 mantenimiento','2–4 mL/kg/h',w?f(2*w)+'–'+f(4*w)+' mL/h':'ingrese el peso']);r.push(['B2 carga','5 mL/kg en 1 h',w?f(5*w)+' mL en 1 h':'ingrese el peso']);r.push(['C bolo','250 mL en 15–30 min','250 mL (500–1000 mL/h)'])}
  else{r.push(['B1 mantenimiento','2–4 mL/kg/h',f(2*w)+'–'+f(4*w)+' mL/h']);r.push(['B2 carga','10 mL/kg en 1 h',f(10*w)+' mL en 1 h']);r.push(['C bolo','20 mL/kg en 15–30 min',f(20*w)+' mL ('+f(40*w)+'–'+f(80*w)+' mL/h)'])}
  return tbl(['Situación','Dosis','Para este paciente'],r)+'<p class="small">En el adulto, los líquidos se calculan con el peso corporal ideal estimado (mujer 45,5 kg, varón 50 kg, más 0,91 × (talla − 152,4 cm)), sea cual sea el IMC. En la gestante se suma la ganancia de peso gestacional. En el niño, el peso ideal se usa en sobrepeso u obesidad.</p>';}},


{id:'ins',n:'Insulina regular (cristalina)',c:'Hipoglucemiante',e:'esp',p:46,
 ind:'Hiperglucemia en el paciente con dengue (aun sin diabetes). También, en hiperpotasemia, junto con gluconato de calcio y bicarbonato de sodio.',
 dos:['Hiperglucemia: 0,1 U/kg/h por vía intravenosa.','Hiperpotasemia: 10 unidades IV seguidas de dextrosa.'],pres:'',
 prec:'La hiperglucemia produce diuresis osmótica, que agrava el choque y puede aparentar buena diuresis.',ram:'',
 calc(w){if(!w)return need;return '<div>Infusión: <span class="big">'+f(0.1*w,1)+' U/h</span></div>'}},

{id:'dex',n:'Dextrosa al 10 %',c:'Solución glucosada',e:'esp',p:46,
 ind:'Hipoglucemia (por ayuno, sobre todo en niños; diabéticos con hipoglucemiantes; insuficiencia hepática grave). Tras la insulina en hiperpotasemia.',
 dos:['Bolo de 2 mL/kg de dextrosa al 10 %. Luego, mantener la glucosa con solución isotónica a dosis de mantenimiento (Holliday-Segar) y evaluar la alimentación enteral.'],pres:'',prec:'Control diario de la glucosa.',ram:'',
 calc(w){if(!w)return need;return '<div>Bolo: <span class="big">'+f(2*w)+' mL</span> de dextrosa al 10 % ('+f(0.2*w,1)+' g de glucosa)</div>'}},

{id:'o2',n:'Oxígeno',c:'Soporte respiratorio',e:'esp',p:45,
 ind:'Sobrecarga de volumen con dificultad respiratoria.',dos:['Iniciar de inmediato a 2–3 litros por minuto; considerar asistencia ventilatoria si lo amerita.'],pres:'',prec:'',ram:'',calc:null},

];

const NO=[
 ['AINE: ibuprofeno, diclofenaco, naproxeno, etc.','Por cualquier vía (IV, IM, oral, rectal): aumentan el riesgo de sangrado digestivo y la elevación de transaminasas.',38],
 ['Ácido acetilsalicílico (aspirina)','Por cualquier vía. En la gestante que lo recibe para prevenir la preeclampsia, evaluar suspenderlo.',38],
 ['Metamizol (dipirona) parenteral','Contraindicado para el dolor o la fiebre.',38],
 ['Corticoides','En ninguna presentación ni dosis: no evitan el choque, el sangrado ni la plaquetopenia, ni aceleran la recuperación de plaquetas.',43],
 ['Inyecciones intramusculares','Son un factor de riesgo de hemorragia grave.',45],
 ['Antieméticos, antiálgicos y diuréticos en el grupo B2','Pueden agravar la depleción de volumen en la fase crítica.',39],
 ['Anticoagulantes y antiagregantes de uso habitual','Evaluar con el médico tratante si continúan, se suspenden o se sustituyen.',32],
 ['Transfusión profiláctica de plaquetas','No se usa por el recuento bajo, con o sin sangrado leve.',45],
 ['Soluciones hipotónicas para reanimar','Causan hiponatremia y sobrecarga.',46],
 ['Antibióticos sin infección bacteriana demostrada','Solo si hay infección agregada, según el PNUME.',28]
];

const chip={ind:'<span class="chipn ind">Indicado</span>',esp:'<span class="chipn esp">Uso específico</span>'};
function renderVade(){
  const w=W(),t=T(),q=$('vdBus').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  const open=new Set([...document.querySelectorAll('#vdList details[open]')].map(d=>d.dataset.id));
  const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  let h='<div class="vdsec">Medicamentos y soluciones</div>';
  D.filter(d=>!q||norm(d.n+' '+d.c+' '+d.ind).includes(q)).forEach(d=>{
    h+='<details class="drug" data-id="'+d.id+'"'+(open.has(d.id)||(q&&q.length>2)?' open':'')+'><summary><b class="dn">'+d.n+'</b>'+chip[d.e]+'<span class="dc">'+d.c+'</span></summary><div class="dbody">';
    if(d.warn)h+='<div class="alert">'+d.warn+'</div>';
    h+='<h4>Cuándo usarlo</h4><p>'+d.ind+'</p>';
    h+='<h4>'+(d.p?'Dosis según la norma':'Dosis según la ficha técnica')+'</h4>'+d.dos.map(x=>'<p>'+x+'</p>').join('');
    if(d.calc)h+='<div class="calc"><b>Calculadora</b>'+(d.warn?'<div class="small" style="color:var(--Cd);font-weight:700">Solo para frasco de 1000 mg/100 mL (10 mg/mL).</div>':'')+d.calc(w,t)+'</div>';
    if(d.pres)h+='<h4>Presentaciones</h4><p>'+d.pres+'</p>';
    if(d.prec)h+='<h4>Precauciones</h4><p>'+d.prec+'</p>';
    if(d.ram)h+='<h4>Reacciones adversas</h4><p>'+d.ram+'</p>';
    h+=(d.p?'<button class="reflink" type="button" data-p="'+d.p+'">Ver en la norma (pág. '+d.p+')</button>':'<p class="small" style="margin-top:8px">Fuente: <a href="'+d.srcUrl+'" target="_blank" rel="noopener">'+d.src+'</a></p>')+'</div></details>';
  });
  const nos=NO.filter(x=>!q||norm(x[0]+' '+x[1]).includes(q));
  if(nos.length){
    h+='<div class="vdsec">No usar o evitar en dengue</div><div class="card"><ul class="nolist">'+nos.map(x=>'<li><b>'+x[0]+'</b><span class="chipn no">No</span><br>'+x[1]+' <button class="reflink" type="button" data-p="'+x[2]+'">pág. '+x[2]+'</button></li>').join('')+'</ul></div>';
  }
  if(h.indexOf('<details')<0&&!nos.length)h+='<div class="card">No hay resultados para la búsqueda.</div>';
  h+='<p class="small">Fuente: NTS N.° 211-MINSA/DGIESP-2024 (paracetamol endovenoso: ficha técnica, porque la norma no lo incluye). Las dosis son las que indica cada fuente; verifique siempre la indicación y la presentación disponible.</p>';
  $('vdList').innerHTML=h;
}
$('vdList').addEventListener('click',e=>{const b=e.target.closest('.reflink');if(b)CD.irANormaPagina(+b.dataset.p)});
['vdPeso','vdTipo','vdBus'].forEach(id=>$(id).addEventListener('input',renderVade));
/** Botón «Usar peso y edad del paciente de Manejo»: toma el último paciente ingresado en Manejo Dengue. */
function usarPacienteDeManejo(){
  const s=CD.ultimoPaciente||{peso:$('peso').value,edad:$('edad').value,edadU:$('edadU').value,gest:$('gest').checked,sexo:$('sexo').value};
  const p=parseFloat(s.peso),e=parseFloat(s.edad),u=s.edadU;
  if(!(p>0)&&!(e>=0)){$('vdNota').textContent='No hay datos del paciente en Manejo Dengue.';return}
  if(p>0)$('vdPeso').value=p;
  if(e>=0){
    const y=u==='a'?e:u==='m'?e/12:e/365;
    $('vdTipo').value=(s.gest&&s.sexo==='F')?'gest':(y<18?'nino':(y>=60?'am':'adulto'));
  }
  $('vdNota').textContent='Se usaron los datos de Manejo Dengue (peso real). Puede cambiarlos.';
}
$('vdUsar').addEventListener('click',()=>{usarPacienteDeManejo();renderVade()});
CD.alEntrar('vadeView',renderVade);
CD.alSalir('vadeView',()=>{
  $('vdPeso').value='';$('vdTipo').value='adulto';$('vdBus').value='';$('vdNota').textContent='';$('vdList').innerHTML='';
});
})();
