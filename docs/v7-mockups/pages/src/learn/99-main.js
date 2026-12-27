window.NAVID={sim:'simulators'};shell();App.pages.sim.crumb='Time tide';
for(const id in App.pages)App.pages[id].root=$('#p-'+id);
for(const id in App.pages){const p=App.pages[id];p.init&&p.init(p.root);if(!p.aux)p.root.insertAdjacentHTML('beforeend',footer('Chain read 26 Dec 2026, 14:15 UTC'))}
const pick=()=>{const h=location.hash.slice(1);return App.pages[h]?h:null},first=pick()||'journey';
for(const id in App.pages)App.pages[id].root.hidden=id!==first;
Promise.all(['500 60px "JetBrains Mono"','italic 500 60px Newsreader'].map(f=>document.fonts.load(f))).catch(()=>{}).then(()=>{const go=()=>App.start(first);MANUAL?go():requestAnimationFrame(()=>setTimeout(go,20))});
addEventListener('hashchange',()=>{const h=pick();if(h&&App.pages[h]!==App.cur){App.travel(h)}});
