window.NAVID={};shell();
for(const id in App.pages)App.pages[id].root=$('#p-'+id);
fill();for(const id in App.pages)App.pages[id].init&&App.pages[id].init(App.pages[id].root);
const pick=()=>{const h=location.hash.slice(1);return App.pages[h]?h:'protocols'};
for(const id in App.pages)App.pages[id].root.hidden=id!==pick();const go0=()=>App.start(pick());Promise.all(['500 60px "JetBrains Mono"','italic 500 60px Newsreader'].map(f=>document.fonts.load(f))).catch(()=>{}).then(()=>MANUAL?go0():requestAnimationFrame(()=>setTimeout(go0,20)));addEventListener('hashchange',()=>{const h=pick();if(App.pages[h]!==App.cur)App.travel(h)});
