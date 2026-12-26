/* FCMP++ : sixteen lights over a sea of outputs, and the tree that stands on all of them. One dot of the sea is a thousand outputs. */
App.pages.fcmp={hue:'#B99BFF',hue2:'#DCCBFF',cap:330000,still:8,
 cam:Camera({yaw:.0,pitch:.135,d:1500,tx:60,ty:215,tz:-60,fov:34,ox:0,oy:0}),
 glsl:`
float wave(vec2 q){return sin(q.x*.0062+u_t*.35)*9.+sin(q.y*.0083-u_t*.28+q.x*.002)*7.+sin((q.x+q.y)*.0171+u_t*.6)*2.6;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float full=u_m.x, tw=.72+.5*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<.5){ p.y+=wave(p.xz); float r=length(p.xz-vec2(180.,-140.)); float ring=gs(r-u_n.x,95.)*full;           // the sea
    float sp=pow(fract(seed*91.7),14.); c*=(.30+.70*full)*(.55+.6*tw+4.6*sp*tw)+vec3(1.6,1.25,2.1)*ring*.55; size*=1.+sp*1.3; }
  else if(kind<1.5){ float f=aux, a=fract(u_t*.105+seed), pu=gs(f-a,.035)+.45*gs(f-a+.06,.06); c*=(.16+.84*full)*(.52+.35*f)+vec3(2.6,2.1,3.2)*pu*(.35+.65*full); } // the tree's branches, light climbs
  else if(kind<2.5){ float b=.5+.5*sin(u_t*1.4+seed*20.); c*=(.22+.78*full)*(.7+.5*b); }                              // its knots
  else if(kind<3.5){ vec3 d=p-q; float k=clamp(u_m.y*1.5-fract(seed*3.1)*.5,0.,1.); k=k*k*(3.-2.*k);                  // sixteen lights that fall into the sea
    vec3 land=vec3(p.x*3.1+(fract(seed*17.3)-.5)*900.+500.,0.,(fract(seed*37.7)-.5)*1500.-300.); land.y=wave(land.xz)+3.; 
    float br=1.+.13*sin(u_t*1.7+floor(aux)*.9); p=q+d*br; p=mix(p,land,k); p.y+=sin(k*3.1416)*110.*fract(seed*5.7);
    c=mix(c*(.75+.5*tw),vec3(.42,.30,.95)*.5,k); }
  else if(kind<4.5){ p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*26.; c*=tw; }         // dust
  else { float b=.8+.2*sin(u_t*2.1); c*=(.25+.75*full)*b+1.6*u_m.z; size*=1.+.3*u_m.z; }                              // the root
}`,
 build(G){const r=rng(7),nz=noise3(3),W=[.47,.31,1.0],L=[.80,.66,1.15],H=[1.15,.92,1.2];
  /* sea: 150,000 dots */
  const rd=(x,z,k,o)=>1-Math.abs(2*nz(x*k+o,o*1.7,z*k)-1),web=(x,z)=>{const wx=x+90*(nz(x*.004,2,z*.004)-.5),wz=z+90*(nz(x*.004,8,z*.004)-.5),a=rd(wx,wz,.0050,9),b=rd(wx,wz,.0125,3),c=rd(x,z,.029,6);return Math.pow(a,9)*.62+Math.pow(a,2.5)*Math.pow(b,8)*.75+b*Math.pow(c,9)*.20},WM=[1.5,.72,.62],BL=[.20,.22,1.0];
  let n=0;while(n<150000){const u=r(),z=660-Math.pow(u,1.5)*3500,sp=700+(660-z)*.92,x=(r()*2-1)*sp+60,v=web(x,z);if(r()>v*1.55+.055)continue;const s=r(),k=clamp(v*1.25);G.pt(x,(r()-.5)*(4+12*k),z,mul(s>.985?WM:mix3(mix3(BL,W,r()),s>.8?H:L,k*.8),.30+.34*k),1.0+r()*.8+k*.35,0,s);n++}
  /* the tree: 1, 6, 36, 216 and the leaves */
  const root=[180,560,-140],lv=[[root]];const ringPts=(k,R,y,j)=>Array.from({length:k},(_,i)=>{const a=i*2.39996+.4,q=R*Math.sqrt((i+.5)/k);return[180+Math.cos(a)*q*1.18+(r()-.5)*j,y+(r()-.5)*j*.4,-140+Math.sin(a)*q+(r()-.5)*j]});
  lv.push(ringPts(6,105,452,4),ringPts(36,300,322,8),ringPts(216,640,172,14),ringPts(2600,1180,0,22));
  const near=(p,A)=>{let b=0,m=1e9;for(let i=0;i<A.length;i++){const d=(A[i][0]-p[0])**2+(A[i][2]-p[2])**2;if(d<m){m=d;b=i}}return A[b]},cnt=[0,70,54,36,21],si=[0,2.5,1.8,1.35,1.1],br=[0,1.5,1.0,.78,.62];
  for(let l=1;l<5;l++)for(const c of lv[l]){const p=near(c,lv[l-1]),s=r(),m=[c[0]*.72+p[0]*.28,c[1]+(p[1]-c[1])*.72,c[2]*.72+p[2]*.28];
    strand(G,f=>{const u=1-f;return[c[0]*u*u+m[0]*2*u*f+p[0]*f*f,c[1]*u*u+m[1]*2*u*f+p[1]*f*f,c[2]*u*u+m[2]*2*u*f+p[2]*f*f]},cnt[l],f=>mul(mix3(W,H,.25+.6*(4-l+f)/4),br[l]),si[l],1,s,{line:l<4})}
  for(let l=1;l<4;l++)for(const c of lv[l]){const k=[0,420,120,30][l],R=[0,15,8,4.6][l],s=r();for(let i=0;i<k;i++){const a=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h);G.pt(c[0]+Math.cos(a)*q*R,c[1]+h*R*.7,c[2]+Math.sin(a)*q*R,mul(H,.5),1.2,2,s)}G.pt(...c,mul(H,[0,2.6,1.7,1][l]),[0,13,8,5][l],2,s)}
  for(let i=0;i<5200;i++){const a=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h),R=30*Math.pow(r(),.42);G.pt(root[0]+Math.cos(a)*q*R,root[1]+h*R,root[2]+Math.sin(a)*q*R,mul(H,.55),1.35,9,r())}G.pt(...root,[3,2.6,3.6],34,9,.5);
  for(let k=0;k<3;k++)for(let i=0;i<420;i++){const a=i/420*6.283,R=52+k*22;G.pt(root[0]+Math.cos(a)*R,root[1]+Math.sin(a*2+k)*4+(k-1)*3,root[2]+Math.sin(a)*R,mul(L,.42-.1*k),1.3,9,r())}
  /* the ring of sixteen, in front */
  const rc=[-128,196,560],RR=86;for(let i=0;i<16;i++){const a=i/16*6.283-1.571,cx=rc[0]+Math.cos(a)*RR,cy=rc[1]+Math.sin(a)*RR,cz=rc[2]+Math.cos(a)*18;
    for(let j=0;j<1500;j++){const v=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h),sp=j%3===0,R=sp?3+Math.pow(r(),.6)*14:2.4+Math.pow(r(),1.6)*8,qa=sp?Math.round(v/6.283*26)/26*6.283:v;G.pt(cx+Math.cos(qa)*q*R,cy+Math.sin(qa)*q*R,cz+h*R,mul([1.25,.66,.25],sp?.42*(1-(R-3)/18):.5),.85,3,r(),i+.5,cx,cy,cz)}
    G.pt(cx,cy,cz,[2.4,1.5,.8],9,3,r(),i+.5,cx,cy,cz)}
  for(let i=0;i<1500;i++){const a=i/1500*6.283;G.pt(rc[0]+Math.cos(a)*RR,rc[1]+Math.sin(a)*RR,rc[2]+Math.cos(a)*18,[.75,.34,.1],.8,3,r(),.5,rc[0]+Math.cos(a)*RR,rc[1]+Math.sin(a)*RR,rc[2]+Math.cos(a)*18)}
  for(let i=0;i<2600;i++)G.pt((r()*2-1)*1500,r()*820+20,r()*2300-1700,mul(L,.12+.3*Math.pow(r(),6)),1.1+r()*1.6,4,r());
 },
 mode:'loop',
 state(t){const k=this.mode==='today'?0:this.mode==='after'?1:null,u=(t%24)/24,full=k!==null?k:sm(.07,.24,u)-sm(.90,1,u),fall=k!==null?k:sm(.44,.68,u)-sm(.93,1,u),flash=gs1((u-.76)*24,.9);this.fall=fall;
  return{m:[full,fall,flash,0],n:[((t*150)%1900),0,0,0],exp:1.2,ap:9,focus:1180,fog:[1900,4300],bloom:1.05,cam:Object.assign({},this.cam,{yaw:Math.sin(t*.07)*.05,pitch:.135+Math.sin(t*.05)*.012}),
   glow:[[.60,.56,3.2,3.2,[.018,.012,.050]],[.60,.14,8,1,[.040,.026,.075]],[.22,.64,16,1,[.050,.022,.006]]],bg:[.0150,.0135,.0225]}},
 pins:[{el:'#f-ring',at:()=>[-128-86*.92,196-86*.38,560-16],show:t=>App.pages.fcmp.fall<.4},{el:'#f-root',at:()=>[212,566,-140]},{el:'#f-sea',at:()=>[560,6,250]}]
};
const gs1=(x,w)=>Math.exp(-Math.pow(x/w,2));
