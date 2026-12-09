/* Edición descriptiva: funciones de presentación sobre los datos originales. */
function renderPrices(){
 const ids=['O005','O006','O028','O386','O374','O388','O373','O019'];
 const names=['Taller asincrónico gratuito','Producto: unidad individual por verificar','Curso individual generalista','Producto: unidad individual por verificar','Curso propio mixto con Zoom','Precio por organización de hasta dos personas','OTEC por persona; mínimo 35','Producto: unidad por verificar'];
 // Mismo cálculo OX y mismas categorías. Las bandas aquí son descriptivas;
 // los filtros interactivos permanecen en Oferta existente.
 const prices=oxShowPrices(ox.records,ox.records,null)
   .replace('Filtrar por banda de precio','Distribución por banda de precio')
   .replace(/El filtro de bandas solo se aplica a esas (\d+) fichas comparables\./,'La distribución reúne únicamente esas $1 fichas comparables.')
   .replace(/<button class="ux-price-band"[^>]*>/g,'<div class="ux-price-band">')
   .replace(/<\/button>/g,'</div>');
 return `${head('Precios observados','Importes registrados en las fuentes, con su modalidad, unidad de cobro y fecha de consulta. Son precios observados al corte del estudio, no tarifas vigentes garantizadas.','Investigación documental · Precios')}
 <div class="panel section">${prices}</div>
 ${section('Referencias con condiciones distintas','Cada ficha conserva la fuente, la fecha y la unidad original. Una tarifa por organización no equivale a una compra individual.')}
 <div class="price-grid">${ids.map((id,i)=>priceTile(byId.get(id),names[i])).join('')}</div>
 <div class="callout">Los precios publicados no acreditan compras realizadas. Los registros sin cifra se conservan separados de los precios publicados a $0.</div>`;
}

