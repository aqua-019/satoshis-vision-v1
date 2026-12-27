/* assemble(tree) puts all 30 pages and the 20 simulators into one html file. tree: path → text; pictures and fonts as base64 */
export function assemble(T){
  const G=['live','monero','learn','protocols','operate','about','sims'].filter(g=>T['src/'+g+'/meta.json']);
  const pic=f=>T['img/'+f]?'data:image/webp;base64,'+T['img/'+f]:'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  const inl=t=>t.replace(/\{\{img:([^}]+)\}\}/g,(m,f)=>pic(f));
  const FN=[['Newsreader','italic',400,'newsreader-italic-400'],['Newsreader','italic',500,'newsreader-italic-500'],['Newsreader','italic',600,'newsreader-italic-600'],['Geist','normal',400,'geist-400'],['Geist','normal',500,'geist-500'],['Geist','normal',600,'geist-600'],['JetBrains Mono','normal',400,'jetbrains-mono-400'],['JetBrains Mono','normal',500,'jetbrains-mono-500']];
  const fonts=FN.filter(f=>T['fonts/'+f[3]+'.woff2']).map(f=>"@font-face{font-family:'"+f[0]+"';font-style:"+f[1]+";font-weight:"+f[2]+";font-display:block;src:url(data:font/woff2;base64,"+T['fonts/'+f[3]+'.woff2']+") format('woff2')}").join('');
  const order=[...T['kit/nav.js'].matchAll(/\['([a-z0-9]+)','[^']*','[^']*','#[0-9A-Fa-f]{6}'/g)].map(m=>m[1]),IM={};
  order.forEach(i=>['th-','nx-'].forEach(k=>{if(T['img/'+k+i+'.webp'])IM[k+i]=pic(k+i+'.webp')}));
  const css=[],body=[],js=[];
  G.forEach(g=>{const at='src/'+g+'/',m=JSON.parse(T[at+'meta.json']);let c=inl(T[at+'page.css']),kf='';
    for(let i;(i=c.indexOf('@keyframes'))>=0;){let d=0,k=c.indexOf('{',i);for(;;k++){if(c[k]==='{')d++;if(c[k]==='}'&&!--d)break}kf+=c.slice(i,k+1);c=c.slice(0,i)+c.slice(k+1)}
    css.push(kf+'main[data-g="'+g+'"]{'+c+'}');
    body.push(inl(T[at+'page.html']).replace(/<main id="(p-[a-z0-9]+)"( hidden)?/g,(x,id)=>'<main data-g="'+g+'" id="'+id+'" hidden'));
    const img='const IMG='+JSON.stringify(Object.fromEntries(Object.entries(m.img||{}).filter(([,v])=>T['img/'+v]).map(([k,v])=>[k,pic(v)])))+';',data=Object.entries(m.data||{}).map(([k,v])=>'const '+k+'='+T[at+v]+';').join('');
    const src=Object.keys(T).filter(f=>f.startsWith(at)&&f.endsWith('.js')&&!f.endsWith('/99-main.js')).sort().map(f=>T[f]).join('\n');
    js.push('(()=>{const G0=new Set(Object.keys(App.pages));'+img+data+'\n'+src+'\n'+(g==='protocols'?'fill();':'')+'\nfor(const k in App.pages)if(!G0.has(k))App.pages[k].g="'+g+'"})();')});
  const S='script';
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>V7 site, mockup</title><style>'+fonts+'\n'+T['kit/kit.css']+'\n'+css.join('\n')+'\n'+T['kit/nav.css']+'</style></head><body>'+body.join('\n')+'<'+S+'>const FACTS='+T['facts.json'].replace(/<\//g,'<\\/')+';\nconst IMG='+JSON.stringify(IM)+';\n'+['gl','app','parts','nav'].map(k=>T['kit/'+k+'.js']).join('\n')+'\n'+js.join('\n')+'\n'+T['kit/main.js']+'</'+S+'></body></html>';
}
