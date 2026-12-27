/* Jamtis : the 30 characters people compare, as thirty rings of a lock. The other 217 run past behind them and drive the rings. */
const B58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz', JX=i=>(i-14.5)*41+(Math.floor(i/5)-2.5)*30, JR=118, JN=22;
App.pages.jamtis={hue:'#7CF0B4',hue2:'#C9FFE2',cap:260000,still:3,
 cam:Camera({yaw:-.36,pitch:.17,d:1500,tx:0,ty:0,tz:0,fov:32,ox:.085,oy:.045}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.8+.35*sin(u_t*(.7+1.6*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<1.5){ int i=int(aux+.5); float a=u_a[i]; vec3 n=normalize(vec3(0.,p.y,p.z)+1e-4); p.yz=rot(a)*p.yz; n.yz=rot(a)*n.yz; float gx=p.x-q.x;     // rings that turn
    vec3 e=normalize(u_eye-p); float f=dot(n,e), front=smoothstep(.02,.55,f), hit=smoothstep(.972,.996,n.z);
    if(kind<.5){ c*=(.03+.26*front+3.1*hit*u_n.x)*mix(tw,1.,hit); size*=1.+.30*hit; }                      // letters
    else { float rim=pow(1.-abs(f),3.), L=pow(max(0.,dot(n,normalize(vec3(-.1,.92,.38)))),5.); if(aux!=aux)c=vec3(0.); c*=.05+.34*front+1.0*rim+(p.x==p.x?1.5:0.)*L; } }                            // edges and bodies
  else if(kind<2.5){ float w=q.x, x=mod(p.x+u_t*q.y+w*.5,w)-w*.5; p.x=x; p.y+=sin(x*.0021+q.z+u_t*.2)*46.; p.z+=cos(x*.0026+q.z)*70.; float ed=1.-smoothstep(w*.36,w*.5,abs(x)); float hot=gs(aux-u_m.x,.5)*u_m.y; c=c*(.55+.6*tw)*ed+vec3(3.2,1.2,.25)*hot*ed; size*=1.+hot*1.4; }   // the other 217
  else if(kind<3.5){ float f=aux,a=fract(u_t*.22+seed),pu=gs(f-a,.05); c*=.20+3.4*pu+1.4*u_m.y; }  // threads that drive the rings
  else if(kind<4.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*24.; c*=tw; }
  else c*=.85+.15*sin(u_t*1.3+seed*9.);
}`,
 text:'',
 build(G){const r=rng(11),M=[.30,1.0,.62],T=[.62,1.25,.92],D=[.10,.42,.30];
  this.addr='xmr1m';this.L=[];for(let i=5;i<247;i++)this.addr+=B58[r()*58|0];
  for(let i=0;i<30;i++){const x0=JX(i),fix=i<5,part=i<5?0:i<27?1:2,col=[[1.55,1.30,.98],[.34,1.12,.68],[.62,.86,1.3]][part];
    for(let k=0;k<JN;k++){const ch=k===0?this.addr[i]:B58[r()*58|0];(this.L[i]=this.L[i]||[])[k]=ch;const a0=-k/JN*6.283,S=33;for(const [gx,gy,al] of glyph(ch,26)){for(let d=0;d<2;d++){const y=gy*S+(r()-.5)*.6,z=JR+(d?-1.6:0);const a=a0+y/JR,cs=Math.cos(a),sn=Math.sin(a);G.pt(x0+gx*S*1.02,z*sn,z*cs,mul(col,al*(d?.35:.9)),1.12,0,r(),i,x0)}}}
    for(const s of [-1,1])for(let k=0;k<260;k++){const a=k/260*6.283;G.pt(x0+s*18.2,Math.sin(a)*JR*1.015,Math.cos(a)*JR*1.015,mul(col,.34),.95,1,r(),i,x0)}
    for(let k=0;k<1500;k++){const a=r()*6.283,f=r()*2-1;G.pt(x0+f*17.6,Math.sin(a)*JR*.985,Math.cos(a)*JR*.985,mul(col,.10+.16*Math.pow(r(),3)),1.35,1,r(),i,x0)}
    for(let k=0;k<JN;k++)for(const s of [-1,1])for(let j=0;j<5;j++){const a=(k+.5)/JN*6.283;G.pt(x0+s*(18.2-j*1.1),Math.sin(a)*JR*1.02,Math.cos(a)*JR*1.02,mul(col,.5),.9,1,r(),i,x0)}
  }
  /* the frame: rails, end caps, the reading window */
  const L=JX(0)-46,R=JX(29)+46;for(const a of [.62,-.38,2.2,-2.0,3.1])for(let i=0;i<900;i++){const f=i/900;G.pt(L+(R-L)*f,Math.sin(a)*JR*1.17,Math.cos(a)*JR*1.17,mul(M,.30),1,9,r())}
  for(const x of [L,R])for(let k=0;k<7;k++){const q=JR*(1.17-k*.15);for(let i=0;i<460;i++){const a=i/460*6.283;G.pt(x+(x<0?-1:1)*(k*5),Math.sin(a)*q,Math.cos(a)*q,mul(M,.42-.03*k),1.05,9,r())}}
  for(let i=0;i<5200;i++){const s=r()<.5?-1:1,a=r()*6.283,q=JR*1.12*Math.sqrt(r()),x=(s<0?L:R)+s*(6+22*(1-q/JR));G.pt(x,Math.sin(a)*q,Math.cos(a)*q,mul(D,.5+r()*.6),1.1,9,r())}
  for(const y of [-23,23])for(let i=0;i<1500;i++){const f=i/1100;G.pt(L+(R-L)*f,y,JR*1.075,mul(T,.62),1.05,9,r())}
  /* the other 217 characters, in three rows behind */
  let k=30;for(let row=0;row<3;row++){const n=row<2?72:73,w=n*62;for(let j=0;j<n;j++,k++){const x=(j-n/2)*62,g=glyph(this.addr[k],20);for(const [gx,gy,al] of g)G.pt(x+gx*56,190+row*118+gy*56,-330-row*150,mul(M,al*(.62-.13*row)),1.6,2,r(),k,w,-(26+row*11),row*2.1)}}
  /* threads */
  for(let i=5;i<27;i++)for(let j=0;j<3;j++){const x0=JX(i)+(r()-.5)*20,a=[(r()-.5)*2300,190+118*j,-330-150*j],b=[x0,JR*1.3+r()*40,-90],s=r();strand(G,f=>{const u=1-f;return[a[0]*u*u+x0*1.2*2*u*f+x0*f*f,a[1]*u*u+(a[1]*.9+60)*2*u*f+JR*1.02*f*f,a[2]*u*u-210*2*u*f+0*f*f]},120,mul(M,.55),1.0,3,s)}
  for(let i=0;i<2600;i++)G.pt((r()*2-1)*1500,(r()*2-1)*620+60,r()*1700-1100,mul(M,.10+.35*Math.pow(r(),5)),1.1+r()*1.9,4,r());
  /* a floor that catches the light */
  for(let i=0;i<30000;i++){const x=(r()*2-1)*1500,z=r()*1500-900,d=Math.max(0,1-Math.hypot(x/1050,(z-20)/420));G.pt(x,-250+Math.sin(x*.01+z*.013)*3,z,mul(mix3(D,M,d),.07+.55*d*d*r()),1.15,9,r())}
  this.rot=new Float32Array(64);
 },
 off:0,P:6.4,
 at(t){const P=this.P,q=t+this.off,n=Math.floor(q/P);return{n,u:q-n*P}},
 steps(i,n){let s=0;for(let q=0;q<=n;q++){const x=Math.sin(i*127.1+q*311.7)*43758.5;s+=2+Math.floor((x-Math.floor(x))*13)}return s},
 letter(i,n){return this.L[i][(JN-this.steps(i,n)%JN)%JN]},
 hot(n){if(this.pick&&this.pick[n])return this.pick[n];const x=Math.sin(7*127.1+n*311.7)*43758.5;return 30+Math.floor((x-Math.floor(x))*217)},
 turn(k){const t=App.t||0,{n,u}=this.at(t);if(k!==undefined)(this.pick=this.pick||{})[n+1]=k;this.off+=this.P-u},
 state(t){App.t=t;const {n,u}=this.at(t),step=6.2832/JN,a=this.rot;
  for(let i=0;i<30;i++){if(i<5||i>=27){a[i]=0;continue}const A=n>0?this.steps(i,n-1):0,B=this.steps(i,n),e=ease(clamp((u-.55-i*.028)/1.55));a[i]=(A+(B-A)*e)*step}
  const hot=this.hot(n);
  return{a,m:[hot,sm(0,.25,u)-sm(2.6,3.6,u),0,0],n:[1-.45*(sm(.4,.7,u)-sm(1.9,2.4,u)),0,0,0],exp:1.05,ap:13,focus:1390,fog:[2300,4600],bloom:.95,cam:Object.assign({},this.cam,{yaw:-.36+Math.sin(t*.09)*.06,pitch:.17+Math.sin(t*.07)*.02}),
   glow:[[.56,.60,5,3.2,[.006,.040,.024]],[.60,.86,5,4,[.004,.022,.014]],[.62,.25,3,2,[.006,.020,.022]]],bg:[.0145,.0175,.0180]}},
 tick(t){const {n,u}=this.at(t),C=this.cells;if(!C)return;if(this._n!==n){this._n=n;const h=this.hot(n),c=C[h];C.forEach(e=>e.classList.remove('hot'));if(c){const x=Math.sin(n*91.7+h)*43758.5;c.textContent=B58[Math.floor((x-Math.floor(x))*58)];c.classList.add('hot')}}
  for(let i=5;i<27;i++){const e=clamp((u-.55-i*.028)/1.55),run=e>0&&e<1;C[i].textContent=run?B58[Math.floor((t*23+i*7.3)%58)]:this.letter(i,e>=1?n:Math.max(0,n-1));C[i].classList.toggle('run',run)}
  this.big.forEach((e,i)=>{e.textContent=C[i].textContent;e.className=C[i].className})},
 pins:[{el:'#j-head',at:()=>[JX(2),-34,JR*1.06]},{el:'#j-check',at:()=>[JX(15),-30,JR*1.06]},{el:'#j-first',at:()=>[JX(28),-30,JR*1.06]},{el:'#j-rest',at:()=>[560,305,-480]}]
};
