/* ---------- the app: one canvas, several pages, a clock that can be driven by hand ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const CLOVER='<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#35c477" stroke-width="2" stroke-linejoin="round"><path d="M20 18c-5-9-15-5-11 2 2 3 7 2 11-2z"/><path d="M22 20c9-5 5-15-2-11-3 2-2 7 2 11z"/><path d="M20 22c5 9 15 5 11-2-2-3-7-2-11 2z"/><path d="M18 20c-9 5-5 15 2 11 3-2 2-7-2-11z"/></g><path d="M21 23c1 6 3 10 7 13" fill="none" stroke="#35c477" stroke-width="2" stroke-linecap="round"/><circle cx="20" cy="20" r="2.6" fill="#ff6600"/></svg>';
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches, MANUAL=!!window.__manual;
const App={pages:{},cur:null,S:null,cv:null,t0:0,q:1,slow:0,last:0,
  start(first){ try{history.scrollRestoration='manual'}catch(e){} const cv=App.cv=document.createElement('canvas');cv.setAttribute('aria-hidden','true');App.S=makeStage(cv);App.go(first);
    addEventListener('resize',()=>App.size());
    if(MANUAL){window.__frame=t=>App.frame(t);window.__ready=true;App.frame(App.cur.still||4)}
    else if(RM){App.frame(App.cur.still||4);App.still=true}
    else requestAnimationFrame(function f(n){const d=n-App.last;App.last=n;if(d>4&&d<400){App.slow+=((d>30?1:-.6)-App.slow)*.03;if(App.slow>.8&&App.q>.3){App.q*=.7;App.slow=0;App.size()}}if(!document.hidden&&(App.tv||App.cv.getBoundingClientRect().bottom>0))App.frame(n/1000);requestAnimationFrame(f)}) },
  go(id){ const p=App.pages[id],old=App.cur; if(old)old.root.hidden=true; App.cur=p;p.root.hidden=false;document.documentElement.style.setProperty('--hue',p.hue);document.documentElement.style.setProperty('--hue2',p.hue2);
    const st=$('.stage',p.root);st.prepend(App.cv);p.stage=st; if(!p.G){p.G=Geo(p.cap||120000);p.build(p.G)} App.S.use(p.glsl);App.S.upload(p.G);
    if(!p.leads){p.leads=document.createElementNS('http://www.w3.org/2000/svg','svg');p.leads.setAttribute('class','leads');App.cv.after(p.leads);p.pins=(p.pins||[]).map(q=>{const e=$(q.el,p.root),a=document.createElementNS('http://www.w3.org/2000/svg','path'),c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('r','3.2');p.leads.append(a,c);return Object.assign(q,{e,a,c})})}
    App.size();p.enter&&p.enter() },
  size(){ const p=App.cur,W=App.cv.clientWidth||p.stage.clientWidth,H=App.cv.clientHeight||p.stage.clientHeight,lim=(window.__mp||(innerWidth<900?1.4:3.2))*App.q;let pr=Math.min(devicePixelRatio||1,Math.sqrt(lim*1e6/(W*H)));if(window.__pr)pr=window.__pr;App.W=W;App.H=H;App.pr=pr;App.cv.width=Math.round(W*pr);App.cv.height=Math.round(H*pr) },
  /* from page to page: the grains of the old picture fly apart, and build the new one */
  inn:1,tv:null,
  travel(id){ if((MANUAL&&!window.__film)||RM||!App.cur){App.go(id);scrollTo(0,0);return} const seen=App.cv.getBoundingClientRect().bottom>80;App.tv={id,t:App.now||0,ph:seen?0:1};if(!seen){App.land(id)} },
  land(id){ document.documentElement.style.scrollBehavior='auto';App.go(id);scrollTo(0,0);document.documentElement.style.scrollBehavior='';App.inn=0;const r=App.cur.root;r.classList.remove('in');void r.offsetWidth;r.classList.add('in') },
  fly(t){ const v=App.tv;if(!v)return;if(!v.ph){const k=clamp((t-v.t)/.44);App.inn=1-ease(k);if(k>=1){v.ph=1;v.t=t;App.land(v.id)}}else{const k=clamp((t-v.t)/1.05);App.inn=ease(k);if(k>=1){App.inn=1;App.tv=null}} },
  frame(t){ App.now=t;App.fly(t);const p=App.cur;if(!p||!p.stage)return;const st=p.state(t),fit=clamp(1.42/(App.W/App.H),1,2.1);let cam=st.cam||p.cam;if(fit>1){cam=Object.assign({},cam,{d:cam.d*fit,ox:0,oy:(cam.oy||0)+.16},p.phone||{});if(st.focus)st.focus*=fit;if(st.fog)st.fog=st.fog.map(x=>x*fit)}const V=camMat(cam,App.W,App.H);App.V=V;
    App.S.draw(Object.assign({vp:V.M,eye:V.eye,fpx:V.fpx*App.pr,pr:App.pr,t,exp:1,ap:0,focus:cam.d,fog:[4000,9000],bloom:1,mo:RM?0:1,inn:App.inn},st));
    p.pins.forEach(q=>{const at=typeof q.at==='function'?q.at(t):q.at,s=V.proj(...at),on=s&&(!q.show||q.show(t));q.a.style.display=q.c.style.display=on?'':'none';if(q.show)q.e.style.opacity=on?1:.3;if(!on)return;const r=q.e.getBoundingClientRect(),o=p.stage.getBoundingClientRect(),L=r.left-o.left,T=r.top-o.top,ax=s[0]<L?L:s[0]>L+r.width?L+r.width:clamp(s[0],L+12,L+r.width-12),ay=ax===clamp(s[0],L+12,L+r.width-12)&&s[0]>=L&&s[0]<=L+r.width?(s[1]<T?T:T+r.height):T+Math.min(24,r.height/2);
      const ex=s[0]-ax,mx=Math.abs(ex)>40?ax+Math.sign(ex)*Math.min(Math.abs(ex)*.45,60):ax;q.a.setAttribute('d','M'+ax+' '+ay+'L'+mx+' '+ay+'L'+s[0]+' '+s[1]);q.c.setAttribute('cx',s[0]);q.c.setAttribute('cy',s[1])});
    p.tick&&p.tick(t) }};
function segs(root,name,fn){const b=$$('[data-'+name+']',root);b.forEach(x=>x.onclick=()=>{b.forEach(y=>y.setAttribute('aria-pressed',y===x));fn(x.dataset[name],x)})}
