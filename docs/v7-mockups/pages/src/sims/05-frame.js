/* The frame of a simulator, as approved with Time tide: a stage with one scene, a card that says what just happened, a dock with the controls,
   one or two parts below that work it out, and the way to the other twenty. */
const SIM=[['Time tide','Decoy selection','The wallet fishes 15 others out of the past.','p'],['Botanical bloom','Dandelion++','A payment grows a stem before it blooms.','p'],['Lighthouse in fog','View tags','One byte tells a wallet what to skip.','p'],['Assembly line','RingCT','An open amount goes in, a sealed one comes out.','p'],['Two-key chamber','One-time address','Two keys meet and make a third.','p'],['Murmuration','FCMP++','From a ring of 16 to the whole flock.','p'],['Bloodhound','Privacy attacks','A hound that loses the scent.','p'],
['Balance','Hidden amounts','A sealed envelope on a scale.','p'],['The new engine','Seraphis','The design that FCMP++ grew out of.','f'],['Address loom','Jamtis','Weaves addresses with separate powers.','f'],['The keyhole','Carrot','What each key can see.','f'],['Twin engines','Cuprate','Two programs, one set of rules.','c'],['Wind tunnel','Stress network','Blocks under a storm of payments.','c'],['Metronome','Block time','A beat of two minutes, on average.','c'],
['Thermostat','Difficulty','Two needles looking for the target.','c'],['Lighthouse','Hashrate','The faster it turns, the more work there is.','c'],['Skyline','Pools','Who builds the tallest tower.','c'],['Camouflage tailor','OSPEAD','Decoys cut to look like real spending.','e'],['Eternal hearth','Tail emission','A fire that is fed for ever.','e'],['Grain silo','New coins','A full silo, and one that keeps filling.','e'],['Auction','Fees','Paddles go up when the room is full.','e']];
const SG={p:['Privacy','#B99BFF'],f:['Upgrades and ideas','#8CFFB8'],c:['The network','#7FC4FF'],e:['Money','#FFC46B']};
const SID=['sim','dandelion','viewtags','ringct','stealth','fcmpsim','bloodhound','balance','seraphissim','jamtissim','carrotsim','cupratesim','stressnet','metronome','thermostat','lighthouse','skyline','ospead','hearth','silo','auction'];
window.SIMID=Object.fromEntries(SIM.map((s,i)=>[s[0],SID[i]]));
/* what every scene may use */
const GX=`
float hs(float n){return fract(sin(n*12.9898)*43758.5453);}
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
float twk(float s){return .74+.46*sin(u_t*(.6+1.7*fract(s*7.3))+s*60.)*u_mo;}
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
vec3 rx(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
vec3 rz(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c-p.y*s,p.x*s+p.y*c,p.z);}
`;
const VI=hexl('#B99BFF',1.5),GO=[1.7,.88,.32],WH=[1,.96,.9],BL=hexl('#7FC4FF',1.5),GN=hexl('#8CFFB8',1.5),AM=hexl('#FFC46B',1.5),RD=hexl('#FF5B72',1.4),CY=hexl('#6FD8FF',1.5);
/* on a ball, in a ball, on a disc */
const onb=(r,R)=>{const h=r()*2-1,a=r()*6.2832,q=Math.sqrt(1-h*h);return[Math.cos(a)*q*R,h*R,Math.sin(a)*q*R]},inb=(r,R)=>onb(r,R*Math.cbrt(r())),dsc=(r,R)=>{const a=r()*6.2832,q=Math.sqrt(r())*R;return[Math.cos(a)*q,Math.sin(a)*q]};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
/* stars far behind; kind is the scene's own number for what only glimmers */
const stars=(G,r,kind,n=6000,o={})=>{for(let i=0;i<n;i++){const z=-(o.z||3600)-r()*500;G.pt((r()-.5)*(o.w||7600),(o.y||-900)+r()*(o.h||3400),z,mul(mix3([1,.93,.86],[.76,.87,1.2],r()),.14+1.5*Math.pow(r(),9)),2.4+r()*3,kind,r(),0)}};
/* a line of grains from a to b */
const seg=(G,r,a,b,n,c,s,kind,aux=0,jit=0)=>{for(let i=0;i<n;i++){const f=i/n;G.pt(a[0]+(b[0]-a[0])*f+(r()-.5)*jit,a[1]+(b[1]-a[1])*f+(r()-.5)*jit,a[2]+(b[2]-a[2])*f+(r()-.5)*jit,typeof c==='function'?c(f):c,s,kind,r(),aux,f,0,0)}};
/* the edges of a box, its corner at x,y,z */
const cage=(G,r,x,y,z,w,h,d,n,c,s,kind,aux=0)=>{const e=[];for(const i of [0,1])for(const j of [0,1]){e.push([[x,y+i*h,z+j*d],[x+w,y+i*h,z+j*d]],[[x+i*w,y,z+j*d],[x+i*w,y+h,z+j*d]],[[x+i*w,y+j*h,z],[x+i*w,y+j*h,z+d]])}e.forEach(q=>seg(G,r,q[0],q[1],n,c,s,kind,aux))};
const simpage=(id,o)=>{const k=SID.indexOf(id),s=SIM[k],g=SG[s[3]],P=App.pages[id]=Object.assign({hue:g[1],hue2:{p:'#EDE4FF',f:'#DFFFEA',c:'#DCEFFF',e:'#FFE9C4'}[s[3]],still:8,crumb:s[0]},o.scene);P.glsl=GX+o.scene.glsl;P.lim=o.lim;
 P.init=function(root){const A=this;root.innerHTML='<div class="stage"><div class="over"><div class="crumb m">Learn <span>/</span> <a href="#simulators" style="text-decoration:none">Simulators</a> <span>/</span> <b>'+s[0]+'</b></div><h1 class="t" style="margin-top:22px;max-width:'+(o.w||'10ch')+'">'+o.h1+'</h1><div class="chips" style="margin-top:20px">'+(o.chip||'<span class="chip model">Model, not live data</span>')+'</div>'+(o.over||'')+'<div class="dcard"'+(o.cw?' style="width:'+o.cw+'px"':'')+'><div class="d-say" aria-live="polite"></div><div class="num d-sc"></div></div><div class="dock">'+o.dock+'</div></div></div><div class="wrap">'+o.below+'<section class="b"><div class="sh"><div><h2 class="t">All <em>twenty-one</em></h2></div></div><nav class="more21" aria-label="All simulators">'+SIM.map((q,i)=>'<a href="#'+SID[i]+'" style="--c:'+SG[q[3]][1]+'"'+(i===k?' aria-current="page"':'')+'><b>'+q[0]+'</b><span>'+q[1]+'</span></a>').join('')+'</nav></section></div>';
  A.say=(h,n)=>{$('.d-say',root).innerHTML=h;const e=$('.d-sc',root);e.innerHTML=n||'';e.hidden=!n};o.init&&o.init.call(A,root,$('.stage',root));
  const all=()=>A.draw&&A.draw(root);document.fonts.ready.then(all);const en=A.enter;A.enter=()=>{en&&en.call(A);all()};addEventListener('resize',()=>{if(App.cur===A)all()})}};
