/* The five together : each page's own scene, small, in one dark space, and the light that runs between them */
const OP={ser:[-440,-196,150],fcmp:[-62,92,-90],jam:[30,-226,130],car:[446,-262,60],cup:[640,-24,-160],gate:[330,158,-60]};
App.pages.protocols={hue:'#FF8C3B',hue2:'#FFD9B8',cap:330000,still:7,
 cam:Camera({yaw:0,pitch:.045,d:1500,tx:0,ty:0,tz:0,fov:34}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.4*sin(u_t*(.6+1.5*fract(seed*7.3))+seed*60.)*u_mo;
  if(kind<.5){ vec3 d=p-q; d.xz=rot(sin(u_t*.17+q.x*.01)*.30)*d.xz; p=q+d+vec3(0.,sin(u_t*.5+q.x*.013)*4.,0.); c*=.8+.25*tw; }                                  // the bodies
  else if(kind<1.5){ vec3 d=p-q; d.xz=rot(sin(u_t*.17+q.x*.01)*.30)*d.xz; p=q+d+vec3(0.,sin(u_t*.5+q.x*.013)*4.,0.); float a=fract(u_t*.12+seed); c*=.7+3.2*gs(aux-a,.05); }   // branches with their pulses
  else if(kind<2.5){ float a=fract(u_t*.075+seed), pu=gs(aux-a,.03)+.5*gs(aux-a+.05,.05); float dash=q.x>.5?step(.42,fract(aux*q.x+u_t*.12)):1.; vec3 o=vec3(fract(seed*17.3)-.5,fract(seed*37.7)-.5,fract(seed*71.1)-.5); p+=o*q.y; c*=(.42+2.6*pu*q.z)*dash; }   // the paths
  else if(kind<3.5){ float b=.85+.15*sin(u_t*1.2+aux*12.); c*=b*(.7+.45*tw); }                                                                                      // the gate
  else if(kind<4.5){ float f=fract(aux+u_t*.05); p=mix(p,q,f); c*=sin(f*3.1416)*tw; }                                                                                // the light inside it
  else { p+=vec3(sin(u_t*.05+seed*40.),cos(u_t*.04+seed*31.),sin(u_t*.045+seed*17.))*24.; c*=tw; }
}`,
 build(G){const r=rng(51),V=[.80,.62,1.5],GN=[.36,1.2,.70],OR=[1.6,.72,.26],CY=[.45,1.05,1.35],KEY=[-.50,.62,.60],nm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},dt=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],K=nm(KEY);
  const take=(id,n,fn)=>{const g=Geo(App.pages[id].cap||200000),P=App.pages[id],keep={addr:P.addr,L:P.L};P.build(g);if(keep.addr){P.addr=keep.addr;P.L=keep.L}for(let i=0;i<g.n;i++){const k=g.K[i*4];fn(k,[g.P[i*3],g.P[i*3+1],g.P[i*3+2]],[g.Q[i*3],g.Q[i*3+1],g.Q[i*3+2]],[g.C[i*3],g.C[i*3+1],g.C[i*3+2]],g.K[i*4+1],g.K[i*4+2],g.K[i*4+3],i)}};
  const put=(at,s,ry,p,c,size,kind,seed,aux)=>{const cs=Math.cos(ry),sn=Math.sin(ry),x=p[0]*s,y=p[1]*s,z=p[2]*s;G.pt(at[0]+x*cs+z*sn,at[1]+y,at[2]-x*sn+z*cs,c,size,kind,seed,aux,...at)};
  /* FCMP++ : the tree on its sea */
  take('fcmp',0,(k,p,q,c,sd,ax,sz,i)=>{const d=[p[0]-180,p[1]-250,p[2]+140],R=Math.hypot(d[0],d[2]);if(k===0){if(R<760&&i%4===0){const e=1-R/760;put(OP.fcmp,.265,0,d,mul(c,.95*e),1.15,0,sd,0)}}else if(k===1){if(i%2===0&&ax>=0)put(OP.fcmp,.265,0,d,mul(c,.85),1.0,1,sd,ax)}else if(k===2)put(OP.fcmp,.265,0,d,mul(c,.8),sz>3?sz*.42:1.0,0,sd,0);else if(k===9)put(OP.fcmp,.265,0,d,mul(c,.75),sz>10?11:1.05,0,sd,0)});
  /* Jamtis : the lock */
  take('jamtis',0,(k,p,q,c,sd,ax,sz,i)=>{if(k>1&&k!==9)return;if(p[1]<-200)return;const n=nm([0,p[1],p[2]]),f=Math.max(0,n[2]);if(k===0){if(f<.05)return;const h=sm(.965,.995,n[2]);put(OP.jam,.232,-.42,p,mul(c,.20+.45*f+2.6*h),h>.5?1.25:1.0,0,sd,0)}else if(k===1){if(i%2)return;put(OP.jam,.232,-.42,p,mul(c,.12+.55*f+.9*Math.pow(1-Math.abs(n[2]),3)),1.0,0,sd,0)}else if(i%2===0&&Math.abs(p[0])<668)put(OP.jam,.232,-.42,p,mul(c,.7),1.0,0,sd,0)});
  /* Seraphis : the broken planet */
  take('seraphis',0,(k,p,q,c,sd,ax,sz,i)=>{if(k<3){if(i%3)return;const lv=k>0,h=(sd*13.7)%1,e=lv?1.26+.35*ax:1.05+.11*h,w=[q[0]*e+(p[0]-q[0])*(lv?.8:1),q[1]*e+(p[1]-q[1])*(lv?.8:1),q[2]*e+(p[2]-q[2])*(lv?.8:1)],n=nm(q),f=n[2],s=(.12+.9*sm(-.15,.55,f))*(.45+1.2*Math.pow(Math.max(0,dt(n,K)),1.3));put(OP.ser,.36,0,w,mul(c,s),1.05,0,sd,0)}else if(k===4&&i%2===0)put(OP.ser,.36,0,p,mul(c,.8),1.05,0,sd,0)});
  /* Carrot : the vault door */
  take('carrot',0,(k,p,q,c,sd,ax,sz,i)=>{const d=[p[0]-VC[0],p[1]-VC[1],p[2]];if(k<2){if(k===0&&ax>.5&&i%4)return;if(i%2&&k===0)return;const n=q,f=Math.max(0,n[2]),sp=Math.pow(Math.max(0,dt(n,nm([K[0],K[1],K[2]+1]))),22),a=Math.atan2(d[1],d[0]),br=ax*Math.pow(Math.abs(Math.cos(a-1.05)),14);put(OP.car,.315,-.30,d,mul(c,.14+.6*f*Math.max(0,dt(n,K))+1.8*sp*(1-ax)+.9*br+.5*Math.pow(1-f,3)*(1-ax)),1.05,0,sd,0)}else if(k===3)put(OP.car,.315,-.30,d,mul(c,1.25),1.2,0,sd,0);else if(k===8&&p[2]<9&&Math.hypot(d[0],d[1])<312&&Math.hypot(d[0],d[1])>268)put(OP.car,.315,-.30,d,mul(c,1.2),1.0,0,sd,0)});
  /* Cuprate : the two engines */
  {const z=nm(EX),x=nm([z[2],0,-z[0]]),y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];take('cuprate',0,(k,p,q,c,sd,ax,sz,i)=>{if(k>1||i%3)return;const e=ax>.5?1:0,C=e?[-60,-150,60]:[60,150,0],tr=v=>[x[0]*v[0]+y[0]*v[1]+z[0]*v[2],x[1]*v[0]+y[1]*v[1]+z[1]*v[2],x[2]*v[0]+y[2]*v[1]+z[2]*v[2]],w=tr(p),n=tr(q),E=[0,.04,1];let nn=n;if(dt(n,E)<0&&k===1)nn=n.map(v=>-v);const f=Math.max(0,dt(nn,E)),d=Math.max(0,dt(nn,K)),sp=Math.pow(Math.max(0,dt(nn,nm([K[0],K[1]+.04,K[2]+1]))),16);put(OP.cup,.34,0,[w[0]+C[0],w[1]+C[1],w[2]+C[2]],mul(c,.10+.7*d+2.2*sp+.4*Math.pow(1-f,3)),1.0,0,sd,0)})}
  /* the paths */
  const path=(a,m,b,ca,cb,n,o={})=>{for(let j=0;j<(o.k||3);j++){const s=r();for(let i=0;i<=n;i++){const f=i/n,u=1-f;G.pt(a[0]*u*u+m[0]*2*u*f+b[0]*f*f,a[1]*u*u+m[1]*2*u*f+b[1]*f*f,a[2]*u*u+m[2]*2*u*f+b[2]*f*f,mul(mix3(ca,cb,sm(.1,.8,f)),(o.b||.62)*Math.sin(Math.min(1,f*9+.05)*1.57)*Math.sin(Math.min(1,(1-f)*9+.05)*1.57)),1.35,2,s,f,o.d||0,j?6:0,o.p===undefined?1:o.p)}}};
  const g=OP.gate;path([OP.ser[0]+50,OP.ser[1]+86,OP.ser[2]],[-350,60,40],[OP.fcmp[0]-150,OP.fcmp[1]-40,OP.fcmp[2]+40],OR,V,420);path([OP.ser[0]+96,OP.ser[1]-14,OP.ser[2]],[-250,-330,190],[OP.jam[0]-172,OP.jam[1]-14,OP.jam[2]+40],OR,GN,360);
  path([OP.fcmp[0]+44,OP.fcmp[1]+74,OP.fcmp[2]],[160,240,-60],[g[0]-14,g[1]+10,g[2]],V,[1.4,1.1,1.4],380,{k:5,b:.72});path([OP.jam[0]+130,OP.jam[1]+42,OP.jam[2]-30],[250,-150,40],[g[0]-6,g[1]-40,g[2]],GN,GN,360,{d:17,b:.8});
  path([OP.car[0]-92,OP.car[1]+16,OP.car[2]+30],[300,-330,130],[OP.jam[0]+166,OP.jam[1]-30,OP.jam[2]+30],CY,CY,200,{d:9,b:.42,p:.25,k:2});
  /* the gate: the next fork */
  for(let i=0;i<13000;i++){const a=r()*6.283,b=r()*6.283,R=104+6*Math.cos(b),x=Math.cos(a)*R,y=Math.sin(a)*R,z=6*Math.sin(b),cs=Math.cos(.95),sn=Math.sin(.95);G.pt(g[0]+x*cs+z*sn,g[1]+y,g[2]-x*sn+z*cs,mul([1.55,.86,.42],.30+.42*Math.max(0,Math.cos(b-1.2))),1.2,3,r(),a/6.283)}
  for(const [R,k] of [[118,.5],[126,.3],[92,.35]])for(let i=0;i<760;i++){const a=i/760*6.283;if(Math.floor(i/12)%5===4)continue;const x=Math.cos(a)*R,cs=Math.cos(.95),sn=Math.sin(.95);G.pt(g[0]+x*cs,g[1]+Math.sin(a)*R,g[2]-x*sn,mul([1.55,.86,.42],k),1.15,3,r(),i/760)}
  for(let i=0;i<5200;i++){const a=r()*6.283,R=98*Math.sqrt(r()),x=Math.cos(a)*R,cs=Math.cos(.95),sn=Math.sin(.95),e=[g[0]+x*cs,g[1]+Math.sin(a)*R,g[2]-x*sn];G.pt(...e,mul([1.5,.95,.62],.20),1.3,4,r(),r(),e[0]+46*sn,e[1],e[2]+46*cs)}
  for(let i=0;i<4200;i++)G.pt((r()*2-1)*1500,(r()*2-1)*700,r()*1700-1300,mul([1,.9,.86],.09+.42*Math.pow(r(),7)),1.1+r()*1.8,9,r());
 },
 state(t){return{exp:1.1,ap:8,focus:1450,fog:[2300,4400],bloom:.95,cam:Object.assign({},this.cam,{yaw:Math.sin(t*.08)*.055,pitch:.045+Math.sin(t*.06)*.018}),
  glow:[[.44,.40,6,1.4,[.030,.021,.066]],[.53,.78,8,2,[.004,.034,.018]],[.21,.77,8,1,[.052,.020,.005]],[.80,.50,4,1,[.022,.013,.007]]],bg:[.0145,.0130,.0160]}},
 tick(){const V=App.V,L=this.tags||(this.tags=[['fcmp',[OP.fcmp[0]-62,OP.fcmp[1]-104,OP.fcmp[2]]],['jamtis',[OP.jam[0]-96,OP.jam[1]-44,OP.jam[2]]],['seraphis',[OP.ser[0]-196,OP.ser[1]+158,OP.ser[2]]],['carrot',[OP.car[0]-20,OP.car[1]+158,OP.car[2]]],['cuprate',[OP.cup[0]-30,OP.cup[1]+190,OP.cup[2]]],['gate',[OP.gate[0]-62,OP.gate[1]+204,OP.gate[2]]]].map(a=>[$('#o-'+a[0]),a[1]]));if(innerWidth<900)return;L.forEach(([e,p])=>{const s=V.proj(...p);if(s)e.style.transform='translate('+s[0].toFixed(1)+'px,'+s[1].toFixed(1)+'px)'})},
 init(root){
  $('#o-tags',root).innerHTML=Object.keys(NAME).map(k=>'<a class="otag" id="o-'+k+'" href="#'+k+'" style="--c:'+HUE[k]+'"><b>'+NAME[k]+'</b><span class="m">'+esc(PR[k].state)+'</span></a>').join('')+'<span class="otag" id="o-gate" style="--c:#FFC79E"><b>The next fork</b><span class="m">'+esc(F.phases.find(p=>p.next).state)+'</span></span>';
  $('#o-all',root).innerHTML='<div class="oth five">'+Object.keys(NAME).map(k=>'<a class="ocard" href="#'+k+'" style="--hue:'+HUE[k]+'"><img alt="" src="'+(IMG[k]||'')+'"><span class="m">'+esc(PR[k].state)+'</span><b>'+NAME[k]+'</b><p>'+esc(PR[k].line)+'</p></a>').join('')+'</div>';
  const D=App.pages.ogates,W=1328,H=520,V=camMat(D.cam,W,H),PH=F.phases;$('#o-ph',root).innerHTML=PH.map((p,i)=>{const s=V.proj(GX[i],-128*GS[i]-26,GZ[i]);return '<li style="left:'+(s[0]/W*100).toFixed(2)+'%;top:'+(s[1]/H*100).toFixed(2)+'%;--c:'+['#7CF0B4','#FFB070','#C9B2FF','rgba(245,239,230,.62)'][i]+'"><span class="m">'+esc(p.state)+'</span><b>'+esc(p.fork)+'</b><p>'+esc(p.brings)+'</p></li>'}).join('')}
};
/* a picture for the page: the forks as four gates on one road */
const GX=[-430,-112,214,520],GZ=[200,20,-240,-560],GS=[1,1.12,1,1];
App.pages.ogates={hue:'#FF8C3B',hue2:'#FFD9B8',cap:120000,still:1,aux:true,cam:Camera({yaw:.06,pitch:.13,d:1500,tx:0,ty:-34,tz:0,fov:20.6}),
 glsl:`void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ c*=.62+.62*fract(seed*91.7); }`,
 build(G){const r=rng(17),nz=noise3(9),C=[[.42,1.45,.80],[1.7,.80,.30],[.80,.64,1.5],[.70,.68,.66]],K=[.62,1.0,.46,.30];
  const road=f=>{const i=Math.min(2,Math.floor(f*3)),u=f*3-i,g=k=>[GX[k],-128*GS[k],GZ[k]],P=[i?g(i-1):[-900,-128,420],g(i),g(i+1),i<2?g(i+2):[760,-128,-900]];return [0,1,2].map(j=>.5*((2*P[1][j])+(-P[0][j]+P[2][j])*u+(2*P[0][j]-5*P[1][j]+4*P[2][j]-P[3][j])*u*u+(-P[0][j]+3*P[1][j]-3*P[2][j]+P[3][j])*u*u*u))};
  for(let k=0;k<4;k++){const R=128*GS[k],yw=.72-.10*k,cs=Math.cos(yw),sn=Math.sin(yw),at=(x,y,z,c,s)=>G.pt(GX[k]+x*cs+z*sn,y,GZ[k]-x*sn+z*cs,c,s,0,r());
   for(let i=0;i<11000;i++){const a=r()*6.283,b=r()*6.283,q=R+7*Math.cos(b);if(k===3&&Math.floor(a*9)%2)continue;at(Math.cos(a)*q,Math.sin(a)*q,7*Math.sin(b),mul(C[k],K[k]*(.25+.6*Math.max(0,Math.cos(b-1.1)))),1.2)}
   for(const [d,w] of [[14,.45],[22,.25]])for(let i=0;i<900;i++){const a=i/900*6.283;if(k&&Math.floor(i/14)%4===3)continue;at(Math.cos(a)*(R+d),Math.sin(a)*(R+d),0,mul(C[k],K[k]*w),1.15)}
   for(let i=0;i<(k===0?6500:k===1?5200:1500);i++){const a=r()*6.283,q=(R-6)*Math.sqrt(r());at(Math.cos(a)*q,Math.sin(a)*q,(r()-.5)*4,mul(C[k],K[k]*.16*(.4+nz(q*.03,a*2,k))),1.4)}}
  for(let j=0;j<9;j++)for(let i=0;i<1500;i++){const f=i/1500,p=road(f),w=(j-4)*9,c=f<.33?mix3(C[0],C[1],f*3):f<.66?mix3(C[1],C[2],f*3-1):mix3(C[2],C[3],f*3-2);if(f>.36&&Math.floor(i/(f>.68?7:11))%2)continue;G.pt(p[0]+w*.7,p[1],p[2]+w,mul(c,(f<.02?.9:f<.36?.55:.30)*(1-Math.abs(j-4)*.13)),1.3,0,r())}
  for(let i=0;i<26000;i++){const x=(r()*2-1)*1000,z=520-r()*1700;G.pt(x,-150-3*nz(x*.01,z*.01,1),z,mul([.9,.62,.46],.05+.12*r()),1.1,0,r())}
  for(let i=0;i<900;i++)G.pt((r()*2-1)*1000,r()*420-120,r()*900-900,mul([1,.9,.86],.10+.4*Math.pow(r(),6)),1.1+r()*1.4,0,r())},
 state(t){return{exp:1.15,ap:6,focus:1470,fog:[2000,3000],bloom:.95,vig:.4,glow:[[.17,.55,5,1.4,[.004,.032,.016]],[.41,.50,5,1.3,[.046,.020,.006]],[.66,.42,6,1.4,[.018,.012,.040]]],bg:[.0165,.0150,.0165]}},pins:[]};
