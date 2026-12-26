/* Legality : the earth at night. A light is on where you may. Five activities, 31 places. */
const LJ=[ // id on the globe, name, short, lon, lat, status of: hold, exchange, person to person, mine, pay
 [1,'United States','United States',-98,39,'LRLLL','No ban. A few exchanges list it, most of the large ones don’t. Brokers report the sales of 2025 and later to the tax office.'],
 [21,'New York State','',-75,43,'LRLLL','A company with a BitLicense can’t add a coin that hides its users on its own. The regulator has to approve each one.'],
 [2,'Canada','Canada',-106,57,'LRLLL','We found no ban. Exchanges must report each crypto payment of 10,000 dollars or more that they receive, and the authority counts privacy coins among its warning signs.'],
 [3,'European Union','European Union',14,48,'LXLLL','Trading platforms may not list it since 30 December 2024. From 10 July 2027 no company may hold it for customers. Keeping and sending it yourself stays legal.'],
 [8,'Germany','',10,51,'LXLLL','The rules of the European Union.'],
 [4,'United Kingdom','United Kingdom',-3,54,'LRLLL','No ban. Exchanges have to register, and those that did dropped it.'],
 [7,'Switzerland','',8,47,'LLLLL','Buying it and paying with it need no permission. Whoever trades it as a business falls under the law on money laundering, as with any other coin.'],
 [5,'Japan','Japan',142,40,'LXLLL','Licensed exchanges dropped it in 2018, under pressure from the regulator.'],
 [6,'South Korea','South Korea',128,36,'LXULL','Exchanges may not handle it since March 2021.'],
 [9,'Australia','Australia',134,-25,'LRLLL','We found no ban. Exchanges began to drop it in 2020, and the authority lists privacy coins as a warning sign.'],
 [10,'Russia','Russia',95,61,'LRLRX','Paying with crypto inside the country is forbidden since 2021. Mining has to be registered since November 2024.'],
 [11,'China','China',104,35,'UXXXX','All business with crypto is forbidden since September 2021, and so is mining.'],
 [12,'Dubai','Dubai',55,25,'LXLLL','Forbidden to licensed companies since 2023, and in the financial centre since 12 January 2026.'],
 [15,'India','India',79,22,'LXLLU','In January 2026 the financial intelligence unit told exchanges to stop dealing in it.'],
 [14,'Singapore','Singapore',104,1,'LRLLL','Not forbidden. A licensed company has to weigh the risk before it offers a coin that hides its users.'],
 [17,'Indonesia','Indonesia',118,-2,'LLLLX','Trading is allowed for the coins on an exchange’s list. Paying with crypto is not.'],
 [18,'Turkey','Turkey',35,39,'LLLLX','Paying with crypto is forbidden since April 2021.'],
 [13,'Brazil','Brazil',-53,-10,'LRLLL','Since 2 February 2026 licensed companies may not offer coins that are made to help crime by hiding who holds them. Monero is not named.'],
 [16,'Mexico','Mexico',-102,24,'LLLLL','No rule names it. Banks may not offer crypto to their customers, and since 30 November 2026 platforms have to say who sends and who receives.'],
 [19,'Argentina','Argentina',-64,-35,'LLLLL','Not singled out.'],
 [20,'South Africa','South Africa',25,-29,'LLLLL','No rule names it. Exchanges need a licence. A draft of April 2026 would put crypto under the limits on moving money abroad, and it is not law yet.'],
 [31,'Abu Dhabi','',53,23,'LXLLL','Companies in the financial centre may not use coins that hide their users. The rule stands in writing since June 2025.'],
 [23,'Philippines','Philippines',122,13,'LXLLL','Licensed exchanges may not list it. The central bank said so in June 2026.'],
 [22,'Thailand','Thailand',101,15,'LXLLR','Since April 2022 licensed companies may not offer coins that hide their users, and may not help to pay with crypto.'],
 [27,'Kazakhstan','Kazakhstan',67,48,'LXURX','Only the coins on the central bank’s list may be traded, and Monero is not on it. Mining needs a licence.'],
 [24,'Hong Kong','',114,22,'LRLLL','We found no ban. Platforms need a licence, and have to weigh the risk of coins that hide their users.'],
 [25,'Taiwan','',121,24,'LRLLL','We found no ban. By the law of June 2026 exchanges will need a licence. A draft adds a list of approved coins.'],
 [26,'Vietnam','',107,16,'LRRUX','Owning crypto is recognised since January 2026, paying with it is forbidden. Six months after the first exchange has its licence, trading anywhere else is punished.'],
 [28,'Nigeria','Nigeria',8,9,'LRLLL','Only approved exchanges may trade. A draft of August 2026 would forbid issuing coins that hide their users.'],
 [30,'Ukraine','Ukraine',32,49,'LULLU','A first law on crypto was passed on 25 November 2026. It takes effect on 1 July 2027.'],
 [29,'Algeria','Algeria',3,28,'XXXXX','Everything is forbidden since July 2025, owning it too.']];
