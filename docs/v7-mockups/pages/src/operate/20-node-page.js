
/* the ways in. Every command is taken from the document named beside it. */
const REL='0.18.5.5';
const WAYS=[
 ['docker','Docker','a server or a home box','One container that keeps itself running. This one starts a pruned node. Leave out <code>--prune-blockchain</code> for the full chain.',
  [['Terminal',['$ sudo docker run -d --restart unless-stopped --name="monerod" -p 18080:18080 -p 127.0.0.1:18089:18089 -v bitmonero:/home/monero/.bitmonero ghcr.io/sethforprivacy/simple-monerod:latest --rpc-restricted-bind-ip=0.0.0.0 --rpc-restricted-bind-port=18089 --no-igd --no-zmq --enable-dns-blocklist --prune-blockchain','$ sudo docker logs -f monerod']]],
  ['The image is kept by Seth For Privacy and built from Monero’s source. It is not an official one.','Port 18089 stays on your own machine here. Docker opens ports past your firewall, so publish it only on purpose.'],[['Image and its notes','https://github.com/sethforprivacy/simple-monerod-docker']]],
 ['gui','The app','Windows, macOS or Linux','The official wallet brings its own node. Install it, pick <b>Simple mode (bootstrap)</b> or <b>Advanced mode</b>, and it starts to sync. A good first node.',
  [['What to get',['Monero GUI <b>'+REL+'</b> from getmonero.org','Check the hash against the signed list before you open it']]],
  ['Plain Simple mode uses other people’s nodes and never gets you one of your own.'],[['Downloads','https://www.getmonero.org/downloads/'],['Signed hashes','https://www.getmonero.org/downloads/hashes.txt']]],
 ['umbrel','Umbrel','one click on a home server','Monero Node in the official app store, with a page of its own for peers, sync and the mempool.',
  [['App Store',['Monero Node <b>'+REL+'</b>, by deverickapollo','It asks for about <b>300 GB</b> and warns that the first sync can take several days']]],
  ['Transactions you send go out over Tor. Blocks still sync over your normal connection.'],[['The app','https://github.com/deverickapollo/umbrel-monero']]],
 ['pi','Raspberry Pi 5','quiet, on all day','A Pi 5 with 8 GB of memory keeps up nicely. Put the chain on an external NVMe drive, not on the card.',
  [['Terminal, on the Pi',['$ wget https://downloads.getmonero.org/cli/linuxarm8','$ tar xf linuxarm8 && cd monero-*','$ ./monerod --prune-blockchain --rpc-restricted-bind-ip=127.0.0.1 --rpc-restricted-bind-port=18089 --detach']]],
  ['Give an external drive enough power. Monero’s own notes name the setting for it.'],[['Downloads','https://www.getmonero.org/downloads/'],['Notes for the Pi','https://github.com/monero-project/monero#readme']]],
 ['source','From source','bare metal, nothing taken on trust','Build it yourself. About 12 minutes on a modern processor.',
  [['Terminal',['$ git clone --recursive https://github.com/monero-project/monero','$ cd monero && git checkout v'+REL+' && git submodule update --init --force','$ make -j$(nproc)']]],
  ['Give each parallel job about 2 GB of memory, or lower the number.'],[['Build notes','https://github.com/monero-project/monero#readme']]]
];
App.pages.node.init=function(root){const A=this;$('#n-h',root).textContent=nf(TIP-1);
 const NOTE={2:'a block every 2 minutes from March',5:'RandomX in November',8:'ring size 16 in August'};
 $('#n-tags',root).innerHTML=YR.map((y,k)=>'<span class="ytag" id="n-y'+k+'"><b>'+y[0]+'</b>'+nf((k<12?YR[k+1][1]:TIP)-y[1])+(NOTE[k]?'<i>'+NOTE[k]+'</i>':'')+'</span>').join('');
 segs(root,'nm',v=>{A.mode=v;A.t1=App.now||0});
 $('#n-tabs',root).innerHTML=WAYS.map((w,i)=>'<button type="button" role="tab" data-way="'+w[0]+'" aria-selected="'+(!i)+'">'+w[1]+'<small>'+w[2]+'</small></button>').join('');
 $('#n-panes',root).innerHTML=WAYS.map((w,i)=>'<div class="way" role="tabpanel" data-way-p="'+w[0]+'"'+(i?' hidden':'')+'><div><h3>'+w[1]+'</h3><p>'+w[3]+'</p><ul>'+w[5].map(x=>'<li>'+x+'</li>').join('')+'</ul><p class="src">'+w[6].map(l=>'<a href="'+l[1]+'">'+l[0]+' ↗</a>').join(' · ')+'</p></div><div>'+w[4].map(t=>term(...t)).join('')+'</div></div>').join('');
 $('#n-tor',root).innerHTML=term('monerod.conf',['$ tx-proxy=tor,127.0.0.1:9050,16','$ tx-proxy=i2p,127.0.0.1:4447,16','$ anonymous-inbound=YOUR_ADDRESS.onion:18084,127.0.0.1:18084,16']).replace(/<u>\$<\/u> /g,'');
 $('#n-chk',root).innerHTML=term('Terminal',["$ curl -s http://localhost:18089/get_info | jq '.height, .target, .nettype'",'<b>'+nf(TIP)+'</b> · 120 · "mainnet"']);
 tabs(root,'way');copies(root);
 /* the drive: one cell is one gigabyte */
 const D=$('#n-drive',root),sizes=[256,512,1000,2000];let cap=512,kind='full';
 const draw=()=>{const use=kind==='full'?FULL:PRUNED,n=cap,cols=cap===256?32:cap===512?40:cap===1000?50:80,px=cap===2000?11:cap===1000?17.6:cap===512?22:27.5,rows=Math.ceil(n/cols),fits=use<n;const c=D.getContext('2d'),W=cols*px,H=rows*px,k=Math.min(2,window.__pr||devicePixelRatio||1);D.width=W*k;D.height=H*k;D.style.aspectRatio=W+'/'+H;c.scale(k,k);const rn=rng(cap+use|0);
  for(let i=0;i<n;i++){const x=(i%cols+.5)*px,y=H-(Math.floor(i/cols)+.5)*px,on=i<use,R=px*.36,v=rn();c.beginPath();c.arc(x,y,on?R:R*.42,0,6.3);if(on){const g=c.createRadialGradient(x-R*.35,y-R*.4,R*.1,x,y,R);const L=62+v*14;g.addColorStop(0,'hsl('+(kind==='full'?26:150)+' 100% '+(L+16)+'%)');g.addColorStop(1,'hsl('+(kind==='full'?20:148)+' '+(kind==='full'?92:62)+'% '+(L-22)+'%)');c.fillStyle=g}else c.fillStyle='rgba(245,239,230,.16)';c.fill()}
  $('#n-dv',root).textContent=fits?Math.round(use/n*100)+'% full':'too small';$('#n-dt',root).innerHTML=(kind==='full'?'The whole chain takes <b>'+Math.round(use)+' GB</b>, read from the node behind this site.':'A pruned chain takes about <b>'+use+' GB</b>, as of June 2026. The checks are the same.')+(fits?' That leaves <b>'+nf(n-use)+' GB</b> on this drive.':' It doesn’t fit on this drive. A pruned node does.')};
 segs(root,'cap',v=>{cap=+v;draw()});segs(root,'kd',v=>{kind=v;draw()});this.enter=draw;draw();
};

