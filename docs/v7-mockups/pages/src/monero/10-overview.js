/* Overview : one payment as the world sees it. Sixteen lanterns that could each have paid, a sealed amount, and a hillside of doors. */
const OV={L:[],real:6,door:null};
App.pages.overview={hue:'#B99BFF',hue2:'#E6DBFF',cap:260000,still:8,mode:0,
 cam:Camera({yaw:-.10,pitch:.15,d:1180,tx:-70,ty:44,tz:0,fov:36}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.76+.44*sin(u_t*(.7+1.8*fract(seed*7.3))+seed*60.)*u_mo; float you=u_a[0]; int id=int(floor(q.x+.5));
  if(kind<.5){ float real=step(5.5,q.x)*step(q.x,6.5); float fl=.8+.25*sin(u_t*(2.1+q.x*.17)+q.x*2.3); c*=mix(1.,mix(.20,2.4,real),you)*(q.y>.5?fl:.85*tw); if(real>.5)c=mix(c,vec3(dot(c,vec3(.5)))*vec3(1.75,.82,.34),you); }                       // sixteen lanterns
  else if(kind<1.5){ float real=step(5.5,q.x)*step(q.x,6.5); float w=fract(u_t*.16+q.y); float d=aux-w; float pu=gs(d,.022)+.55*exp(-max(0.,-d)*9.)*step(d,0.); c*=(.24+2.6*pu)*mix(1.,mix(.12,2.1,real),you); if(real>.5)c=mix(c,vec3(dot(c,vec3(.45)))*vec3(1.9,.82,.30),you); size*=1.+.9*gs(d,.022); p+=vec3(0.,sin(aux*9.+u_t*1.1+q.x)*2.4,cos(aux*7.-u_t+q.x)*2.4)*sin(aux*3.1416); }     // what each of them might have sent
  else if(kind<2.5){ float a=u_t*.16; float n=sin(q.x*7.+u_t*.7)*sin(q.y*8.-u_t*.6)*sin(q.z*6.+u_t*.5); vec3 v=normalize(q); v.xz=rot(a)*v.xz; float R=aux*(1.+.055*n); p=p+v*R; float f=abs(dot(v,normalize(u_eye-p))); float rim=pow(1.-f,1.8); c*=(.22+1.5*rim)*(.6+.55*tw)*mix(1.,.45,you); }              // the sealed amount
  else if(kind<3.5){ c*=mix(.0,1.,you)*(.8+.3*tw); }                                                                                                                             // the figure inside, only for you
  else if(kind<4.5){ float mine=step(.5,q.x); float o=.55+.45*sin(u_t*.35+seed*90.); c*=mix(o*tw*step(q.y,.5),mix(.30,3.2,mine),you); }                                        // doors
  else if(kind<5.5){ float w=fract(u_t*.13+q.y+.35); float d=aux-w; float pu=gs(d,.03)+.5*exp(-max(0.,-d)*7.)*step(d,0.); float mine=step(.5,q.x); c*=(.16+2.2*pu)*mix(1.-.35*mine,mix(.05,2.4,mine),you); }                 // where it might have gone
  else if(kind<6.5){ p.xz+=vec2(sin(u_t*.05+seed*40.),cos(u_t*.06+seed*20.))*14.; c*=tw; }                                                                                      // haze
  else { c*=.45+.8*tw; }
}`,
 build(G){const r=rng(616),nz=noise3(12);this.an=new Float32Array(64);const V=[.92,.66,1.55],GO=[1.45,.98,.42],GR=[.42,1.25,.95],SK=[.62,.52,.92];
  /* sixteen lanterns on a slope, each with somebody holding it */
  const S=[70,40,0];for(let i=0;i<16;i++){const a=i/15,x=-560+a*232+((i%2)*50),y=-172+Math.sin(a*3.1)*16+a*74-(i%2)*34,z=236-a*400+(i%3)*22;OV.L.push([x,y,z]);
   for(let k=0;k<760;k++){const h=r(),w=(h<.60?12.5-h*8:h<.72?3.4:7*Math.sqrt(Math.max(.05,1-Math.pow((h-.86)/.14,2))))*(r()<.6?1:Math.sqrt(r())),b=r()*6.283;G.pt(x+Math.cos(b)*w,y-46+h*62,z+Math.sin(b)*w*.7,mul(SK,.34+.34*r()),1.45,0,r(),0,i,0,0)}
   const l=[x+19,y-2,z+6];for(let k=0;k<150;k++){const b=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h),R=6.4*Math.cbrt(r());G.pt(l[0]+Math.cos(b)*q*R,l[1]+h*R*1.25,l[2]+Math.sin(b)*q*R,mul(V,.60),1.7,0,r(),0,i,1,0)}G.pt(...l,mul(V,2.4),15,0,r(),0,i,1,0);
   const A=l,m1=[A[0]+150,A[1]+58+i*3.2,A[2]*.72],m2=[-150,40+Math.cos(i/16*6.283)*62,Math.sin(i/16*6.283)*62],B=[-52,40+Math.cos(i/16*6.283)*30,Math.sin(i/16*6.283)*30];for(let k=0;k<430;k++){const f=k/429,g=1-f;G.pt(g*g*g*A[0]+3*g*g*f*m1[0]+3*g*f*f*m2[0]+f*f*f*B[0],g*g*g*A[1]+3*g*g*f*m1[1]+3*g*f*f*m2[1]+f*f*f*B[1],g*g*g*A[2]+3*g*g*f*m1[2]+3*g*f*f*m2[2]+f*f*f*B[2],mul(V,.62),1.9,1,r(),f,i,(i*7%16)/16*.9,0)}}
  /* the sealed amount */
  for(let i=0;i<30000;i++){const h=r()*2-1,b=r()*6.283,q=Math.sqrt(1-h*h);G.pt(S[0],S[1],S[2],mul(mix3(GO,V,r()*.35),.42+.4*r()),1.6,2,r(),118,Math.cos(b)*q,h,Math.sin(b)*q)}
  for(let i=0;i<9000;i++){const h=r()*2-1,b=r()*6.283,q=Math.sqrt(1-h*h);G.pt(S[0],S[1],S[2],mul(GO,.16),1.4,2,r(),40+Math.pow(r(),.5)*76,Math.cos(b)*q,h,Math.sin(b)*q)}
  {const D3=[['2',-34],['.',0],['5',34]];for(const [ch,ox] of D3){const g=glyph(ch,26),xs=g.map(p=>p[0]),ys=g.map(p=>p[1]),mx=(Math.min(...xs)+Math.max(...xs))/2,all=glyph('5',26).map(p=>p[1]),my=(Math.min(...all)+Math.max(...all))/2,k=74/(Math.max(...all)-Math.min(...all));for(const [x,y] of g)for(let q=0;q<4;q++)G.pt(S[0]+ox+(x-mx)*k+(r()-.5)*2.4,S[1]+(y-my)*k+(r()-.5)*2.4,S[2]+30+(r()-.5)*8,mul([1.9,1.5,1.0],.62),2.4,3,r(),0)}}
  /* a hillside of doors, each made for one payment */
  const D=[];for(let v=0;v<15;v++)for(let u=0;u<30;u++){const a=-.52+u/29*1.62,R=640+v*26,x=20+Math.sin(a+.72)*R,z=70-Math.cos(a+.72)*R*.86+120,y=-190+v*27+nz(u*.3,v*.3,1)*18;D.push([x+(r()-.5)*9,y,z,a])}
  OV.door=D[8*30+12];OV.any=D[11*30+7];D.forEach((d,i)=>{const me=d===OV.door?1:0,s=r(),lit=r()<.62;for(let k=0;k<52;k++){const t=r()*4;let x,y;if(t<1){x=-8;y=t*26}else if(t<2){x=8;y=(t-1)*26}else if(t<3){const b=(t-2)*3.1416;x=Math.cos(b)*8;y=26+Math.sin(b)*8}else{x=(t-3.5)*16;y=0}const c=Math.cos(.35),sn=Math.sin(.35);G.pt(d[0]+x*c,d[1]+y,d[2]+x*sn,mul(me?mix3(GR,[1.9,1.2,.5],0):GR,lit||me?.55:.22),1.5,4,s,0,me,0,0)}if(lit||me)for(let k=0;k<(me?260:24);k++)G.pt(d[0]+(r()-.5)*14,d[1]+r()*28,d[2],mul(GR,me?.9:.5),me?2.2:1.8,4,s,0,me,me&&k>24?1:0,0);if(me)G.pt(d[0],d[1]+16,d[2]+4,mul(GR,.95),44,4,s,0,1,1,0)});
  for(let j=0;j<46;j++){const d=j===0?OV.door:D[r()*D.length|0],a=r()*6.283,A=[190,40+Math.cos(a)*34,Math.sin(a)*34],B=[d[0],d[1]+10,d[2]],m1=[330,60+Math.cos(a)*90,Math.sin(a)*90],m2=[B[0]-140,B[1]+44,B[2]+40],o=r();for(let k=0;k<170;k++){const f=k/169,g=1-f,bz=n=>g*g*g*A[n]+3*g*g*f*m1[n]+3*g*f*f*m2[n]+f*f*f*B[n];G.pt(bz(0),bz(1),bz(2),mul(GR,j?.26:.75),j?1.5:2.1,5,r(),f,j?0:1,j?o:.12,0)}}
  /* ground, haze, stars */
  for(let i=0;i<26000;i++){const x=(r()*2-1)*1500,z=520-Math.pow(r(),.9)*1500,y=-250+nz(x*.0035,z*.0035,3)*96+(x>260?(x-260)*.10:0);G.pt(x,y,z,mul(mix3([.34,.28,.56],[.24,.40,.44],nz(x*.002,z*.002,8)),.12+.20*r()),1.35,7,r(),0)}
  for(let i=0;i<4200;i++)G.pt((r()-.5)*1700,-190+r()*230,(r()-.5)*900,mul(mix3(V,GR,r()),.045),3+r()*7,6,r(),0);
  for(let i=0;i<5200;i++)G.pt((r()-.5)*4200,60+Math.pow(r(),.8)*1300,-1500-r()*600,mul(mix3([.9,.84,1.15],[.75,.95,1.15],r()),.12+1.2*Math.pow(r(),10)),1.6+r()*2,7,r(),0);
 },
 state(t){const k=window.__film?.12:MANUAL?1:.07;this.an[0]+=((this.mode?1:0)-this.an[0])*k;return{a:this.an,exp:1.10,ap:5,focus:1130,fog:[2300,4600],bloom:1.08,cam:Object.assign({},this.cam,{yaw:-.10+Math.sin(t*.06)*.09,pitch:.15+Math.sin(t*.047)*.015}),glow:[[.55,.50,3.2,3.2,[.060,.036,.022]],[.18,.72,2.6,2.6,[.034,.018,.070]],[.88,.55,2.4,2.2,[.010,.052,.044]]],bg:[.0110,.0095,.0195]}},
 pins:[{el:'#o-who',at:()=>{const l=OV.L[App.pages.overview.mode?6:12];return[l[0]+19,l[1]-2,l[2]+6]}},{el:'#o-much',at:()=>[70,158,0]},{el:'#o-whom',at:()=>{const d=App.pages.overview.mode?OV.door:OV.any;return[d[0],d[1]+42,d[2]]}}]
};
