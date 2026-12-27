/* Journey : a path at night with ten standing stones. You carry the lantern, and each stone lights up as you reach it. */
const JZ=i=>-i*470-330, PX=z=>Math.sin(z*.0027+.6)*150+Math.sin(z*.0061)*52, JN=noise3(77), JH=(x,z)=>{const d=Math.abs(x-PX(z)),w=sm(34,420,d);return JN(x*.0032+9,z*.0032,2)*150*w+JN(x*.012,z*.012,5)*26*w-34*(1-w)+Math.max(0,d-420)*.16};
App.pages.journey={hue:'#FFC98A',hue2:'#FFE9CE',cap:420000,still:7,
 cam:Camera({yaw:0,pitch:.13,d:430,tx:0,ty:40,tz:0,fov:44}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.6+1.7*fract(seed*7.3))+seed*60.)*u_mo; vec3 L=vec3(u_a[0],u_a[1],u_a[2]); float d=length(p-L); float lamp=exp(-d/118.)*2.4+exp(-d/420.)*.42;
  float far=1.-smoothstep(1500.,3100.,length(p-u_eye));
  if(kind<.5){ float w=sin(u_t*.9+p.x*.02+p.z*.015)*q.x; p.x+=w*3.; c=c*(.55+.45*tw)*(.62+0.*lamp)+vec3(1.45,.80,.36)*lamp*dot(c,vec3(.75))*1.25; c*=far; }                                // hills and grass
  else if(kind<1.5){ float s=smoothstep(L.z-26.,L.z+10.,p.z); c*=mix(.16,1.,s)*(.7+.45*tw)*(1.+2.2*exp(-d/70.))*far; size*=1.+.5*exp(-d/60.); }                                              // the path: lit where you have been
  else if(kind<3.5){ float id=aux; float on=smoothstep(id*-1.+0.,0.,0.); float lit=u_a[4+int(id+.5)]; if(kind<2.5){ c=c*(.42+.30*tw)+vec3(1.45,.80,.36)*lamp*dot(c,vec3(.8))*.40+vec3(1.3,.72,.34)*lit*.055*tw; } else c*=(.02+lit*(1.05+.35*tw)); c*=far; }                    // standing stones and what is cut into them
  else if(kind<4.5){ p+=L; p.y+=sin(u_t*4.2)*.8; c*=.85+.3*sin(u_t*7.+seed*8.); }                                                                                                          // you, and the lantern
  else if(kind<5.5){ float f=fract(u_t*(.05+.06*fract(seed*3.))+seed*9.); p+=vec3(sin(u_t*.7+seed*50.)*26.,f*46.,cos(u_t*.6+seed*31.)*26.); c*=pow(max(0.,sin(u_t*1.7+seed*70.)),3.)*far*(1.-f*.6); }                       // glow-worms
  else if(kind<6.5){ c*=.5+.7*tw; }
  else { float g=u_a[3]; float a=fract(seed*17.3); p.y+=sin(u_t*.3+seed*9.)*3.; c*=(.05+1.35*g*g)*(.8+.25*tw); }                                                                               // the gate at the end
}`,
 build(G){const r=rng(2008);this.an=new Float32Array(64);
  for(let i=0;i<150000;i++){const z=620-Math.pow(r(),.92)*6400,b=r()<.55?120+r()*220:1100,x=PX(z)+(r()*2-1)*b,y=JH(x,z),g=r()<.42,h=g?r()*9:0;if(Math.abs(x-PX(z))<30&&g)continue;G.pt(x,y+h,z,mul(mix3([.20,.36,.42],[.36,.40,.30],JN(x*.006,z*.006,8)),(g?.26:.20)+.24*r()),g?1.3:1.5,0,r(),0,g?h/9:0,0,0)}
  for(let i=0;i<30000;i++){const z=430-r()*5900,w=(r()+r()-1)*24,x=PX(z)+w;G.pt(x,JH(x,z)+1.5,z,mul([1.45,.86,.42],(.16+.40*r())*(1-Math.abs(w)/30)),1.7,1,r(),0)}
  /* ten stones, a number cut into each */
  for(let k=0;k<10;k++){const z=JZ(k),sd=k%2?1:-1,x=PX(z)+sd*74,y0=JH(x,z)-6,H=112+r()*22,W=27+r()*5,D=11,ln=(r()-.5)*.10;const X=(v)=>1-.16*Math.pow(v,2.2)-(v>.86?(v-.86)*1.7:0);
   for(let i=0;i<6800;i++){const v=r(),f=r(),w=W*X(v);let px,pz;if(f<.42){px=(r()*2-1)*w;pz=D}else if(f<.58){px=(r()*2-1)*w;pz=-D}else{px=(r()<.5?-1:1)*w;pz=(r()*2-1)*D}const n=JN(px*.09,v*H*.09,pz*.09+k);G.pt(x+px+ln*v*H+(n-.5)*3,y0+v*H,z+pz+(n-.5)*3,mul([.66,.66,.70],.16+.46*n*n+(f<.42?.05:0)),1.4,2,r(),k)}
   const s=String(k+1);[...s].forEach((ch,ci)=>{const g=glyph(ch,34);for(const [gx,gy] of g)for(let j=0;j<3;j++)G.pt(x+(gx*66)+(s.length>1?(ci-.5)*28:0)+ln*H*.6+(r()-.5),y0+H*.60+gy*66+(r()-.5),z+D+2,mul([2.1,1.42,.72],.62),1.75,3,r(),k)});G.pt(x+ln*H*.6,y0+H*.6,z+D+4,[.10,.05,.018],70,3,r(),k)}
  /* you */
  for(let i=0;i<1500;i++){const t=r(),w=(t<.50?6.4-1.6*t:t<.78?7.4-3*(t-.5):t<.84?2.2:3.9*Math.sqrt(Math.max(.05,1-Math.pow((t-.92)/.08,2))))*Math.sqrt(r()),a=r()*6.283;G.pt(-13+Math.cos(a)*w,-21+t*44,2+Math.sin(a)*w*.7,mul([.95,.74,.56],.22+.26*r()),1.35,4,r(),0)}
  for(let i=0;i<240;i++){const h=r()*2-1,a=r()*6.283,q=Math.sqrt(1-h*h),R=3.1*Math.cbrt(r());G.pt(Math.cos(a)*q*R,h*R*1.3,Math.sin(a)*q*R,[2.0,1.25,.55],1.7,4,r(),0)}G.pt(0,0,0,[2.6,1.5,.62],14,4,.5,0);G.pt(0,0,0,[.32,.17,.06],120,4,.5,0);
  for(let i=0;i<900;i++){const z=400-r()*5600,x=PX(z)+(r()*2-1)*330;G.pt(x,JH(x,z)+6,z,[1.1,1.35,.45],2.6,5,r(),0)}
  /* the gate: two stones, a lintel, and the morning behind it */
  {const z=JZ(10)-120,x=PX(z),y=JH(x,z)-6;for(let i=0;i<15000;i++){const f=r();let px,py,pz=(r()*2-1)*20;if(f<.36){px=-86+(r()*2-1)*22;py=r()*196}else if(f<.72){px=86+(r()*2-1)*22;py=r()*196}else{px=(r()*2-1)*128;py=196+r()*36}const n=JN(px*.06,py*.06,pz*.06);G.pt(x+px+(n-.5)*5,y+py,z+pz,mul([.72,.62,.58],.14+.5*n*n),1.5,2,r(),9)}
   this.G0=[x,y,z];
   for(let i=0;i<190;i++){const a=-.35+r()*3.84,R=Math.pow(r(),.8)*980;G.pt(x+Math.cos(a)*R*1.5,y-40+Math.max(-60,Math.sin(a)*R*.55),z-460-r()*60,mul(mix3([1.6,.78,.34],[.62,.24,.46],R/900),.030*Math.pow(1-R/1000,1.4)+.002),210+r()*150,7,r(),0)}
   for(let i=0;i<5200;i++){const a=r()*3.1416,R=60*Math.sqrt(r());G.pt(x+Math.cos(a)*R,y+Math.sin(a)*R*1.0+6,z-430,mul([2.2,1.45,.72],.34+.3*r()),2.6,7,r(),0)}G.pt(x,y+34,z-430,[.62,.34,.14],330,7,.5,0);
   for(let i=0;i<9000;i++){const u=Math.pow(r(),1.25),w=(r()*2-1),zz=z+14+u*520,xx=x+w*(60+u*150);G.pt(xx,JH(xx,zz)+2,zz,mul([1.9,1.12,.52],(.10+.42*r())*(1-u)*(1-Math.abs(w)*.55)),1.8,7,r(),0)}
   for(let k=0;k<17;k++){const an=(k/16)*3.1416,l=300+r()*420;for(let i=0;i<150;i++){const f=Math.pow(r(),.8);G.pt(x+Math.cos(an)*(70+l*f)*1.12,y+22+Math.sin(an)*(70+l*f)*.8,z-440,mul([1.7,.92,.44],.13*Math.pow(1-f,1.5)),2.4+f*5,7,r(),0)}}
   for(let i=0;i<2600;i++)G.pt(x+(r()*2-1)*62,y+r()*190,z-6,mul([1.9,1.2,.62],.05+.10*r()),2.0,7,r(),0)}
  for(let i=0;i<7000;i++)G.pt((r()-.5)*7000,240+Math.pow(r(),.85)*2600,-6900+r()*400,mul(mix3([1,.92,.84],[.76,.86,1.2],r()),.16+1.5*Math.pow(r(),9)),2.2+r()*3,6,r(),0)
 },
 prog(){const R=this.runEl||(this.runEl=$('#j-run'));const b=R.getBoundingClientRect();return clamp((54-b.top)/Math.max(1,b.height-App.stageH()))},
 /* the first and the last bit of the way are for the title and the gate; at each stone you stop for a moment */
 zAt(P){const a=.055,b=.965;if(P<=a)return 300-P/a*60;const u=clamp((P-a)/(b-a))*10.4,i=Math.min(10,Math.floor(u)),f=u-i,e=sm(0,.62,f),z0=i?JZ(i-1)+74:240,z1=i<10?JZ(i)+74:JZ(10)+60;return z0+(z1-z0)*e},
 state(t){const A=this.an,k=window.__film?.18:MANUAL?1:.10;this.P=(this.P===undefined?this.prog():this.P)+(this.prog()-(this.P||0))*k;const z=this.zAt(this.P),x=PX(z)+4,y=JH(x,z)+24;A[0]=x;A[1]=y+2;A[2]=z;for(let i=0;i<10;i++)A[4+i]=sm(JZ(i)+230,JZ(i)+84,z)*0+(z<=JZ(i)+230?sm(JZ(i)+230,JZ(i)+84,z):0);A[3]=sm(JZ(9),JZ(10)+60,z);const o=sm(.05,.0,this.P),en=A[3],dx=PX(z-320)-PX(z+60);
  const yaw=clamp(-dx/420,-.45,.45)*.75*(1-en),Z=this.G0,gs=App.V&&App.V.proj?App.V.proj(Z[0],Z[1]+44,Z[2]-430):null,gx=gs?gs[0]/App.W:.5,gy=gs?gs[1]/App.stageH():.45;return{a:A,exp:1.14,ap:3,focus:470,fog:[1700,3600],bloom:1.10,cam:Object.assign({},this.cam,{tx:(x-78*(1-o*.35)+dx*.20)*(1-en)+(Z[0]-70)*en,ty:y+34+34*o+38*en,tz:z-120-110*o-90*en,d:430+230*o+150*en,yaw:-yaw+Math.sin(t*.08)*.02,pitch:.13+.03*o}),glow:[[.56,.62,2.6,2.6,[.034,.022,.014]],[.5,.05,1,2,[.010,.016,.034]],[gx,gy,1.25,1.9,[.34*en*en,.165*en*en,.070*en*en]],[gx,gy+.03,.40,4.6,[.16*en,.050*en,.066*en]]],bg:[.0090,.0120,.0205]}},
 tick(){$$('.intro',this.root).forEach(e=>e.style.opacity=clamp(1-(this.P||0)*22));const o=$('.outro',this.root);if(o)o.style.opacity=sm(.972,.995,this.P||0)},enter(){this.P=undefined}
};
App.stageH=()=>App.cur&&App.cur.stage?App.cur.stage.clientHeight:800;
