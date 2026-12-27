/* Bottom line : follow one payment back. 1, 16, 256, 4,096, 65,536 trails, all alike. */
App.pages.bottom={hue:'#BFE9FF',hue2:'#EAF8FF',cap:330000,still:9,step:4,
 cam:Camera({yaw:.30,pitch:.13,d:1190,tx:-78,ty:0,tz:-60,fov:38}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.74+.5*sin(u_t*(.7+2.*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5); float a=u_t*.05;
  if(kind<2.5){ float on=u_a[id]; float a2=a*(1.+float(id)*.10); p.yz=vec2(p.y*cos(a2)-p.z*sin(a2),p.y*sin(a2)+p.z*cos(a2)); if(kind<.5){ float w=fract(u_t*.16); float s=gs(p.x-u_a[10],34.); c*=on*(.55+.6*tw)*(1.+1.9*s); size*=1.+.35*s; } else { float f=q.x; float pu=gs(p.x-u_a[10],26.); c*=on*(.42+2.2*pu); } }                 // the payments that could be it, and the trails
  else if(kind<3.5){ c*=.85+.3*sin(u_t*2.2); }
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.045+seed*31.),sin(u_t*.055+seed*17.))*12.; c*=.5+.7*tw; }
}`,
 build(G){const r=rng(16),GA=2.39996;this.an=new Float32Array(64);const X=[-250,-104,62,236,404],RR=[0,60,142,248,384],SZ=[13,5.6,3.6,2.3,1.5],K=[2.6,1.35,.80,.50,.50],C0=[1.55,1.70,1.80],C1=[.46,.70,1.25],C2=[.60,.42,1.20];
  const L=[[[X[0],0,0]]];G.pt(...L[0][0],[2.2,2.2,2.1],15,3,0,0);G.pt(...L[0][0],[.30,.42,.55],90,3,0,0);
  for(let s=1;s<=4;s++){const n=Math.pow(16,s),A=[];for(let i=0;i<n;i++){const q=Math.sqrt((i+.5)/n),a=i*GA,R=RR[s]*q,dome=(1-q*q)*(s*(s>3?30:20));A.push([X[s]+dome+(r()-.5)*(s>2?16:3),Math.cos(a)*R,Math.sin(a)*R])}L.push(A)}
  for(let s=1;s<=4;s++){const A=L[s],n=A.length,c=mix3(mix3(C0,C1,Math.min(1,s/3)),C2,s===4?.55:0);A.forEach((p,i)=>{const k=mul(mix3(c,C0,Math.pow(r(),6)),K[s]*(.55+.6*r()));G.pt(...p,k,SZ[s],0,r(),s)})}
  /* the trails between them */
  const trail=(a,b,n,c,k)=>{for(let j=0;j<n;j++){const f=(j+r())/n,g=f*f*(3-2*f);G.pt(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*g,a[2]+(b[2]-a[2])*g,mul(c,k),1.35,1,r(),0,f,0,0);const idx=G.n-1;G.K[idx*4+2]=trail.s}};
  trail.s=1;L[1].forEach(b=>trail(L[0][0],b,150,[.8,1.0,1.3],.62));trail.s=2;const near=(A,b,R)=>{let d=1e9,m=A[0];for(const a of A){const e=(a[1]/R[0]-b[1]/R[1])**2+(a[2]/R[0]-b[2]/R[1])**2;if(e<d){d=e;m=a}}return m};L[2].forEach(b=>trail(near(L[1],b,[RR[1],RR[2]]),b,64,[.6,.85,1.3],.36));trail.s=3;L[3].forEach((b,i)=>{if(i%2)return;trail(near(L[2],b,[RR[2],RR[3]]),b,18,[.5,.70,1.25],.24)});trail.s=4;for(let i=0;i<5200;i++){const b=L[4][r()*L[4].length|0];trail(near(L[3].filter((_,k)=>k%16===i%16),b,[RR[3],RR[4]]),b,10,[.52,.50,1.15],.18)}
  for(let i=0;i<4200;i++)G.pt((r()-.5)*2000,(r()-.5)*1100,(r()-.5)*1200,mul([.6,.75,1.1],.03+.07*r()),1.4+r()*3.4,4,r(),0);
  for(let i=0;i<4000;i++)G.pt((r()-.5)*4400,(r()-.5)*2600,-1700-r()*700,mul(mix3([1,.95,.9],[.75,.86,1.2],r()),.11+1.1*Math.pow(r(),10)),1.5+r()*2,4,r(),0)
 },
 state(t){const A=this.an,k=window.__film?.07:MANUAL?1:.05,s=this.step;A[1]=1;for(let i=2;i<=4;i++)A[i]+=((i<=s?1:0)-A[i])*k;const X=[-250,-104,62,236,404];const T=(t*.22)%1;A[10]=-260+T*(X[s]+130+260);const z={1:560,2:680,3:860,4:1190}[s],cx={1:-262,2:-214,3:-168,4:-78}[s];const v=this.cv=this.cv||{d:z,tx:cx};v.d+=(z-v.d)*k;v.tx+=(cx-v.tx)*k;return{a:A,exp:1.10,ap:3,focus:v.d,fog:[2600,5000],bloom:1.08,cam:Object.assign({},this.cam,{d:v.d,tx:v.tx,yaw:.30+Math.sin(t*.06)*.13,pitch:.13+Math.sin(t*.05)*.05}),glow:[[.42,.50,3,3,[.018,.030,.044]],[.80,.50,1.8,2,[.018,.018,.052]]],bg:[.0085,.0100,.0160]}}
};
App.pages.bottom.init=function(root){const A=this,st=()=>{$('#z-steps',root).innerHTML=[[0,'1'],[1,'16'],[2,'256'],[3,'4,096'],[4,'65,536']].map(s=>'<div class="'+(s[0]<=A.step?'on':'off')+'"><b>'+s[1]+'</b><span>'+(s[0]?s[0]+(s[0]>1?' steps':' step')+' back':'the payment')+'</span></div>').join('')};segs(root,'zs',v=>{A.step=+v;st()});st();$('#z-date',root).textContent=FACTS.fork.label.toLowerCase();
 const crowd=()=>{const W=1328,H=430,c=cvs($('#z-crowd',root),W,H),r=rng(16);for(let i=0;i<16;i++){const a=i/16*6.283,x=170+Math.cos(a)*92,y=205+Math.sin(a)*92;c.shadowColor='#BFE9FF';c.shadowBlur=18;dotg(c,x,y,8.5,'#EAF8FF',1);c.shadowBlur=0}txt(c,'16',170,214,'#F5EFE6','center','500 34px Geist');txt(c,'today',170,352,undefined,'center','500 14px "JetBrains Mono"');for(let i=0;i<15400;i++){const a=r()*6.283,q=Math.sqrt(r()),x=848+Math.cos(a)*q*462,y=205+Math.sin(a)*q*196;dotg(c,x,y,.8+r()*.9,r()<.05?'#EAF8FF':'#6FA8E8',.25+.7*r())}txt(c,'more than 150 million outputs',848,424,undefined,'center','500 14px "JetBrains Mono"')};document.fonts.ready.then(crowd);A.enter=()=>{A.cv=null;crowd()}};
