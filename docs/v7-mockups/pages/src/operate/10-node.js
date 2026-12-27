/* Node : the chain as one thread, wound into a tower. One dot is a hundred blocks, one floor is a year. */
const TIP=3836430, YR=[[2014,0],[2015,372378],[2016,892863],[2017,1213861],[2018,1477202],[2019,1738924],[2020,2001314],[2021,2264583],[2022,2527314],[2023,2789762],[2024,3051991],[2025,3315379],[2026,3577872]];
const FULL=311.4, PRUNED=95, ND=Math.floor(TIP/100), PT=209, SP=3.62, TR=PT*SP/6.2832, TX=196, TZ=0, GAP=8.5;
const yearOf=h=>{let k=0;for(let i=0;i<YR.length;i++)if(h>=YR[i][1])k=i;return k};
const tY=i=>i/PT*SP+yearOf(i*100)*GAP+14, TOPY=tY(ND-1);
App.pages.node={hue:'#FF8C3B',hue2:'#FFD9B8',cap:330000,still:9,mode:'full',
 cam:Camera({yaw:0,pitch:.05,d:1500,tx:0,ty:372,tz:0,fov:34}),
 glsl:`
const vec3 T=vec3(${TX}.0,0.,${TZ}.0); const float TOP=${TOPY.toFixed(1)};
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.35*sin(u_t*(.5+1.4*fract(seed*7.3))+seed*60.)*u_mo, prune=u_m.y, fill=u_m.x;
  if(kind<.5){ vec3 d=p-T; float y=d.y; d.xz=rot(u_t*.045)*d.xz; p=T+d; vec3 n=normalize(vec3(d.x,0.,d.z)); float f=dot(n,normalize(u_eye-p)); // the thread
    float on=step(aux,fill), edge=gs(aux-fill,.004)*step(fill,.9995), wave=gs(y-(TOP-fract(u_t/6.)*(TOP+90.)),13.);
    float keep=max(q.x,step(1.-.0014,aux)); c*=(.13+.95*smoothstep(-.25,.75,f))*(.45+.85*pow(max(0.,dot(n,normalize(vec3(-.62,.15,.65)))),1.4)+.18); c*=mix(1.,mix(.17,1.35,keep),prune)*mix(.05,1.,on); size*=mix(1.,mix(.78,1.08,keep),prune);
    c+=vec3(1.5,1.05,.7)*wave*.55*on*smoothstep(-.1,.6,f)+vec3(2.2,1.3,.6)*edge; }
  else if(kind<1.5){ vec3 d=p-T; d.xz=rot(u_t*.045)*d.xz; p=T+d; float f=dot(normalize(vec3(d.x,.001,d.z)),normalize(u_eye-p)); c*=(.2+.9*smoothstep(-.3,.6,f))*step(aux,fill+.02); }      // the floors
  else if(kind<2.5){ float f=fract(aux+u_t/6.), k=smoothstep(0.,.08,f)*(1.-smoothstep(.97,1.,f)); vec3 d=p; d.xz=rot(u_t*.7+aux*6.)*d.xz; d.xy=rot(.4)*d.xy; vec3 e=T+vec3(0.,TOP+10.,0.); vec3 m=mix(q,e,.55)+vec3(0.,240.,60.); p=bez(q,m,e,f)+d*mix(1.25,.55,f)*k; c*=k*1.2; }   // blocks on their way in
  else if(kind<3.5){ c*=.75+.35*tw; }                                                                                                       // the other nodes
  else if(kind<4.5){ float a=fract(u_t*.16+seed); c*=.20+2.6*gs(aux-a,.045); }                                                              // what they tell each other
  else if(kind<5.5){ float r=length(p.xz-T.xz); float w=gs(r-fract(u_t/6.)*900.,46.); c*=.5+.5*tw; c+=vec3(1.4,.62,.22)*w*.12*exp(-r/480.); }     // the ground
  else if(kind<6.5){ float f=fract(seed+u_t*.09); p.y=TOP+20.+f*300.; c*=(1.-f)*(1.-f)*tw*step(.999,fill); }                                  // light over the top
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*18.; c*=tw; }
}`,
 build(G){const r=rng(61),nz=noise3(2),A=[[1.20,.42,.14],[1.55,.62,.20],[1.7,.92,.44],[1.45,1.25,1.02]];
  const col=k=>{const f=k/12*3,i=Math.min(2,Math.floor(f));return mix3(A[i],A[i+1],f-i)};
  const spot=i=>{const a=i/PT*6.2832,y=tY(i);return[TX+Math.cos(a)*TR,y,TZ+Math.sin(a)*TR]};
  for(let i=0;i<ND;i++){const p=spot(i),k=yearOf(i*100),stripe=Math.floor(i*100/4096)%8===3?1:0;G.pt(p[0],p[1],p[2],mul(col(k),.52+.5*Math.pow(nz(i*.013,k,3),1.5)),2.35,0,r(),i/ND,stripe,k,0);
   if(i%2===0){const a=r()*6.283,q=TR*(.55+.4*r());G.pt(TX+Math.cos(a)*q,p[1]+(r()-.5)*4,TZ+Math.sin(a)*q,mul(col(k),.10),1.5,0,r(),i/ND,0,k,0)}
   if(i<6400){G.pt(p[0],-p[1]*.62-3,p[2],mul(col(k),.17*(1-i/6400)),2.6,1,r(),0)}}
  YR.forEach((y,k)=>{const yy=tY(Math.max(0,Math.ceil(y[1]/100)))-GAP*.55;for(const [R,w] of [[TR+3,.55],[TR+9,.28]])for(let i=0;i<620;i++){const a=i/620*6.283;G.pt(TX+Math.cos(a)*R,yy,TZ+Math.sin(a)*R,mul(col(k),w),1.15,1,r(),y[1]/TIP)}});
  /* a base that holds it */
  for(const [R,y,w] of [[150,6,.7],[168,2,.5],[196,0,.35],[240,-1,.22]])for(let i=0;i<R*7;i++){const a=i/(R*7)*6.283;G.pt(TX+Math.cos(a)*R,y,TZ+Math.sin(a)*R,mul(A[1],w),1.25,1,r(),0)}
  /* cubes from the network */
  const cube=(S,n,f)=>{for(let i=0;i<n;i++){const ax=r()*3|0,p=[0,0,0];for(let j=0;j<3;j++)p[j]=j===ax?(r()*2-1)*S:(r()<.5?-S:S);f(p,1)}for(let i=0;i<n*.7;i++){const ax=r()*3|0,p=[(r()*2-1)*S,(r()*2-1)*S,(r()*2-1)*S];p[ax]=r()<.5?-S:S;f(p,0)}};
  /* the other nodes, small on the horizon */
  const N=[];for(let k=0;k<58;k++){const z=-420-Math.pow(r(),.8)*2300,x=(r()*2-1)*(900-z*.55)+60;const sxx=x*1500/(1500-z);if(sxx>TX-190&&sxx<TX+235)continue;N.push([x,z,.13+.10*r()])}
  N.forEach(([x,z,s],k)=>{const pr=r()<.45,n=1500;for(let i=0;i<n;i++){const u=i/n,a=u*n/38*6.283,y=u*TOPY*s*1.35,yk=Math.floor(u*13);G.pt(x+Math.cos(a)*TR*s,y,z+Math.sin(a)*TR*s,mul(col(yk),pr&&(Math.floor(i/9)%8)?.16:.62),1.5,3,r())}for(let i=0;i<120;i++){const a=r()*6.283,R=TR*s*(1.3+2.6*r());G.pt(x+Math.cos(a)*R,0,z+Math.sin(a)*R,mul(A[1],.16),1.3,3,r())}});
  const top=n=>[n[0],TOPY*n[2]*1.35,n[1]];for(let k=0;k<44;k++){const a=N[r()*N.length|0];let b=null,m=1e9;for(const o of N){if(o===a)continue;const d=Math.hypot(o[0]-a[0],o[1]-a[1])*(0.6+r());if(d<m){m=d;b=o}}const p=top(a),q=top(b),h=60+m*.16,s=r();strand(G,f=>{const u=1-f;return[p[0]*u+q[0]*f,p[1]*u+q[1]*f+h*4*u*f,p[2]*u+q[2]*f]},70,mul([.75,.95,1.2],.42),1.15,4,s)}
  for(let k=0;k<9;k++){const a=N[(k*7)%N.length],p=top(a),q=[TX,TOPY+8,TZ],s=r();strand(G,f=>{const u=1-f;return[p[0]*u+q[0]*f,p[1]*u+q[1]*f+260*4*u*f*.5,p[2]*u+q[2]*f]},150,mul([1.3,.8,.5],.34),1.15,4,s)}
  for(let k=0;k<4;k++){const a=N[(k*5+2)%N.length],o=top(a);cube(11,360,(p,e)=>G.pt(...p,mul([1.6,.92,.48],e?.95:.2),e?1.35:1.15,2,r(),k/4,...o))}
  /* the ground, and light over the top */
  for(let i=0;i<46000;i++){const z=620-Math.pow(r(),1.25)*3300,sp=820+(620-z)*.75,x=(r()*2-1)*sp+60,l=Math.exp(-Math.hypot(x-TX,z)/300);G.pt(x,(nz(x*.006,z*.006,1)-.5)*16-2,z,mul(mix3([.70,.44,.32],[.62,.62,.72],nz(x*.002,z*.002,5)),.05+.14*r()+.26*l),1.2,5,r())}
  for(let i=0;i<2600;i++){const a=r()*6.283,R=TR*Math.sqrt(r());G.pt(TX+Math.cos(a)*R,0,TZ+Math.sin(a)*R,mul([1.6,1.05,.66],.20),1.5,6,r())}
  for(let i=0;i<3000;i++)G.pt((r()*2-1)*1900,60+r()*1100,-300-r()*2300,mul([1,.92,.88],.10+.42*Math.pow(r(),7)),1.1+r()*1.7,7,r());
 },
 state(t){const m=this.mode,sy=m==='sync'?clamp(((t-(this.t1||0))%13)/10.5):1;this.fill=sy;return{m:[sy,this.pk=(this.pk||0)+((m==='pruned'?1:0)-(this.pk||0))*(window.__film?.09:MANUAL?1:.06),0,0],n:[0,0,0,0],exp:1.14,ap:7,focus:1390,fog:[2600,4700],bloom:.95,cam:Object.assign({},this.cam,{yaw:Math.sin(t*.07)*.07,pitch:.05+Math.sin(t*.05)*.018}),
  glow:[[.625,.55,3.4,.75,[.060,.024,.007]],[.625,.93,10,3,[.05,.02,.006]],[.62,.12,12,1,[.030,.018,.010]]],bg:[.0150,.0130,.0140]}},
 tick(t){const L=this.tags||(this.tags=YR.map((y,k)=>[$('#n-y'+k),()=>{const V=App.V;const a=tY(Math.floor(((k<12?YR[k+1][1]:TIP)+y[1])/200));return[TX+TR+18,a,TZ]}]));follow(L);const e=$('#n-sync');if(this.mode==='sync'){const h=Math.floor(this.fill*TIP);e.textContent=nf(h)+' of '+nf(TIP)+' blocks, '+YR[yearOf(h)][0]}else e.textContent='One dot is 100 blocks, one floor is a year'},
 pins:[{el:'#n-top',at:()=>[TX,TOPY+10,TZ]},{el:'#n-net',at:()=>[-420,70,-760]}]
};
