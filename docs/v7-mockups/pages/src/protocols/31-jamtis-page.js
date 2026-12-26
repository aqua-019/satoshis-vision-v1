
/* the same small wallet, seen with each level of access */
const PANE={gen:['Makes addresses','xmr1m KCwPN …','xmr1m 7TqLe …','xmr1m Zu4Hd …']};
function panes(list){const H='<i class="hid"></i>';return '<div class="panes">'+list.map((q,i)=>{const s=q.see,row=(a,b,c)=>'<li class="'+(c||'')+'"><span>'+a+'</span><b>'+b+'</b></li>';
  const body=s==='gen'?'<ul>'+row('Address 1','xmr1m KCwPN…')+row('Address 2','xmr1m 7TqLe…')+row('Address 3','xmr1m Zu4Hd…')+row(H,H,'off')+'</ul>'
   :'<ul>'+row(s==='find'?'Likely yours':'Received',s==='find'?H:'+1.250','in')+row(s==='find'?'Likely yours':'Received',s==='find'?H:'+0.400','in')+(s==='all'||s==='master'?row('Sent','−0.800','out')+row('Change','+0.449','ch'):row(H,H,'off')+row(H,H,'off'))+'</ul>';
  return '<li class="pane" style="--k:'+(i/(list.length-1))+'"><div class="scr"><div class="bal"><span class="m">Balance</span><b>'+(s==='all'||s==='master'?'0.849 XMR':H)+'</b></div>'+body+'<span class="send'+(s==='master'?' on':'')+'">'+(s==='master'?'Send':'Can’t spend')+'</span></div><span class="m hue">Level '+(i+1)+'</span><h3>'+esc(q.name)+'</h3><p>Can '+esc(q.can)+'.</p>'+(q.cannot?'<p class="no">Can’t '+esc(q.cannot)+'.</p>':'')+'</li>'}).join('')+'</div>'}
const listOf=(ids)=>'<ul class="aud">'+ids.map(id=>F.decisions.find(d=>d.id===id)).filter(Boolean).map(d=>'<li class="'+d.state+'"><i></i><p><b>'+esc(d.title)+'</b> '+esc(d.text)+'</p><span class="src">'+esc(d.by)+' · '+src(d.links.slice(0,1))+'</span></li>').join('')+'</ul>';
App.pages.jamtis.init=function(root){const J=PR.jamtis,A=this;A.build0=A.build0||0;
 const P=[['Header',0,5,'c0',J.parts[0].text],['Checksum',5,22,'c1',J.parts[1].text],['Address tag',27,22,'c2',fig('jamtis','tag').value+', '+fig('jamtis','tag').note],['Spend key',49,66,'c3','48 bytes, a new one for each address'],['Exchange key',115,66,'c4','48 bytes, for the shared secret of a payment'],['Exchange key',181,66,'c5','48 bytes, for the shared secret of a payment']];
 const cell=(i)=>'<button type="button" data-i="'+i+'" aria-label="Character '+(i+1)+'"></button>';
 $('#j-map',root).innerHTML=P.map(p=>{let o='';for(let i=0;i<p[2];i++){const k=p[1]+i;if(k%5===0&&i)o+='<i></i>';o+=cell(k)}return '<div class="jm '+p[3]+'"><div><b>'+p[0]+'</b><small>'+p[2]+' characters</small></div><div class="chs">'+o+'</div><p>'+esc(p[4])+'</p></div>'}).join('');
 $('#j-big',root).innerHTML=Array.from({length:6},(_,g)=>'<span>'+Array.from({length:5},()=>'<b></b>').join('')+'</span>').join('');
 A.cells=$$('#j-map button',root).sort((a,b)=>a.dataset.i-b.dataset.i);A.big=$$('#j-big b',root);
 A.enter=()=>{A.cells.forEach((c,i)=>{if(!c.textContent)c.textContent=A.addr[i]})};
 A.cells.forEach((c,i)=>{if(i<27){c.tabIndex=-1;c.disabled=true}else c.onclick=()=>A.turn(i)});
 $('#j-turn',root).onclick=()=>A.turn();
 $('#j-panes',root).innerHTML=panes(J.tiers.map((t,i)=>Object.assign({see:['gen','find','view','all','master'][i]},t)));
 $('#j-dec',root).innerHTML=listOf(['jamtis-instead-of-carrot','key-images-get-their-own-tag','address-tags-use-aes-192','self-payment-check','accounts-and-uuid-address-indices']);
};
/* a picture for the page: 65,536 dots, one for each output of somebody else, and the one that looks like yours by chance */
App.pages.jtag={hue:'#7CF0B4',hue2:'#C9FFE2',cap:80000,still:1,aux:true,cam:Camera({yaw:.62,pitch:.30,d:1500,tx:0,ty:36,tz:0,fov:22}),
 glsl:`void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ if(kind<.5){float w=sin(p.x*.012+1.3)*sin(p.z*.010)*8.; p.y+=w; float d=length(p.xz-q.xz); c*=.30+.55*fract(seed*91.7)*fract(seed*37.1)+1.6*gs(d,46.); } else if(kind<1.5){ c*=.8; } }`,
 build(G){const r=rng(9),M=[.30,1.0,.62],O=[1.6,.80,.30],n=256,g=5.0,hx=64,hz=30;for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=(a-127.5)*g,z=(b-127.5)*g;if(a===152&&b===150){const y=Math.sin(x*.012+1.3)*Math.sin(z*.010)*8;this.hit=[x,y,z];continue}G.pt(x,0,z,mul(M,.95),1.9,0,r(),0,122.5,0,112.5)}
  const h=this.hit;G.pt(h[0],h[1]+3,h[2],mul(O,3),13,1,.5);for(let i=0;i<900;i++){const f=Math.pow(r(),1.4);G.pt(h[0]+(r()-.5)*2.2,h[1]+f*230,h[2]+(r()-.5)*2.2,mul(O,.55*(1-f)),1.4,1,r())}for(let k=0;k<4;k++)for(let i=0;i<260;i++){const a=i/260*6.283,R=13+k*k*6;G.pt(h[0]+Math.cos(a)*R,h[1]+4,h[2]+Math.sin(a)*R,mul(O,.7/(1+k*.8)),1.2,1,r())}},
 state(t){return{exp:1.15,ap:12,focus:1430,fog:[1750,2400],bloom:.9,vig:.5,glow:[[.5,.62,3,3,[.004,.024,.014]]],bg:[.030,.034,.034]}},pins:[]};
