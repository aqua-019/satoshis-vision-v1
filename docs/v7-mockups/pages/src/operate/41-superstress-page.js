/* the wind tunnel: the site's own model of a block under load, fed with the size and the check time of a real FCMP++ spend */
const PROOF=7.6, VMS=37, FLOORK=300, CAPK=1020, MEDK=510;
const wind=v=>{const u=v/100,d=55+Math.pow(u,1.5)*2400,med=Math.max(FLOORK,Math.min(d,MEDK)),b=Math.min(d,CAPK),o=b/med,pen=o>1?(o-1)**2*100:0,back=Math.max(0,d-CAPK),fee=1+Math.max(0,o-1)**2*6+(back?back/220:0);return{d,med,b,pen,back,fee,ver:b/PROOF*VMS/1000}};
const kbs=n=>n>=1000?(n/1000).toFixed(2)+' MB':Math.round(n)+' kB';
App.pages.superstress.init=function(root){const A=this;
 segs(root,'ap',v=>{A.sel=+v});
 $('#x-list',root).innerHTML=APPS.map((a,i)=>'<li style="--c:'+a[5]+'"><img alt="" src="'+(IMG['ap'+i]||'')+'"><div><h3>'+a[0]+' <span class="m">'+a[1]+'</span></h3><b>'+a[2]+'</b><p>'+a[3]+'</p></div><div><span class="m">Why it matters</span><p>'+a[4]+'</p><span class="need">Needs '+a[6]+'</span></div></li>').join('');
 $('#x-term',root).innerHTML=term('Another machine on your network',['$ xmrig -o umbrel.local:8888 -u "Rig Name" -p x','Points a miner at Superbrain']);copies(root);
 const cv=$('#x-cv',root),sl=$('#x-storm-in',root);let v=42;
 const draw=(t=0)=>{const m=wind(v),W=1300,H=372,q=Math.min(2,window.__pr||devicePixelRatio||1),c=cv.getContext('2d');cv.width=W*q;cv.height=H*q;c.scale(q,q);c.clearRect(0,0,W,H);const base=322,ph=9.4,cols=8,pw=9.2,N=12,gap=(W-150-196)/N,G=4,yOf=k=>base-k/G/cols*ph;
  const ln=(k,txt,col)=>{c.strokeStyle=col;c.setLineDash([5,6]);c.beginPath();c.moveTo(0,yOf(k)-1);c.lineTo(W,yOf(k)-1);c.stroke();c.setLineDash([]);c.fillStyle=col;c.font='500 12.5px "JetBrains Mono"';c.textAlign='right';c.fillText(txt,W-2,yOf(k)-8)};
  ln(CAPK,'the most a block can hold, '+kbs(CAPK),'rgba(255,122,142,.85)');ln(m.med,'median, '+kbs(m.med),'rgba(255,210,94,.8)');
  for(let i=0;i<N;i++){const h=40000-i,rn=rng(h*7+3),j=1+(rn()-.5)*.36,dm=Math.max(12,m.d*j),w=Math.min(dm,CAPK),hit=dm>CAPK,n=Math.round(w/G),x=150+i*gap;
   for(let g=0;g<n;g++){const a=g%cols,b=Math.floor(g/cols),X=x+a*pw,Y=base-(b+.5)*ph,z=.62+.38*rn();c.globalAlpha=z*(i?Math.max(.42,1-i*.045):1);c.fillStyle=hit?(b*ph>base-yOf(MEDK)?'#FF7A8E':'#E79BFF'):(b*G*cols>m.med?'#FFB2F6':'#D98BFF');c.beginPath();c.arc(X,Y,3.5,0,6.3);c.fill()}c.globalAlpha=1;
   c.textAlign='left';c.fillStyle='rgba(245,239,230,.86)';c.font='500 13px "JetBrains Mono"';c.fillText('#'+h,x-4,base+20);c.fillStyle='rgba(245,239,230,.6)';c.fillText(kbs(w),x-4,base+38)}
  /* what waits outside */
  const wt=Math.min(900,Math.round((m.back+m.d*.16)/G)),rn=rng(9);for(let g=0;g<wt;g++){const a=rn()*6.283,r=Math.sqrt(rn())*(18+Math.sqrt(wt)*2.1),X=62+Math.cos(a)*r*.8,Y=214+Math.sin(a)*r;if(X<4)continue;c.globalAlpha=.35+.5*rn();c.fillStyle=m.back?'#FF7A8E':'#D98BFF';c.beginPath();c.arc(X,Y,2.6,0,6.3);c.fill()}c.globalAlpha=1;c.fillStyle='rgba(245,239,230,.6)';c.font='500 13px "JetBrains Mono"';c.fillText('waiting',30,base+20);
  $('#x-st',root).innerHTML=[['Next block',kbs(m.b)],['Cost to the miner',m.pen.toFixed(m.pen<10?1:0)+'%','of the reward'],['Fees',m.fee.toFixed(1)+'×','the lowest fee'],['Left waiting',m.back?kbs(m.back):'nothing'],['Time to check it',m.ver.toFixed(1)+' s','of 120']].map(a=>'<li><span class="m">'+a[0]+'</span><b>'+a[1]+'</b>'+(a[2]?'<p>'+a[2]+'</p>':'')+'</li>').join('');
  $('#x-sv',root).textContent=v+' of 100';$('#x-say',root).textContent=m.back?'More arrives than fits. The rest waits, and fees bid against each other.':m.pen>0?'It holds. Bigger blocks cost the miner a part of the reward.':'Quiet. Everything fits in the next block.'};
 sl.oninput=()=>{v=+sl.value;draw()};A.enter=draw;draw();A.wv=x=>{v=x;sl.value=x;draw()};
};
