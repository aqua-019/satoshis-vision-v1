/* Monero and Bitcoin : two houses at night. One is made of glass, the other has curtains. Both are honest. */
const HX=[-78,356];
App.pages.bitcoin={hue:'#FFA04D',hue2:'#FFDDBE',cap:330000,still:8,mode:0,
 cam:Camera({yaw:-.02,pitch:.115,d:930,tx:22,ty:88,tz:0,fov:36}),
 glsl:`
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.6+1.6*fract(seed*7.3))+seed*60.)*u_mo; float past=u_a[0];
  if(kind<.5){ float gl=pow(max(0.,sin(p.x*.02+p.y*.026-u_t*.6)),26.); c*=(.75+.35*tw+1.6*gl); }                                                                 // glass and frames
  else if(kind<1.5){ c*=.80+.35*tw; }                                                                                                                         // people, table, coins
  else if(kind<2.5){ float w=sin(q.x*30.+sin(u_t*.35+q.y*4.)*.8+seed*.3); p.z+=w*3.2+sin(u_t*.5+q.y*5.+q.x*9.)*1.6; c*=(.42+.58*w)*(.8+.3*tw)*(.86+.16*sin(u_t*.7+aux*2.)); }      // curtains, lit from behind
  else if(kind<3.5){ float f=fract(u_t*.055+seed); p.y+=f*190.; p.x+=sin(f*5.+u_t*.3+seed*8.)*(6.+34.*f)+f*46.; p.z+=cos(f*4.+seed*11.)*22.*f; c*=sin(f*3.1416)*tw; size*=1.+2.2*f; }   // smoke
  else if(kind<4.5){ float w=fract(u_t*.10+q.x); float d=aux-w; float pu=gs(d,.03)+.5*exp(-max(0.,-d)*8.)*step(d,0.); c*=(.25+2.0*pu)*past; size*=1.+.7*gs(d,.03)*past; }          // where the coins have been
  else if(kind<5.5){ c*=mix(.10,1.,past)*tw; }                                                                                                                // the houses before this one
  else if(kind<6.5){ float f=fract(u_t*(.05+.04*fract(seed*3.))+seed*9.); p.y=mix(620.,-40.,f); p.x+=sin(u_t*.5+seed*50.)*16.+f*40.; p.z+=cos(u_t*.4+seed*31.)*12.; c*=(.5+.6*tw)*smoothstep(0.,.08,f)*smoothstep(1.,.94,f); }        // snow
  else { c*=.55+.6*tw; }
}`,
 build(G){const r=rng(2009),nz=noise3(4);this.an=new Float32Array(64);const OR=[1.5,.70,.24],WA=[1.6,.98,.46],IC=[.62,.82,1.10];
  const ln=(a,b,n,c,s,k,x=0)=>{for(let i=0;i<n;i++){const f=r();G.pt(a[0]+(b[0]-a[0])*f+(r()-.5)*1.1,a[1]+(b[1]-a[1])*f+(r()-.5)*1.1,a[2]+(b[2]-a[2])*f+(r()-.5)*1.1,mul(c,.55+.5*r()),s,k,r(),x)}};
  const W=118,D=84,H=128,R=86;
  /* a small standing figure */
  const man=(x,y,z,h,c,k,x2=0)=>{for(let i=0;i<620;i++){const t=r(),w=(t<.48?.13-.03*t:t<.78?.165-.05*(t-.48):t<.84?.05:.088*Math.sqrt(Math.max(.05,1-Math.pow((t-.92)/.08,2))))*h*Math.sqrt(r()),a=r()*6.283;G.pt(x+Math.cos(a)*w,y+t*h,z+Math.sin(a)*w*.62,mul(c,.40+.35*r()),1.35,k,r(),x2)}};
  for(let k=0;k<2;k++){const X=HX[k],fr=k?mul([.78,.66,.58],.62):OR,s=1.5;const P=(x,y,z)=>[X+x,y,z];
   const E=[[P(-W,0,D),P(W,0,D)],[P(-W,0,-D),P(W,0,-D)],[P(-W,0,-D),P(-W,0,D)],[P(W,0,-D),P(W,0,D)],[P(-W,H,D),P(W,H,D)],[P(-W,H,-D),P(W,H,-D)],[P(-W,H,-D),P(-W,H,D)],[P(W,H,-D),P(W,H,D)],[P(-W,0,D),P(-W,H,D)],[P(W,0,D),P(W,H,D)],[P(-W,0,-D),P(-W,H,-D)],[P(W,0,-D),P(W,H,-D)],[P(-W-10,H,D+8),P(0,H+R,D+8)],[P(W+10,H,D+8),P(0,H+R,D+8)],[P(-W-10,H,-D-8),P(0,H+R,-D-8)],[P(W+10,H,-D-8),P(0,H+R,-D-8)],[P(0,H+R,-D-8),P(0,H+R,D+8)],[P(-W-10,H,-D-8),P(-W-10,H,D+8)],[P(W+10,H,-D-8),P(W+10,H,D+8)]];
   E.forEach((e,ei)=>{if(k&&[1,2,3,5,6,7,10,11,14,15].includes(ei))return;const l=Math.hypot(e[1][0]-e[0][0],e[1][1]-e[0][1],e[1][2]-e[0][2]);ln(e[0],e[1],Math.round(l*(k?2.4:4.6)),fr,k?1.4:1.7,0)});
   /* roof tiles */
   for(let i=0;i<(k?15000:3600);i++){const u=r(),v=r(),sd=r()<.5?-1:1,row=Math.floor(v*11)/11;G.pt(X+sd*(W+10)*(1-v),H+R*v+(k?(v*11%1)*2.4:0),(-1+2*u)*(D+8),mul(k?[.40,.34,.44]:OR,k?(.30+.42*((v*11)%1)+(r()<.05?.4:0))*.72:.17),1.4,k?7:0,r())}
   if(!k){/* everything inside can be seen */
    for(let g=-2;g<=2;g++){ln(P(g*W/2.5,0,D),P(g*W/2.5,H,D),150,OR,1.2,0);ln(P(g*W/2.5,0,-D),P(g*W/2.5,H,-D),90,mul(OR,.6),1.1,0)}ln(P(-W,H*.5,D),P(W,H*.5,D),300,OR,1.2,0);
    for(let i=0;i<4200;i++)G.pt(X+(r()*2-1)*W,.5,(r()*2-1)*D,mul(WA,.12+.12*r()),1.3,1,r());
    for(let q=0;q<2;q++){man(X-52,1,14,80,[1.9,1.35,.80],1);man(X+52,1,8,76,[1.9,1.35,.80],1)}
    for(let i=0;i<1500;i++){const a=r()*6.283,q=Math.sqrt(r())*27;G.pt(X+Math.cos(a)*q,31+(r()-.5)*1.4,3+Math.sin(a)*q*.8,mul(WA,.55),1.4,1,r())}ln(P(0,0,3),P(0,31,3),160,WA,1.4,1);
    [[-13,5],[-3,8],[7,3],[15,6]].forEach(([dx,n])=>{for(let c=0;c<n;c++)for(let i=0;i<34;i++){const a=r()*6.283;G.pt(X+dx+Math.cos(a)*4.4,33+c*2.5,3+Math.sin(a)*3.6,[1.9,1.30,.42],1.5,1,r())}});
    for(let sh=0;sh<3;sh++){ln(P(-W+8,36+sh*26,-D+10),P(-W+92,36+sh*26,-D+10),160,WA,1.3,1);for(let j=0;j<9;j++){const n=2+(r()*7|0);for(let c=0;c<n;c++)for(let i=0;i<9;i++){const a=r()*6.283;G.pt(X-W+14+j*9+Math.cos(a)*3.2,39+sh*26+c*2.2,-D+10+Math.sin(a)*2.4,[1.7,1.1,.36],1.3,1,r())}}}
    for(let i=0;i<260;i++){const a=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h);G.pt(X+Math.cos(a)*q*5,104+h*5,3+Math.sin(a)*q*5,[2.1,1.6,.9],1.8,1,r())}G.pt(X,104,3,[1.6,1.15,.62],30,1,r());ln(P(0,109,3),P(0,H,3),50,WA,1.1,1)
   }else{/* walls, a door, windows with curtains */
    for(let i=0;i<4200;i++){const v=1-Math.sqrt(1-r()),u=r()*2-1,y=H+v*R;G.pt(X+u*W*(1-v),y,D+1,mul([.46,.40,.46],(.26+.24*nz(u*7,y*.08,1))*(((y%9)/9)*.35+.65)),1.45,7,r())}for(let i=0;i<17000;i++){const f=r()<.62,u=r()*2-1,y=r()*H,win=f&&y>38&&y<100&&(Math.abs(u*W+62)<30||Math.abs(u*W-62)<30),door=f&&Math.abs(u*W)<17&&y<72;if(win||door)continue;const br=((y%9)/9)*.35+.65;G.pt(f?X+u*W:X+(u<0?-W:W),y,f?D:(r()*2-1)*D,mul([.46,.40,.46],(.22+.22*nz(u*7,y*.08,1))*br),1.45,7,r())}
    for(const wx of [-62,62]){for(let i=0;i<9000;i++){const u=r(),v=r();G.pt(X+wx-30+u*60,38+v*62,D+1,mul(WA,(.62+.30*Math.sin(v*3.1))*(.55+.25*r())),1.75,2,r(),wx>0?1:0,u,v,0)}ln(P(wx-31,37,D+2),P(wx+31,37,D+2),130,[.9,.7,.5],1.4,0);ln(P(wx-31,101,D+2),P(wx+31,101,D+2),130,[.9,.7,.5],1.4,0);ln(P(wx-31,37,D+2),P(wx-31,101,D+2),130,[.9,.7,.5],1.4,0);ln(P(wx+31,37,D+2),P(wx+31,101,D+2),130,[.9,.7,.5],1.4,0);G.pt(X+wx,69,D+4,mul(WA,.32),92,2,r(),0,.5,.5,0)}
    for(let i=0;i<2600;i++)G.pt(X-17+r()*34,r()*72,D+1.5,mul([.70,.40,.26],.24+.12*r()),1.4,7,r());ln(P(-18,0,D+2),P(-18,73,D+2),110,[.9,.7,.5],1.3,0);ln(P(18,0,D+2),P(18,73,D+2),110,[.9,.7,.5],1.3,0);ln(P(-18,73,D+2),P(18,73,D+2),70,[.9,.7,.5],1.3,0);for(let i=0;i<70;i++)G.pt(X+11+(r()-.5)*2.4,35+(r()-.5)*2.4,D+4,[1.9,1.4,.7],1.5,0,r());
    for(let i=0;i<2400;i++){const a=r()*4|0,u=r()*2-1;G.pt(X+64+(a<2?u*11:(a-2.5)*22),H+22+r()*74,-10+(a<2?(a-.5)*22:u*11),mul([.52,.42,.46],.30+.25*r()),1.4,7,r())}for(let i=0;i<2600;i++)G.pt(X+64+(r()-.5)*10,H+96,-10+(r()-.5)*10,mul([.62,.62,.74],.11),4.5,3,r())}
   /* a pool of light on the snow */
   for(let i=0;i<(k?5200:8200);i++){const a=r()*6.283,q=Math.sqrt(r());G.pt(X+Math.cos(a)*q*(k?170:260),-1,D*.6+Math.sin(a)*q*(k?150:210),mul(k?WA:OR,(k?.13:.20)*(1-q)*(.5+r())),1.6,7,r())}
  }
  /* passers-by, and what they can say */
  [[-268,176,56],[-236,196,60],[88,214,58],[122,196,54],[186,226,56],[226,182,57],[520,190,58]].forEach(([x,z,h])=>man(x,-1,z,h,[.34,.36,.48],7));
  /* the coins' earlier houses */
  const OLD=[];for(let i=0;i<34;i++){const g=1+(i/7|0),x=HX[0]-250+(i%7)*(104+g*16)-g*46+(r()-.5)*56,z=-190-g*190+(r()-.5)*70,s=.40-.022*g;OLD.push([x,z,s,g]);const e=[[-W,0,W,0],[-W,H,W,H],[-W,0,-W,H],[W,0,W,H],[-W,H,0,H+R],[W,H,0,H+R]];e.forEach(([a,b,c,d])=>{for(let j=0;j<34;j++){const f=r();G.pt(x+(a+(c-a)*f)*s,(b+(d-b)*f)*s,z,mul(OR,1.25),1.7,5,r())}});for(let j=0;j<16;j++)G.pt(x+(r()-.5)*W*s,r()*H*s*.7,z,mul(WA,1.2),2.0,5,r());G.pt(x,H*s*.45,z,mul(WA,.42),26,5,r())}
  OLD.forEach((o,i)=>{const nx=o[3]===1?[HX[0]+(r()-.5)*70,20,-D]:(()=>{const c=OLD.filter(p=>p[3]===o[3]-1);const p=c[r()*c.length|0];return[p[0],10,p[1]]})();const n=120,s=r();for(let j=0;j<n;j++){const f=j/(n-1);G.pt(o[0]+(nx[0]-o[0])*f,10+(nx[1]-10)*f+Math.sin(f*3.1416)*34,o[1]+(nx[2]-o[1])*f,mul(OR,1.15),1.8,4,r(),f,s,0,0)}});
  /* snow on the ground, trees, snow in the air, stars */
  for(let i=0;i<42000;i++){const z=560-Math.pow(r(),1.0)*1700,x=(r()*2-1)*(900+(560-z)*.4)+80;G.pt(x,-3+nz(x*.006,z*.006,2)*9,z,mul(mix3([.44,.52,.76],[.70,.72,.92],nz(x*.02,z*.02,5)),.085+.15*r()),1.35,7,r())}
  for(let t=0;t<46;t++){const x=(r()*2-1)*1150+80,z=-240-r()*640;if(Math.abs(x-HX[0])<160&&z>-300)continue;const h=90+r()*130;for(let i=0;i<360;i++){const v=Math.pow(r(),.8),w=(1-v)*h*.27*(.65+.35*((v*7)%1)),a=r()*6.283;G.pt(x+Math.cos(a)*w,6+v*h,z+Math.sin(a)*w,mul([.26,.36,.44],.17+.16*r()),1.4,7,r())}}
  for(let i=0;i<5200;i++)G.pt((r()-.5)*1900,0,(r()-.5)*1300,mul([.86,.90,1.1],.22+.22*r()),1.6+r()*1.6,6,r());
  for(let i=0;i<4200;i++)G.pt((r()-.5)*4600,120+Math.pow(r(),.8)*1500,-1800-r()*500,mul(mix3([1,.94,.88],[.78,.86,1.2],r()),.11+1.15*Math.pow(r(),10)),1.6+r()*2,7,r())
 },
 state(t){const k=window.__film?.09:MANUAL?1:.06;this.an[0]+=((this.mode?1:0)-this.an[0])*k;const m=this.an[0];return{a:this.an,exp:1.12,ap:4,focus:880,fog:[2300,4600],bloom:1.08,cam:Object.assign({},this.cam,{yaw:-.02+Math.sin(t*.06)*.10-.10*m,pitch:.115+.20*m+Math.sin(t*.05)*.008,d:930+250*m,ty:88+52*m}),glow:[[.44,.55,2.6,2.6,[.075,.034,.012]],[.80,.58,3.2,3.0,[.046,.026,.014]],[.5,.05,1,2,[.010,.014,.032]]],bg:[.0095,.0115,.0195]}},
 pins:[{el:'#b-btc',at:()=>[HX[0]+6,214,92]},{el:'#b-xmr',at:()=>[HX[1]+62,101,90]}]
};
