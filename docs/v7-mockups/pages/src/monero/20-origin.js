/* Origin : Bytecoin as an iceberg. Of 100 grains 82 lie under water. One small boat with seven lanterns leaves. */
const BT=[398,2,150];
App.pages.origin={hue:'#7FE3D0',hue2:'#D3FFF4',cap:330000,still:9,mode:1,
 cam:Camera({yaw:.06,pitch:.045,d:1240,tx:70,ty:-62,tz:-20,fov:36}),
 glsl:`
float wv(vec2 q){return sin(q.x*.019+u_t*.7)*3.4+sin(q.y*.031-u_t*.85+q.x*.007)*2.8+sin((q.x+q.y)*.055+u_t*1.3)*1.2;}
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<1.5){ vec3 E=normalize(u_eye-p); float f=max(0.,dot(q,E)); float rim=pow(1.-f,2.2); vec3 L=normalize(vec3(.2,.9,.25)); float d=max(0.,dot(q,L)); float bob=sin(u_t*.35)*2.; p.y+=bob;
    if(kind<.5)c*=(.16+.80*d+.55*rim)*(.85+.25*tw)*(1.+.25*sin(u_t*.3+p.x*.01));                                                        // above water
    else { float dp=exp(p.y/340.); float ca=.62+.55*sin(p.x*.05+u_t*.8+sin(p.z*.06+u_t*.6)*2.)*sin(p.z*.045-u_t*.7); c*=(.20+.55*rim+.35*d)*dp*ca*tw*mix(.05,1.25,u_a[0]); } }                                  // below it
  else if(kind<2.5){ float y=wv(p.xz); p.y+=y; vec2 g=vec2(cos(p.x*.019+u_t*.7)*.065+cos((p.x+p.z)*.055+u_t*1.3)*.066,cos(p.z*.031-u_t*.85+p.x*.007)*.087+cos((p.x+p.z)*.055+u_t*1.3)*.066); vec3 n=normalize(vec3(-g.x,1.,-g.y)),E=normalize(u_eye-p),R=reflect(-E,n); float a=exp(-pow((R.y-.36)*4.2,2.))*(.55+.45*sin(R.x*7.+u_t*.12)+.35*sin(R.x*15.-u_t*.2)); vec3 au=mix(vec3(.16,1.15,.62),vec3(.55,.34,1.15),smoothstep(.2,.6,R.y)); c=c*(.35+.65*tw)+au*max(0.,a)*.40;
    vec2 to=p.xz-u_a_boat; c+=vec3(1.5,.78,.30)*exp(-dot(to,to)/5200.)*(.5+.9*fract(seed*7.9)); }                                                                                               // the sea
  else if(kind<3.5){ float s=q.x, h=q.y; float sw=sin(s*.0042+u_t*.13+aux*1.9)*60.+sin(s*.011-u_t*.19+aux)*26.; p.z+=sw; p.x+=sin(s*.006+u_t*.1+aux*3.)*30.; float ray=.45+.55*sin(s*.045+u_t*.33+aux*7.+sin(s*.013-u_t*.2)*2.6); float en=.5+.5*sin(s*.0031-u_t*.16+aux*2.4); c*=pow(max(0.,ray),1.7)*en*(.55+.5*tw)*(1.-h)*smoothstep(0.,.06,h)*2.1; }   // the northern lights
  else if(kind<4.5){ float b=wv(u_a_boat)*.8; p.y+=b+sin(u_t*.9)*1.2; float a=sin(u_t*.7)*.05; p.x+=(p.y)*a; c*=aux>.5?(.8+.3*sin(u_t*(2.2+aux*.3)+aux*3.)):(.8+.25*tw); }                                                                         // the boat, seven lanterns
  else if(kind<5.5){ float f=fract(u_t*.05+seed); p.y+=wv(p.xz)*.9; c*=(.3+.9*pow(.5+.5*sin(aux*24.-u_t*2.6),3.))*tw; }                                                                     // its wake
  else if(kind<6.5){ p+=vec3(sin(u_t*.11+seed*40.)*12.,cos(u_t*.09+seed*31.)*10.,sin(u_t*.1+seed*17.)*12.); c*=tw*mix(.45,1.,u_a[0]); }                                                             // what drifts below
  else { c*=.4+.8*tw; }
}`.replace(/u_a_boat/g,'vec2(398.,150.)'),
 build(G){const r=rng(82),nz=noise3(18);this.an=new Float32Array(64);
  /* the ice: radius by height and angle; 18 of 100 grains above, 82 below */
  const N=74000,ice=(a,y)=>{const u=y>0?Math.pow(1-y/178,.72)*(1+.42*Math.sin(a*2+.6)*(y/178)):Math.pow(Math.max(0,1-Math.pow(-y/455,1.55)),.62);const f=1-Math.abs(nz(Math.cos(a)*2.2+4,y*.011,Math.sin(a)*2.2)*2-1),g=nz(Math.cos(a)*5+9,y*.03,Math.sin(a)*5);return(y>0?148:148+190*sm(0,150,-y))*u*(.72+.34*f+.20*g)};
  const nor=(a,y)=>{const e=.02,R=ice(a,y),da=(ice(a+e,y)-R)/e,dy=(ice(a,y+3)-R)/3;const t=[-Math.sin(a)*R+Math.cos(a)*da,0,Math.cos(a)*R+Math.sin(a)*da],v=[Math.cos(a)*dy,1,Math.sin(a)*dy];let n=[t[1]*v[2]-t[2]*v[1],t[2]*v[0]-t[0]*v[2],t[0]*v[1]-t[1]*v[0]];const l=-Math.hypot(...n);return n.map(x=>x/l)};
  for(let i=0;i<N;i++){const up=i<N*.18;const a=r()*6.283,y=up?178*(1-Math.sqrt(r()))*.98+.5:-455*(1-Math.sqrt(1-r()*.985)),R=ice(a,y),n=nor(a,y),st=nz(a*3,y*.05,2);G.pt(-60+Math.cos(a)*R*1.18,y,-40+Math.sin(a)*R,up?mul(mix3([.62,.86,.98],[1.0,1.05,1.08],st),.62+.3*r()):mul(mix3([.16,.66,.86],[.30,.34,.98],clamp(-y/430+st*.3)),.70+.4*r()),up?1.55:1.7,up?0:1,r(),0,...n)}
  /* the sea */
  for(let i=0;i<64000;i++){const z=560-Math.pow(r(),1.15)*2100,x=(r()*2-1)*(720+(560-z)*.55)+70;const dx=(x+60)/1.18,dz=z+40;if(Math.hypot(dx,dz)<148)continue;G.pt(x,0,z,mul([.16,.34,.42],.30),1.25,2,r(),0)}
  /* northern lights */
  for(let k=0;k<4;k++)for(let i=0;i<19000;i++){const s=(r()*2-1)*1900,h=Math.pow(r(),1.5);const c=mix3(mix3([.12,1.25,.60],[.18,1.0,.95],k/4),[.62,.30,1.25],sm(.25,.95,h));G.pt(s,190+k*46+h*(430+nz(s*.004,k,1)*330),-1250-k*150,mul(c,.40),3.0+2.2*r(),3,r(),k,s,h,0)}
  /* the boat */
  const [bx,,bz]=BT,W=[1.0,.66,.40];for(let i=0;i<9000;i++){const u=r()*2-1,w=30*Math.pow(1-Math.pow(Math.abs(u),2.4),.8),v=r(),sd=r()<.5?-1:1,ht=22+18*u*u;G.pt(bx+u*94,3+v*ht-4,bz+sd*w*(.35+.65*Math.sqrt(v)),mul(W,(.16+.42*v)*(Math.floor(v*6)%2?.75:1.1)),1.35,4,r(),0)}
  for(let i=0;i<1500;i++)G.pt(bx-6+(r()-.5)*2.4,6+r()*132,bz+(r()-.5)*2.4,mul(W,.55),1.3,4,r(),0);for(let i=0;i<5200;i++){const h=r(),u=r();const y=30+h*94,x=bx-2+u*(1-h)*78*(.92+.08*Math.sin(h*6)),bel=Math.sin(u*3.1416)*Math.sin(h*3.1416)*16;G.pt(x,y,bz+bel,mul([1.0,.92,.80],.17+.20*r()),1.35,4,r(),0)}
  BT.L=[];for(let k=0;k<7;k++){const u=-.78+k/6*1.56,x=bx+u*88,z=bz+(k%2?17:-15),y=40+16*u*u+(k%2?3:0);BT.L.push([x,y+5,z]);for(let i=0;i<46;i++)G.pt(x,12+r()*(y-10),z,mul(W,.35),1.2,4,r(),0);for(let i=0;i<170;i++){const h=r()*2-1,a=r()*6.283,q=Math.sqrt(1-h*h),R=4.6*Math.cbrt(r());G.pt(x+Math.cos(a)*q*R,y+5+h*R*1.3,z+Math.sin(a)*q*R,[1.5,.80,.30],1.7,4,r(),k+1)}G.pt(x,y+5,z,[2.6,1.35,.50],16,4,r(),k+1)}
  for(let i=0;i<4200;i++){const f=Math.pow(r(),.8),sd=r()<.5?-1:1;G.pt(bx-90-f*430,1,bz+sd*(8+f*70)*(1+.12*r())-f*60,mul([.62,.95,.98],.42*(1-f)),1.5,5,r(),f)}
  for(let i=0;i<7000;i++)G.pt((r()-.5)*1900,-20-Math.pow(r(),.8)*560,(r()-.5)*1100,mul(mix3([.20,.62,.80],[.32,.32,.90],r()),.05+.11*r()),1.6+r()*3.4,6,r(),0);
  for(let i=0;i<4400;i++)G.pt((r()-.5)*4800,180+Math.pow(r(),.8)*1500,-1900-r()*500,mul(mix3([.92,1,1.1],[.8,.85,1.2],r()),.12+1.2*Math.pow(r(),10)),1.6+r()*2,7,r(),0);
 },
 state(t){const k=window.__film?.10:MANUAL?1:.06;this.an[0]+=((this.mode?1:0)-this.an[0])*k;return{a:this.an,exp:1.10,ap:4,focus:1200,fog:[2600,5200],bloom:1.05,cam:Object.assign({},this.cam,{yaw:.06+Math.sin(t*.05)*.10,pitch:.045+Math.sin(t*.043)*.010}),glow:[[.55,.12,1.1,3.0,[.012,.060,.040]],[.42,.75,2.0,2.4,[.004,.026,.046]],[.80,.50,3.2,4,[.040,.024,.010]]],bg:[.0065,.0115,.0160]}},
 pins:[{el:'#g-up',at:()=>[-20,128,-10]},{el:'#g-down',at:()=>[150,-250,60],show:()=>App.pages.origin.mode===1},{el:'#g-boat',at:()=>[BT[0]-6,136,BT[2]]}]
};
