// Shared renderer: exactly the same HTML in private browser draft preview and the published static build.
export const pages=['index.html','o-domech.html','konstrukce.html','galerie.html','informace.html','chcete-ekord.html'];
export const pageNames=['Úvod a katalog','Architektura','Konstrukční systém','Realizace','Informace','Spolupráce'];
export const defaultNav=['index.html','index.html#domy','o-domech.html','konstrukce.html','galerie.html','informace.html','chcete-ekord.html','index.html#kontakt'];
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const banned=/č\s*k\s*a\s*i\s*t|ckait|0010822|dotac[íei]|dotační|zelená úsporám|\bNZÚ\b/i;
const filename=/^[a-z0-9][a-z0-9_-]{0,80}$/;
const pathPattern=/^(?:web3\/(?:img|pdf)\/[^\s<>:"'?#\\]+|navrh\/varianty\/enhanced\/[a-z0-9_-]+\.(?:jpg|png|webp)|img\/domy\/foto\/c2-[a-z0-9_-]+\.jpg|pdf\/c2-[a-z0-9_-]+\.pdf)$/i;
const isPath=x=>typeof x==='string'&&pathPattern.test(x)&&!x.split('/').some(s=>s==='.'||s==='..');
const string=(v,max=4000)=>typeof v==='string'&&v.length<=max&&!banned.test(v);
export function validate(data, templates) {
 const errors=[];
 if(!Array.isArray(data.houses)||data.houses.length<1||data.houses.length>1000)return ['Katalog musí obsahovat 1 až 1000 záznamů.'];
 const ids=new Set();
 for(const h of data.houses){
   const id=h.slug||'?';
   if(!filename.test(id)||ids.has(id))errors.push(id+': neplatný nebo duplicitní identifikátor.');ids.add(id);
   if(!string(h.name,100)||!h.name.trim())errors.push(id+': vyplňte název (max. 100 znaků).');
   if(!Number.isInteger(h.footprint)||h.footprint<1||h.footprint>10000)errors.push(id+': plocha musí být celé číslo v m².');
   if(!string(h.description,1500)||!string(h.long_description,12000))errors.push(id+': neplatný popis.');
   if(!Array.isArray(h.media)||(!h.hidden&&!h.media.length)||h.media.length>30)errors.push(id+': viditelný dům potřebuje hlavní obrázek (max. 30).');
   for(const m of h.media||[]){if(!isPath(m.src)||m.original&&!isPath(m.original)||!string(m.caption,500)||!['archive','ai','photo','render','drawing'].includes(m.kind))errors.push(id+': neplatný obrázek nebo popisek.');}
   if(!Array.isArray(h.plans)||h.plans.length>20)errors.push(id+': max. 20 půdorysů.');
   for(const p of h.plans||[]){if(!isPath(p.pdf)||!p.pdf.endsWith('.pdf')||p.preview&&!isPath(p.preview)||!string(p.label,100)||!p.label.trim())errors.push(id+': neplatný půdorys nebo popisek.');}
 }
 if(!data.houses.some(h=>!h.hidden))errors.push('Alespoň jeden dům musí být viditelný.');
 if(!Array.isArray(data.featured)||data.featured.length>12||data.featured.some(x=>!ids.has(x))||new Set(data.featured).size!==data.featured.length)errors.push('Neplatný výběr úvodních obrázků.');
 if(!Array.isArray(data.nav)||data.nav.length!==defaultNav.length||new Set(data.nav.map(x=>x.href)).size!==defaultNav.length||data.nav.some(x=>!defaultNav.includes(x.href)||!string(x.label,35)||!x.label.trim()))errors.push('Neplatná navigace.');
 for(const p of pages){
   const fields=data.texts?.[p]; const expected=[...templates[p].matchAll(/@@TEXT:([^@]+)@@/g)].map(m=>m[1]);
   if(!Array.isArray(fields)||expected.some(k=>!fields.find(f=>f.id===k))||new Set(fields?.map(f=>f.id)).size!==expected.length){errors.push('Chybí textová pole: '+p);continue;}
   for(const f of fields){const max=f.tag==='h1'?140:f.tag==='h2'||f.tag==='h3'?180:5000;if(!string(f.value,max))errors.push(p+' / '+f.id+': příliš dlouhý nebo nepovolený text.');}
 }
 return errors;
}
const pathFor=(path,deep,pending)=>pending?.[path]||('../'.repeat(deep?4:3)+path);
const cap=m=>({'ai':'Vizualizace upravená pomocí AI','archive':'Původní podklad','photo':'Fotografie','render':'Ilustrační vizualizace','drawing':'Výkres'})[m.kind]||'Obrazový podklad';
const visible=data=>data.houses.filter(h=>!h.hidden).sort((a,b)=>a.footprint-b.footprint||a.name.localeCompare(b.name,'cs'));
const featured=data=>{const hs=visible(data), sel=data.featured.map(id=>hs.find(h=>h.slug===id)).filter(Boolean);return sel.length?sel:hs.slice(0,4)};
const detailHref=h=>'dum/'+h.slug+'.html';
function navigation(data,deep,page){let pre=deep?'../':'';return data.nav.map(n=>'<a '+(n.href==='index.html#kontakt'?'class="nav-contact" ':'')+'href="'+pre+esc(n.href)+'"'+((deep&&n.href==='index.html#domy')||n.href===page?' aria-current="page"':'')+'>'+esc(n.label)+'</a>').join('');}
function mediaCaption(m,deep,pending){return esc(m.caption||cap(m))+(m.original?' <a href="'+esc(pathFor(m.original,deep,pending))+'" target="_blank" rel="noopener">Původní obrázek ↗</a>':'');}
function hero(data,pending){
 const list=featured(data).map(h=>({src:pathFor(h.media[0].src,false,pending),caption:(h.media[0].kind==='ai'?'Ilustrační vizualizace upravená pomocí AI · EKORD '+h.name:'EKORD '+h.name+' · '+(h.media[0].kind==='archive'?'původní obrazový podklad':cap(h.media[0]).toLowerCase())),href:detailHref(h)}));
 const x=list[0];return '<a id="hero-href" href="'+esc(x.href)+'"><img id="hero-image" src="'+esc(x.src)+'" alt="'+esc(x.caption)+'" fetchpriority="high"></a><figcaption><span id="hero-caption">'+esc(x.caption)+'</span><span class="hero-controls"><button type="button" id="prev-hero" aria-label="Předchozí dům">←</button><button type="button" id="next-hero" aria-label="Další dům">→</button></span></figcaption></figure><script type="application/json" id="hero-data">'+JSON.stringify(list).replace(/</g,'\\u003c')+'</script>';
}
function cards(data,pending){return visible(data).map(h=>'<li data-group="'+(h.footprint<150?'small':h.footprint<200?'medium':'large')+'" data-name="'+esc(h.name.toLowerCase())+'" data-area="'+h.footprint+'"><a href="'+detailHref(h)+'"><div class="card-image"><img src="'+esc(pathFor(h.media[0].src,false,pending))+'" alt="EKORD '+esc(h.name)+'" loading="lazy"></div><div class="card-body"><div><b>EKORD '+esc(h.name)+'</b><span class="card-area">'+h.footprint+' m² · zastavěná plocha dle označení</span><small>'+esc(cap(h.media[0]))+'</small></div><span class="card-arrow" aria-hidden="true">↗</span></div></a></li>').join('');}
const CONSULT='<section class="detail-cta"><h2>Dům na míru vašemu pozemku</h2><p>Každý návrh se přizpůsobuje potřebám investora a konkrétní parcele.</p><a class="btn " href="../chcete-ekord.html">Nezávazná konzultace <span aria-hidden="true">→</span></a></section>';
function detail(data,h,pending){
 if(!h||h.hidden)return '<div class="wrap page-head"><h1>Dům momentálně není v katalogu</h1><p><a href="../index.html#domy">← Zpět do katalogu EKORD</a></p></div>';
 const [m,...views]=h.media;const im=x=>esc(pathFor(x,true,pending));const hs=visible(data),i=hs.findIndex(x=>x.slug===h.slug),prev=hs[i-1],next=hs[i+1];
 return '<div class="wrap dum"><div class="page-head"><p><a href="../index.html#domy">← Domy EKORD</a></p><h1 style="margin-top:12px">Dům '+esc(h.name)+'</h1><p class="lead">'+esc(h.description||'Ukázka individuálního řešení EKORD.')+'</p><p class="footprint">'+h.footprint+' m² · zastavěná plocha dle označení domu</p></div><figure class="main"><img src="'+im(m.src)+'" alt="Dům '+esc(h.name)+', hlavní pohled" fetchpriority="high"><figcaption>'+mediaCaption(m,true,pending)+'</figcaption></figure>'+
 (h.long_description?'<section class="home-section"><h2>O domě</h2>'+h.long_description.split(/\n\s*\n/).map(x=>'<p>'+esc(x)+'</p>').join('')+'</section>':'')+
 '<div class="views">'+views.map((v,j)=>'<figure><button type="button" data-lb="v" data-src="'+im(v.src)+'" data-cap="'+esc(v.caption||'Dům '+h.name+', pohled '+(j+2))+'" style="border:0;padding:0;background:none;cursor:zoom-in;width:100%"><img src="'+im(v.src)+'" alt="Dům '+esc(h.name)+', další pohled" loading="lazy"></button>'+(v.original||v.kind!=='archive'?'<figcaption>'+mediaCaption(v,true,pending)+'</figcaption>':'')+'</figure>').join('')+'</div><section class="plan"><h2 style="margin-bottom:18px">Půdorys</h2>'+
 (h.plans.length?h.plans.map(p=>'<figure>'+(p.preview?'<img src="'+im(p.preview)+'" alt="'+esc(p.label)+' domu '+esc(h.name)+'" loading="lazy">':'')+'<figcaption>'+esc(p.label)+' · <a href="'+im(p.pdf)+'" target="_blank" rel="noopener">PDF</a></figcaption></figure>').join(''):'<p>Půdorys není v podkladech k tomuto domu dostupný. Individuální řešení lze projednat s autorem.</p>')+'</section>'+CONSULT+'<nav class="pager">'+(prev?'<a href="'+prev.slug+'.html">← '+esc(prev.name)+'</a>':'<span></span>')+(next?'<a href="'+next.slug+'.html">'+esc(next.name)+' →</a>':'<span></span>')+'</nav></div>';
}
export function renderPage(templates,data,page,{slug,pending,base}={}){
 const deep=page==='detail';let t=templates[page];if(!t)throw new Error('Neznámá stránka');
 const h=deep?data.houses.find(x=>x.slug===slug):null, count=visible(data).length, values=Object.fromEntries((data.texts[page]||[]).map(x=>[x.id,x.value]));
 t=t.replace(/@@TEXT:([^@]+)@@/g,(_,k)=>esc((values[k]||'').replaceAll('{počet}',String(count)))).replace('@@NAV@@',()=>navigation(data,deep,page));
 if(page==='index.html')t=t.replace('@@HERO@@',()=>hero(data,pending)).replace('@@CARDS@@',()=>cards(data,pending)).replace('@@COUNT@@',String(count));
 if(deep)t=t.replace('@@TITLE@@',()=>esc(h&&!h.hidden?'Dům '+h.name:'Dům není v katalogu')).replace('@@DETAIL@@',()=>detail(data,h,pending));
 if(base)t=t.replace('<head>','<head><base href="'+esc(base)+'">');
 if(t.includes('@@TEXT:')||t.includes('@@HERO@@')||t.includes('@@DETAIL@@')||t.includes('@@NAV@@'))throw Error('Neúplná šablona '+page);
 return t;
}
