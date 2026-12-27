/* all pages in one file: each is set up when it is first opened. The 20 simulators belong to Simulators in the navigation */
window.NAVID={sim:'simulators',gap:null};App.pages.sim.crumb='Time tide';for(const id in App.pages)if(App.pages[id].g==='sims')NAVID[id]='simulators';for(const id in App.pages)App.pages[id].root=$('#p-'+id);shell();
const prep=id=>{const p=App.pages[id];if(p.ok)return;p.ok=1;p.init&&p.init(p.root);if(!$('.foot',p.root))p.root.insertAdjacentHTML('beforeend',footer('Chain read 26 Dec 2026, 14:15 UTC'));NAV.door(id)};{const g=App.go;App.go=id=>{prep(id);g(id)}}
const pick=()=>{const h=location.hash.slice(1);return App.pages[h]&&!App.pages[h].aux?h:null},first=pick()||'overview';App.pages[first].root.hidden=false;
Promise.all(['500 60px "JetBrains Mono"','italic 500 60px Newsreader'].map(f=>document.fonts.load(f))).catch(()=>{}).then(()=>{const go=()=>App.start(first);MANUAL?go():requestAnimationFrame(()=>setTimeout(go,20))});
addEventListener('hashchange',()=>{const h=pick();if(h&&App.pages[h]!==App.cur)App.travel(h)});
