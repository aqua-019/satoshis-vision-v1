/* Peers : a harbour at night with nine lighthouses, one for each project the site stands beside */
const HB=[ // id, name, where: x, z, height, hue
 ['xmrhub','XMRHUB',-322,-232,156,'#FF9A4A'],['kycrip','kyc.rip',-168,-384,146,'#FF7A92'],['xmrclub','xmr.club',24,-470,150,'#C79BFF'],['superbrain','Superbrain',222,-470,158,'#4FDDF2'],['monerica','Monerica',410,-392,152,'#A3B5FF'],['gateway','Privacy Gateway',566,-250,160,'#B7EE5A'],['kathie','Kathie',408,104,140,'#7DEBDA'],['cake','Cake Wallet',214,214,146,'#5CC3F7'],['mac','Monero Arts Culture',-70,176,138,'#DCE4EE']];
const hexc=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,1.6));
App.pages.peers={hue:'#FFB070',hue2:'#FFE0C2',cap:330000,still:7,sel:-1,
 cam:Camera({yaw:.02,pitch:.235,d:1440,tx:30,ty:34,tz:-70,fov:34}),
 glsl:`
float sea(vec2 q){return sin(q.x*.021+u_t*.8)*3.2+sin(q.y*.034-u_t*.95+q.x*.008)*2.6+sin((q.x+q.y)*.061+u_t*1.5)*1.1;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5);
  if(kind<.5){ vec3 E=normalize(u_eye-p); float f=max(0.,dot(q,E)),d=max(0.,dot(q,normalize(vec3(-.6,.5,.6)))); float on=u_a[id]; c*=.10+.55*d+.35*f+.5*on; }                          // towers, rocks, houses
  else if(kind<1.5){ float on=u_a[id]; c*=(.75+.35*sin(u_t*2.+aux*1.7))*(1.+1.2*on); size*=1.+.5*on; }                                                                                   // lamps
  else if(kind<2.5){ float w=u_t*(.34+.05*mod(aux,3.))+aux*1.93, on=u_a[id]; vec3 L=q, d=p; float R=d.x, sp=d.z; vec3 dir=vec3(cos(w),0.,sin(w)), sd=vec3(-dir.z,0.,dir.x); if(d.y>.5&&d.y<1.5){dir=-dir;sd=-sd;} p=L+dir*R+sd*sp*(4.+R*.062)+vec3(0.,(fract(seed*51.)-.5)*(4.+R*.075)-R*.020,0.);
    vec3 E=normalize(u_eye-L); float face=pow(max(0.,dot(dir,normalize(vec3(E.x,0.,E.z)))),18.); float dust=.55+.6*pow(.5+.5*sin(p.x*.03+p.z*.023+u_t*.3+seed*3.),2.); c*=dust*exp(-R/300.)*(1.-abs(sp)*.6)*(.8+2.2*face)*(1.+1.3*on); }                    // their beams
  else if(kind<3.5){ float y=sea(p.xz); vec2 g=vec2(cos(p.x*.021+u_t*.8)*.067+cos((p.x+p.z)*.061+u_t*1.5)*.067,-sin(p.z*.034-u_t*.95+p.x*.008)*.0+cos(p.z*.034-u_t*.95+p.x*.008)*.088+cos((p.x+p.z)*.061+u_t*1.5)*.067); p.y+=y; vec3 n=normalize(vec3(-g.x,1.,-g.y)),E=normalize(u_eye-p); vec3 M=normalize(vec3(.02,.30,-1.)); float gl=pow(max(0.,dot(reflect(-M,n),E)),240.);
    c=c*(.40+.75*tw)+vec3(1.0,.92,.84)*gl*1.7; vec3 add=vec3(0.); for(int i=0;i<9;i++){ vec4 l=vec4(u_a[16+i*4],u_a[17+i*4],u_a[18+i*4],0.); vec2 to=l.xy-p.xz; vec2 v=normalize(u_eye.xz-l.xy), o=p.xz-l.xy; float al=dot(o,v), ac=abs(dot(o,vec2(-v.y,v.x))); float w=u_t*(.34+.05*mod(float(i),3.))+float(i)*1.93; vec2 dr=vec2(cos(w),sin(w)); float bm=max(gs(abs(dot(o,vec2(-dr.y,dr.x))),9.+abs(dot(o,dr))*.085),0.)*exp(-length(o)/260.);
      vec3 lc=vec3(floor(l.z/65536.),floor(mod(l.z,65536.)/256.),mod(l.z,256.))/200.; add+=lc*(step(0.,al)*gs(ac,7.+al*.05)*exp(-al/360.)*(.75+1.7*step(.55,fract(seed*13.7+y*.3)))+bm*.42+.65*exp(-length(o)/30.))*(1.+1.4*u_a[i]); } c+=add*(.55+1.5*fract(seed*7.9)); }   // the water, with every light on it
  else if(kind<4.5){ c*=.55+.55*tw; }                                                                                                                                                 // windows, stars
  else if(kind<5.5){ p.x+=mod(u_t*q.x+seed*2000.,2000.)-1000.; p.y+=sea(p.xz)*.8; c*=.9; }                                                                                               // boats
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*20.; c*=tw; }
}`,
 build(G){const r=rng(111),nz=noise3(7),A=this.an=new Float32Array(64),W=[.95,.90,.86],land=(x,z)=>{const a=Math.atan2(z+60,x-80),R=Math.hypot((x-80)/1.42,z+60);return R-(438+nz(a*2+5,1,2)*70)};
  HB.forEach((h,i)=>{const [,,x,z,H]=h,c=hexc(h[5]),L=[x,H-6,z];A[16+i*4]=x;A[17+i*4]=z;A[18+i*4]=Math.round(clamp(c[0])*200)*65536+Math.round(clamp(c[1])*200)*256+Math.round(clamp(c[2])*200);
   /* a rock, a tower with bands, a gallery, a lamp */
   for(let k=0;k<2300;k++){const a=r()*6.283,q=Math.sqrt(r()),R=(34+nz(Math.cos(a)*2+i,Math.sin(a)*2,3)*26)*q,y=(1-q*q)*13+nz(x+Math.cos(a)*R*.2,z+Math.sin(a)*R*.2,1)*9-3;G.pt(x+Math.cos(a)*R*1.25,y,z+Math.sin(a)*R,mul([.62,.52,.50],.26+.3*r()),1.35,0,r(),i,Math.cos(a)*.6,.7,Math.sin(a)*.6)}
   for(let k=0;k<3600;k++){const a=r()*6.283,t=r(),R=12.5-5.4*t,y=8+t*(H-34),b=Math.floor(t*5.2)%2;G.pt(x+Math.cos(a)*R,y,z+Math.sin(a)*R,mul(b?mix3(W,c,.8):W,b?.72:.62),1.25,0,r(),i,Math.cos(a),.05,Math.sin(a))}
   for(const [y,R] of [[H-25,12],[H-22,12.5],[H-14,12.5]])for(let k=0;k<150;k++){const a=k/150*6.283;G.pt(x+Math.cos(a)*R,y,z+Math.sin(a)*R,mul(W,.62),1.2,0,r(),i,Math.cos(a),.3,Math.sin(a))}
   for(let k=0;k<420;k++){const a=r()*6.283,t=r();G.pt(x+Math.cos(a)*7.4*(1-t),H+5+t*11,z+Math.sin(a)*7.4*(1-t),mul(c,.65),1.25,0,r(),i,Math.cos(a),.5,Math.sin(a))}
   for(let k=0;k<560;k++){const a=r()*6.283,h2=r()*2-1,q=Math.sqrt(1-h2*h2),R=5.6*Math.cbrt(r());G.pt(L[0]+Math.cos(a)*q*R,L[1]+h2*R*1.2,L[2]+Math.sin(a)*q*R,mul(c,.62),1.5,1,r(),i)}G.pt(...L,mul(c,3.2),17,1,r(),i);
   for(let k=0;k<7200;k++){const g=(r()+r()+r())/1.5-1;G.pt(6+Math.pow(r(),.8)*800,k%2,g,mul(c,.50),1.5+r()*1.3,2,r(),i,...L)}});
  /* the shore and the town */
  for(let i=0;i<34000;i++){const a=-3.45+r()*3.8,R0=438+nz(a*2+5,1,2)*70,R=R0+Math.pow(r(),1.4)*560,x=80+Math.cos(a)*R*1.42,z=-60+Math.sin(a)*R;const h=Math.min(1,(R-R0)/120),y=h*(26+nz(x*.006,z*.006,4)*92);G.pt(x,y,z,mul(mix3([.58,.44,.40],[.34,.38,.50],nz(x*.004,z*.004,6)),.13+.24*r()),1.25,0,r(),62,0,.9,.3)}
  for(let k=0;k<190;k++){const a=-3.1+r()*3.25,R0=438+nz(a*2+5,1,2)*70,R=R0+18+Math.pow(r(),1.8)*250,x=80+Math.cos(a)*R*1.42,z=-60+Math.sin(a)*R,h=Math.min(1,(R-R0)/120)*(26+nz(x*.006,z*.006,4)*92),w=12+r()*16,d=12+r()*12,t=11+r()*18;for(let i=0;i<54;i++){const f=r()*3|0,u=r()-.5,v=r();G.pt(x+(f===2?(r()<.5?-.5:.5)*w:u*w),h+(f===0?t+ (.5-Math.abs(u))*9:v*t),z+(f===2?u*d:f===1?d/2:(r()-.5)*d),mul([.62,.52,.50],.20),1.2,0,r(),62,f===2?-.8:0,f===0?.8:.1,f===1?1:.2)}for(let i=0;i<3+r()*3;i++){const s=r()<.22?[.55,1.1,1.5]:[1.9,1.15,.48];for(let j=0;j<5;j++)G.pt(x+(r()-.5)*w*.7,h+3+r()*(t-5),z+d/2+1,mul(s,.75),1.8,4,r())}}
  /* the sea */
  for(let i=0;i<128000;i++){const z=720-Math.pow(r(),1.0)*1600,x=(r()*2-1)*(760+(720-z)*.42)+40;if(land(x,z)>6&&z<240)continue;G.pt(x,0,z,mul(mix3([.14,.27,.50],[.36,.34,.56],r()),.22),1.12,3,r())}
  /* a pier, boats, the moon, stars */
  for(let i=0;i<3200;i++){const t=r(),x=-560+t*210,z=60+t*96;G.pt(x+(r()-.5)*16,7+(r()<.12?-6*r():0),z+(r()-.5)*16,mul([.8,.6,.48],.34),1.3,0,r(),62,0,1,.2)}
  for(let b=0;b<5;b++){const s=r(),z=[-250,-120,30,260,390][b],v=[9,-6,7,-10,6][b],x0=b*180-360;for(let i=0;i<420;i++){const t=r()*2-1,y=r()*7;G.pt(x0*0+70+t*20*(1-.25*y/7*Math.abs(t)),y,z+(r()-.5)*9*(1-t*t),mul([.95,.80,.70],.42),1.25,5,s,62,v,0,0)}for(let i=0;i<150;i++)G.pt(70+(r()-.5)*1.2,7+r()*30,z,mul([.95,.80,.70],.45),1.2,5,s,62,v,0,0);G.pt(70,38,z,[2.2,1.5,.8],5.5,5,s,62,v,0,0);G.pt(70+17,8,z,[.6,1.8,.9],4,5,s,62,v,0,0)}
  const MN=[90,476,-1700];for(let i=0;i<4200;i++){const a=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h),v=[Math.cos(a)*q,h,Math.sin(a)*q];if(v[2]<-.1)continue;const cr=nz(v[0]*3+4,v[1]*3,v[2]*3);G.pt(MN[0]+v[0]*62,MN[1]+v[1]*62,MN[2]+v[2]*62,mul([1.15,1.08,1.0],(.16+.8*Math.max(0,v[0]*.55+v[1]*.3+v[2]*.6))*(.35+.9*cr)),1.8,4,r())}
  for(let i=0;i<3600;i++){const x=(r()*2-1)*2600,y=130+Math.pow(r(),.8)*1500;G.pt(x,y,-1900-r()*500,mul(mix3([1,.92,.84],[.75,.88,1.2],r()),.16+1.3*Math.pow(r(),9)),1.8+r()*2.2,4,r())}
 },
 state(t){const A=this.an;for(let i=0;i<9;i++)A[i]+=((i===this.sel?1:0)-A[i])*(window.__film?.12:MANUAL?1:.09);
  return{a:A,exp:1.34,ap:6,focus:1430,fog:[3600,6200],bloom:1.0,cam:Object.assign({},this.cam,{yaw:.02+Math.sin(t*.06)*.07,pitch:.235+Math.sin(t*.05)*.015}),
   glow:[[.53,.115,14,1,[.060,.055,.052]],[.55,.36,2.2,2.6,[.026,.018,.030]],[.5,.95,2,2,[.006,.010,.018]]],bg:[.0140,.0140,.0215]}},
 tick(){follow(this.tags||(this.tags=HB.map((h,i)=>[$('#h-'+h[0]),[h[2],h[4]+22,h[3]],0,0])))}
};
