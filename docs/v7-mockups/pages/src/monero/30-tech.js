/* Tech : a payment of 1,533 bytes taken apart. One cell is one byte. */
const OPN='Counters, types and the fee',BY=[ // name, bytes, group, in the real order of the transaction
 [OPN,6,'o'],['16 references to earlier outputs',42,'s','off'],['Key image, so nothing is spent twice',32,'s','ki'],[OPN,5,'o'],['Two one-time keys',64,'r','keys'],['Two view tags',2,'r','tags'],[OPN,1,'o'],['Transaction key and payment ID',44,'r','extra'],[OPN,6,'o'],['Two amounts, encrypted',16,'a'],['Two commitments to the amounts',64,'a'],[OPN,3,'o'],['Range proof, Bulletproofs+',640,'a'],['Ring signature, CLSAG',576,'s'],['Commitment of the ring',32,'s']];
const BV=(()=>{const r=rng(153),o=[...TXB.open];return BY.map(b=>b[3]?TXB[b[3]]:b[2]==='o'?o.splice(0,b[1]):Array.from({length:b[1]},()=>r()*256|0))})();
const GR3={s:['Who paid','#B99BFF',682],a:['How much','#FFC46B',720],r:['To whom','#6FE8C4',110],o:['In the open','#F5EFE6',21]};
App.pages.tech={hue:'#FFC46B',hue2:'#FFE9C8',cap:220000,still:9,mode:1,sel:null,
 cam:Camera({yaw:-.62,pitch:.46,d:1190,tx:-112,ty:16,tz:0,fov:34}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.80+.40*sin(u_t*(.5+1.5*fract(seed*7.3))+seed*60.)*u_mo; float m=u_a[0];
  if(kind<1.5){ float k=clamp(m*1.7-.7*fract(seed*13.7),0.,1.); k=k*k*(3.-2.*k); vec3 A=q; vec3 mid=mix(A,p,k); mid.y+=sin(k*3.1416)*34.*(fract(seed*5.3)-.3); p=mid; float sc=mod(u_t*70.,900.)-260.; float s=gs(p.y-sc,11.); float s2=gs(mod(p.x+p.z*.6+u_t*90.+aux*170.,760.)-380.,16.)*.7; float v=.62+.55*fract(seed*31.7); c*=(kind<.5?1.:.30)*v*(.75+.4*tw)*(1.+3.*s*m+1.8*s2)*(1.+u_a[4+int(aux+.5)]*1.5)*mix(1.,.30,u_a[8]*(1.-u_a[4+int(aux+.5)])); }                                   // the cells
  else if(kind<2.5){ float f=fract(u_t*.22+seed); p.y=mix(p.y,q.y,f); c*=sin(f*3.1416)*m*tw; }                                              // threads between the plates
  else if(kind<3.5){ p+=vec3(sin(u_t*.07+seed*40.),cos(u_t*.05+seed*31.),sin(u_t*.06+seed*17.))*14.; c*=tw; }
  else { c*=.4+.8*tw; }
}`,
 build(G){const r=rng(1533);this.an=new Float32Array(64);this.an[0]=1;const P=14.6,W=38,Y={s:-190,a:-40,r:112,o:196},id={s:0,a:1,r:2,o:3},hex=k=>hexl(GR3[k][1],1.5);this.C=[];let n=0;const cnt={s:0,a:0,r:0,o:0},rows={s:18,a:19,r:3,o:1};
  BY.forEach(([nm,b,g],bi)=>{const base=hex(g),shade={'Ring signature, CLSAG':.80,'Range proof, Bulletproofs+':.80}[nm]||1.35;for(let j=0;j<b;j++){const i=cnt[g]++,w=g==='o'?21:W,u=i%w,v=Math.floor(i/w),x=(u-(w-1)/2)*P,z=(v-(rows[g]-1)/2)*P,y=Y[g];/* together: one brick of four layers */const k=n++,L=k/384|0,q=k%384,X=(q%24-11.5)*P,Z=(Math.floor(q/24)-7.5)*P,YY=(L-1.5)*P*1.9,bv=BV[bi][j]/255,h=4+bv*40,seed=r(),col=mul(base,shade*.60),hw=P*.33;this.C.push([x,y,z,g]);
   const put=(a,yy,c2,k2,sz,kd)=>G.pt(x+a*hw,y+yy,z+c2*hw,mul(col,k2),sz,kd,seed,id[g],X+a*hw,YY+yy*.5,Z+c2*hw);
   for(const [a,c2] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const m=Math.max(2,Math.round(h/3.2));for(let e=0;e<m;e++)put(a,e/m*h,c2,.35+.55*e/m,1.3,0)}
   for(let e=0;e<30;e++){const s=r()*4,t=r()*2-1;put(s<1?t:s<2?t:s<3?-1:1,h,s<1?-1:s<2?1:t,1.25,1.5,0)}for(let e=0;e<12;e++)put(r()*2-1,h,r()*2-1,.95,1.9,0);for(let e=0;e<9;e++)put(r()*2-1,0,r()*2-1,1.1,2.6,1)}});
  const cs=this.C;for(let i=0;i<2600;i++){const a=cs[r()*cs.length|0],b=cs[r()*cs.length|0];if(a[3]===b[3]||Math.hypot(a[0]-b[0],a[2]-b[2])>120)continue;G.pt(a[0],a[1],a[2],mul(hex(a[3]),.55),1.6,2,r(),0,0,b[1],0)}
  for(let i=0;i<20000;i++){const a=r()*6.283,R=120+Math.pow(r(),.6)*900;G.pt(Math.cos(a)*R,-262+(r()-.5)*4,Math.sin(a)*R,mul([.50,.42,.34],.14*Math.exp(-R/520)+.02),1.3,4,r(),0)}
  for(let i=0;i<3200;i++)G.pt((r()-.5)*1500,(r()-.5)*760,(r()-.5)*1100,mul(mix3([.9,.72,.45],[.55,.5,.9],r()),.05+.10*r()),1.4+r()*3,3,r(),0);
  for(let i=0;i<3600;i++)G.pt((r()-.5)*4400,(r()-.35)*2400,-1700-r()*700,mul(mix3([1,.92,.82],[.75,.85,1.2],r()),.11+1.1*Math.pow(r(),10)),1.5+r()*2,4,r(),0);
 },
 state(t){const A=this.an,k=window.__film?.07:MANUAL?1:.05,s={s:0,a:1,r:2,o:3}[this.sel];A[0]+=((this.mode?1:0)-A[0])*k;for(let i=0;i<4;i++)A[4+i]+=((i===s?1:0)-A[4+i])*.12;A[8]+=((s===undefined?0:1)-A[8])*.12;return{a:A,exp:1.08,ap:5,focus:1130,fog:[2200,4400],bloom:1.06,cam:Object.assign({},this.cam,{yaw:-.62+Math.sin(t*.11)*.34,pitch:.46+Math.sin(t*.07)*.06}),glow:[[.62,.50,2.6,2.6,[.050,.032,.016]],[.62,.74,2.8,2.6,[.026,.014,.052]],[.62,.22,3,3,[.006,.028,.022]]],bg:[.0105,.0090,.0130]}},
 pins:[{el:'#e-s',at:()=>[-268,-172,70],show:()=>App.pages.tech.mode===1},{el:'#e-a',at:()=>[276,-16,20],show:()=>App.pages.tech.mode===1},{el:'#e-r',at:()=>[270,132,0],show:()=>App.pages.tech.mode===1},{el:'#e-o',at:()=>[-60,206,0],show:()=>App.pages.tech.mode===1}]
};
