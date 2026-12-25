import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validate,renderPage,pages} from '../../admin/c2-render.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=path.join(root,'navrh/varianty/c');
const data=JSON.parse(fs.readFileSync(path.join(root,'content/ekord-c2.json'),'utf8'));
const templates=JSON.parse(fs.readFileSync(path.join(root,'admin/c2-templates.json'),'utf8'));
const errors=validate(data,templates);
for(const h of data.houses)for(const p of [...h.media.flatMap(m=>[m.src,m.original]),...h.plans.flatMap(p=>[p.pdf,p.preview])].filter(Boolean)){if(!fs.existsSync(path.join(root,p)))errors.push('Chybí podklad '+p);}
if(errors.length)throw Error(errors.join('\n'));
const outputs=new Map(pages.map(p=>[p,renderPage(templates,data,p)]));
for(const h of data.houses)outputs.set('dum/'+h.slug+'.html',renderPage(templates,data,'detail',{slug:h.slug}));
for(const f of fs.readdirSync(path.join(out,'dum')))if(f.endsWith('.html')&&!outputs.has('dum/'+f))outputs.set('dum/'+f,renderPage(templates,data,'detail'));
for(const [p,s] of outputs){
 if(/č\s*k\s*a\s*i\s*t|ckait|0010822|dotac[íei]|dotační|zelená úsporám|\bNZÚ\b/i.test(s))throw Error('Zakázaný historický údaj: '+p);
 fs.writeFileSync(path.join(out,p),s);
}
fs.writeFileSync(path.join(out,'revision.json'),JSON.stringify({revision:data.revision,houses:data.houses.filter(h=>!h.hidden).length})+'\n');
console.log(outputs.size+' stránek; '+ data.houses.filter(h=>!h.hidden).length+' domů; revize '+data.revision);
