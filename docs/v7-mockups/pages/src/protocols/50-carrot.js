/* Carrot : a vault door. Each key shows a little more of what is inside: the slot, the keyhole, the glass, the open door. */
const VC=[215,10,0], VR=236, VY=-262, VKEY=[VC[0],VC[1]-2,30];
App.pages.carrot={hue:'#6FD8FF',hue2:'#C4F0FF',cap:330000,still:8,mode:'loop',
 cam:Camera({yaw:-.30,pitch:.055,d:1500,tx:40,ty:-10,tz:0,fov:34}),
 glsl:`
const vec3 VC=vec3(${VC}.0); const float VY=${VY}.0;
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  // u_m: slot, keyhole, glass, open   u_n.x: turn of the wheel
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo, slot=u_m.x,key=u_m.y,glass=u_m.z,open=u_m.w; float ang=open*1.12;
  vec3 H=vec3(VC.x+262.,VC.y,14.);                                                         // the hinge
  if(kind<2.5){ vec3 d=p-VC, n=q; if(kind>.5&&kind<1.5){ d.xy=rot(u_n.x)*d.xy; n.xy=rot(u_n.x)*n.xy; }           // the door and its wheel
    vec3 w=VC+d; vec3 h=w-H; h.xz=rot(ang)*h.xz; n.xz=rot(ang)*n.xz; p=H+h; vec3 E=normalize(u_eye-p), L=normalize(vec3(-.55,.70,.62)), Hf=normalize(L+E);
    float a=atan(d.y,d.x), f=max(0.,dot(n,E)), br=pow(abs(cos(a-1.05-u_t*.02)),14.)+.55*pow(abs(cos(a+.45)),22.), sp=pow(max(0.,dot(n,Hf)),26.), rim=pow(1.-f,3.);
    float leak=gs(length(d.xy)-0.,70.)*key; c*=(.10+.55*f*max(0.,dot(n,L))+.95*br*aux+2.3*sp*(1.-aux)+.6*rim*(1.-aux))*(1.-.62*glass)+vec3(.30,.85,1.15)*(leak*.55+.16*glass*(1.-f*.6)); }
  else if(kind<3.5){ float e=max(key*.95,max(glass*.7,open)); c*=(.05+1.45*e)*tw; vec3 h=p-H; h.xz=rot(ang)*h.xz; p=H+h; }              // the keyhole itself
  else if(kind<4.5){ float f=aux, dust=.35+.9*pow(.5+.5*sin(p.x*.021+p.y*.017+u_t*.5+seed*8.),2.); c*=key*(1.-open)*dust*tw*pow(1.-f*.72,1.2)*2.5; }            // the beam
  else if(kind<5.5){ float inn=aux; float vis=inn>.5?max(key*.75,max(glass,open)):max(glass,open); p.y+=sin(u_t*.7+seed*30.)*3.; vec3 d=p-q; d.xz=rot(u_t*(.35+.5*fract(seed*3.7))+seed*20.)*d.xz; p=q+d; vec3 n=normalize(vec3(sin(u_t*.35+seed*20.),.2,cos(u_t*.35+seed*20.))); c*=vis*(.55+1.5*pow(abs(n.z),6.))*(.75+.35*tw); }   // the coins
  else if(kind<6.5){ float vis=max(glass,open)*.9+key*.13; c*=vis*(.4+.6*fract(seed*7.7)); }                                                                // the room behind
  else if(kind<7.5){ float r=length((p.xz-q.xz)*vec2(1.,.62)); float sh=smoothstep(1.,.0,aux); c*=(key*(1.-open)*2.2+open*2.4+glass*.45)*sh*tw; }             // light on the floor
  else if(kind<8.5){ vec3 E=normalize(u_eye-p); float g=gs(length(p.xy-VC.xy)-262.,120.); c*=.55+vec3(.4,1.,1.35)*g*(key*.35+glass*.7+open*1.5); }                // the wall
  else if(kind<9.5){ float f=fract(u_t*.10+seed); vec3 a=q, b=VC+vec3(0.,0.,40.); vec3 m=mix(a,b,.5)+vec3(0.,120.*(fract(seed*5.3)-.3),120.); vec3 o=p-q; p=bez(a,m,b,f)+o*(1.-.75*f); c*=key*(1.-open)*sin(f*3.1416)*1.6; }                                       // payments going in
  else if(kind<10.5){ c*=.10+3.0*slot+.15*key; vec3 h=p-H; h.xz=rot(ang)*h.xz; p=H+h; }                                                                       // the slot
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*22.; c*=tw; }
}`,
 build(G){const r=rng(31),nz=noise3(4),ST=[.62,.72,.80],SH=[1.0,1.12,1.2],CY=[.42,1.0,1.3],nm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
  const D=(x,y,z,n,c,s,k=0,b=0,sd=r())=>G.pt(VC[0]+x,VC[1]+y,z,c,s,k,sd,b,...n);
  /* the plate: brushed in circles */
  for(let i=0;i<62000;i++){const q=VR*Math.sqrt(.012+.988*r()),R=Math.round(q/1.55)*1.55+(r()-.5)*.5,a=r()*6.283,z=20-(R>205?0:R>150?7:R>88?13:19);D(Math.cos(a)*R,Math.sin(a)*R,z,[0,0,1],mul(ST,(.22+.34*nz(R*.35,a*1.4,2))*(R>205?1.15:1)),1.15,0,1)}
  /* steps between the plates, as rounded rings */
  for(const [R,w,z] of [[236,9,18],[205,5,17],[150,5,11],[88,5,5]])for(let i=0;i<R*42;i++){const a=r()*6.283,b=r()*3.4-.2,n=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];D(Math.cos(a)*(R+w*Math.cos(b)),Math.sin(a)*(R+w*Math.cos(b)),z+w*Math.sin(b),n,mul(SH,.62),1.2,0,0)}
  /* bolts */
  for(let k=0;k<28;k++){const a=k/28*6.283,cx=Math.cos(a)*221,cy=Math.sin(a)*221;for(let i=0;i<230;i++){const b=r()*6.283,h=r(),q=Math.sqrt(1-h*h);D(cx+Math.cos(b)*q*8,cy+Math.sin(b)*q*8,20+h*7,[Math.cos(b)*q,Math.sin(b)*q,h],mul(SH,.62),1.15,0,0)}}
  /* teeth */
  for(let k=0;k<40;k++){const a=k/40*6.283;for(let i=0;i<170;i++){const u=(r()-.5)*.085,v=r();const R=247+v*17,t=a+u,f=r()<.5;D(Math.cos(t)*R,Math.sin(t)*R,f?16:16-r()*26,f?[0,0,1]:[Math.cos(t),Math.sin(t),0],mul(SH,f?.36:.5),1.15,0,0)}}
  /* the wheel */
  for(let i=0;i<9500;i++){const a=r()*6.283,b=r()*6.283,n=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];D(Math.cos(a)*(116+7.5*Math.cos(b)),Math.sin(a)*(116+7.5*Math.cos(b)),62+7.5*Math.sin(b),n,mul(SH,.66),1.2,1,0)}
  for(let k=0;k<5;k++){const a=k/5*6.283+.314;for(let i=0;i<2300;i++){const s=34+r()*112,b=r()*6.283,w=s>124?6.8:5.2,n=nm([-Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b)]);D(Math.cos(a)*s+n[0]*w,Math.sin(a)*s+n[1]*w,60+n[2]*w-(s<60?(60-s)*.6:0),n,mul(SH,.66),1.2,1,0)}for(let i=0;i<620;i++){const v=nm([r()-.5,r()-.5,r()-.5]);D(Math.cos(a)*150+v[0]*11,Math.sin(a)*150+v[1]*11,60+v[2]*11,v,mul(SH,.72),1.2,1,0)}}
  /* the lock plate and the keyhole */
  for(let i=0;i<5200;i++){const a=r()*6.283,b=r()*1.57,n=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];const R=33+6*Math.cos(b);D(Math.cos(a)*R,Math.sin(a)*R,38+6*Math.sin(b),n,mul(SH,.7),1.2,0,0)}
  const hole=(x,y)=>Math.hypot(x,y-7)<10.5||(y<4&&y>-23&&Math.abs(x)<3.6+(4-y)*.20);let m=0;while(m<4200){const x=(r()*2-1)*13,y=-24+r()*43;if(!hole(x,y))continue;m++;D(x,y,34+(r()-.5)*2,[0,0,1],mul([1.0,1.75,2.1],.62),1.5,3)}
  /* the slot for new addresses */
  for(let i=0;i<1700;i++)D((r()*2-1)*42,-118+(r()-.5)*5,16,[0,0,1],mul([1.35,1.5,1.55],.55),1.3,10);for(let i=0;i<900;i++){const s=r()*4,x=s<1?-46+92*r():s<2?-46+92*r():s<3?-46:46,y=s<1?-111:s<2?-125:-125+14*r();D(x,y,17,[0,.5,.8],mul(SH,.55),1.2,0,0)}
  /* the beam, from the keyhole down to the floor in front */
  const K=VKEY,T=[-190,VY,640];for(let i=0;i<30000;i++){const f=Math.pow(r(),.8);let x,y;do{x=(r()*2-1)*13;y=-24+r()*43}while(!hole(x,y));const s=1+f*9.5;G.pt(K[0]+(T[0]-K[0])*f+x*s,K[1]+(T[1]-K[1])*f+y*s*(1-.25*f),K[2]+(T[2]-K[2])*f,mul(CY,.17),1.3+f*1.4,4,r(),f)}
  for(let i=0;i<13000;i++){let x,y;do{x=(r()*2-1)*13;y=-24+r()*43}while(!hole(x,y));const e=Math.pow(r(),2)*.9;G.pt(T[0]+x*9.5+(r()-.5)*70*e,VY+1.5,T[2]-y*8.4+(r()-.5)*70*e-20,mul(CY,.44),1.55,7,r(),e,T[0],VY,T[2])}
  /* the room and the coins */
  for(let k=0;k<15;k++){const z=-40-k*62,R=228-k*4;for(let i=0;i<620;i++){const a=i/620*6.283;G.pt(VC[0]+Math.cos(a)*R,VC[1]+Math.sin(a)*R,z,mul(CY,.42*Math.exp(-k*.11)),1.3,6,r())}}
  for(let i=0;i<7000;i++){const a=r()*6.283,z=-40-r()*860,R=226-(-z-40)/62*4;G.pt(VC[0]+Math.cos(a)*R,VC[1]+Math.sin(a)*R,z,mul(CY,.20),1.2,6,r())}
  for(let k=0;k<74;k++){const a=r()*6.283,q=Math.sqrt(r())*178,cx=VC[0]+Math.cos(a)*q,cy=VC[1]+Math.sin(a)*q*.92,cz=-70-r()*420,inn=k<30?1:0,col=inn?[.55,1.35,.85]:[1.35,1.15,.80],R=13+r()*8,s=r();for(let i=0;i<260;i++){const b=r()*6.283,f=i<150?1:Math.sqrt(r())*.86;G.pt(cx+Math.cos(b)*R*f,cy+Math.sin(b)*R*f,cz+(r()-.5)*3,mul(col,i<150?.62:.30),1.3,5,s,inn,cx,cy,cz)}}
  /* the wall and the floor */
  const inD=(x,y)=>Math.hypot(x-VC[0],y-VC[1])<271;for(let i=0;i<26000;i++){const h=i%2,x=h?-1100+2300*r():-1080+Math.floor(r()*17)*140,y=h?VY+Math.floor(r()*6)*132:VY+r()*700;if(inD(x,y))continue;G.pt(x+(r()-.5)*1.4,y+(r()-.5)*1.4,-6,mul([.42,.52,.60],.19),1.15,8,r())}
  for(let i=0;i<15000;i++){const x=-1100+2300*r(),y=VY+r()*700;if(inD(x,y))continue;G.pt(x,y,-8,mul([.40,.50,.58],.05+.14*Math.pow(nz(x*.02,y*.004,3),3)),1.2,8,r())}
  for(const [R,n] of [[272,1900],[281,1900],[306,2100]])for(let i=0;i<n;i++){const a=i/n*6.283,y=VC[1]+Math.sin(a)*R;if(y>VY)G.pt(VC[0]+Math.cos(a)*R,y,4,mul(SH,R>300?.26:.44),1.2,8,r())}
  for(let k=0;k<44;k++){const a=k/44*6.283,cx=VC[0]+Math.cos(a)*294,cy=VC[1]+Math.sin(a)*294;if(cy<VY+6)continue;for(let i=0;i<46;i++){const b=r()*6.283,q=Math.sqrt(r())*4.6;G.pt(cx+Math.cos(b)*q,cy+Math.sin(b)*q,6,mul(SH,.34),1.15,8,r())}}
  for(let i=0;i<34000;i++){const x=(r()*2-1)*1250,z=-4+Math.pow(r(),.9)*1000,l=Math.exp(-Math.pow((x-VC[0])/360,2))*Math.exp(-z/520);G.pt(x,VY+(nz(x*.02,z*.02,1)-.5)*2,z,mul([.40,.62,.78],.05+.24*l),1.15,8,r())}
  /* payments on their way in */
  for(let k=0;k<26;k++){const s=(k+.5)/26,qx=VC[0]-330-r()*330,qy=250+r()*150,qz=150+r()*330;for(let i=0;i<150;i++){const b=r()*6.283,f=i<90?1:Math.sqrt(r());G.pt(qx+Math.cos(b)*11*f,qy+Math.sin(b)*11*f,qz,mul([.55,1.35,.85],.62),1.3,9,s,0,qx,qy,qz)}}
  for(let i=0;i<2400;i++)G.pt((r()*2-1)*1300,(r()*2-1)*560+120,r()*900-100,mul(CY,.06+.3*Math.pow(r(),7)),1.1+r()*1.8,11,r());
 },
 lev(t){if(this.mode!=='loop')return +this.mode;return Math.floor((t%24)/6)},
 state(t){const L=this.lev(t),u=this.mode==='loop'?(t%6):6,w=k=>{const on=L===k?sm(0,1.1,u):0,off=this.mode==='loop'&&L===(k+1)%4?1-sm(0,1.1,u):0;return Math.max(on,off)},m=[w(0),w(1),w(2),w(3)];this.L=L;
  return{m,n:[-.35*t*.16-m[3]*2.4,0,0,0],exp:1.08,ap:9,focus:1430,fog:[2300,4300],bloom:.95+.15*m[3],cam:Object.assign({},this.cam,{yaw:-.30+Math.sin(t*.09)*.05,pitch:.055+Math.sin(t*.07)*.015}),
   glow:[[.62,.52,3.2,1.2,[.006+.02*m[2]+.03*m[3],.022+.05*m[2]+.08*m[3],.034+.07*m[2]+.10*m[3]]],[.42,.88,3,3,[.004,.018+.03*m[1],.026+.04*m[1]]],[.62,.5,30,1,[.03*m[1],.11*m[1],.15*m[1]]]],bg:[.0140,.0165,.0190]}},
 pins:[{el:'#c-key',at:()=>[[VC[0]-46,VC[1]-118,17],[VKEY[0]-178,VKEY[1]-118,VKEY[2]+268],[VC[0]-150,VC[1]-70,-60],[VC[0]-150,VC[1]-70,-60]][App.pages.carrot.L||0]}],
 tick(t){const L=this.lev(t);if(this._L===L)return;this._L=L;const T=PR.carrot.tiers[L];$('#c-n').textContent='Key '+(L+1)+' of '+PR.carrot.tiers.length;$('#c-b').textContent=T.name;$('#c-can').textContent='Can '+T.can+'.';$('#c-not').textContent=T.cannot?'Can’t '+T.cannot+'.':'';$$('#p-carrot [data-ck]').forEach(b=>b.classList.toggle('now',+b.dataset.ck===L))}
};
