/* ---------- the stage: light added up from points, lines and veils in 16-bit float, with depth of field and two blooms ---------- */
const VHEAD=`#version 300 es
precision highp float;
layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_q; layout(location=2) in vec3 a_c; layout(location=3) in vec4 a_k;
uniform mat4 u_vp; uniform vec3 u_eye; uniform float u_t,u_mode,u_pr,u_fpx,u_focus,u_ap,u_fn,u_ff,u_mo,u_in; uniform vec4 u_m,u_n; uniform float u_a[64];
out vec3 v_col; out float v_soft,v_ring;
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
vec3 bez(vec3 a,vec3 b,vec3 c,float t){float u=1.-t;return a*u*u+b*2.*u*t+c*t*t;}
float gs(float x,float w){x/=w;return exp(-x*x);}
`;
const VMAIN=`
void main(){
  float size=a_k.w, dof=1.; vec3 p=a_p,c=a_c;
  scene(a_k.x,a_k.y,a_k.z,p,a_q,c,size,dof);
  float z_=1.-u_in; if(z_>.001){ float s_=a_k.y; vec3 d_=vec3(h1(s_*91.7+a_p.x*.013)-.5,h1(s_*37.1+a_p.y*.017)-.36,h1(s_*53.3+a_p.z*.011)-.5); p+=d_*z_*z_*(260.+1200.*h1(s_*17.9)); c*=u_in; } /* on the way from one page to the next */
  vec4 cp=u_vp*vec4(p,1.); float w=max(cp.w,1.), zc=u_fpx/w, px=size*zc, mn=u_pr*1.05;
  float core=max(px,mn), coc=u_ap*u_pr*abs(w-u_focus)/w*dof, ps=min(core+coc,110.*u_pr), k=core/ps;
  c*=clamp(px/mn,.22,1.); if(u_mode<.5)c*=mix(1.,k*k,.94);
  c*=1.-smoothstep(u_fn,u_ff,w);
  gl_PointSize=ps; v_soft=clamp((core/u_pr-2.)/5.,0.,1.); v_ring=clamp((coc/u_pr-2.5)/6.,0.,1.);
  v_col=c; gl_Position=(u_mode<.5&&max(c.r,max(c.g,c.b))<.0012)||cp.w<1.?vec4(2.,2.,2.,1.):cp;
}`;
const FPT=`#version 300 es
precision highp float;
in vec3 v_col; in float v_soft,v_ring; uniform float u_mode; out vec4 o;
void main(){ float a=1.;
  if(u_mode<.5){ float d=length(gl_PointCoord-.5)*2.; if(d>1.)discard; float s=1.-d;
    float soft=mix(1.,min(1.,s*s*1.5+pow(s,6.)*1.2),v_soft), disc=smoothstep(1.,.84,d)*(.72+.5*smoothstep(.5,.92,d)); a=mix(soft,disc,v_ring); }
  o=vec4(v_col*a,1.); }`;
