/* small canvas helpers shared by the live pages */
const cvs=(cv,W,H)=>{const q=Math.min(2.5,window.__pr||devicePixelRatio||1),c=cv.getContext('2d');cv.width=W*q;cv.height=H*q;c.scale(q,q);c.clearRect(0,0,W,H);return c};
const dotg=(c,x,y,r,col,a=1)=>{c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill()};
const txt=(c,s,x,y,col='rgba(245,239,230,.62)',al='left',f='500 12.5px "JetBrains Mono"')=>{c.globalAlpha=1;c.fillStyle=col;c.font=f;c.textAlign=al;c.fillText(s,x,y)};
const lin=(c,x0,y0,x1,y1,col,dash)=>{c.globalAlpha=1;c.strokeStyle=col;c.lineWidth=1;c.setLineDash(dash||[]);c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();c.setLineDash([])};
const glowline=(c,P,col,w=2,b=14)=>{c.globalAlpha=1;c.lineJoin='round';c.lineCap='round';c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=b;c.lineWidth=w;c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();c.shadowBlur=0};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const dmy=(ms,y)=>{const d=new Date(ms);return d.getUTCDate()+' '+MON[d.getUTCMonth()]+(y?' '+d.getUTCFullYear():'')};
const hm=ms=>new Date(ms).toISOString().slice(11,16);
const hexl=(h,g=1.6)=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,g));