function renderMethod(){
 const sources=[
  ['Registro original de investigación',sourceSheet],
  ['Diccionario de categorías','https://drive.google.com/file/d/1MWthN8pd7VZ0fx9ahJV8mArN6RItu2Zs/view'],
  ['Temas y públicos','https://drive.google.com/file/d/14ihioTs9vQ90Cmjj0TsP820oL7euGCI3/view'],
  ['Criterios de precios','https://drive.google.com/file/d/1TtUO0sYeWATPFNPZLvICqmLYpOBwhY69/view']
 ];
 return `${head('Métodos y fuentes','Alcance, unidades de observación y referencias de la investigación. La edición conserva los registros originales y muestra por separado oferta, señales de demanda y precios.','Investigación documental · Trazabilidad')}
 <div class="section grid2"><div class="panel"><h3>Alcance de la investigación</h3><ul class="simple-list">
 <li>Catálogo seleccionado de cursos, programas y recursos; no es un censo de la oferta de Chile.</li>
 <li>Las señales de demanda describen actividades documentadas, no compradores únicos.</li>
 <li>Los públicos declarados, inferidos y sin evidencia suficiente se distinguen en los gráficos.</li>
 <li>Los precios se comparan solo dentro de las categorías de unidad y modalidad definidas en el estudio.</li>
 <li>El corte de los datos se mantiene en noviembre de 2026. La adaptación de presentación no actualiza la evidencia.</li>
 </ul></div><div class="panel"><h3>Qué se puede consultar</h3>
 <div class="statline"><span>O001–O392</span>${tag('teal','392 ofertas y recursos')}</div>
 <div class="statline"><span>D001–D024</span>${tag('blue','24 señales documentadas')}</div>
 <div class="statline"><span>B001–B709</span>${tag('gray','709 búsquedas y cotejos')}</div>
 <p class="xs muted">Los registros de decisiones de la investigación original se conservan en la base y no forman parte de esta presentación descriptiva.</p>
 <button class="btn btn-outline" type="button" data-view="busquedas">Consultar bitácora de búsquedas</button></div></div>
 ${section('Fuentes y archivos de origen','Las fichas incluyen sus referencias, fechas y limitaciones originales.')}
 <div class="source-grid">${sources.map(([name,url])=>`<a class="source-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ↗</a>`).join('')}</div>
 <div class="section callout">Una cifra sin dato no se interpreta como cero. Las cantidades de señales con unidades diferentes no se suman y los porcentajes del catálogo no representan cuotas de mercado.</div>`;
}

function displayDetail(id){
 const x=byId.get(id);
 if(!x||x.tab==='Decisión')return;
 if(!document.getElementById('overlay').classList.contains('open'))detailTrigger=document.activeElement;
 const headers=DB[x.tab].headers;
 const main=x.tab==='Oferta'?x.raw[3]:x.tab==='Demanda'?x.raw[1]:x.raw[2];
 const value=i=>x.raw[i]===null||x.raw[i]===undefined||x.raw[i]===''?'Sin dato publicado':String(x.raw[i]);
 const dateValue=i=>typeof x.raw[i]==='number'&&x.raw[i]>=20000&&x.raw[i]<=80000
  ?new Date(Date.UTC(1899,11,30)+x.raw[i]*86400000).toLocaleDateString('es-CL',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'})
  :value(i);
 const line=(label,text)=>`<div class="descriptive-summary-row"><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`;
 let summary='';
 if(x.tab==='Oferta'){
  const classified=ox.records.find(r=>r.id===id);
  summary=line('Proveedor',value(1))+line('Qué ofrece',value(4))+line('Público declarado',value(6))+
   (classified?line('Evidencia del público',classified.evidence):'')+line('Modalidad',value(8))+
   `<div class="descriptive-summary-row"><dt>Precio observado</dt><dd>${offerPrice(x)} · ${esc(value(15))}</dd></div>`+
   line('Fecha de consulta',dateValue(20));
 }else if(x.tab==='Demanda'){
  summary=line('Dato observado',value(3))+line('Valor y unidad',value(4)+' · '+value(5))+
   line('Base o denominador',value(6))+line('Población',value(7))+line('Fuente',value(14))+
   line('Fecha de consulta',dateValue(13))+line('Limitación',value(19));
 }
 const sourceIndex=x.tab==='Oferta'?21:x.tab==='Demanda'?15:10;
 const original=headers.map((name,i)=>{
  const val=x.raw[i];if(val===null||val===undefined||val==='')return '';
  // Los IDs se conservan como texto del registro; no se enlazan conclusiones
  // ni se construyen asociaciones nuevas entre oferta y demanda.
  const extra=/^(URL|Enlace|Fuente.*URL)/i.test(name)?openLink(val,'Abrir fuente original ↗'):'';
  return `<div class="drow"><dt>${esc(name)}</dt><dd>${esc(val)}</dd>${extra}</div>`;
 }).join('');
 document.getElementById('drawerContent').innerHTML=`<div class="eyebrow">${esc(x.tab==='Demanda'?'Señal documentada':x.tab)} · ${esc(id)}</div><h2>${esc(main||id)}</h2>
 <dl class="descriptive-summary">${summary}</dl><div class="pillbox">${openLink(x.raw[sourceIndex],'Ver fuente original ↗')}<a href="${esc(sourceA(x))}" target="_blank" rel="noopener" class="btn btn-outline btn-small">Ver fila original ↗</a></div>
 <details class="descriptive-details"><summary>Ver registro completo y detalles de la fuente</summary><dl>${original}</dl></details>`;
 document.getElementById('overlay').classList.add('open');
 document.getElementById('overlay').setAttribute('aria-hidden','false');
 document.body.style.overflow='hidden';
 document.querySelector('.close').focus();
}

function render(view){
 if(!labels[view])view='oferta';
 state.view=view;
 const fn={oferta:renderOffer,demanda:renderDemand,precios:renderPrices,busquedas:renderSearch,metodo:renderMethod}[view];
 document.getElementById(view).innerHTML=fn();
 if(view==='oferta')oxPaint();
 document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===view));
 document.querySelectorAll('.nav button').forEach(x=>{
  const on=x.dataset.view===view||(view==='busquedas'&&x.dataset.view==='metodo');
  x.classList.toggle('active',on);if(on)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');
 });
 document.body.classList.remove('home-active');
 document.getElementById('breadcrumb').textContent=labels[view];
 document.title=labels[view]+' · Investigación de cursos · Simón de Cirene';
 closeSidebar(false);window.scrollTo({top:0,behavior:'instant'});
}

function goToCatalogue(){
 if(state.view!=='oferta')render('oferta');
 history.replaceState(null,'','#oferta-catalogo');
 requestAnimationFrame(()=>{
  const el=document.getElementById('oferta-catalogo');
  if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'start',behavior:'instant'});}
 });
}
