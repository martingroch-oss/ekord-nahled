'use strict';
const key='ekord-dotaznik-2026-v1', $=id=>document.getElementById(id);
const all=sections.flatMap(s=>s.questions);
const deferred=new Set(['DEC08-Q21','DEC08-Q22','3D-12']);
const resolved=new Map([["3D-08","Vyřešeny typové výšky, nikoli výjimky konkrétního domu. Viz P14 a otázky 3D-06/14."],["3D-21","Typové rozlišení povrchů upřesněno; přesnou variantu určuje původní pohled/fotografie. Viz P33, P27."],["3D-22","Typové materiály interiéru upřesněny. Viz P33."],["R4-14","Výměry se zapisují na dvě desetinná místa. Viz P32."],["DEC08-Q17","V tomto konkrétním výřezu jde o vestavěnou skříň až ke stropu."],["DEC08-Q07","V tomto konkrétním výřezu jde o vestavěný nábytek až ke stropu."],["DEC08-Q08","Tento kruhový symbol označuje bojler v rohu místnosti."],["DEC08-Q12","Modrá plocha v tomto výřezu je dno rohové vany."],["DEC08-Q15","Tento symbol označuje bojler."],["DEC08-Q19","Tento symbol označuje bojler."],["DEC08-Q51","Tento symbol označuje výlevku."],["DEC08-Q58","Tento symbol označuje ochlazovací káď u sauny."],["DEC08-Q27","V tomto konkrétním výřezu jde o bidet napojený na instalační příčku."],["DEC08-Q40","V tomto místě jde o vložku mezi rámy pod úhlem 135° ze stejného materiálu a barvy jako rám, nikoli samostatný sloup."],["DEC08-Q56","Tento prvek je doplňkový profil rámu na šířku přilehlé sádrové příčky; přesné rozměry bereme z výkresu."]]);

