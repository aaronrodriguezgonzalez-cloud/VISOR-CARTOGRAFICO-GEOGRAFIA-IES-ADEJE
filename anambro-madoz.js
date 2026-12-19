/* ANAMBRO — Canarias según Madoz (1845–1850).
   Corpus candidato: OCR de Internet Archive; propuestas IGN/NGBE, GRAFCAN, OSM y repertorio ULPGC, no verificadas. */
(function () {
  'use strict';
  if (window.__anambroMadoz || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = id => document.getElementById(id);
  if (!$('madozCheck')) return;
  const root = 'data/madoz/', version = '?v=20261219d';
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g,' ').trim();
  const element = (tag, text, parent) => { const e=document.createElement(tag); if(text!=null)e.textContent=text; if(parent)parent.appendChild(e); return e; };
  const button = (parent, label, fn) => {const e=element('button',label,parent);e.type='button';e.className='action';e.addEventListener('click',fn);return e;};
  const link = (parent,label,url) => {const e=element('a',label,parent);e.href=url;e.target='_blank';e.rel='noopener noreferrer';return e;};
  const open = name => window.AnWin && window.AnWin.open(name);
  const get = async name => { const r=await fetch(root+name+version); if(!r.ok)throw Error('HTTP '+r.status); return r.json(); };
  let index, pending, page=0, layer, scopeLayer, scopeSelected, scopeDB, scopePromise, selected=0, criteria=0, textMatches=null, renderGeneration=0;
  const volumes = new Map(), markers = new Map();
  function volume(n) {
    if(!volumes.has(n))volumes.set(n,get('tomo-'+String(n).padStart(2,'0')+'.json').catch(err=>{volumes.delete(n);throw err;}));
    return volumes.get(n);
  }
  async function load() {
    if(index)return index;
    if(!pending)pending=get('indice.json').then(db=>{
      index=db;
      const opts=(id,key)=> [...new Set(db.fichas.map(r=>r[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')).forEach(v=>{const o=element('option',v,$(id));o.value=v;});
      opts('madozIsla','isla');opts('madozTipo','tipo');
      for(const f of db.fuentes){const o=element('option','Tomo '+f.tomo,$('madozTomo'));o.value=f.tomo;}
      return db;
    }).catch(err=>{pending=null;throw err;});
    return pending;
  }
  function filter() {
    const q=norm($('madozQ').value), island=$('madozIsla').value, tipo=$('madozTipo').value, tomo=$('madozTomo').value;
    return index.fichas.filter(r=>
      r.estado==='candidato territorial' &&
      (!island || (island==='?'?!r.isla:(r.isla===island || r.islas_ambito?.includes(island)))) && (!tipo || r.tipo===tipo) &&
      (!tomo || r.fuente.tomo===+tomo) &&
      (!$('madozGeo').checked || r.coordenadas) &&
      (!q || norm(r.toponimo_original).includes(q) || norm(r.toponimo_actual||"").includes(q) || norm(r.toponimo_ocr_anterior||"").includes(q) || (textMatches && textMatches.has(r.id)))
    ).sort((a,b)=>a.toponimo_original.localeCompare(b.toponimo_original,'es') || a.fuente.tomo-b.fuente.tomo);
  }
  function sourceLabel(r) {const f=r.fuente;return 'Tomo '+f.tomo+' · '+(f.pagina?'p. '+f.pagina+(f.pagina_final && f.pagina!==f.pagina_final?'–'+f.pagina_final:''):'hoja digital '+f.hoja_digital);}
  function render() {
    if(!index || !$('madozCheck').checked)return;
    const rs=filter(), psize=50;
    page=Math.max(0, Math.min(page, Math.ceil(rs.length/psize)-1));
    $('madozCount').textContent=rs.length+' fichas · '+rs.filter(r=>r.coordenadas && r.precision_punto!=='representativa').length+' puntos locales · '+rs.filter(r=>r.precision_punto==='representativa').length+' representativos · '+rs.filter(r=>r.ambito).length+' referencias territoriales (sin punto identificado)';
    $('madozStatus').textContent=$('madozCount').textContent;
    const list=$('madozList');list.replaceChildren();
    for(const r of rs.slice(page*psize,(page+1)*psize)){
      const b=button(list,r.toponimo_original+' — '+r.tipo,()=>show(r));
      b.classList.add('anMadozResult');
      element('small',[r.isla||'isla sin determinar',sourceLabel(r),r.coordenadas?(r.precision_punto==='representativa'?'punto representativo':r.precision_punto==='aproximada'?'referencia aproximada':'ubicación propuesta'):('ámbito: '+(r.ambito?.nombre||'sin determinar'))].join(' · '),b);
    }
    $('madozPage').textContent=rs.length?(page+1)+' / '+Math.ceil(rs.length/psize):'0 / 0';
    $('madozPrev').disabled=page===0;$('madozNext').disabled=(page+1)*psize>=rs.length;
    if(!layer)layer=L.layerGroup().addTo(map);
    layer.clearLayers();markers.clear();
    if(scopeLayer)scopeLayer.clearLayers(); if(scopeSelected)scopeSelected.clearLayers();
    const generation=++renderGeneration;
    if($('madozAmbitos').checked)drawScopes(rs,generation);
    // Agrupar coincidencias espaciales para no ocultar fichas superpuestas.
    const groups=new Map();
    for(const r of rs.filter(r=>r.coordenadas)){const k=r.coordenadas.join(',');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
    for(const grp of groups.values()){
      const [lon,lat]=grp[0].coordenadas;
      const approx=grp.every(r=>r.precision_punto==='aproximada');const rep=grp.some(r=>r.precision_punto==='representativa');
      const m=L.circleMarker([lat,lon],{radius:grp.length>1?8:6,color:rep?'#28658f':approx?'#865b9c':'#ad7300',dashArray:rep?'':'2 4',weight:2,fillColor:rep?'#92bdd9':approx?'#ceaddf':'#f6c453',fillOpacity:.65}).addTo(layer);
      const box=element('div');element('strong',rep?'Punto representativo (ver ficha individual)':approx?'Referencia toponímica aproximada':'Localización propuesta, sin validar',box);
      grp.forEach(r=>{const b=button(box,r.toponimo_original+' · '+r.tipo,()=>show(r));b.style.display='block';markers.set(r.id,m);});
      m.bindPopup(box);m.bindTooltip(element('span',grp.map(r=>r.toponimo_original).join(' / ')));
    }
    if($('madozAmbitos').checked)drawAnchors(rs);
  }
  function drawAnchors(rs){
    const groups=new Map();
    for(const r of rs.filter(r=>r.ancla_territorial)){const k=r.ancla_territorial.coordenadas.join(',');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
    for(const grp of groups.values()){
      const a=grp[0].ancla_territorial,[lon,lat]=a.coordenadas;
      const m=L.circleMarker([lat,lon],{radius:11,color:'#666',dashArray:'3 4',weight:2,fillColor:'#ddd',fillOpacity:.1}).addTo(layer);
      const box=element('div');element('strong','Referencia territorial: '+a.nombre,box);
      element('p','No es el emplazamiento de estos topónimos.',box);
      const list=element('div',null,box);list.style.maxHeight='220px';list.style.overflowY='auto';
      for(const r of grp){const b=button(list,r.toponimo_original+' · '+r.tipo,()=>show(r));b.style.display='block';markers.set(r.id,m);}
      m.bindPopup(box);m.bindTooltip(element('span','Referencia territorial · '+grp.map(r=>r.toponimo_original).join(' / ')));
    }
  }
  async function getScopes(){
    if(scopeDB)return scopeDB;
    if(!scopePromise)scopePromise=get('ambitos.json').then(x=>scopeDB=x).catch(e=>{scopePromise=null;throw e;});
    return scopePromise;
  }
  function scopeGeometry(a,db){
    return {type:'FeatureCollection',features:a.municipios.filter(n=>db[n]).map(n=>({type:'Feature',properties:{municipio:n},geometry:db[n]}))};
  }
  async function drawScopes(rs,generation){
    try{
      const db=await getScopes(); if(generation!==renderGeneration||!$('madozCheck').checked||!$('madozAmbitos').checked)return;
      if(!scopeLayer)scopeLayer=L.layerGroup().addTo(map);
      const groups=new Map();
      for(const r of rs){const a=r.ambito;if(!a||a.nivel!=='jurisdicción')continue;const k=a.municipios.join('|');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
      for(const grp of groups.values()){
        const a=grp[0].ambito;const g=L.geoJSON(scopeGeometry(a,db),{style:{color:'#547da0',weight:1.5,dashArray:'6 5',fillColor:'#547da0',fillOpacity:.11}}).addTo(scopeLayer);
        const box=element('div');element('strong','Ámbito municipal actual de referencia',box);
        element('p',a.municipios.join(' / ')+' · '+grp.length+' fichas sin emplazamiento exacto',box);
        const list=element('div',null,box);list.style.maxHeight='220px';list.style.overflowY='auto';
        for(const r of grp){const b=button(list,r.toponimo_original,()=>show(r));b.style.display='block';}
        g.bindPopup(box);g.bringToBack();
      }
    }catch(e){$('madozStatus').textContent='No se pudieron cargar los ámbitos: '+e.message;}
  }
  async function showScope(r){
    try{const stamp=selected,db=await getScopes();if(stamp!==selected||!$('madozCheck').checked)return;
      if(!scopeSelected)scopeSelected=L.layerGroup().addTo(map);scopeSelected.clearLayers();
      const g=L.geoJSON(scopeGeometry(r.ambito,db),{style:{color:'#28658f',weight:2,dashArray:'5 4',fillOpacity:.08}}).addTo(scopeSelected);
      if(g.getBounds().isValid())map.fitBounds(g.getBounds(),{padding:[25,25],maxZoom:12});
    }catch(e){$('madozStatus').textContent='Ámbito no disponible: '+e.message;}
  }
  function resetResults() { criteria++;textMatches=null;page=0;$('madozTextStatus').textContent='';render(); }
  async function searchText(){
    if(!index)return;
    const q=norm($('madozQ').value); if(q.length<3){$('madozTextStatus').textContent='Escribe al menos tres caracteres.';return;}
    const stamp=++criteria; const result=new Set();const chosen=$('madozTomo').value;
    const tomos=index.fuentes.filter(f=>f.estado==='procesado' && (!chosen || +chosen===f.tomo));
    try{
      $('madozTextStatus').textContent='Consultando OCR…';
      for(const t of tomos){
        const records=await volume(t.tomo);if(stamp!==criteria)return;
        for(const r of records)if(norm(r.ocr_original).includes(q))result.add(r.id);
      }
      if(stamp!==criteria)return;
      textMatches=result;page=0;$('madozTextStatus').textContent='Búsqueda en OCR activa (puede contener errores).';render();
    }catch(e){if(stamp===criteria)$('madozTextStatus').textContent='No se pudo completar la búsqueda: '+e.message;}
  }
  async function show(r) {
    const stamp=++selected,p=$('madozDetalle');p.replaceChildren();open('madozFicha');
    element('h3',r.toponimo_original,p);element('p',sourceLabel(r),p);
    element('p',r.tipo+' · '+(r.isla||'isla sin determinar')+' · Provincia histórica de Canarias',p);
    element('p','Referencia temporal: '+r.periodo_referencia+'. '+r.fecha_datos,p);
    link(p,'Consultar página original digitalizada',r.fuente.url);
    if(r.fuente.url_final!==r.fuente.url){element('span',' · ',p);link(p,'Última página del bloque OCR',r.fuente.url_final);}
    if(r.coordenadas)button(p,'Ver localización propuesta',()=>{
      const [lon,lat]=r.coordenadas;map.setView([lat,lon],Math.max(map.getZoom(),12));
      const m=markers.get(r.id);if(m)m.openPopup();
    });
    if(r.ancla_territorial){const a=r.ancla_territorial;element('p',a.aviso,p);const line=element('p','Referencia de acceso: '+a.nombre+' · ',p);link(line,'Registro IGN',a.fuente);button(p,'Mostrar referencia territorial (no emplazamiento)',()=>{const [lon,lat]=a.coordenadas;map.setView([lat,lon],Math.max(map.getZoom(),11));const m=markers.get(r.id);if(m)m.openPopup();});}
    element('p',r.georreferencia_estado,p);
    if(r.ambito_historico)element('p','Ámbito histórico descrito: '+r.ambito_historico+'; el punto señala su sede, no sus límites.',p);
    if(r.ambito){element('p',r.ambito.aviso,p);button(p,'Ver ámbito de referencia: '+r.ambito.nombre,()=>showScope(r));}
    if(r.municipio_historico)element('p','Municipio histórico: '+r.municipio_historico,p);
    if(r.contexto_administrativo){const c=r.contexto_administrativo;element('p','Jurisdicción en el documento: '+c.literal_ocr+' · ámbito actual posible: '+c.municipios_actuales_posibles.join(' / '),p);if(c.discrepancia_isla)element('p','Discrepancia: el OCR dice '+c.isla_documental+', la jurisdicción apunta a '+c.isla_jurisdiccion+'.',p);}
    if(r.municipio_actual_ign)element('p','Municipio actual de referencia: '+r.municipio_actual_ign,p);
    
    if(r.ngbe_propuesta){const n=r.ngbe_propuesta;const g=element('p','Correspondencia '+(n.clase||'IGN')+': '+n.nombre+' ('+n.codigo+') · '+n.metodo+' · ',p);link(g,'Registro cartográfico',n.fuente);element('small',n.atribucion||(n.clase==='GeoNames'?'GeoNames CC BY 4.0':'Obra derivada de NGBE CC-BY 4.0 ign.es'),p);}
    if(r.motivo_georreferencia)element('p',r.motivo_georreferencia,p);
    if(r.toponimo_actual)element('p','Topónimo actual: '+r.toponimo_actual,p);
    if(r.nota_localizacion_historica)element('p',r.nota_localizacion_historica,p);
    if(r.fuente_localizacion_historica)link(p,'Estudio histórico de la localización',r.fuente_localizacion_historica);
    const msg=element('p','Cargando OCR…',p);
    try{
      const data=(await volume(r.fuente.tomo)).find(x=>x.id===r.id);if(stamp!==selected)return;
      if(!data)throw Error('Ficha no encontrada');
      msg.textContent=data.texto_cotejado?'Transcripción cotejada con el facsímil.':'Transcripción automática del bloque OCR recuperado. Puede tener errores en cifras, palabras o límites del artículo; verificar en el impreso original.';
      msg.className='anMadozWarning';
      if(data.cotejo_cabecera && !data.texto_cotejado) element('p','Encabezamiento cotejado con el facsímil; cuerpo pendiente de cotejo.',p);
      const figures=data.cifras_documentales||{};
      const labels={casas:'Casas',vecinos:'Vecinos (hogares)',almas:'Almas (habitantes)'};
      if(Object.keys(figures).length){
        element('h4','Cifras del documento',p);
        const metrics=element('div',null,p);metrics.className='anMadozMetrics';
        for(const [k,values] of Object.entries(figures)){
          const item=element('div',null,metrics);
          element('small',labels[k]||k,item);element('strong',values.join(' / '),item);
        }
        if(!data.texto_cotejado)element('small','Cifras literales OCR; no corregidas ni calculadas.',p);
      }
      element('h4','Texto del diccionario por apartados',p);
      for(const section of (data.apartados || [{titulo:'Descripción',texto:data.ocr_original}])){
        const block=element('section',null,p);block.className='anMadozSection';
        element('h4',section.titulo,block);element('div',section.texto,block).className='anMadozOCR';
      }
      const raw=element('details',null,p);element('summary','Ver texto continuo / OCR original',raw);
      element('div',data.texto_cotejado||data.ocr_original,raw).className='anMadozOCR';
      if(data.candidatos_geograficos?.length){
        element('h4','Coincidencias toponímicas actuales (no verificadas)',p);
        for(const c of data.candidatos_geograficos){const line=element('div',null,p);link(line,c.nombre+' · '+c.codigo+' · '+(c.atribucion||c.clase||''),c.fuente);if(Number.isFinite(c.lat)&&Number.isFinite(c.lon))button(line,'Ver candidato (no confirmado)',()=>map.setView([c.lat,c.lon],17));}
      }
    if(data.candidatos_grafcan?.length){element('h4','Alternativas GRAFCAN (no confirmadas)',p);for(const c of data.candidatos_grafcan){const line=element('div',null,p);element('span',c.nombre+' · '+c.localizacion,line);if(c.fuente)link(line,'Registro',c.fuente);button(line,'Ver candidato',()=>map.setView([c.coordenadas[1],c.coordenadas[0]],17));}}
    }catch(e){if(stamp===selected)msg.textContent='No se pudo cargar el texto: '+e.message;}
  }
  async function activate(){
    if(!$('madozCheck').checked){
      selected++;criteria++;renderGeneration++;if(scopeLayer){map.removeLayer(scopeLayer);scopeLayer=null;}if(scopeSelected){map.removeLayer(scopeSelected);scopeSelected=null;}if(layer){map.removeLayer(layer);layer=null;}if(window.AnWin)window.AnWin.closeGroup('madoz');$('madozStatus').textContent='';return;
    }
    $('madozStatus').textContent='Cargando índice…';
    try{await load();if(!$('madozCheck').checked)return;render();open('madozBuscar');}
    catch(e){$('madozStatus').textContent='No se pudo cargar Madoz: '+e.message;}
  }
  $('madozCheck').addEventListener('change',activate);
  ['madozQ','madozIsla','madozTipo','madozTomo','madozGeo','madozAmbitos'].forEach(id=>$(id).addEventListener(id==='madozQ'?'input':'change',resetResults));
  $('madozFull').addEventListener('click',searchText);
  $('madozPrev').addEventListener('click',()=>{page--;render();});
  $('madozNext').addEventListener('click',()=>{page++;render();});
  const style=element('style',null,document.head);
  style.textContent='.anMadozResult{display:block;width:100%;text-align:left;margin:3px 0;white-space:normal}.anMadozResult small{display:block;font-weight:400}.anMadozOCR{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;font-family:Georgia,serif;font-size:14px}.anMadozWarning{background:#fff1d6;color:#624700;padding:8px;border-left:3px solid #ad7300}#madozDetalle a{overflow-wrap:anywhere}#madozDetalle p{margin:6px 0}#madozDetalle h3{margin:0 0 6px}#madozFilters{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0}#madozFilters>*{min-width:0}.anMadozMetrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;margin:6px 0}.anMadozMetrics>div{border:1px solid #d6cec2;border-radius:4px;padding:8px}.anMadozMetrics small,.anMadozMetrics strong{display:block}.anMadozMetrics strong{font-size:19px}.anMadozSection{border-top:1px solid #ddd;padding:8px 0}.anMadozSection h4{margin:0 0 6px;font-size:13px;font-weight:700;color:var(--text,#725630)}';
  window.__anambroMadoz={load,activate,show,data:()=>index};
  if($('madozCheck').checked)activate();
})();
