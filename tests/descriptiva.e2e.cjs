const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const DB=JSON.parse(fs.readFileSync('data/dataset.json','utf8'));
const OUT='dist/descriptiva-test-results';
const BASE=process.env.DESCRIPTIVA_BASE||'http://127.0.0.1:8771/dist/descriptiva/index.html';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 fs.mkdirSync(OUT,{recursive:true});
 const server=process.env.DESCRIPTIVA_BASE?null:spawn('python3',['-m','http.server','8771','--bind','127.0.0.1'],{stdio:'ignore'});
 let browser;const passed=[];
 try{
  for(let i=0;i<50;i++){try{if((await fetch(BASE)).ok)break}catch{}await sleep(100);}
  browser=await chromium.launch({headless:true,args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(BASE,{waitUntil:'networkidle'});
  const go=async view=>{await page.locator('#sidebarToggle').click();await page.locator('#nav [data-view="'+view+'"]').click();};
  assert.equal(await page.locator('.page.active').getAttribute('id'),'oferta');
  assert.equal(await page.locator('#nav button').count(),4);
  assert.match(await page.locator('#ox-summary').innerText(),/392 de 392/);
  assert.equal(await page.locator('#oferta-catalogo').count(),1);
  await page.screenshot({path:OUT+'/oferta-escritorio.png',fullPage:true});
  passed.push('cuatro accesos y entrada a oferta con catálogo completo');

  await page.selectOption('#ox-filter-theme','T01');
  assert.doesNotMatch(await page.locator('#ox-summary').innerText(),/392 de 392/);
  await page.locator('[data-ox-reset]').click();
  assert.match(await page.locator('#ox-summary').innerText(),/392 de 392/);
  await page.locator('[data-catalog]').click();
  await page.locator('#offerQuery').fill('zzzzsinresultado');
  assert.match(await page.locator('#offerResults').innerText(),/Sin coincidencias/);
  await page.locator('#offerQuery').fill('');
  assert.match(await page.locator('#offerResults').innerText(),/392 resultados/);
  for(const id of ['O005','O028','O373','O387']){
   await page.locator('#offerQuery').fill(id);
   await page.locator('#offerResults [data-open="'+id+'"]').first().click();
   assert.ok(await page.locator('.descriptive-summary').innerText());
   const displayedDate=await page.locator('.descriptive-summary-row').filter({hasText:'Fecha de consulta'}).locator('dd').innerText();
   assert.ok(!/^\d{5}$/.test(displayedDate),'fecha serial sin formatear');
   assert.equal(await page.locator('.descriptive-details').getAttribute('open'),null);
   await page.locator('.descriptive-details>summary').click();
   const original=DB.Oferta.rows.find(r=>r[0]===id);
   const values=await page.locator('.descriptive-details .drow dd').allTextContents();
   assert.deepEqual(values,original.filter(x=>x!==null&&x!==undefined&&x!=='').map(String));
   await page.keyboard.press('Escape');
  }
  await page.locator('#offerQuery').fill('');
  passed.push('filtros, estado vacío, $0, CLP/UF y campos originales de oferta');

  await go('demanda');
  assert.equal(await page.locator('.demand-card').count(),24);
  for(const row of DB.Demanda.rows){
   await page.locator('#demandResults [data-open="'+row[0]+'"]').click();
   assert.match(await page.locator('.descriptive-summary').innerText(),new RegExp(row[0]==='D001'?'Dato observado':'Población'));
   await page.locator('.descriptive-details>summary').click();
   assert.deepEqual(await page.locator('.descriptive-details .drow dd').allTextContents(),row.filter(x=>x!==null&&x!==undefined&&x!=='').map(String));
   assert.equal(await page.locator('#drawerContent [data-open]').count(),0);
   await page.keyboard.press('Escape');
  }
  await page.locator('#demandQuery').fill('zzzzsinresultado');
  assert.equal(await page.locator('.demand-card').count(),0);
  await page.locator('[data-demand-reset]').click();
  assert.equal(await page.locator('.demand-card').count(),24);
  await page.screenshot({path:OUT+'/demanda-escritorio.png',fullPage:true});
  passed.push('24 señales: campos y unidades originales, filtros y sin vínculos a conclusiones');

  const download=page.waitForEvent('download');
  await page.locator('[data-export="Demanda"]').click();
  assert.ok(fs.readFileSync(await (await download).path(),'utf8').includes('D024'));
  await go('precios');
  assert.match(await page.locator('#precios').innerText(),/97/);
  assert.doesNotMatch(await page.locator('#precios').innerText(),/Hipótesis comercial|15.000–.20.000|C003|C002/);
  assert.equal(await page.locator('#precios [data-ox-band]').count(),0);
  await go('metodo');
  await page.locator('[data-view="busquedas"]').click();
  assert.match(await page.locator('#busquedas').innerText(),/709/);
  await page.locator('#searchQuery').fill('B709');
  await page.locator('#searchResults [data-open="B709"]').first().click();
  assert.match(await page.locator('#drawerContent').innerText(),/B709/);
  await page.keyboard.press('Escape');
  passed.push('CSV, precios por categorías y bitácora secundaria');

  for(const width of [390,320]){
   await page.setViewportSize({width,height:844});
   for(const view of ['oferta','demanda','precios','metodo']){
    await go(view);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+view+' '+width);
    assert.doesNotMatch(await page.locator('.page.active').innerText(),/Afinando detalles|Primera alternativa para pilotear|Hipótesis comercial a validar/);
    await page.screenshot({path:OUT+'/'+view+'-'+width+'.png'});
   }
  }
  await page.goto(BASE+'#conceptos',{waitUntil:'networkidle'});
  assert.equal(await page.locator('.page.active').getAttribute('id'),'oferta');
  if(!process.env.DESCRIPTIVA_BASE){
   await page.goto('file://'+path.resolve('dist/descriptiva/index.html'),{waitUntil:'load'});
   await page.context().setOffline(true);
   await page.reload({waitUntil:'load'});
   assert.match(await page.locator('#ox-summary').innerText(),/392 de 392/);
  }
  assert.deepEqual(errors,[]);
  passed.push('390/320 px, rutas excluidas, uso sin red y cero errores JS');
  console.log('CURSOS DESCRIPTIVA PASS: '+passed.length+' bloques\n'+passed.join('\n'));
 }finally{if(browser)await browser.close();if(server)server.kill('SIGTERM');}
})().catch(e=>{console.error(e);process.exitCode=1;});