const priorityIds=["3D-23", "3D-18", "DEC27-Q01", "3D-27", "DEC27-Q02", "DEC27-Q03", "3D-26", "3D-24", "R4-01", "DEC08-Q49", "3D-25", "DEC27-Q04", "R4-13", "R4-10"];
const prioritySet=new Set(priorityIds);
const active=q=>prioritySet.has(q.id)&&!deferred.has(q.id)&&!resolved.has(q.id);
const activeQuestions=all.filter(active);
const later=new Set(all.filter(q=>!active(q)&&!deferred.has(q.id)&&!resolved.has(q.id)).map(q=>q.id));
const viewSections=[{id:'priority',title:'Přednostní otázky k dnešnímu projednání',questions:priorityIds.map(id=>all.find(q=>q.id===id)).filter(q=>q&&active(q))},...sections.map(s=>({...s,questions:s.questions.filter(q=>active(q)&&!prioritySet.has(q.id))})),{id:'archive',title:'Archiv všech ostatních otázek',questions:all.filter(q=>!active(q))}];
const commentIds=[...sections.map(s=>s.id),...rules.map(r=>r.id),'other','priority','archive'];
const known=new Set(all.map(q=>q.id)); let state={schema:1,answers:{},comments:{},reviewer:'',overall:''};
function el(tag,props={},...children){const node=document.createElement(tag);Object.assign(node,props);for(const child of children)node.append(child);return node;}
function update(){
 const count=activeQuestions.filter(q=>{const a=state.answers[q.id];return a&&(a.choice||a.text?.trim())}).length;
 $('counter').textContent=count+' / '+activeQuestions.length+' otevřených otázek vyplněno nebo označeno';$('progress').max=activeQuestions.length;$('progress').value=count;
 for(const s of viewSections){const qs=s.questions.filter(active);const n=qs.filter(q=>{const a=state.answers[q.id];return a&&(a.choice||a.text?.trim())}).length;$('count-'+s.id).textContent=s.id==='archive'?s.questions.length+' zachováno':qs.length?n+' / '+qs.length+' označeno':'Bez otevřených otázek';}
 try{localStorage.setItem(key,JSON.stringify(state));$('saveStatus').textContent='Uloženo v tomto prohlížeči.';}catch{$('saveStatus').textContent='Místní uložení není dostupné. Stáhněte JSON před zavřením.';}
}
function validate(d){
 if(!d||d.schema!==1||!d.answers||typeof d.answers!=='object'||Array.isArray(d.answers))throw Error('Neplatný formát dotazníku.');
 const clean={schema:1,answers:{},comments:{},reviewer:typeof d.reviewer==='string'?d.reviewer:'',overall:typeof d.overall==='string'?d.overall:''};
 for(const [id,a] of Object.entries(d.answers)){if(!known.has(id)||!a||typeof a!=='object')continue;clean.answers[id]={choice:typeof a.choice==='string'?a.choice:'',text:typeof a.text==='string'?a.text:'',evidence:typeof a.evidence==='string'?a.evidence:''};}
 for(const id of commentIds)if(typeof d.comments?.[id]==='string')clean.comments[id]=d.comments[id];return clean;
}
function render(){
 $('contents').replaceChildren();$('sections').replaceChildren();
 $('reviewer').value=state.reviewer;$('overall').value=state.overall;
 $('other').value=state.comments.other||''; $('other').oninput=()=>{state.comments.other=$('other').value;update();};
 $('ruleList').replaceChildren();
 for(const group of ruleGroups){$('ruleList').append(el('h3',{className:'rulegroup',textContent:group.title})); for(const id of group.ids){const r=rules.find(x=>x.id===id);const field=el('textarea',{id:'rule-'+r.id,rows:2,value:state.comments[r.id]||'',placeholder:'Oprava, doplnění nebo výjimka…'});field.oninput=()=>{state.comments[r.id]=field.value;update();};$('ruleList').append(el('article',{className:'rule'},el('h4',{textContent:r.id+' · '+r.title}),el('p',{className:'rulebadge',textContent:clarifiedRules.has(r.id)?'Upřesněno 26. 12. · použít v uvedeném rozsahu':martinRules.has(r.id)?'Martinovo zadání · doplnění vítáno':r.kind==='author'?'Autorův veřejný podklad · ověřit konkrétní dům':r.kind==='editorial'?'Redakční popis · pomocné vodítko':r.source?'Typový podklad 5.11 · ověřit použitelnost':'Pracovní výklad · k ověření'}),el('p',{textContent:r.text}),...(r.source?[el('p',{},el('a',{href:r.source,target:'_blank',rel:'noopener',textContent:'Podklad: '+r.sourceName}))]:[]),...(r.moreSources||[]).map(x=>el('p',{},el('a',{href:x.href,target:'_blank',rel:'noopener',textContent:'Podklad: '+x.name}))),el('label',{htmlFor:field.id,textContent:'Vaše poznámka (nepovinná)'}),field));}}
 const oldComments=el('details',{id:'older-comments',open:false});oldComments.append(el('summary',{},'Dřívější komentáře k tématům'));const oldLink=el('a',{href:'#older-comments',textContent:'Dřívější komentáře'});oldLink.addEventListener('click',()=>oldComments.open=true);
 for(const s of viewSections){
 const count=s.questions.filter(active).length; const link=el('a',{href:'#'+s.id,textContent:s.title+(s.id==='archive'?' ('+s.questions.length+')':count?' ('+count+')':' (bez otevřených)')});
 const box=el('details',{id:s.id,className:s.id==='priority'?'priority':'',open:s.id==='priority'});link.addEventListener('click',()=>box.open=true);
 if(s.id==='priority'||s.id==='archive')$('contents').append(link);box.append(el('summary',{},s.title,el('small',{id:'count-'+s.id})));if(s.id==='priority')box.append(el('p',{className:'prioritynote',textContent:'Stačí krátká odpověď, číslo výkresu či detailu. Zásadní případy jsou nahoře, ostatní podle času.'}));
 if(s.id==='archive')box.append(el('p',{className:'prioritynote',textContent:'Všechny dřívější otázky, výřezy, odpovědi a poznámky zůstávají zachovány. Archiv zahrnuje vyřešené, odložené i méně naléhavé otázky; poslední skupina není uzavřena a lze ji doplnit.'}));
 for(const q of s.questions){
 const a=state.answers[q.id]||{choice:'',text:'',evidence:''};
 function change(k,v){state.answers[q.id]??={choice:'',text:'',evidence:''};state.answers[q.id][k]=v;update();}
 const card=el('article',{className:'question',id:q.id},el('div',{className:'meta',textContent:q.id+(q.sheet?' · '+q.sheet:'')}),el('h3',{textContent:q.focus||q.question}));
 if(deferred.has(q.id)||resolved.has(q.id))card.append(el('p',{className:'observation',textContent:resolved.has(q.id)?'Vyřešeno v uvedeném rozsahu: '+resolved.get(q.id):'Tento dotaz nyní odkládáme. Dříve vyplněná odpověď zůstává zachována a můžete ji doplnit.'}));
 if(later.has(q.id))card.append(el('p',{className:'observation',textContent:'Nižší priorita – dosud otevřeno; odpověď zůstává zachována.'}));
 if(q.purpose)card.append(el('p',{className:'observation',textContent:'Proč se ptáme: '+q.purpose}));
 if(q.refs?.length)card.append(el('div',{},...q.refs.map(r=>el('p',{},el('a',{href:r.href,target:'_blank',rel:'noopener',textContent:r.label+' ↗'})))));
 if(q.updateNote)card.append(el('p',{className:'observation',textContent:'Upřesnění: '+q.updateNote}));
 if(q.observation)card.append(el('p',{className:'observation',textContent:'Pozorování z rozboru: '+q.observation}));
 if(q.image){const img=el('img',{src:q.image,alt:'Detail výkresu '+q.sheet+' pro '+q.id,loading:'lazy'});card.append(el('figure',{},el('a',{href:q.image,target:'_blank',rel:'noopener'},img),el('figcaption',{textContent:'Výřez R3 · '+q.sheet+' · '+q.id+' (kliknutím zvětšíte)'})));}
 const group=el('div',{className:'choices'});group.setAttribute('role','group');group.setAttribute('aria-label','Volba odpovědi '+q.id);
 const options=[...((q.id==='3D-02'?null:q.options)||['Potvrdit pravidlo / upřesnit','Opravit výklad']),'Nevím','Přeskočit','Bez volby'];if(a.choice&&!options.includes(a.choice))options.unshift(a.choice);
 for(const choice of options){const radio=el('input',{type:'radio',name:q.id,value:choice==='Bez volby'?'':choice,checked:a.choice===(choice==='Bez volby'?'':choice)});radio.onchange=()=>change('choice',radio.value);group.append(el('label',{},radio,choice));}
 const t=el('textarea',{id:'a-'+q.id,rows:3,value:a.text,placeholder:'Pravidlo, oprava, odkaz na jinou otázku…'});t.oninput=()=>change('text',t.value);
 const e=el('input',{id:'e-'+q.id,value:a.evidence,placeholder:'Např. číslo detailu nebo listu'});e.oninput=()=>change('evidence',e.value);
 card.append(group,el('label',{htmlFor:t.id,textContent:'Slovní odpověď'}),t,el('label',{htmlFor:e.id,textContent:'Odkaz na podklad (nepovinné)'}),e);box.append(card);
 }
 const comment=el('textarea',{id:'c-'+s.id,rows:4,value:state.comments[s.id]||''});comment.oninput=()=>{state.comments[s.id]=comment.value;update()};
 box.append(el('label',{htmlFor:comment.id,textContent:'Volný komentář k celé části'}),comment);
 if(s.id==='priority'||s.id==='archive')$('sections').append(box);else oldComments.append(box);
 }
 $('contents').append(oldLink);$('sections').append(oldComments);
 update();
}
try{const old=localStorage.getItem(key);if(old)state=validate(JSON.parse(old));}catch{}
render();
$('reviewer').oninput=e=>{state.reviewer=e.target.value;update()};$('overall').oninput=e=>{state.overall=e.target.value;update()};
function exported(){
 const date=new Date().toISOString().slice(0,10);
 return {...state,date,rulesEdition,questionnaireEdition:'2026-12-27a',reviewState:'proposal_pending_martin',questionStatus:{priority:priorityIds,deferred:[...deferred],resolved:[...resolved.keys()],later:[...later]},records:all.filter(q=>q.source_sha256&&state.answers[q.id]&&(state.answers[q.id].choice||state.answers[q.id].text)).map(q=>{const a=state.answers[q.id];return {id:q.id,source_sha256:q.source_sha256,crop_sha256:q.crop_sha256,status:a.choice==='Nevím'||a.choice==='Přeskočit'||!a.text?.trim()?'author_uncertain':a.choice==='Opravit výklad'?'author_correction':a.choice==='Potvrdit pravidlo / upřesnit'?'author_confirmed':'author_uncertain',decision:a.text||'',evidence_ref:a.evidence||'',reviewer:state.reviewer,date}})};
}
function asText(){let lines=['EKORD – Dotazník autora', 'Autor: '+(state.reviewer||'neuveden'), 'Datum: '+new Date().toLocaleDateString('cs-CZ'),''];lines.push('NÁVRHY K POSOUZENÍ S MARTINEM – žádná automatická změna pravidel.','');lines.push('PRACOVNÍ PRAVIDLA ('+rulesEdition+')');for(const r of rules)lines.push(r.id+' — '+r.title,r.text,...(r.source?[r.source]:[]),...(r.moreSources||[]).map(x=>x.href),'Poznámka: '+(state.comments[r.id]||'—'),'');lines.push('DALŠÍ CHYBY A PRAVIDLA',state.comments.other||'—','','KOMENTÁŘ K PRIORITNÍM OTÁZKÁM',state.comments.priority||'—','','KOMENTÁŘ K ARCHIVU',state.comments.archive||'—','');for(const s of sections){lines.push(s.title.toUpperCase());for(const q of s.questions){const a=state.answers[q.id]||{};lines.push(q.id+(deferred.has(q.id)?' (odloženo)':resolved.has(q.id)?' (vyřešeno)':later.has(q.id)?' (nižší priorita – otevřeno)':'')+' — '+(q.sheet?q.sheet+' — ':'')+(q.focus||q.question),...(q.focus?['Původní znění: '+q.question]:[]),...(q.purpose?['Proč: '+q.purpose]:[]),...(q.refs||[]).map(r=>r.label+': '+r.href),...(q.updateNote?['Upřesnění: '+q.updateNote]:[]),...(resolved.has(q.id)?['Vyřešeno v uvedeném rozsahu: '+resolved.get(q.id)]:[]),'Odpověď: '+([a.choice,a.text].filter(Boolean).join(' | ')||'Bez odpovědi'));if(a.evidence)lines.push('Podklad: '+a.evidence);lines.push('');}lines.push('Komentář k části: '+(state.comments[s.id]||'—'),'');}lines.push('Závěrečný komentář: '+(state.overall||'—'));return lines.join('\n');}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=el('a',{href:url,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);$('exportStatus').textContent='Soubor byl připraven ke stažení.';}
$('json').onclick=()=>download('EKORD-odpovedi.json',JSON.stringify(exported(),null,2),'application/json');
$('txt').onclick=()=>download('EKORD-odpovedi.txt',asText(),'text/plain;charset=utf-8');
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(asText());$('exportStatus').textContent='Text je ve schránce.';}catch{download('EKORD-odpovedi.txt',asText(),'text/plain;charset=utf-8')}};
$('print').onclick=()=>{const popup=window.open('','_blank');if(!popup){$('exportStatus').textContent='Tiskové okno je blokované; stáhněte text.';return;}popup.document.title='EKORD – Odpovědi autora';const pre=popup.document.createElement('pre');pre.style.cssText='white-space:pre-wrap;font:14px/1.5 system-ui';pre.textContent=asText();popup.document.body.append(pre);popup.print();};
$('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;const data=validate(JSON.parse(await file.text()));if(confirm('Načtením nahradíte všechny současné odpovědi i komentáře, neslučují se. Nejdříve si stáhněte aktuální JSON. Pokračovat?')){state=data;render();$('exportStatus').textContent='Odpovědi načteny.';}}catch{$('exportStatus').textContent='Soubor se nepodařilo načíst. Původní odpovědi zůstaly zachovány.';}finally{e.target.value=''}};
$('reset').onclick=()=>{if(confirm('Opravdu vymazat všechny odpovědi a komentáře v tomto prohlížeči?')){state={schema:1,answers:{},comments:{},reviewer:'',overall:''};render();$('exportStatus').textContent='Odpovědi vymazány.';}};
