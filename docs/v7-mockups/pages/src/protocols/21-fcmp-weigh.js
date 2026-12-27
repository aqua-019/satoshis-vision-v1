/* a picture for the page: one grain is one byte, all three balls packed equally tight */
App.pages.fweigh={hue:'#B99BFF',hue2:'#DCCBFF',cap:60000,still:1,aux:true,
 cam:Camera({yaw:0,pitch:.0,d:1500,tx:0,ty:0,tz:0,fov:17}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  vec3 d=p-q; if(kind<.5&&u_n.x>.5){d.xz=rot(u_t*.12)*d.xz;} p=q+d; float R=length(d), l=.35+.9*pow(max(0.,dot(normalize(d+1e-3),normalize(vec3(-.45,.75,.55)))),1.5), f=smoothstep(-1.,1.,d.z/max(aux,1.));
  if(kind<.5)c*=(.16+1.15*l)*(.16+1.0*f*f); else c*=.8; }`,
 build(G){const r=rng(5),V=[.80,.58,1.35],O=[1.35,.74,.30],C=[1.15,1.05,.92];
  const ball=(n,part,cx,est)=>{const g=11.2,m=Math.round(Math.cbrt(n/4.8)*10)/10,M=Math.ceil(m),R=m*g,cy=-176+R,pts=[];/* shells of evenly spaced grains, the same spacing in every ball */
    let sq=0;for(let k=1;k<=M;k++)sq+=k*k;let left=n;for(let k=M;k>=1;k--){const c=k===1?left:Math.min(left,Math.round(n*k*k/sq)),q=k/M*R;left-=c;for(let i=0;i<c;i++){const y=1-2*(i+.5)/c,w=Math.sqrt(1-y*y),a=i*2.399963+k*1.7;pts.push([Math.cos(a)*w*q,y*q,Math.sin(a)*w*q,k/M])}}
    const D=[-.50,.78,.38];pts.sort((a,b)=>(b[0]*D[0]+b[1]*D[1]+b[2]*D[2])-(a[0]*D[0]+a[1]*D[1]+a[2]*D[2]));
    pts.forEach((p,i)=>{const cut=part&&i<n-part,col=n<2000?O:cut?C:est?mix3(V,C,.35):V,o=cut?13:0;G.pt(cx+p[0]+D[0]*o,cy+p[1]+D[1]*o,p[2]+D[2]*o,mul(col,(est?.95:1.55)*(.30+.70*Math.pow(p[3],3))),est?2.5:3.0,0,r(),R,cx,cy,0)});
    if(est)for(let k=0;k<3;k++)for(let i=0;i<260;i++){if(i%10>5)continue;const a=i/260*6.283,q=R+15+k*8;G.pt(cx+Math.cos(a)*q,cy+Math.sin(a)*q,0,mul(V,.62-.2*k),1.5,1,r(),0,cx,cy,0)}
    for(let i=0;i<1500;i++){const a=r()*6.283,q=Math.sqrt(r())*R*1.7;G.pt(cx+Math.cos(a)*q,-186,Math.sin(a)*q*.9,mul(n<2000?O:V,.26*(1-q/(R*1.75))),1.7,1,r(),0,cx,-186,0)}};
  ball(1538,0,-446,0);ball(7600,6200,0,0);ball(14100,0,446,1)},
 state(t){return{exp:1.0,ap:0,focus:1500,fog:[4000,9000],bloom:.8,vig:.2,glow:[[.17,.80,10,3,[.030,.014,.004]],[.5,.72,6,2.4,[.020,.012,.045]],[.83,.68,5,2.2,[.016,.010,.038]]],bg:[.047,.047,.055]}},pins:[]};
