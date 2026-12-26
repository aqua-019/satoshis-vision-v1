/* Seraphis : one planet of a design that broke up. Its plates drift off along two paths; one body forms FCMP++, the other Jamtis. */
const SC=[70,-6,0], SF=[492,196,-60], SJ=[-352,-214,120], SR=225;
App.pages.seraphis={hue:'#FF9A5A',hue2:'#FFD6B8',cap:330000,still:9,
 cam:Camera({yaw:0,pitch:.06,d:1500,tx:0,ty:0,tz:0,fov:34,ox:.0,oy:0}),
 glsl:`
const vec3 SC=vec3(${SC}.0),SF=vec3(${SF}.0),SJ=vec3(${SJ}.0);
mat3 ax(vec3 a,float g){a=normalize(a);float c=cos(g),s=sin(g),k=1.-c;return mat3(c+a.x*a.x*k,a.y*a.x*k+a.z*s,a.z*a.x*k-a.y*s,a.x*a.y*k-a.z*s,c+a.y*a.y*k,a.z*a.y*k+a.x*s,a.x*a.z*k+a.y*s,a.y*a.z*k-a.x*s,c+a.z*a.z*k);}
vec3 path(vec3 a,float side,float f){vec3 T=side>1.5?SJ:SF,m=side>1.5?vec3(-190.,-330.,260.):vec3(330.,330.,120.);return bez(a,m,T,f);}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.75+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; vec3 E=normalize(u_eye-p);
  if(kind<2.5){ vec3 d=p-q, n=normalize(q); float h=fract(seed*13.7);                                              // the plates of the planet
    if(kind<.5){ float ex=(.045+.11*h)*(1.+.35*sin(u_t*.23+seed*30.)); mat3 S=ax(vec3(.12,1.,.05),u_t*.035); d=ax(vec3(h-.5,fract(seed*3.3)-.5,fract(seed*5.1)-.5),(.10+.16*h)*sin(u_t*.11+seed*20.))*d; vec3 w=q*(1.+ex)+d; w=S*w; n=S*n; p=SC+w; }
    else { float f=fract(aux+u_t*.016), k=(1.-.72*f)*smoothstep(0.,.07,f)*(1.-smoothstep(.90,1.,f)); vec3 a=SC+q*1.10; d=ax(vec3(h-.5,fract(seed*3.3)-.5,fract(seed*5.1)-.5),f*7.+seed*6.)*d*k; p=path(a,kind,f)+d+vec3(h-.5,fract(seed*3.3)-.5,fract(seed*5.1)-.5)*90.*sin(f*3.14)*vec3(1.); n=normalize(d+E*.6);
      vec3 to=kind>1.5?vec3(.36,1.25,.70):vec3(.95,.70,1.55); float L=dot(c,vec3(.33)); c=mix(c,to*L*1.7,smoothstep(.12,.75,f)); c*=smoothstep(0.,.05,f)*(1.-smoothstep(.94,1.,f)); size*=mix(1.,.8,f); }
    float f=dot(n,normalize(u_eye-p)); float key=pow(max(0.,dot(n,normalize(vec3(-.55,.62,.55)))),1.3); c*=(.10+.95*smoothstep(-.15,.55,f))*(.42+1.25*key); }
  else if(kind<3.5){ vec3 n=normalize(q); mat3 S=ax(vec3(.12,1.,.05),u_t*.035); p=SC+S*p; float f=dot(S*n,normalize(u_eye-SC)); c*=(.18+.95*smoothstep(-.35,.7,f))*(.55+.75*tw)*(1.-aux)*(1.-aux); }   // light through the cracks
  else if(kind<4.5){ float R=length(p), b=.85+.15*sin(u_t*1.1+R*.05); p=SC+ax(vec3(0.,1.,.2),u_t*.12*(1.6-R/160.))*p; c*=b*tw; }                                     // the molten middle
  else if(kind<6.5){ float f=fract(aux+u_t*(.03+.03*fract(seed*9.1))); vec3 a=SC+normalize(q)*210.; vec3 o=vec3(fract(seed*17.3)-.5,fract(seed*37.7)-.5,fract(seed*71.1)-.5); p=path(a,kind-4.,f)+o*(26.+130.*sin(f*3.14159)*fract(seed*5.7)); vec3 to=kind>5.5?vec3(.30,1.2,.62):vec3(.85,.62,1.5); c=mix(vec3(1.4,.62,.22),to,smoothstep(.08,.6,f))*c.r*tw*sin(f*3.14159); }  // the streams
  else if(kind<8.5){ vec3 T=kind>7.5?SJ:SF, d=p-T; float s=kind>7.5?-1.:1.; if(aux<.5)d.xz=rot(u_t*.10*s)*d.xz; else {d.xy=rot(.42*s)*d.xy; d.yz=rot(u_t*.25*s*(aux-.5+.6))*d.yz;} p=T+d; vec3 n=normalize(d); float f=dot(n,normalize(u_eye-p)); c*=(.16+.9*smoothstep(-.4,.6,f))*(.7+.45*tw); }   // the two new bodies
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*22.; c*=tw; }
}`,
 build(G){const r=rng(21),nz=noise3(5),un=()=>{const a=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h);return[Math.cos(a)*q,h,Math.sin(a)*q]},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)};
  const N=96,seeds=[];for(let i=0;i<N;i++){const y=1-2*(i+.5)/N,w=Math.sqrt(1-y*y),a=i*2.399963;seeds.push(nm([Math.cos(a)*w+(r()-.5)*.24,y+(r()-.5)*.24,Math.sin(a)*w+(r()-.5)*.24]))}
  const dF=nm([.80,.55,.30]),dJ=nm([-.66,-.52,.55]),kind=seeds.map(s=>dot(s,dF)>.70?1:dot(s,dJ)>.74?2:0),sd=seeds.map(()=>r()),f0=seeds.map(()=>r());let nF=0,nJ=0;kind.forEach((k,i)=>{if(k===1)f0[i]=nF++;if(k===2)f0[i]=nJ++});kind.forEach((k,i)=>{if(k===1)f0[i]=(f0[i]+.3)/nF;if(k===2)f0[i]=(f0[i]+.55)/nJ});
  const two=v=>{let a=-2,b=-2,ia=0;for(let i=0;i<N;i++){const d=dot(v,seeds[i]);if(d>a){b=a;a=d;ia=i}else if(d>b)b=d}return[ia,Math.acos(clamp(b,-1,1))-Math.acos(clamp(a,-1,1))]};
  const ROCK=[.50,.37,.30],HOT=[1.7,.66,.20],WHT=[1.25,1.05,.88];
  for(let i=0;i<150000;i++){let v=un();const w=[v[0]+(nz(v[0]*5,v[1]*5,v[2]*5)-.5)*.10,v[1]+(nz(v[1]*5+9,v[2]*5,v[0]*5)-.5)*.10,v[2]+(nz(v[2]*5,v[0]*5+4,v[1]*5)-.5)*.10],[id,e]=two(nm(w));if(e<.030)continue;const s=seeds[id],h=nz(v[0]*3.2+2,v[1]*3.2,v[2]*3.2)*.6+nz(v[0]*9,v[1]*9+3,v[2]*9)*.4,thick=r()<.24?r()*30:0,R=SR+(h-.5)*24-thick,edge=Math.exp(-Math.pow((e-.03)/.024,2)),vein=Math.pow(1-Math.abs(2*nz(v[0]*6+8,v[1]*6,v[2]*6)-1),14);
    let c=mul(mix3(ROCK,WHT,Math.pow(h,3)*1.3),.40+.80*h);c=mix3(c,HOT,clamp(edge*(thick?.95:.55)+vein*.35));G.pt(v[0]*R,v[1]*R,v[2]*R,c,1.25+r()*.75,kind[id],sd[id],f0[id],s[0]*SR,s[1]*SR,s[2]*SR)}
  let m=0;while(m<5200){const v=un(),[id,e]=two(v);if(e>.034||(kind[id]&&r()<.5)){continue}m++;const s=r(),k=11,len=.35+.75*Math.pow(r(),2.2);for(let i=0;i<k;i++){const f=i/k,R=SR*(.70+len*f);G.pt(v[0]*R,v[1]*R,v[2]*R,mul(mix3([2.0,1.15,.50],[1.4,.36,.08],f),.24),1.25+f*.5,3,s,f,v[0],v[1],v[2])}}
  for(let i=0;i<15000;i++){const v=un(),R=150*Math.pow(r(),.45),h=nz(v[0]*4,v[1]*4,v[2]*4);G.pt(v[0]*R,v[1]*R,v[2]*R,mul([1.7,.66+.3*h,.20],.10+.24*h),1.5,4,r())}
  for(const [k,n,d] of [[5,11000,dF],[6,8000,dJ]])for(let i=0;i<n;i++){const v=un();const q=nm([d[0]+v[0]*.42,d[1]+v[1]*.42,d[2]+v[2]*.42]);G.pt(0,0,0,[.75,.75,.75],1.0+r()*1.2,k,r(),r(),...q)}
  /* FCMP++: a crown of branches inside a shell */
  const V=[.80,.62,1.5],VH=[1.25,1.0,1.6];for(let i=0;i<9000;i++){const v=un(),h=nz(v[0]*4+3,v[1]*4,v[2]*4),R=78+(h-.5)*8;G.pt(SF[0]+v[0]*R,SF[1]+v[1]*R,SF[2]+v[2]*R,mul(V,.12+.75*Math.pow(h,3)),1.2,7,r())}
  const tip=[SF[0],SF[1]+50,SF[2]];for(let i=0;i<46;i++){const a=i*2.4,q=62*Math.sqrt((i+.5)/46),e=[SF[0]+Math.cos(a)*q,SF[1]-34,SF[2]+Math.sin(a)*q];strand(G,f=>{const u=1-f;return[tip[0]*u*u+e[0]*2*u*f+e[0]*f*f,tip[1]*u*u+(tip[1]-6)*2*u*f+e[1]*f*f,tip[2]*u*u+e[2]*2*u*f+e[2]*f*f]},46,mul(VH,.55),1.1,7,r(),{});G.pt(...e,mul(VH,1.6),3.4,7,r())}G.pt(...tip,[2.6,2.1,3.2],15,7,.5);
  /* Jamtis: thirty rings, five by five */
  const JG=[.30,1.1,.60],JH=[.72,1.35,.95];for(let i=0;i<30;i++){const x=(i-14.5)*4.5+(Math.floor(i/5)-2.5)*3.2,R=Math.sqrt(Math.max(200,72*72-x*x*.86));for(let k=0;k<330;k++){const a=k/330*6.283,on=(Math.floor(a*3.5+i*1.7)%3)>0;G.pt(SJ[0]+x,SJ[1]+Math.sin(a)*R,SJ[2]+Math.cos(a)*R,mul(on?JH:JG,on?.62:.22),1.2,8,r(),.55+.9*((i*37%11)/11))}}
  for(let i=0;i<4200;i++){const v=un(),R=30*Math.pow(r(),.4);G.pt(SJ[0]+v[0]*R,SJ[1]+v[1]*R,SJ[2]+v[2]*R,mul(JH,.5),1.3,8,r())}
  for(let i=0;i<3400;i++)G.pt((r()*2-1)*1500,(r()*2-1)*760,r()*1900-1500,mul([1,.8,.66],.10+.42*Math.pow(r(),7)),1.1+r()*1.8,9,r());
 },
 state(t){return{exp:1.12,ap:9,focus:1290,fog:[2100,4200],bloom:1.0,cam:Object.assign({},this.cam,{yaw:Math.sin(t*.08)*.07,pitch:.06+Math.sin(t*.06)*.03}),
  glow:[[.545,.51,5,1,[.075,.026,.006]],[.815,.27,14,1,[.030,.020,.065]],[.255,.76,16,1,[.005,.036,.018]],[.6,.5,1.3,1,[.014,.006,.004]]],bg:[.0150,.0120,.0130]}},
 pins:[{el:'#s-f',at:()=>[SF[0]+66,SF[1]+40,SF[2]]},{el:'#s-j',at:()=>[SJ[0]-52,SJ[1]-44,SJ[2]]},{el:'#s-r',at:()=>[SC[0]+150,SC[1]-160,60]}]
};