/* the globe file numbers: US 1, CA 2, EU 3, UK 4, JP 5, KR 6, CH 7, DE 8, AU 9, RU 10, CN 11, AE 12, BR 13, SG 14, MX 15, IN 16, ID 17, TR 18, AR 19, ZA 20, TH 22, PH 23, HK 24, TW 25, VN 26, KZ 27, NG 28, DZ 29, UA 30, Abu Dhabi 31 */
{const g={'Mexico':15,'India':16};LJ.forEach(j=>{if(g[j[1]])j[0]=g[j[1]]})}
const STN={L:['Allowed','#5BE39A',0],R:['Allowed, but hard','#FFC46B',1],X:['Forbidden','#FF6B7F',2],U:['Unclear','#B9B3C9',3]}, ACT=['Keep it','Trade on an exchange','Trade in person','Mine it','Pay with it'], GRD=300;
const sph=(lon,lat)=>{const a=lon*Math.PI/180,b=lat*Math.PI/180;return[Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)]};
App.pages.legality={hue:'#7FE8A8',hue2:'#D3FFE0',cap:220000,still:8,act:1,sel:3,lon:20,lat:38,
 cam:Camera({yaw:0,pitch:0,d:1120,tx:-88,ty:-6,tz:0,fov:34}),
 glsl:`
vec3 turn(vec3 v){ float a=-u_a[0],b=u_a[1]; v.xz=vec2(v.x*cos(a)+v.z*sin(a),-v.x*sin(a)+v.z*cos(a)); v.yz=vec2(v.y*cos(b)-v.z*sin(b),v.y*sin(b)+v.z*cos(b)); return v; }
void scene(float kind,float seed,float aux,inout vec3 p,vec3 q,inout vec3 c,inout float size,inout float dof){
  float tw=.78+.42*sin(u_t*(.5+1.7*fract(seed*7.3))+seed*60.)*u_mo; int id=int(aux+.5); float on=u_a[60]==float(id)&&id>0?1.:0.;
  if(kind<.5){ vec3 n=turn(q); p=n*300.; float f=dot(n,normalize(u_eye-p)); float vis=smoothstep(-.06,.20,f);
    if(id<1){ c=vec3(.30,.36,.48)*.36*tw; size*=.95; }
    else { float s=u_a[16+id]; float lit=1.; vec3 k; if(s<.5){k=vec3(.30,1.45,.62);lit=1.15;} else if(s<1.5){k=vec3(1.55,.92,.30);lit=step(.42,fract(seed*17.3))*.95+.10;} else if(s<2.5){k=vec3(1.30,.16,.22);lit=.42+.20*sin(u_t*1.1+seed*6.)*step(.75,fract(seed*3.7));} else {k=vec3(.62,.58,.80);lit=.45;} c=k*lit*tw*.95; size*=(s<1.5?1.18:.95); }
    c*=vis*(1.+1.1*on)*(.55+.55*f); size*=1.+.25*on; }                                                                                                         // the lights
  else if(kind<1.5){ vec3 n=turn(q); p=n*300.; float f=dot(n,normalize(u_eye-p)); c*=pow(1.-abs(f),5.)*1.5*step(-.25,f)+.05*smoothstep(0.,.3,f); }                 // the air
  else if(kind<2.5){ vec3 n=turn(q); float s=u_a[16+id]; float L=(s<.5?64.:s<1.5?34.:s<2.5?9.:16.)*(1.+.8*on); p=n*(302.+seed*L); float f=dot(n,normalize(u_eye-p)); vec3 k=s<.5?vec3(.45,1.6,.80):s<1.5?vec3(1.6,1.0,.40):s<2.5?vec3(1.5,.25,.32):vec3(.8,.75,1.0); c=k*(1.-seed)*smoothstep(-.02,.2,f)*(.55+.4*tw)*(1.+1.4*on); }           // a mast at each place
  else if(kind<3.5){ vec3 a=turn(q),b=turn(p); float f=aux; float w=acos(clamp(dot(a,b),-1.,1.)); vec3 n=(sin((1.-f)*w)*a+sin(f*w)*b)/max(.001,sin(w)); p=n*(302.+sin(f*3.1416)*w*62.); float d=f-fract(u_t*.12+seed); float pu=gs(d,.025)+.6*exp(-max(0.,-d)*9.)*step(d,0.); float v=dot(normalize(p),normalize(u_eye-p)); c*=(.10+2.2*pu)*smoothstep(-.10,.25,v); size*=1.+.8*gs(d,.025); }        // payments over every border
  else { c*=.45+.75*tw; }
}`,
 build(G){const r=rng(21);this.an=new Float32Array(64);const raw=atob(GLOBE),N=raw.length,GA=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<N;i++){const k=raw.charCodeAt(i);if(!k)continue;const y=1-(i+.5)/N*2,q=Math.sqrt(1-y*y),a=i*GA;const v=[Math.sin(a)*q,y,Math.cos(a)*q];G.pt(0,0,0,[1,1,1],2.35,0,r(),k-1,...v)}
  for(let i=0;i<30000;i++){const y=1-(i+.5)/30000*2,q=Math.sqrt(1-y*y),a=i*GA;G.pt(0,0,0,[.28,.62,.95],1.5,1,r(),0,Math.sin(a)*q,y,Math.cos(a)*q)}
  LJ.forEach(j=>{if(j[0]===21)return;const v=sph(j[3],j[4]);for(let i=0;i<70;i++)G.pt(0,0,0,[1,1,1],i%9?1.8:3.4,2,i/70,j[0],...v)});
  for(let k=0;k<44;k++){const a=LJ[r()*LJ.length|0],b=LJ[r()*LJ.length|0];if(a===b)continue;const A=sph(a[3]+(r()-.5)*8,a[4]+(r()-.5)*6),B=sph(b[3]+(r()-.5)*8,b[4]+(r()-.5)*6),s=r();for(let i=0;i<130;i++)G.pt(...B,[1.25,.95,.70],1.7,3,s,i/129,...A)}
  for(let i=0;i<5200;i++){const x=(r()-.5)*4200,y=(r()-.5)*2600;G.pt(x,y,-1500-r()*700,mul(mix3([1,.94,.86],[.75,.86,1.2],r()),.12+1.2*Math.pow(r(),10)),1.6+r()*2,4,r(),0)}
 },
 rot(v){const a=-this.an[0],b=this.an[1];let [x,y,z]=v;[x,z]=[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];[y,z]=[y*Math.cos(b)-z*Math.sin(b),y*Math.sin(b)+z*Math.cos(b)];return[x,y,z]},
 state(t){const A=this.an,k=window.__film?.07:MANUAL?1:.05,rad=Math.PI/180;let dl=this.lon*rad+Math.sin(t*.09)*.10-A[0];dl=((dl+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;A[0]+=dl*k;A[1]+=(this.lat*rad*.75-A[1])*k;LJ.forEach(j=>{if(j[0]!==21)A[16+j[0]]=STN[j[5][this.act]][2]});A[60]=this.sel;
  return{a:A,exp:1.10,ap:2,focus:860,fog:[3000,5200],bloom:1.05,cam:Object.assign({},this.cam),glow:[[.58,.50,1.9,2.6,[.010,.028,.050]],[.40,.34,2.4,2,[.008,.022,.034]]],bg:[.0075,.0095,.0155]}},
 tick(){const T=this.tags||(this.tags=LJ.filter(j=>j[2]).map(j=>[$('#l-g'+j[0]),sph(j[3],j[4]),j]));if(innerWidth<900||!App.V)return;T.forEach(([e,v,j])=>{const n=this.rot(v),L=GRD+(j[5][this.act]==='L'?70:j[5][this.act]==='R'?40:16),s=App.V.proj(n[0]*L,n[1]*L,n[2]*L);e.style.opacity=clamp((n[2]-.30)*4)*(this.sel===j[0]?1:.82)*(s[0]>innerWidth-(this.cardW||(this.cardW=($('#l-card')?.offsetWidth||280)+140))&&s[1]<($('#l-card')?.getBoundingClientRect().bottom||0)+14?0:1);e.style.transform='translate('+(s[0]+7).toFixed(1)+'px,'+s[1].toFixed(1)+'px)';e.style.setProperty('--c',STN[j[5][this.act]][1])})}
};