/* parts of the page below */
const sec=(h,p,body,side='')=>'<section class="b"><div class="sh"><div><h2 class="t">'+h+'</h2>'+(p?'<p>'+p+'</p>':'')+'</div>'+side+'</div>'+body+'</section>';
const MC='<span class="chip model">Worked out in your browser</span>',srcl=(u,t)=>'<span class="src"><a href="'+u+'">'+t+' ↗</a></span>';
const sld=(id,label,min,max,val,step=1)=>'<label class="sld"><span>'+label+'</span><input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"><b class="num" id="'+id+'-v"></b></label>';
const btn=(id,t,pri)=>'<button type="button" class="btn'+(pri?' pri':'')+'" id="'+id+'">'+t+'</button>';
const sgm=(n,label,list,on=0)=>'<div class="seg" role="group" aria-label="'+label+'">'+list.map((t,i)=>'<button type="button" data-'+n+'="'+i+'" aria-pressed="'+(i===on)+'">'+t+'</button>').join('')+'</div>';
const lcg=s=>()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296};
/* the pointer on the stage, and what it is nearest to */
const point=(A,st,near,tap)=>{const xy=e=>{const b=st.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]},own='.dock,.dcard,.pin,a,button';st.addEventListener('pointermove',e=>{if(!App.V)return;A.hv=e.target.closest(own)?-9:near(...xy(e));st.style.cursor=A.hv>=0?'pointer':''});st.addEventListener('click',e=>{if(e.target.closest(own))return;const k=near(...xy(e));if(k>=0)tap(k)})};
const nearest=(list,x,y,R=44)=>{let d=R,m=-9;list.forEach((p,k)=>{const s=p&&App.V.proj(...p);if(!s)return;const q=Math.hypot(s[0]-x,s[1]-y);if(q<d){d=q;m=k}});return m};
/* toward a value, one frame at a time */
const to=(A,k,v,s=.08)=>{A[k]=(A[k]===undefined?v:A[k])+(v-(A[k]===undefined?v:A[k]))*(MANUAL&&!window.__film?1:s);return A[k]};
/* a thousand grains, 50 in a row; the true ones light up */
const thousand=(cv,D,col,n=50)=>{const W=cv.clientWidth||600,g=W/n,H=g*Math.ceil(D.length/n);cv.style.height=H+'px';const c=cvs(cv,W,H),lots=D.filter(Boolean).length>D.length*.4;D.forEach((v,i)=>{const x=(i%n+.5)*g,y=(Math.floor(i/n)+.5)*g;if(v){const R=g*.95,q=c.createRadialGradient(x,y,0,x,y,R);q.addColorStop(0,col+(lots?'3a':'aa'));q.addColorStop(1,col+'00');c.globalAlpha=1;c.fillStyle=q;c.fillRect(x-R,y-R,2*R,2*R);dotg(c,x,y,g*.30,col,1)}else dotg(c,x,y,g*.20,'#8F86A8',.42)})};
/* a histogram out of grains: B holds a count for each column */
const grains=(cv,B,o)=>{const W=cv.clientWidth||1290,H=cv.clientHeight||300,c=cvs(cv,W,H),base=H-40,r=rng(8),n=B.length,cw=W/n,sum=B.reduce((a,b)=>a+b,0),mx=Math.max(...B);let per=Math.max(1,Math.floor(cw/9.2)),g=cw/per;while((mx/per)*g>base-24&&per<40){per++;g=cw/per}B.forEach((k,i)=>{for(let j=0;j<k;j++){const col=j%per,row=Math.floor(j/per),last=j>=k-per;dotg(c,i*cw+(col+.5)*g+(r()-.5)*.9,base-4-(row+.5)*g,Math.min(3.3,g*.40),last?o.top:o.col,.45+.45*r())}});lin(c,0,base,W,base,'rgba(245,239,230,.18)');B.forEach((k,i)=>{const t=o.lab(i);if(t!=='')txt(c,String(t),(i+.5)*cw,base+22,'rgba(245,239,230,.66)',i===0?'left':i===n-1?'right':'center')});if(o.mark){const x=(o.mark[0]+.5)*cw;lin(c,x,14,x,base,'rgba(255,154,74,.8)',[3,4]);txt(c,o.mark[1],x+9,24,'#FFB27A')}};