/* a picture for the page: the node inside its shells */
App.pages.nshell={hue:'#B99BFF',hue2:'#DCCBFF',cap:120000,still:1,aux:true,cam:Camera({yaw:.18,pitch:.16,d:1500,tx:-190,ty:0,tz:0,fov:21.6}),
 glsl:`void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){ vec3 E=normalize(u_eye-p); if(kind<.5){float f=abs(dot(normalize(p),E));c*=.16+1.5*pow(1.-f,2.6);} else if(kind<1.5){float f=dot(normalize(vec3(p.x,.001,p.z)),E);c*=.25+.9*smoothstep(-.2,.7,f);} else c*=.6+.6*fract(seed*7.7); }`,
 build(G){const r=rng(71),nz=noise3(4),SH=[[.80,.62,1.5],[.40,1.15,.95],[.62,.75,.95]],un=()=>{const a=r()*6.283,h=r()*2-1,q=Math.sqrt(1-h*h);return[Math.cos(a)*q,h,Math.sin(a)*q]};
  [[128,15000,0],[186,17000,1],[238,9000,2]].forEach(([R,n,k])=>{for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,w=Math.sqrt(1-y*y),a=i*2.399963,v=[Math.cos(a)*w,y,Math.sin(a)*w],g=nz(v[0]*3+k*5,v[1]*3,v[2]*3);G.pt(v[0]*R,v[1]*R,v[2]*R,mul(SH[k],(.25+1.0*Math.pow(g,2.5))*(k===2?.5:1)),k===2?1.5:1.9,0,r())}
   for(let l=-3;l<=3;l++)for(let i=0;i<380;i++){const a=i/380*6.283,lat=l*.38,q=R*Math.cos(lat);G.pt(Math.cos(a)*q,Math.sin(lat)*R,Math.sin(a)*q,mul(SH[k],.34),1.1,0,r())}});
  for(let i=0;i<5200;i++){const a=i/98*6.283,y=-52+i/5200*104,k=i/5200;G.pt(Math.cos(a)*24,y,Math.sin(a)*24,mul(mix3([1.6,.62,.20],[1.5,1.2,.95],k),1.15),2.2,1,r())}
  for(let k=0;k<15;k++){const v=un();v[1]*=.55;const l=Math.hypot(...v),d=v.map(x=>x/l),s=[r()-.5,r()-.5,r()-.5];strand(G,f=>{const R=30+f*620,b=Math.sin(f*7+k)*18*f;return[d[0]*R+s[0]*b*3,d[1]*R+s[1]*b*3,d[2]*R+s[2]*b*3]},420,f=>mul(f<.17?[1.6,.9,.45]:f<.26?SH[0]:f<.35?SH[1]:[.7,.8,1.0],(f<.36?.75:.42)*(1-f*.8)),1.5,2,r())
   for(const R of [128,186]){const e=[d[0]*R,d[1]*R,d[2]*R];for(let i=0;i<70;i++){const a=r()*6.283,q=3+r()*6,u=Math.abs(d[1])>.9?[1,0,0]:[0,1,0],x=[u[1]*d[2]-u[2]*d[1],u[2]*d[0]-u[0]*d[2],u[0]*d[1]-u[1]*d[0]],y=[d[1]*x[2]-d[2]*x[1],d[2]*x[0]-d[0]*x[2],d[0]*x[1]-d[1]*x[0]];G.pt(e[0]+(x[0]*Math.cos(a)+y[0]*Math.sin(a))*q,e[1]+(x[1]*Math.cos(a)+y[1]*Math.sin(a))*q,e[2]+(x[2]*Math.cos(a)+y[2]*Math.sin(a))*q,mul(SH[R<150?0:1],1.3),1.5,2,r())}}}
  for(let i=0;i<2200;i++)G.pt((r()*2-1)*900,(r()*2-1)*330,(r()*2-1)*600,mul([.9,.9,1.1],.08+.4*Math.pow(r(),7)),1.1+r()*1.5,2,r())},
 state(t){return{exp:1.05,ap:6,focus:1400,fog:[4000,9000],bloom:.95,vig:.35,glow:[[.63,.5,4,1,[.030,.022,.060]],[.63,.5,30,1,[.05,.02,.006]]],bg:[.038,.036,.046]}},pins:[]};
