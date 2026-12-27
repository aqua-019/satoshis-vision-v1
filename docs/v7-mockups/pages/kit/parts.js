/* ---------- shared bits of text and controls ---------- */
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const host=u=>{const h=new URL(u).hostname.replace(/^www\./,'');return h==='libera.monerologs.net'?'channel log':h};
const src=(links,t)=>[].concat(links||[]).map((u,i)=>'<a href="'+u+'" target="_blank" rel="noopener">'+(t&&!i?t:host(u))+' ↗</a>').join(' · ');
const nf=n=>Math.round(n).toLocaleString('en-US');
const footer=t=>'<footer class="foot m"><span>UTC 14:10</span><span>'+t+'</span><span class="sp"></span><a href="'+(App.pages.sources?'#sources':'#~sources')+'">Sources</a><a href="'+(App.pages.mission?'#mission':'#~mission')+'">Mission</a><a href="'+(App.pages.terms?'#terms':'#~terms')+'">Terms</a><span>© 2026 xmr.irish</span></footer>';
/* a terminal: lines that start with $ can be copied */
const term=(title,lines)=>'<div class="term"><div class="tb"><i></i><i></i><i></i><span class="m">'+title+'</span></div>'+lines.map(l=>l[0]==='$'?'<div class="ln"><code><u>$</u> '+esc(l.slice(1).trim()).replace(/(YOUR_WALLET_ADDRESS|192\.168\.1\.10)/g,'<mark>$1</mark>')+'</code><button type="button" class="cp" data-copy="'+esc(l.slice(1).trim()).replace(/"/g,'&quot;')+'">Copy</button></div>':'<div class="ln out"><code>'+l+'</code></div>').join('')+'</div>';
const copies=root=>$$('.cp',root).forEach(b=>b.onclick=()=>{const p=navigator.clipboard&&navigator.clipboard.writeText(b.dataset.copy);p&&p.then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)}).catch(()=>{})});
const tabs=(root,name)=>{const b=$$('[data-'+name+']',root),p=$$('[data-'+name+'-p]',root),k=name.replace(/-(.)/g,(_,c)=>c.toUpperCase());b.forEach(x=>x.onclick=()=>{b.forEach(y=>y.setAttribute('aria-selected',y===x));p.forEach(q=>q.hidden=q.dataset[k+'P']!==x.dataset[k])})};
/* labels that follow a point of the scene */
const follow=(list)=>{const V=App.V;if(!V||innerWidth<900)return;list.forEach(([e,p,dx,dy])=>{const s=V.proj(...(typeof p==='function'?p():p));if(s&&e)e.style.transform='translate('+(s[0]+(dx||0)).toFixed(1)+'px,'+(s[1]+(dy||0)).toFixed(1)+'px)'})};
