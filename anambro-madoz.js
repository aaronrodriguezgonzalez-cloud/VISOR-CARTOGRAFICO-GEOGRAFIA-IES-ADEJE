/* ANAMBRO — Canarias según Madoz (1845–1850).
   Corpus candidato: OCR de Internet Archive; propuestas IGN/NGBE, GRAFCAN, OSM y repertorio ULPGC, no verificadas. */
(function () {
  'use strict';
  if (window.__anambroMadoz || typeof L === 'undefined' || typeof map === 'undefined') return;
  const $ = id => document.getElementById(id);
  if (!$('madozCheck')) return;
  const root = 'data/madoz/', version = '?v=20261224k';
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g,' ').trim();
  const element = (tag, text, parent) => { const e=document.createElement(tag); if(text!=null)e.textContent=text; if(parent)parent.appendChild(e); return e; };
  const button = (parent, label, fn) => {const e=element('button',label,parent);e.type='button';e.className='action';e.addEventListener('click',fn);return e;};
  const link = (parent,label,url) => {const e=element('a',label,parent);e.href=url;e.target='_blank';e.rel='noopener noreferrer';return e;};
  const open = name => window.AnWin && window.AnWin.open(name);
  const get = async name => { const r=await fetch(root+name+version); if(!r.ok)throw Error('HTTP '+r.status); return r.json(); };
  const palette = {"Provincia":["#102a58",13],"Isla o islote":["#1098a2",10],"Partido judicial":["#6e35bd",11],"Lugar con ayuntamiento":["#bd272e",9],"Pago":["#e6a530",5],"Otro núcleo de población":["#de6a27",6],"Diócesis":["#a94487",10],"Intendencia":["#4f5c99",11],"Predio, granja o alquería":["#9e7148",5],"Relieve":["#277642",5],"Hidrografía":["#2375d5",5],"Litoral":["#56b2c7",5],"Término o territorio":["#8e9250",6],"Paraje":["#8492a1",5],"Edificación":["#79496e",5],"Otros":["#777777",5]};
  const category = r => r.categoria_madoz || 'Otros';
  const theme = r => palette[category(r)] || palette.Otros;
  const catLabel = (r) => category(r);
  function swatch(parent,cat){const e=element('span',null,parent);e.className='anMadozSwatch';e.style.background= (palette[cat]||palette.Otros)[0];return e;}
  function legend(parent){
    const details=element('details',null,parent);details.className='anMadozLegend';details.open=true;parent.insertBefore(details,$('madozFilters'));
    element('summary','Leyenda · categoría histórica',details);
    const list=element('div',null,details);list.className='anMadozLegendList';
    for(const cat of Object.keys(palette)){const item=element('div',null,list);swatch(item,cat);element('span',cat,item);}
    element('small','Borde continuo: propuesta puntual. Borde discontinuo: aproximada. Aro negro: sede representativa. Aro gris hueco: referencia territorial, no emplazamiento. Marcador multicolor: varias categorías en las mismas coordenadas.',details);
  }
  function precision(r){return r.ancla_territorial?'Referencia territorial (sin emplazamiento)':r.precision_punto==='representativa'?'Sede o punto representativo':r.precision_punto==='aproximada'?'Localización aproximada':'Localización propuesta, sin validar';}
  let index, pending, page=0, layer, scopeLayer, scopeSelected, scopeDB, scopePromise, selected=0, criteria=0, textMatches=null, renderGeneration=0;
  const volumes = new Map(), markers = new Map();
  function volume(n) {
    if(!volumes.has(n))volumes.set(n,Promise.all([get('tomo-'+String(n).padStart(2,'0')+'.json'),auditLoad()]).then(([v,a])=>applyAudit(v,a)).catch(err=>{volumes.delete(n);throw err;}));
    return volumes.get(n);
  }
  let audit=null;
  const auditLoad=()=>audit||(audit=fetch('madoz-auditoria.json'+version).then(r=>r.ok?r.json():{}).catch(()=>({})));
  const applyAudit=(rows,a)=>{for(const r of rows){const p=a&&a.fichas&&a.fichas[r.id];if(p)Object.assign(r,p);}return rows;};
  async function load() {
    if(index)return index;
    if(!pending)pending=Promise.all([get('indice.json'),auditLoad()]).then(([db,a])=>{
      applyAudit(db.fichas,a);
      index=db;
      const opts=(id,key)=> [...new Set(db.fichas.map(r=>r[key]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es')).forEach(v=>{const o=element('option',v,$(id));o.value=v;});
      opts('madozIsla','isla');opts('madozTipo','categoria_madoz');
      for(const f of db.fuentes){const o=element('option','Tomo '+f.tomo,$('madozTomo'));o.value=f.tomo;}
      return db;
    }).catch(err=>{pending=null;throw err;});
    return pending;
  }
  function filter() {
    const q=norm($('madozQ').value), island=$('madozIsla').value, tipo=$('madozTipo').value, tomo=$('madozTomo').value;
    return index.fichas.filter(r=>
      r.estado==='candidato territorial' &&
      (!island || (island==='?'?!r.isla:(r.isla===island || r.islas_ambito?.includes(island)))) && (!tipo || category(r)===tipo) &&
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
      const b=button(list,r.toponimo_original+' — '+catLabel(r),()=>show(r));
      b.classList.add('anMadozResult');b.style.borderLeft='5px solid '+theme(r)[0];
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
      const cats=[...new Set(grp.map(category))], approx=grp.some(r=>r.precision_punto==='aproximada'), rep=grp.some(r=>r.precision_punto==='representativa');
      const radius=Math.max(...grp.map(r=>theme(r)[1]),grp.length>1?8:5);
      let m;
      if(cats.length>1 && L.divIcon && L.marker){
        const d=(radius+2)*2, e=element('div');e.className='anMadozMixedMarker';
        const grad=cats.map((c,i)=>palette[c][0]+' '+(100*i/cats.length)+'% '+(100*(i+1)/cats.length)+'%').join(',');
        e.style.background='conic-gradient('+grad+')';e.style.width=e.style.height=d+'px';
        e.style.border=rep?'3px solid #222':approx?'2px dashed #fff':'2px solid #fff';
        m=L.marker([lat,lon],{icon:L.divIcon({className:'anMadozMapIcon',html:e,iconSize:[d,d],iconAnchor:[d/2,d/2],popupAnchor:[0,-d/2]}),zIndexOffset:1000+radius}).addTo(layer);
      }else{
        const color=theme(grp[0])[0];
        m=L.circleMarker([lat,lon],{radius,color:rep?'#222':color,dashArray:approx?'3 3':null,weight:rep?3:2,fillColor:color,fillOpacity:.85}).addTo(layer);
      }
      const box=element('div');element('strong',grp.length>1?'Fichas en estas coordenadas':catLabel(grp[0]),box);
      grp.forEach(r=>{const b=button(box,r.toponimo_original+' · '+catLabel(r),()=>show(r));b.style.display='block';b.style.borderLeft='5px solid '+theme(r)[0];element('small',precision(r),b);markers.set(r.id,m);});
      m.bindPopup(box);m.bindTooltip(element('span',grp.map(r=>r.toponimo_original+' · '+catLabel(r)).join(' / ')));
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
      for(const r of grp){const b=button(list,r.toponimo_original+' · '+catLabel(r),()=>show(r));b.style.display='block';b.style.borderLeft='5px solid '+theme(r)[0];markers.set(r.id,m);}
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
      $('madozTextStatus').textContent='Consultando los textos…';
      for(const t of tomos){
        const records=await volume(t.tomo);if(stamp!==criteria)return;
        for(const r of records)if(norm(r.transcripcion_desarrollada||r.transcripcion||r.ocr_original).includes(q))result.add(r.id);
      }
      if(stamp!==criteria)return;
      textMatches=result;page=0;$('madozTextStatus').textContent='Búsqueda en los textos activa. Las fichas pendientes de cotejo pueden contener errores.';render();
    }catch(e){if(stamp===criteria)$('madozTextStatus').textContent='No se pudo completar la búsqueda: '+e.message;}
  }
  function renderArticleText(parent, text) {
    // All values enter the DOM as text, never as HTML from the source.
    const lines=String(text||'').split('\n'); let prose=[];
    function flush(){if(prose.length){element('div',prose.join('\n'),parent).className='anMadozOCR';prose=[];}}
    for(let i=0;i<lines.length;){
      if(!lines[i].includes('|')){prose.push(lines[i++]);continue;}
      flush();
      const rows=[];while(i<lines.length && lines[i].includes('|'))rows.push(lines[i++].split('|').map(v=>v.trim()));
      const wrap=element('div',null,parent);wrap.className='anMadozTableWrap';wrap.tabIndex=0;
      const table=element('table',null,wrap);table.className='anMadozTable';
      const hasHeader=/^orden de (las )?columnas:/i.test(rows[0][0]);
      const body=element('tbody',null,table);
      rows.forEach((cols,j)=>{const tr=element('tr',null,body);cols.forEach((value,k)=>{const cell=element((hasHeader&&j===0)||k===0?'th':'td',hasHeader&&j===0&&k===0?value.replace(/^orden de (las )?columnas:\s*/i,''):value,tr);if(hasHeader&&j===0)cell.scope='col';else if(k===0)cell.scope='row';});});
    }
    flush();
  }
  async function show(r) {
    const stamp=++selected,p=$('madozDetalle');p.replaceChildren();open('madozFicha');
    p.className='anMadozArticle';
    const head=element('header',null,p);head.className='anMadozHead';
    const kicker=element('div','CANARIAS SEGÚN MADOZ · 1845–1850',head);kicker.className='anMadozKicker';
    element('h3',r.toponimo_original,head);
    if(r.toponimo_actual && norm(r.toponimo_actual)!==norm(r.toponimo_original))element('div',r.toponimo_actual,head).className='anMadozModern';
    element('div',[catLabel(r),r.isla||'Isla sin determinar','Provincia de Canarias'].join(' · '),head).className='anMadozMeta';
    head.style.borderTop='5px solid '+theme(r)[0];
    const source=element('div',null,head);source.className='anMadozSource';
    const sourceText=element('div',null,source);element('strong',sourceLabel(r),sourceText);
    element('small','Referencia: '+r.periodo_referencia+'. '+r.fecha_datos,sourceText);
    link(source,'Ver facsímil ↗',r.fuente.url).className='anMadozSourceLink';
    if(r.fuente.url_final && r.fuente.url_final!==r.fuente.url)link(source,'Última página ↗',r.fuente.url_final).className='anMadozSecondaryLink';
    const geoDetails=element('details',null,p);geoDetails.className='anMadozGeo';
    element('summary','Localización y jurisdicción',geoDetails);
    if(r.ancla_territorial || r.precision_punto==='aproximada' || r.precision_punto==='representativa'){const note=element('p',r.ancla_territorial?'Sin emplazamiento identificado: el mapa muestra una referencia territorial.':r.precision_punto==='aproximada'?'Localización aproximada: no confirmada históricamente.':'Punto representativo del ámbito descrito; no señala sus límites.',p);note.className='anMadozWarning';}
    const geo=element('div',null,geoDetails);geo.className='anMadozGeoBody';
    if(r.coordenadas)button(geo,'Ver localización propuesta',()=>{
      const [lon,lat]=r.coordenadas;map.setView([lat,lon],Math.max(map.getZoom(),12));
      const m=markers.get(r.id);if(m)m.openPopup();
    });
    if(r.ancla_territorial){const a=r.ancla_territorial;element('p',a.aviso,geo);const line=element('p','Referencia de acceso: '+a.nombre+' · ',geo);link(line,'Registro IGN',a.fuente);button(geo,'Mostrar referencia territorial (no emplazamiento)',()=>{const [lon,lat]=a.coordenadas;map.setView([lat,lon],Math.max(map.getZoom(),11));const m=markers.get(r.id);if(m)m.openPopup();});}
    element('p',r.georreferencia_estado,geo);
    if(r.ambito_historico)element('p','Ámbito histórico descrito: '+r.ambito_historico+'; el punto señala su sede, no sus límites.',geo);
    if(r.ambito){element('p',r.ambito.aviso,geo);button(geo,'Ver ámbito de referencia: '+r.ambito.nombre,()=>showScope(r));}
    if(r.municipio_historico)element('p','Municipio histórico: '+r.municipio_historico,geo);
    if(r.contexto_administrativo){const c=r.contexto_administrativo;element('p','Jurisdicción en el documento: '+c.literal_ocr+' · ámbito actual posible: '+(c.municipios_actuales_posibles||[]).join(' / '),geo);if(c.discrepancia_isla)element('p','Discrepancia: el OCR dice '+c.isla_documental+', la jurisdicción apunta a '+c.isla_jurisdiccion+'.',geo);}
    if(r.municipio_actual_ign)element('p','Municipio actual de referencia: '+r.municipio_actual_ign,geo);
    
    if(r.ngbe_propuesta){const n=r.ngbe_propuesta;const g=element('p','Correspondencia '+(n.clase||'IGN')+': '+n.nombre+' ('+n.codigo+') · '+n.metodo+' · ',geo);link(g,'Registro cartográfico',n.fuente);element('small',n.atribucion||(n.clase==='GeoNames'?'GeoNames CC BY 4.0':'Obra derivada de NGBE CC-BY 4.0 ign.es'),geo);}
    if(r.motivo_georreferencia)element('p',r.motivo_georreferencia,geo);
    if(r.toponimo_actual)element('p','Topónimo actual: '+r.toponimo_actual,geo);
    if(r.nota_localizacion_historica)element('p',r.nota_localizacion_historica,geo);
    if(r.fuente_localizacion_historica)link(geo,'Estudio histórico de la localización',r.fuente_localizacion_historica);
    const msg=element('p','Cargando OCR…',p);
    try{
      const data=(await volume(r.fuente.tomo)).find(x=>x.id===r.id);if(stamp!==selected)return;
      if(!data)throw Error('Ficha no encontrada');
      const verified=/^integral visual v0\.(18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37)$/.test(data.cotejo_documental||'');
      msg.textContent=verified?'Texto y cifras cotejados visualmente con el facsímil. Abreviaturas desarrolladas.':'Pendiente de cotejo visual integral. Transcripción provisional; puede contener errores de lectura, cifras, límites del artículo o desarrollo de abreviaturas.';
      msg.className=verified?'anMadozVerified':'anMadozWarning';
      if(data.cotejo_cabecera && !data.texto_cotejado) element('p','Encabezamiento cotejado con el facsímil; cuerpo pendiente de cotejo.',p);
      const figures=data.cifras_documentales||{};
      const labels={casas:'Casas',vecinos:'Vecinos (hogares)',almas:'Almas (habitantes)',habitantes:'Habitantes'};
      if(Object.keys(figures).length){
        element('h4',verified?'Población y viviendas':'Cifras provisionales (pendientes de cotejo)',p).className='anMadozSectionTitle';
        const metrics=element('div',null,p);metrics.className='anMadozMetrics';
        for(const [k,values] of Object.entries(figures)){
          const item=element('div',null,metrics);
          element('small',labels[k]||k,item);element('strong',values.join(' / '),item);
        }
        if(!verified)element('small','Comprobar estas cifras en el facsímil original.',p);
      }
      if(Object.hasOwn(figures,'vecinos') || Object.hasOwn(figures,'almas') || /\b(?:vecinos|almas|vec\.|alm\.)/i.test(data.transcripcion_desarrollada||data.transcripcion||'')){
        const gloss=element('div',null,p);gloss.className='anMadozDemography';
        element('strong','Cómo interpretar las cifras de población',gloss);
        element('p','Vecinos: hogares o cabezas de familia contabilizados; no equivale al número de habitantes.',gloss);
        element('p','Almas: personas o habitantes. Las casas son viviendas o edificios registrados; no equivalen necesariamente a hogares.',gloss);
        element('small','Se conservan las cifras de Madoz sin convertir vecinos en almas. Si aparecen varios valores, consulta el texto para identificar los lugares o grupos a los que corresponden.',gloss);
      }
      element('h4','El texto de Madoz',p).className='anMadozSectionTitle';
      for(const section of (data.apartados_desarrollados || data.apartados || [{titulo:'Descripción',texto:data.ocr_original}])){
        const block=element('section',null,p);block.className='anMadozSection';
        element('h4',section.titulo,block);renderArticleText(block,section.texto);
      }
      const raw=element('details',null,p);raw.className='anMadozRaw';element('summary',data.texto_cotejado?'Ver transcripción literal (con abreviaturas)':'Ver OCR de origen',raw);
      element('div',data.texto_cotejado||data.ocr_original,raw).className='anMadozOCR';
      if(data.texto_cotejado && data.ocr_original && data.ocr_original!==data.texto_cotejado){const old=element('details',null,p);old.className='anMadozRaw';element('summary','Ver OCR de origen (sin corregir)',old);element('div',data.ocr_original,old).className='anMadozOCR';}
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
  legend($('madozFilters').parentElement);
  style.textContent='.anMadozResult{display:block;width:100%;text-align:left;margin:3px 0;white-space:normal}.anMadozResult small{display:block;font-weight:400}.anMadozOCR{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;font-family:Georgia,serif;font-size:14px}.anMadozWarning{background:#fff1d6;color:#624700;padding:8px;border-left:3px solid #ad7300}#madozDetalle a{overflow-wrap:anywhere}#madozDetalle p{margin:6px 0}#madozDetalle h3{margin:0 0 6px}#madozFilters{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:6px 0}#madozFilters>*{min-width:0}.anMadozMetrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(95px,1fr));gap:6px;margin:6px 0}.anMadozMetrics>div{border:1px solid #d6cec2;border-radius:4px;padding:8px}.anMadozMetrics small,.anMadozMetrics strong{display:block}.anMadozMetrics strong{font-size:19px}.anMadozSection{border-top:1px solid #ddd;padding:8px 0}.anMadozSection h4{margin:0 0 6px;font-size:13px;font-weight:700;color:var(--text,#725630)}';
  style.textContent+=`
#madozDetalle.anMadozArticle{color:#292820;background:#f9f6ee;padding:0 12px 14px;border:1px solid #e6decb;border-radius:10px;font-size:13px;font-family:system-ui,sans-serif}
#madozDetalle .anMadozDemography{margin:10px 0;padding:10px 12px;background:#eee7d6;border-left:3px solid #9e855b;border-radius:4px;color:#514837;font-size:12px;line-height:1.45} #madozDetalle .anMadozDemography strong{display:block;color:#332b20} #madozDetalle .anMadozDemography small{display:block;color:#645239}
#madozDetalle .anMadozHead{margin:0 -12px 12px;padding:18px 16px 14px;background:#eee7d6;border-bottom:1px solid #d5c9ad;border-radius:9px 9px 0 0}
#madozDetalle .anMadozKicker{font-size:10px;letter-spacing:1.55px;font-weight:750;color:#766349;margin-bottom:8px}
#madozDetalle .anMadozHead h3{font-family:Georgia,serif;font-size:clamp(23px,3vw,31px);line-height:1.05;font-weight:600;letter-spacing:-.3px;color:#332b20;margin:0 0 8px;overflow-wrap:anywhere}
#madozDetalle .anMadozModern{font-family:Georgia,serif;font-size:16px;font-style:italic;color:#6b5c44;margin-bottom:8px}
#madozDetalle .anMadozMeta{font-size:12px;color:#514837;text-transform:none;line-height:1.45}
#madozDetalle .anMadozSource{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding-top:12px;margin-top:12px;border-top:1px solid #d4c8ad}
#madozDetalle .anMadozSource>div{flex:1;min-width:120px}
#madozDetalle .anMadozSource strong,#madozDetalle .anMadozSource small{display:block;color:#544a39;line-height:1.4}
#madozDetalle .anMadozSource small{font-size:11px;margin-top:3px}
#madozDetalle .anMadozSourceLink{color:#fff!important;background:#645239;border:1px solid #645239;text-decoration:none;padding:9px 12px;border-radius:6px;white-space:nowrap;font-weight:650}
#madozDetalle .anMadozSecondaryLink{font-size:11px;color:#654f2e}
#madozDetalle .anMadozWarning,#madozDetalle .anMadozVerified{border-radius:5px;margin:12px 0;padding:9px 11px;font-size:12px;line-height:1.5}
#madozDetalle .anMadozVerified{background:#e8f0e2;color:#36532e;border-left:3px solid #64834f}
#madozDetalle .anMadozGeo,#madozDetalle .anMadozRaw{border:1px solid #ded5c0;background:#f2ecdf;border-radius:6px;padding:9px 11px;margin:10px 0;color:#514837}
#madozDetalle summary{cursor:pointer;font-size:12px;font-weight:650;color:#5a482e}
#madozDetalle .anMadozGeoBody{font-size:12px;line-height:1.5;margin-top:8px}
#madozDetalle .anMadozGeoBody button{white-space:normal;margin:3px 4px 3px 0}
#madozDetalle .anMadozSectionTitle{font-size:11px;font-weight:750;letter-spacing:1.1px;text-transform:uppercase;margin:18px 0 8px;color:#746044}
#madozDetalle .anMadozMetrics{grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:7px;margin:0 0 18px}
#madozDetalle .anMadozMetrics>div{background:#fffdf7;border:1px solid #ded4bf;border-top:3px solid #a68a55;border-radius:6px;padding:10px 9px;min-width:0}
#madozDetalle .anMadozMetrics small{font-size:10px;color:#6f5f45;font-weight:650;line-height:1.4}
#madozDetalle .anMadozMetrics strong{font-family:Georgia,serif;font-size:20px;line-height:1.25;color:#3e3324;margin-top:6px;overflow-wrap:anywhere;font-variant-numeric:lining-nums}
#madozDetalle .anMadozSection{padding:13px 10px 14px;margin:0 0 6px;border:1px solid #e6deca;background:#fffdf7;border-radius:6px}
#madozDetalle .anMadozSection h4{font-family:system-ui,sans-serif;font-size:11px;text-transform:uppercase;letter-spacing:.55px;color:#806440;margin:0 0 8px;font-weight:750}
#madozDetalle .anMadozOCR{font-family:Georgia,'Times New Roman',serif;color:#383126;font-size:15px;line-height:1.7;overflow-wrap:anywhere}
#madozDetalle .anMadozRaw .anMadozOCR{font-size:13px;margin-top:8px}
#madozDetalle .anMadozTableWrap{overflow:auto;max-width:100%;margin:12px 0;border:1px solid #dfd4bd;border-radius:6px}
#madozDetalle .anMadozTable{border-collapse:collapse;font-size:12px;line-height:1.45;width:max-content;min-width:100%;font-variant-numeric:tabular-nums}
#madozDetalle .anMadozTable th,#madozDetalle .anMadozTable td{padding:7px 9px;border-bottom:1px solid #e6deca;border-right:1px solid #e6deca;text-align:right;white-space:nowrap}
#madozDetalle .anMadozTable th{background:#eee7d6;color:#514837;font-weight:650;text-align:left;white-space:normal;min-width:90px}
#madozDetalle .anMadozTable tr:nth-child(even) td{background:#f7f3e8}
 .anMadozLegend{margin:8px 0;padding:7px;border:1px solid #aaa;border-radius:6px;font-size:12px}
.anMadozLegendList{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:4px;margin:6px 0}.anMadozLegendList>div{display:flex;align-items:center;gap:5px}
.anMadozSwatch{display:inline-block;width:11px;height:11px;border:1px solid #ffffff;border-radius:50%;box-shadow:0 0 0 1px #888;flex:none}
.anMadozMixedMarker{box-sizing:border-box;border-radius:50%;box-shadow:0 0 0 1px #555}
.anMadozMapIcon{background:none;border:0}
#madozDetalle a:focus-visible,#madozDetalle summary:focus-visible{outline:2px solid #92723c;outline-offset:3px}
`;
  window.__anambroMadoz={load,activate,show,data:()=>index};
  if($('madozCheck').checked)activate();
})();
