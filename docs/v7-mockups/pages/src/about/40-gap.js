/* 404 : one block of the chain is not there */
const GN=11,GX=i=>[-560+i*176-(i>5?-26:0),-118+i*31+Math.sin(i*1.7)*12,-760+i*128],GM=5;
App.pages.gap={hue:'#FF8A6B',hue2:'#FFE0D6',cap:240000,still:8,lx:.62,ly:.45,
 cam:Camera({yaw:-.20,pitch:.10,d:880,tx:176,ty:34,tz:-110,fov:41}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.34*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.)*u_mo; vec3 GP=vec3(u_a[0],u_a[1],u_a[2]);
  if(kind<2.5){ float id=aux; float a=.16*sin(u_t*.45+id*1.3), b=.10*sin(u_t*.38+id*2.1); vec3 C=q; vec3 v=p; v=vec3(v.x*cos(a)-v.z*sin(a),v.y,v.x*sin(a)+v.z*cos(a)); v=vec3(v.x,v.y*cos(b)-v.z*sin(b),v.y*sin(b)+v.z*cos(b)); p=C+v; p.y+=sin(u_t*.6+id*1.1)*5.; float pas=gs(fract(u_t*.075)*13.-1.-id,.8); float cut=step(4.5,id); c*=(kind<.5?.9:kind<1.5?.62+.45*tw:1.)*(.72+.28*tw)*(1.+1.7*pas*(1.-cut))*mix(1.,.62,cut); }                                                                   // the blocks, their edges and their grains
  else if(kind<3.5){ float id=aux; p.y+=sin(u_t*.6+id*1.1+.5)*5.; c*=.75+.25*tw; }                                                                                             // the links between them
  else if(kind<4.5){ float f=aux; float sd=sign(q.x); float sw=sin(u_t*1.15+sd*1.2)*.30*f; p.x+=sw*46.*q.y; p.y+=abs(sw)*6.*f; c*=.8+.3*tw; }                                    // the two loose ends, they swing
  else if(kind<5.5){ float run=step(.5,fract(q.x*15.-u_t*.35)); c*=(.18+.95*run)*(.75+.3*tw); p.y+=sin(u_t*.6+5.5)*5.; }                                                          // the outline of what is missing
  else if(kind<6.5){ float f=fract(u_t*(.5+.5*fract(seed*3.))+seed*11.); float b=step(.42,fract(floor(u_t*1.7+seed*2.)*.618+seed*.1)); p+=vec3(cos(seed*113.),sin(seed*71.)*.8+.35,sin(seed*37.))*f*(30.+44.*fract(seed*19.))+vec3(0.,-46.*f*f,0.); c*=(1.-f)*b*(1.1+.7*tw); }              // sparks where it broke
  else if(kind<7.5){ c*=.28+.5*tw; }
  else { c*=.5+.7*tw; }
  if(kind>6.5&&kind<7.5){ vec2 s=u_a[4]*vec2(1.)+vec2(0.); c*=1.; }
}`,
 build(G){const r=rng(404);this.an=new Float32Array(64);const S=50;
  const cube=(C,id,edge,face,grain,ng,gc)=>{const E=[];[-1,1].forEach(a=>[-1,1].forEach(b=>{E.push([a,b,0],[a,b,1],[a,b,2])}));for(let i=0;i<2300;i++){const e=E[i%12],u=r()*2-1,j=()=>(r()-.5)*1.7;const p=e[2]===0?[u,e[0],e[1]]:e[2]===1?[e[0],u,e[1]]:[e[0],e[1],u];G.pt(p[0]*S+j(),p[1]*S+j(),p[2]*S+j(),mul(edge,.44+.44*r()),1.55,0,r(),id,...C)}
   for(let i=0;i<1900;i++){const f=r()*6|0,u=r()*2-1,v=r()*2-1,s=f&1?1:-1;const p=f<2?[s,u,v]:f<4?[u,s,v]:[u,v,s];G.pt(p[0]*S,p[1]*S,p[2]*S,mul(face,.05+.09*r()),1.6,1,r(),id,...C)}
   for(let i=0;i<ng;i++){const g=3,lv=Math.floor(i/64),x=((i%8)-3.5)*10.6,z=((Math.floor(i/8)%8)-3.5)*10.6,y=-S+9+lv*10.6;for(let k=0;k<26;k++){const h=r()*2-1,a=r()*6.283,q=Math.sqrt(1-h*h);G.pt(x+Math.cos(a)*q*g,y+h*g,z+Math.sin(a)*q*g,mul(gc,.24+.42*r()),1.35,1,r(),id,...C)}}G.pt(0,0,0,mul(edge,.036),250,2,.5,id,...C)};
  const link=(A,B,id,n,vert0=0)=>{for(let k=0;k<n;k++){const f0=(k+.5)/n,c=[0,1,2].map(i=>A[i]+(B[i]-A[i])*f0),d=[0,1,2].map(i=>B[i]-A[i]),L=Math.hypot(...d),u=d.map(x=>x/L),w=(k+vert0)%2?[0,1,0]:[-u[2],0,u[0]],hl=L/n*.72,hw=7.6;for(let i=0;i<620;i++){const a=r()*6.283,b=r()*6.283,x=Math.cos(a)*hl,y=Math.sin(a)*hw,t=2.1;G.pt(c[0]+u[0]*x+w[0]*y+Math.cos(b)*t*w[0]+(r()-.5),c[1]+u[1]*x+w[1]*y+Math.sin(b)*t,c[2]+u[2]*x+w[2]*y+Math.cos(b)*t*w[2]+(r()-.5),mul([.74,.72,.72],.22+.42*Math.max(0,Math.sin(b))+.12*r()),1.4,3,r(),id)}}};
  const og=[1.45,.70,.26],ogf=[1.2,.52,.18],gr=[.52,.56,.66];
  for(let i=0;i<GN;i++){const C=GX(i);if(i===GM){this.C=C;continue}cube(C,i,i<GM?og:mix3(og,gr,.62),i<GM?ogf:gr,1,[118,64,150,92,176,0,132,80,160,104,60][i],i<GM?[1.7,1.05,.5]:[.72,.74,.84])}
  for(let i=0;i<GN-1;i++){if(i===GM-1||i===GM)continue;const A=GX(i),B=GX(i+1),d=[0,1,2].map(k=>B[k]-A[k]),L=Math.hypot(...d);link(A.map((x,k)=>x+d[k]/L*58),B.map((x,k)=>x-d[k]/L*58),i,4)}
  /* loose ends: three links that hang down on either side of the gap */
  const C=this.C;this.an[0]=C[0];this.an[1]=C[1];this.an[2]=C[2];for(const sd of [-1,1]){const N=GX(GM+sd),dx=C[0]-N[0],dy=C[1]-N[1],dz=C[2]-N[2],L=Math.hypot(dx,dy,dz),B=[N[0]+dx/L*56,N[1]+dy/L*56,N[2]+dz/L*56];for(let k=0;k<4;k++)for(let i=0;i<560;i++){const a=r()*6.283,b=r()*6.283,y=-8-k*17-Math.cos(a)*11.5,w=Math.sin(a)*6.6,t=2.1,hz=k%2;G.pt(B[0]+dx/L*(6+k*3)+(hz?0:w)+Math.cos(b)*t,B[1]+y+Math.sin(b)*t*.4,B[2]+dz/L*(6+k*3)+(hz?w:0)+Math.sin(b)*t,mul([.86,.74,.68],.24+.42*Math.max(0,Math.cos(b))+.12*r()),1.4,4,r(),(k+1)/4,sd,(k+1)/4,0)}for(let i=0;i<420;i++)G.pt(B[0]+dx/L*8,B[1]-4,B[2]+dz/L*8,[2.1,1.05,.45],1.9,6,r(),0)}
  {const E=[];[-1,1].forEach(a=>[-1,1].forEach(b=>{E.push([a,b,0],[a,b,1],[a,b,2])}));E.forEach((e,j)=>{for(let i=0;i<300;i++){const u=i/300*2-1,p=e[2]===0?[u,e[0],e[1]]:e[2]===1?[e[0],u,e[1]]:[e[0],e[1],u];G.pt(C[0]+p[0]*S,C[1]+p[1]*S,C[2]+p[2]*S,mul([1.5,.46,.34],.62),1.8,5,r(),0,i/300*.9+j*.21,0,0)}});for(let i=0;i<90;i++){const h=r()*2-1,a=r()*6.283,q=Math.sqrt(1-h*h),R=22+r()*50;G.pt(C[0]+Math.cos(a)*q*R,C[1]+h*R,C[2]+Math.sin(a)*q*R,[.42,.17,.13],1.3,7,r(),0)}G.pt(C[0],C[1],C[2],[.030,.0085,.0060],330,5,.5,0,.1,0,0)}
  for(let i=0;i<9500;i++)G.pt((r()-.5)*6200,(r()-.42)*3400,-2700-r()*700,mul(mix3([1,.92,.86],[.76,.86,1.2],r()),.10+1.2*Math.pow(r(),9)),2+r()*2.8,8,r(),0);
  for(let i=0;i<2600;i++)G.pt((r()-.5)*1900,(r()-.5)*900,(r()-.6)*1500,mul([.95,.62,.48],.05+.12*r()),1.4+r()*2,7,r(),0)
 },
 state(t){const A=this.an;return{a:A,exp:1.14,ap:3.2,focus:900,fog:[2100,4100],bloom:1.10,cam:Object.assign({},this.cam,{yaw:-.20+Math.sin(t*.08)*.10,pitch:.10+Math.sin(t*.06)*.03}),glow:[[.58,.46,1.7,1.9,[.056,.020,.014]],[.25,.30,1.6,2.4,[.034,.018,.010]]],bg:[.0100,.0086,.0110]}},
 pins:[{el:'#g-card',at:()=>{const C=App.pages.gap.C;return[C[0]+20,C[1]-52,C[2]+50]}}]
};
App.pages.gap.init=function(){};