const VQ=`#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FB=`#version 300 es
precision highp float;
uniform sampler2D u_tex; uniform vec2 u_size,u_dir; uniform float u_k; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/u_size; vec3 c=texture(u_tex,uv).rgb*.227;
  c+=(texture(u_tex,uv+u_dir*1.385).rgb+texture(u_tex,uv-u_dir*1.385).rgb)*.316;
  c+=(texture(u_tex,uv+u_dir*3.231).rgb+texture(u_tex,uv-u_dir*3.231).rgb)*.070;
  o=vec4(c*u_k,1.); }`;
const FC=`#version 300 es
precision highp float;
uniform sampler2D u_s,u_b1,u_b2,u_b3; uniform vec2 u_res; uniform float u_bloom,u_exp,u_vig; uniform vec4 u_g[4]; uniform vec3 u_gc[4]; uniform vec3 u_bg; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
void main(){ vec2 f=gl_FragCoord.xy, uv=f/u_res; vec3 s=texture(u_s,uv).rgb, b=texture(u_b1,uv).rgb*.55+texture(u_b2,uv).rgb*.8+texture(u_b3,uv).rgb*.7;
  vec3 x=(s+b*u_bloom)*u_exp; float L=max(x.r,max(x.g,x.b)); vec3 c=L>1e-5?x*((1.-exp(-L))/L):vec3(0.); c=mix(c,vec3(1.),smoothstep(2.2,9.,L)*.7);
  vec3 bg=u_bg; for(int i=0;i<4;i++){ vec2 d=(f-u_g[i].xy)/u_res.y; d.y*=u_g[i].w; bg+=u_gc[i]*exp(-dot(d,d)*u_g[i].z); }
  vec2 v=uv-.5; float vg=1.-dot(v,v)*u_vig; bg*=vg; c*=mix(1.,vg,.5);
  c=bg+c*(1.-bg*.5); c+=(h(f)-.5)/170.;
  o=vec4(c,1.); }`;

function makeStage(cv){
  const gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
  if(!gl)return null;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(x);console.error(e);throw new Error(e)}return x};
  const prog=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const U={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i),k=a.name.replace(/\[0\]$/,'');U[k]=gl.getUniformLocation(p,a.name)}return {p,U}};
  const QP=prog(VQ,FB), CP=prog(VQ,FC), cache={};
  let hdr=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
  const vao=gl.createVertexArray(), B=[0,1,2,3].map(()=>gl.createBuffer()), il=gl.createBuffer(), it=gl.createBuffer();
  const F=()=>({fb:gl.createFramebuffer(),tx:gl.createTexture(),w:0,h:0}), scene=F(),half=F(),q1=F(),q2=F(),e1=F(),e2=F(),s1=F(),s2=F();
  const size=(f,w,h)=>{ if(f.w===w&&f.h===h)return; f.w=w;f.h=h;gl.bindTexture(gl.TEXTURE_2D,f.tx);
    if(hdr)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    gl.bindFramebuffer(gl.FRAMEBUFFER,f.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,f.tx,0);
    if(hdr&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){hdr=false;f.w=0;size(f,w,h)} };
  const quad=(a,b,dx,dy)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.fb);gl.viewport(0,0,b.w,b.h);gl.useProgram(QP.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,a.tx);gl.uniform1i(QP.U.u_tex,0);gl.uniform2f(QP.U.u_size,b.w,b.h);gl.uniform2f(QP.U.u_dir,dx,dy);gl.uniform1f(QP.U.u_k,1);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3)};
  const S={gl,n:0,nl:0,nt:0,P:null,
    use(glsl){ S.P=cache[glsl]||(cache[glsl]=prog(VHEAD+glsl+VMAIN,FPT)); },
    upload(G){ gl.bindVertexArray(vao); [[G.P,3],[G.Q,3],[G.C,3],[G.K,4]].forEach((d,i)=>{gl.bindBuffer(gl.ARRAY_BUFFER,B[i]);gl.bufferData(gl.ARRAY_BUFFER,d[0].subarray(0,G.n*d[1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,d[1],gl.FLOAT,false,0,0)});
      gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,il);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(G.L),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,it);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(G.T),gl.STATIC_DRAW); S.n=G.np===undefined?G.n:G.np;S.nl=G.L.length;S.nt=G.T.length; },
    draw(st){ const W=cv.width,H=cv.height,U=S.P.U; size(scene,W,H);
      gl.bindFramebuffer(gl.FRAMEBUFFER,scene.fb);gl.viewport(0,0,W,H);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(S.P.p);
      gl.uniformMatrix4fv(U.u_vp,false,st.vp); if(U.u_eye)gl.uniform3fv(U.u_eye,st.eye); const f1=(k,v)=>{if(U[k])gl.uniform1f(U[k],v)};
      f1('u_t',st.t);f1('u_pr',st.pr);f1('u_fpx',st.fpx);f1('u_focus',st.focus);f1('u_ap',st.ap);f1('u_fn',st.fog[0]);f1('u_ff',st.fog[1]);f1('u_mo',st.mo===undefined?1:st.mo);f1('u_in',st.inn===undefined?1:st.inn);
      if(U.u_m)gl.uniform4fv(U.u_m,st.m||[0,0,0,0]); if(U.u_n)gl.uniform4fv(U.u_n,st.n||[0,0,0,0]); if(U.u_a&&st.a)gl.uniform1fv(U.u_a,st.a);
      gl.bindVertexArray(vao);
      if(S.nt){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,it);f1('u_mode',2);gl.drawElements(gl.TRIANGLES,S.nt,gl.UNSIGNED_INT,0)}
      if(S.nl){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,il);f1('u_mode',1);gl.drawElements(gl.LINES,S.nl,gl.UNSIGNED_INT,0)}
      f1('u_mode',0);gl.drawArrays(gl.POINTS,0,S.n);gl.bindVertexArray(null);gl.disable(gl.BLEND);
      const h=(n)=>[Math.max(2,W>>n),Math.max(2,H>>n)],[hw,hh]=h(1),[qw,qh]=h(2),[ew,eh]=h(3),[sw,sh2]=h(5);
      size(half,hw,hh);size(q1,qw,qh);size(q2,qw,qh);size(e1,ew,eh);size(e2,ew,eh);size(s1,sw,sh2);size(s2,sw,sh2);
      quad(scene,half,0,0);quad(half,q1,1/qw,0);quad(q1,q2,0,1/qh);quad(q2,q1,2.2/qw,0);quad(q1,q2,0,2.2/qh);
      quad(q2,e1,1/ew,0);quad(e1,e2,0,1/eh);quad(e2,e1,2.4/ew,0);quad(e1,e2,0,2.4/eh);
      quad(e2,s1,1/sw,0);quad(s1,s2,0,1/sh2);quad(s2,s1,2.2/sw,0);quad(s1,s2,0,2.2/sh2);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.useProgram(CP.p);const C=CP.U;
      [[scene,'u_s'],[q2,'u_b1'],[e2,'u_b2'],[s2,'u_b3']].forEach((a,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,a[0].tx);gl.uniform1i(C[a[1]],i)});
      gl.uniform2f(C.u_res,W,H);gl.uniform1f(C.u_bloom,st.bloom===undefined?1:st.bloom);gl.uniform1f(C.u_exp,hdr?st.exp:1.3);gl.uniform1f(C.u_vig,st.vig===undefined?.9:st.vig);
      const g=new Float32Array(16),gc=new Float32Array(12);(st.glow||[]).slice(0,4).forEach((v,i)=>{g.set([v[0]*W,(1-v[1])*H,v[2],v[3]],i*4);gc.set(v[4],i*3)});for(let i=(st.glow||[]).length;i<4;i++)g.set([0,0,99,1],i*4);
      gl.uniform4fv(C.u_g,g);gl.uniform3fv(C.u_gc,gc);gl.uniform3fv(C.u_bg,st.bg||[.0196,.0196,.0235]);
      gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0); } };
  return S;
}

/* ---------- geometry ---------- */
function Geo(cap=60000){
  let P=new Float32Array(cap*3),Q=new Float32Array(cap*3),C=new Float32Array(cap*3),K=new Float32Array(cap*4),n=0;const L=[],T=[];
  const grow=()=>{const g=(a,k)=>{const b=new Float32Array(cap*2*k);b.set(a);return b};P=g(P,3);Q=g(Q,3);C=g(C,3);K=g(K,4);cap*=2};
  return {L,T,get n(){return n},get P(){return P},get Q(){return Q},get C(){return C},get K(){return K},
    pt(x,y,z,c,size=1,kind=0,seed=Math.random(),aux=0,qx=0,qy=0,qz=0){if(n>=cap)grow();P.set([x,y,z],n*3);Q.set([qx,qy,qz],n*3);C.set(c,n*3);K.set([kind,seed,aux,size],n*4);return n++},
    ln(a,b){L.push(a,b)},tri(a,b,c){T.push(a,b,c)}};
}
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k], mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2, sm=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
/* value noise, for clusters and rough edges */
function noise3(seed=1){const r=rng(seed),p=new Uint8Array(512),v=new Float32Array(256);for(let i=0;i<256;i++){p[i]=i;v[i]=r()}for(let i=255;i>0;i--){const j=r()*(i+1)|0,t=p[i];p[i]=p[j];p[j]=t}for(let i=0;i<256;i++)p[i+256]=p[i];
  const f=t=>t*t*(3-2*t);return(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=f(x-X),w=f(y-Y),q=f(z-Z),a=X&255,b=Y&255,c=Z&255;const h=(i,j,k)=>v[p[p[p[(a+i)&255]+((b+j)&255)]+((c+k)&255)]];const l=(m,n,t)=>m+(n-m)*t;
    return l(l(l(h(0,0,0),h(1,0,0),u),l(h(0,1,0),h(1,1,0),u),w),l(l(h(0,0,1),h(1,0,1),u),l(h(0,1,1),h(1,1,1),u),w),q)}}
/* a curve as a string of dots: aux runs 0 to 1 along it */
function strand(G,fn,n,c,size,kind,seed,opt={}){let prev=-1;for(let i=0;i<=n;i++){const f=i/n,p=fn(f),col=typeof c==='function'?c(f):c;const k=G.pt(p[0],p[1],p[2],col,typeof size==='function'?size(f):size,kind,seed,f,...(opt.q||[0,0,0]));if(opt.line&&prev>=0)G.ln(prev,k);prev=k}}
/* glyphs as dots: sampled once from the mono face */
const glyphCache={};
function glyph(ch,rows=22,font='500 60px "JetBrains Mono"'){const key=ch+rows+font;if(glyphCache[key])return glyphCache[key];const c=glyph.c||(glyph.c=document.createElement('canvas'));c.width=64;c.height=80;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#000';x.fillRect(0,0,64,80);x.fillStyle='#fff';x.font=font;x.textAlign='center';x.textBaseline='middle';x.fillText(ch,32,42);const d=x.getImageData(0,0,64,80).data,step=80/rows,out=[];for(let r=0;r<rows;r++)for(let q=0;q<64/step;q++){const px=Math.floor((q+.5)*step),py=Math.floor((r+.5)*step),a=d[(py*64+px)*4]/255;if(a>.35)out.push([(px-32)/80,(40-py)/80,a])}return glyphCache[key]=out}

/* ---------- camera ---------- */
function Camera(o){return Object.assign({yaw:0,pitch:0,d:1000,tx:0,ty:0,tz:0,fov:32,ox:0,oy:0},o)}
function camMat(cam,W,H){const TF=Math.tan(cam.fov*Math.PI/360),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch),cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw);
  const eye=[cam.tx+cam.d*cp*sy,cam.ty+cam.d*sp,cam.tz+cam.d*cp*cy],FW=[-cp*sy,-sp,-cp*cy],RT=[cy,0,-sy],UP=[-sy*sp,cp,-cy*sp];
  const fy=1/TF,fx=fy*H/W,near=2,far=cam.d*8+8000,A=(far+near)/(near-far),B=2*far*near/(near-far),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],tr=-dot(RT,eye),tu=-dot(UP,eye),tf=dot(FW,eye),M=new Float32Array(16);
  for(let j=0;j<4;j++){const r=j<3?RT[j]:tr,u=j<3?UP[j]:tu,b=j<3?-FW[j]:tf,w=-b;M[j*4]=fx*r+cam.ox*w;M[j*4+1]=fy*u-cam.oy*w;M[j*4+2]=A*b+(j===3?B:0);M[j*4+3]=w}
  return {M,eye,fpx:H/(2*TF),proj(x,y,z){const w=M[3]*x+M[7]*y+M[11]*z+M[15];if(w<1)return null;return[((M[0]*x+M[4]*y+M[8]*z+M[12])/w*.5+.5)*W,(.5-(M[1]*x+M[5]*y+M[9]*z+M[13])/w*.5)*H,w]}}}
