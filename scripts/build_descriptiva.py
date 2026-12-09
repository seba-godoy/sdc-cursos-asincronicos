#!/usr/bin/env python3
"""Edición descriptiva autónoma, sin modificar el baseline ni los tres JSON."""
from __future__ import annotations
import argparse
import json
import re
from pathlib import Path
from scripts.build import ROOT, assemble, sha256

OUT=ROOT/'dist/descriptiva'
BASELINE_SHA='82f57a273302275b2458f854fbb7a583f674b578f0fbd5ef063b09bf7515e7c7'

def script_data(html: str, block: str) -> str:
    match=re.search(r'<script\b(?=[^>]*\bid=["\']'+re.escape(block)+r'["\'])[^>]*>(.*?)</script>',html,re.S)
    if not match: raise ValueError('Falta bloque de datos '+block)
    return match.group(1)

def build() -> tuple[bytes,dict]:
    base=assemble(verify=True)
    if sha256(base)!=BASELINE_SHA: raise ValueError('Baseline diferente al autorizado')
    original=base.decode('utf8')
    source=original
    replacement=(ROOT/'src/descriptiva/views.js').read_text(encoding='utf8')
    functions={}
    matches=list(re.finditer(r'^function (\w+)\(',replacement,re.M))
    for i,m in enumerate(matches):
        functions[m.group(1)]=replacement[m.start():matches[i+1].start() if i+1<len(matches) else len(replacement)].strip()
    boundaries={
        'renderPrices':'function filteredSearch(',
        'renderMethod':'let detailTrigger;',
        'displayDetail':'function closeDetail(',
        'render':'function goToCatalogue(',
        'goToCatalogue':'function exportCSV(',
    }
    for name,end in boundaries.items():
        start='function '+name+'('
        if source.count(start)!=1: raise ValueError('Función ambigua: '+name)
        i=source.index(start);j=source.index(end,i)
        source=source[:i]+functions[name]+'\n'+source[j:]

    source=re.sub(r"const labels=\{[^\n]+", "const labels={oferta:'Oferta existente',demanda:'Señales de demanda',precios:'Precios observados',metodo:'Métodos y fuentes',busquedas:'Bitácora de búsquedas'};",source,count=1)
    source=source.replace("view:'inicio',offerQuery", "view:'oferta',offerQuery")
    source=source.replace("else render(labels[oxInitial] ? oxInitial : 'inicio');", "else render(labels[oxInitial] ? oxInitial : 'oferta');")
    source=source.replace("if(labels[hash]) render(hash);", "if(labels[hash]) render(hash);else render('oferta');")
    source=source.replace("head('Mapa de la oferta'", "head('Oferta existente'")
    source=source.replace('${oxRender(providerPanels)}`;', '${oxRender(providerPanels)}${renderOfferCatalogue()}`;',1)
    source=source.replace('id="metodo-catalogo" class="ox-anchor"','id="oferta-catalogo" class="ox-anchor"')
    source=source.replace('El catálogo sin filtros permanece en Métodos y Fuentes.','El catálogo completo está al final de esta sección.')
    source=source.replace("head('Demanda · Necesidades y actividades observadas'", "head('Señales de demanda'")
    source=source.replace('Fase 2 · Qué actividades encontramos','Investigación documental · Actividades observadas')
    source=source.replace(' Las hipótesis comerciales pertenecen a Conclusiones Cruzadas.','')
    source=source.replace("function oxShowPrices(rows,baseRows=rows){", "function oxShowPrices(rows,baseRows=rows,selectedBand=oxState.priceBand){")
    source=source.replace('const selected=oxState.priceBand;', 'const selected=selectedBand;')
    source=source.replace("${openLink('https://drive.google.com/file/d/1g3LHIyoaCqfr4KrCcn1tisy5mRh-owYc/view','Contraevidencia')}",'')

    nav='''<nav class="nav" id="nav" aria-label="Secciones principales">
    <button type="button" data-view="oferta" class="active">▦ Oferta existente</button>
    <button type="button" data-view="demanda">◇ Señales de demanda</button>
    <button type="button" data-view="precios">◌ Precios observados</button>
    <button type="button" data-view="metodo">▤ Métodos y fuentes</button>
  </nav>'''
    source=re.sub(r'<nav class="nav" id="nav".*?</nav>',lambda _:nav,source,count=1,flags=re.S)
    source=re.sub(r'<div class="nav-head" style="padding-top:24px">Herramientas de consulta</div>\s*<nav.*?</nav>','',source,count=1,flags=re.S)
    source=source.replace('<title>Investigación sobre Cursos Asincrónicos | Simón de Cirene</title>','<title>Oferta formativa · Edición descriptiva | Simón de Cirene</title>')
    source=source.replace('Dashboard interactivo y trazable del estudio de oferta, demanda y selección de cursos asincrónicos de Simón de Cirene, Chile 2026.','Investigación descriptiva de oferta formativa, señales documentadas y precios observados. Simón de Cirene, Chile.')
    source=source.replace('Práctica · Investigación de mercado /','Investigación de cursos /')
    source=source.replace('class="brand-caption">Investigación de cursos','class="brand-caption">Edición descriptiva')
    source=source.replace('class="footer-credits"><span>Construido a partir del registro canónico de investigación · Simón de Cirene','class="footer-credits"><span>Edición descriptiva · Corte de datos: noviembre de 2026 · Simón de Cirene')
    source=source.replace('</style>','\n'+(ROOT/'src/descriptiva/edition.css').read_text(encoding='utf8')+'\n</style>',1)

    # Contrato de salida: igualdad literal de los JSON, además de igualdad semántica.
    blocks=['dataset','ox-analysis-data','ux10-demand-brief']
    hashes={}
    for block in blocks:
        old=script_data(original,block);new=script_data(source,block)
        if old!=new: raise ValueError('Se alteraron datos: '+block)
        hashes[block]=sha256(new.encode('utf8'))
    db=json.loads(script_data(source,'dataset'))
    counts={tab:len(value['rows']) for tab,value in db.items()}
    if counts!={'Oferta':392,'Búsquedas':709,'Demanda':24,'Decisión':6}: raise ValueError('Conteos distintos')
    if source.count('data:image/png;base64,')!=3: raise ValueError('Los logos originales cambiaron')
    raw=source.encode('utf8')
    return raw,{'edition':'descriptiva-1.0','baseline':'v1.0.12','baseline_sha256':BASELINE_SHA,
        'sha256':sha256(raw),'bytes':len(raw),'unchanged_rows':counts,'data_blocks_sha256':hashes,
        'primary_views':['oferta','demanda','precios','metodo'],'intended_target':'preview','production_approved':False}

def export(dest: Path=OUT,check: bool=False)->dict:
    raw,manifest=build()
    if not check:
        dest.mkdir(parents=True,exist_ok=True)
        (dest/'index.html').write_bytes(raw)
        (dest/'candidate-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    return manifest

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--output-dir',type=Path,default=OUT)
    args=parser.parse_args()
    print(json.dumps(export(args.output_dir,args.check),ensure_ascii=False,indent=2))
