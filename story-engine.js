/* story-engine.js — patched dive engine for the 12 story samples
   (playbook SS8). 6 scenes from SITE_CONFIG.scenes; chapterFor
   idx<2?0 : idx<4?1 : 2; brand hooks set --brand-primary/--brand-accent
   (+ --gold/--gold-2) from SITE_CONFIG.brand; SIZES/assetUrl live in
   the per-sample story-ring.js (6 base64 webp, 1024px). Chapters come
   from window.SITE_CONFIG.chapters. No-WebGL fallback image is scene 1;
   prefers-reduced-motion and float-wa toggle behaviour unchanged.
   2026-12-10 S05 seamless rebuild: wider layer1 feather (0.05, fades out
   0.8-1.0) + crossfade toward a slightly softened layer1 as the inner
   picture nears full screen (uF 0.85-1.0), applied BEFORE the layer2
   portal so the next portal is never washed out. */

(function(){
'use strict';

/* ================= dive data ================= */
/* Story build (playbook SS8.1): scenes come from SITE_CONFIG.scenes
   (exactly 6 entries: {title, line} for the Next card). Fallback keeps
   the page working if a config is missing. */
var PICTURES=(window.SITE_CONFIG&&window.SITE_CONFIG.scenes)||[
  {title:'Scene 1', line:'The story begins'},
  {title:'Scene 2', line:'The story continues'},
  {title:'Scene 3', line:'The story continues'},
  {title:'Scene 4', line:'The story continues'},
  {title:'Scene 5', line:'The story continues'},
  {title:'Scene 6', line:'Welcome home'}
];
var N=PICTURES.length;
var CHAPTERS=(window.SITE_CONFIG&&window.SITE_CONFIG.chapters)||[
  {label:'01 \u00B7 The City', line1:'From the Sky,', line2:'Into the City',
   sub:'Buy, sell or rent a home \u2014 with a local expert by your side.'},
  {label:'02 \u00B7 The Tower', line1:'Rise Above', line2:'the City',
   sub:'A rooftop infinity pool and a grand lobby \u2014 premium demo visuals of the homes we help you find.'},
  {label:'03 \u00B7 The Home', line1:'Step Inside', line2:'Your Next Home',
   sub:'Bungalows, floors and apartments in the best neighbourhoods \u2014 handpicked, visited and verified before we show them to you.'}
];
/* Story build (playbook SS8.2): 6 scenes, scenes 1-2 = chapter 1, 3-4 = chapter 2, 5-6 = chapter 3. */
function chapterFor(idx){ return idx<2?0:(idx<4?1:2); }
function mod(n,m){ return ((n%m)+m)%m; }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }


/* Story build (playbook SS8.5): brand hooks — SITE_CONFIG.brand
   {primary, accent} drives the CSS variables so each sample wears
   its own accent colour (gold defaults live in story-style.css). */
(function(){
  var b=(window.SITE_CONFIG&&window.SITE_CONFIG.brand)||{};
  var root=document.documentElement;
  if(b.primary) root.style.setProperty('--brand-primary',b.primary);
  if(b.accent){
    root.style.setProperty('--brand-accent',b.accent);
    root.style.setProperty('--gold',b.accent);
    root.style.setProperty('--gold-2',b.accent);
  }
})();

/* SIZES + assetUrl are defined in dive-ring.js (shared EMBED). */

/* ================= state ================= */
var reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var hero=document.getElementById('top');
var sticky=document.getElementById('heroSticky');
var canvas=document.getElementById('gl');
var loader=document.getElementById('loader');
var loaderFill=document.getElementById('loaderFill');
var loaderBar=document.getElementById('loaderBar');
var hint=document.getElementById('scrollHint');
var topbar=document.getElementById('topbar');
var floatWa=document.getElementById('floatWa');

var T=0;              /* eased scroll position, in pictures */
var impulse=0;        /* temporary offset from wheel / drag / keys */
var paused=false;     /* space pauses the impulse ease-back */
var opened=false;
var hintGone=false;
var displayT=0, prevDisplayT=0, displayVel=0, travelDirState=1;

function scrollTargetT(){
  var heroTop=hero.offsetTop;
  var range=hero.offsetHeight-window.innerHeight;
  if(range<=0) return 0;
  var p=clamp((window.scrollY-heroTop)/range,0,1);
  return p*N;
}
function heroInView(){
  return window.scrollY < hero.offsetTop+hero.offsetHeight;
}

/* ================= WebGL ================= */
var gl=null, prog=null, uni={}, placeholderTex=null;
var sharpEnabled=false;

var VERT=[
'#version 300 es',
'layout(location=0) in vec2 aPos;',
'void main(){ gl_Position=vec4(aPos,0.0,1.0); }'
].join('\n');

var FRAG=[
'#version 300 es',
'precision highp float;',
'uniform sampler2D uTex0a; uniform sampler2D uTex0b;',
'uniform sampler2D uTex1a; uniform sampler2D uTex1b;',
'uniform sampler2D uTex2a; uniform sampler2D uTex2b;',
'uniform vec2 uRes;',
'uniform float uF;',
'uniform vec3 uMix;',
'uniform vec3 uSizeA;',
'uniform vec3 uSizeB;',
'out vec4 outColor;',
'float lodFor(float texSize,float sidePx){',
'  return clamp(log2(texSize/max(sidePx,1.0))-0.5,0.0,12.0);',
'}',
'vec3 layer0(vec2 uv,float sidePx){',
'  vec3 a=textureLod(uTex0a,uv,lodFor(uSizeA.x,sidePx)).rgb;',
'  vec3 b=textureLod(uTex0b,uv,lodFor(uSizeB.x,sidePx)).rgb;',
'  return mix(a,b,uMix.x);',
'}',
'vec3 layer1(vec2 uv,float sidePx){',
'  vec3 a=textureLod(uTex1a,uv,lodFor(uSizeA.y,sidePx)).rgb;',
'  vec3 b=textureLod(uTex1b,uv,lodFor(uSizeB.y,sidePx)).rgb;',
'  return mix(a,b,uMix.y);',
'}',
'vec3 layer1Soft(vec2 uv,float sidePx){',
'  vec3 a=textureLod(uTex1a,uv,lodFor(uSizeA.y,sidePx)+1.5).rgb;',
'  vec3 b=textureLod(uTex1b,uv,lodFor(uSizeB.y,sidePx)+1.5).rgb;',
'  return mix(a,b,uMix.y);',
'}',
'vec3 layer2(vec2 uv,float sidePx){',
'  vec3 a=textureLod(uTex2a,uv,lodFor(uSizeA.z,sidePx)).rgb;',
'  vec3 b=textureLod(uTex2b,uv,lodFor(uSizeB.z,sidePx)).rgb;',
'  return mix(a,b,uMix.z);',
'}',
'float edgeAlpha(vec2 uv,float edge){',
'  if(edge<=0.0001) return 1.0;',
'  vec2 d=min(uv,1.0-uv);',
'  float t=clamp(min(d.x,d.y)/edge,0.0,1.0);',
'  return t*t*(3.0-2.0*t);',
'}',
'void main(){',
'  float side=max(uRes.x,uRes.y)*exp2(uF);',
'  vec2 q=(gl_FragCoord.xy-uRes*0.5)/side;',
'  vec3 col=layer0(q+0.5,side);',
'  vec2 uv1=q*2.0+0.5;',
'  if(uv1.x>=0.0&&uv1.x<=1.0&&uv1.y>=0.0&&uv1.y<=1.0){',
'    float edge1=0.05*(1.0-smoothstep(0.8,1.0,uF));',
'    col=mix(col,layer1(uv1,side*0.5),edgeAlpha(uv1,edge1));',
'  }',
'  vec2 uv1c=clamp(uv1,0.0,1.0);',
'  vec3 soft1=mix(layer1(uv1c,side*0.5),layer1Soft(uv1c,side*0.5),0.5);',
'  float xf=smoothstep(0.85,1.0,uF);',
'  col=mix(col,soft1,xf);',
'  vec2 uv2=q*4.0+0.5;',
'  if(uv2.x>=0.0&&uv2.x<=1.0&&uv2.y>=0.0&&uv2.y<=1.0){',
'    col=mix(col,layer2(uv2,side*0.25),edgeAlpha(uv2,0.03));',
'  }',
'  outColor=vec4(col,1.0);',
'}'
].join('\n');

function compile(type,src){
  var s=gl.createShader(type);
  gl.shaderSource(s,src); gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){
    console.warn('Shader error:',gl.getShaderInfoLog(s));
    return null;
  }
  return s;
}
function initGL(){
  try{
    gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'});
  }catch(e){ gl=null; }
  if(!gl){ sticky.classList.add('no-gl'); return false; }
  var vs=compile(gl.VERTEX_SHADER,VERT);
  var fs=compile(gl.FRAGMENT_SHADER,FRAG);
  if(!vs||!fs){ sticky.classList.add('no-gl'); gl=null; return false; }
  prog=gl.createProgram();
  gl.attachShader(prog,vs); gl.attachShader(prog,fs); gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){
    console.warn('Program error:',gl.getProgramInfoLog(prog));
    sticky.classList.add('no-gl'); gl=null; return false;
  }
  gl.useProgram(prog);
  var buf=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1, 1,-1, -1,1, 1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  ['uTex0a','uTex0b','uTex1a','uTex1b','uTex2a','uTex2b','uRes','uF','uMix','uSizeA','uSizeB']
    .forEach(function(name){ uni[name]=gl.getUniformLocation(prog,name); });
  gl.uniform1i(uni.uTex0a,0); gl.uniform1i(uni.uTex0b,1);
  gl.uniform1i(uni.uTex1a,2); gl.uniform1i(uni.uTex1b,3);
  gl.uniform1i(uni.uTex2a,4); gl.uniform1i(uni.uTex2b,5);
  gl.clearColor(0x0d/255,0x14/255,0x20/255,1);
  placeholderTex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,placeholderTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,
    new Uint8Array([0x0d,0x14,0x20,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  return true;
}

function isPhone(){
  var coarse=window.matchMedia('(pointer: coarse)').matches;
  var minSide=Math.min(window.screen.width||9999,window.screen.height||9999);
  return coarse&&minSide<600;
}
function resize(){
  var dpr=Math.min(window.devicePixelRatio||1,2);
  var w=sticky.clientWidth||window.innerWidth;
  var h=sticky.clientHeight||window.innerHeight;
  while(dpr>0.5 && (w*dpr)*(h*dpr)>9500000) dpr-=0.25;
  canvas.width=Math.max(1,Math.round(w*dpr));
  canvas.height=Math.max(1,Math.round(h*dpr));
  if(gl) gl.viewport(0,0,canvas.width,canvas.height);
  var wasSharp=sharpEnabled;
  sharpEnabled=canvas.width>1100&&!isPhone();
  if(wasSharp&&!sharpEnabled) downgradeAllSharp();
  schedule();
}
var resizeTimer=null;
window.addEventListener('resize',function(){
  clearTimeout(resizeTimer); resizeTimer=setTimeout(resize,120);
});
window.addEventListener('orientationchange',function(){ setTimeout(resize,200); });

/* ================= picture / texture management ================= */
var sources=[], pics=[];
for(var i=0;i<N;i++){
  sources.push([{status:'idle',img:null},{status:'idle',img:null},{status:'idle',img:null}]);
  pics.push({tier:-1,texByTier:{},curTex:null,curSize:512,prevTex:null,prevSize:512,mix:1,mixStart:0});
}

function placeholderImage(){
  var c=document.createElement('canvas'); c.width=c.height=512;
  var ctx=c.getContext('2d');
  var g=ctx.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#24334d'); g.addColorStop(1,'#101a2c');
  ctx.fillStyle=g; ctx.fillRect(0,0,512,512);
  return c;
}

var lowLoaded=0;
function loadSource(i,tier){
  var s=sources[i][tier];
  if(s.status==='loading'||s.status==='loaded') return;
  s.status='loading';
  var img=new Image();
  img.onload=function(){
    s.status='loaded'; s.img=img;
    if(tier===0) onLowLoaded();
    tryUpgrades(); schedule();
  };
  img.onerror=function(){
    console.warn('Photo failed to load:',assetUrl(i,tier));
    s.status='loaded'; s.img=placeholderImage();
    if(tier===0) onLowLoaded();
    tryUpgrades(); schedule();
  };
  img.src=assetUrl(i,tier);
}
function onLowLoaded(){
  lowLoaded++;
  var pct=Math.round(lowLoaded/N*100);
  loaderFill.style.transform='scaleX('+(lowLoaded/N)+')';
  loaderBar.setAttribute('aria-valuenow',String(pct));
  if(lowLoaded>=N&&!opened) openPage();
}

function drawSquare(ctx,img,dx,dy,size){
  var w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
  var side=Math.min(w,h);
  ctx.drawImage(img,(w-side)/2,(h-side)/2,side,side,dx,dy,size,size);
}
/* Composite: picture i square-cropped, with picture i+1 pasted at exactly
   half size in the exact centre, feathered edges — the nesting that makes
   the dive continuous. */
function featherEdges(ctx,half){
  var f=0.09;
  var stops=[[0,0],[f*0.25,0.156],[f*0.5,0.5],[f*0.75,0.844],[f,1],
             [1-f,1],[1-f*0.75,0.844],[1-f*0.5,0.5],[1-f*0.25,0.156],[1,0]];
  function grad(horizontal){
    var g=horizontal?ctx.createLinearGradient(0,0,half,0)
                    :ctx.createLinearGradient(0,0,0,half);
    stops.forEach(function(s){
      g.addColorStop(s[0],'rgba(0,0,0,'+s[1]+')');
    });
    return g;
  }
  ctx.globalCompositeOperation='destination-in';
  ctx.fillStyle=grad(true);  ctx.fillRect(0,0,half,half);
  ctx.fillStyle=grad(false); ctx.fillRect(0,0,half,half);
  ctx.globalCompositeOperation='source-over';
}
function makeTexture(i,tier){
  if(!gl) return null;
  var pic=pics[i];
  if(pic.texByTier[tier]) return pic.texByTier[tier];
  var base=sources[i][tier], next=sources[mod(i+1,N)][tier];
  if(base.status!=='loaded'||next.status!=='loaded') return null;
  var size=SIZES[tier];
  var c=document.createElement('canvas'); c.width=c.height=size;
  var ctx=c.getContext('2d');
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  drawSquare(ctx,base.img,0,0,size);
  var half=size/2;
  var paste=document.createElement('canvas'); paste.width=paste.height=half;
  var pctx=paste.getContext('2d');
  pctx.imageSmoothingEnabled=true;
  pctx.imageSmoothingQuality='high';
  drawSquare(pctx,next.img,0,0,half);
  featherEdges(pctx,half);
  ctx.drawImage(paste,size/4,size/4);
  var tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  var aniso=gl.getExtension('EXT_texture_filter_anisotropic');
  if(aniso){
    var maxA=Math.min(8,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT));
    gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,maxA);
  }
  pic.texByTier[tier]=tex;
  return tex;
}

function currentK(){ return mod(Math.floor(displayT),N); }
function sharpDesired(){
  var k=currentK(), d=travelDirState, out=[];
  [0,d,2*d,3*d,-d].forEach(function(off){ out.push(mod(k+off,N)); });
  return out;
}
function isVisible(i){
  var k=currentK();
  return i===k||i===mod(k+1,N)||i===mod(k+2,N);
}

function upgradePic(i,tier){
  var pic=pics[i];
  if(tier<=pic.tier) return;
  var tex=makeTexture(i,tier);
  if(!tex) return;
  if(pic.curTex&&isVisible(i)&&opened){
    pic.prevTex=pic.curTex; pic.prevSize=pic.curSize;
    pic.mix=0; pic.mixStart=performance.now();
  }else{
    pic.prevTex=tex; pic.prevSize=SIZES[tier]; pic.mix=1;
  }
  pic.curTex=tex; pic.curSize=SIZES[tier]; pic.tier=tier;
}
function tryUpgrades(){
  if(!gl) return;
  var desired=sharpDesired();
  for(var i=0;i<N;i++){
    if(pics[i].tier<1) makeTexture(i,1);
    if(sharpEnabled&&desired.indexOf(i)>=0&&pics[i].tier<2){
      upgradePic(i,2);
    }
    if(pics[i].tier<1) upgradePic(i,1);
    if(pics[i].tier<0) upgradePic(i,0);
  }
}
function downgradePic(i){
  var pic=pics[i];
  if(pic.tier<2) return;
  var mid=makeTexture(i,1);
  if(!mid) return;
  if(pic.texByTier[2]&&gl) gl.deleteTexture(pic.texByTier[2]);
  delete pic.texByTier[2];
  pic.curTex=mid; pic.curSize=SIZES[1];
  pic.prevTex=mid; pic.prevSize=SIZES[1]; pic.mix=1;
  pic.tier=1;
  var prev=mod(i-1,N);
  if(sharpDesired().indexOf(prev)<0){
    sources[i][2].status='idle'; sources[i][2].img=null;
  }
}
function downgradeAllSharp(){
  for(var i=0;i<N;i++) downgradePic(i);
}

function countLoading(tier){
  var c=0;
  for(var i=0;i<N;i++) if(sources[i][tier].status==='loading') c++;
  return c;
}
function schedule(){
  if(!opened) return;
  var k=currentK(), d=travelDirState;
  if(countLoading(1)===0){
    var order=[0,d,-d,2*d,-2*d,3*d,-3*d,4*d,-4*d];
    for(var a=0;a<order.length;a++){
      var idx=mod(k+order[a],N);
      if(sources[idx][1].status==='idle'){ loadSource(idx,1); break; }
    }
  }
  if(sharpEnabled){
    var desired=sharpDesired();
    for(var i=0;i<N;i++){
      if(pics[i].tier>=2&&desired.indexOf(i)<0&&!isVisible(i)&&pics[i].mix>=1){
        downgradePic(i);
      }
    }
    if(Math.abs(displayVel)<=1.4){
      var wanted=[];
      desired.forEach(function(p){
        wanted.push(p); wanted.push(mod(p+1,N));
      });
      var seen={};
      for(var b=0;b<wanted.length&&countLoading(2)<3;b++){
        var w=wanted[b];
        if(seen[w]) continue; seen[w]=true;
        if(sources[w][2].status==='idle') loadSource(w,2);
      }
    }
  }
}

/* ================= chapter / next card ================= */
var chapterWrap=document.getElementById('chapterWrap');
var chapterLabel=document.getElementById('chapterLabel');
var headline1=document.getElementById('headline1');
var headline2=document.getElementById('headline2');
var subline=document.getElementById('subline');
var shownChapter=0, chapterAnimating=false, animatingTo=0, chapterQueue=[];

function applyChapterText(ch){
  chapterLabel.textContent=CHAPTERS[ch].label;
  headline1.textContent=CHAPTERS[ch].line1;
  headline2.textContent=CHAPTERS[ch].line2;
  subline.textContent=CHAPTERS[ch].sub;
  document.dispatchEvent(new CustomEvent('dive-chapter'));
}

/* Chapter the dive is actually on, as a position 0..N-1 — NOT the wrapped
   ring index: at displayT=N the dive is at the last picture (chapter 3),
   not back at chapter 1. (The old currentK() wrapped mod(N) here, so the
   headline flipped back to chapter 1 at the bottom of the hero.) */
function chapterNow(){
  return chapterFor(clamp(Math.floor(displayT),0,N-1));
}

/* requestChapter: the queue always holds the path from the chapter being
   shown (or animated to) to the LATEST requested target, stepping through
   every intermediate chapter in order — a fast flick can never skip one,
   in either direction (1->2->3, or 3->2->1 on scroll-up). Rebuilding the
   queue on each call (instead of appending) also drops stale chapters:
   if the user flings down then straight back up, a chapter queued for the
   old scroll position must not pop up while they sit at the top. Each
   queued chapter gets its full enter animation + ~900ms dwell. */
function requestChapter(ch){
  if(reduced){ shownChapter=ch; applyChapterText(ch); return; }
  var start=chapterAnimating?animatingTo:shownChapter;
  chapterQueue.length=0;
  if(ch===start){ if(!chapterAnimating) playNextChapter(); return; }
  var step=ch>start?1:-1;
  for(var c=start+step; step>0?c<=ch:c>=ch; c+=step){
    chapterQueue.push(c);
  }
  if(!chapterAnimating) playNextChapter();
}
function playNextChapter(){
  if(chapterAnimating) return; /* never start two swaps at once */
  if(!chapterQueue.length){ chapterAnimating=false; return; }
  chapterAnimating=true;
  var ch=chapterQueue.shift();
  animatingTo=ch;
  chapterWrap.classList.add('leaving');
  setTimeout(function(){
    shownChapter=ch;
    applyChapterText(shownChapter);
    chapterWrap.classList.remove('leaving');
    chapterWrap.classList.add('entering');
    void chapterWrap.offsetWidth;
    chapterWrap.classList.remove('entering');
    /* minimum dwell: chapter stays fully visible ~900ms before the next
       queued chapter may start */
    setTimeout(function(){
      chapterAnimating=false;
      /* re-sync: if the scroll target moved while this chapter played,
         queue the current chapter (requestChapter steps through any
         intermediates). requestChapter starts playback itself when needed,
         so playNextChapter is only called here when nothing re-queued —
         calling both would start the same swap twice. */
      var now=chapterNow();
      if(now!==shownChapter) requestChapter(now);
      else playNextChapter();
    },900);
  },820);
}

var nextCard=document.getElementById('nextCard');
var nextThumb=document.getElementById('nextThumb');
var nextTitle=document.getElementById('nextTitle');
var nextLine=document.getElementById('nextLine');
var shownNext=-1, nextSwapToken=0;
function setNext(idx){
  if(idx===shownNext) return;
  var first=shownNext<0;
  shownNext=idx;
  var token=++nextSwapToken;
  function swap(){
    if(token!==nextSwapToken) return;
    nextThumb.src=assetUrl(idx,0);
    nextThumb.alt=PICTURES[idx].title;
    nextTitle.textContent=PICTURES[idx].title;
    nextLine.textContent=PICTURES[idx].line;
    nextCard.classList.remove('swapping');
  }
  if(first||reduced){ swap(); return; }
  nextCard.classList.add('swapping');
  setTimeout(swap,190);
}

/* ================= movement: scroll-driven + impulse ================= */
function hideHint(){
  if(hintGone) return;
  hintGone=true;
  hint.classList.add('gone');
}
function addImpulse(amount){
  if(reduced||!heroInView()) return;
  impulse=clamp(impulse+amount,-1.6,1.6);
  if(amount!==0) travelDirState=amount>0?1:-1;
  hideHint();
}

window.addEventListener('wheel',function(e){
  if(!heroInView()) return;
  var dy=e.deltaY;
  if(e.deltaMode===1) dy*=16;
  else if(e.deltaMode===2) dy*=window.innerHeight;
  addImpulse(clamp(dy,-240,240)*0.0011);
},{passive:true});

var dragging=false,lastY=0;
canvas.addEventListener('pointerdown',function(e){
  if(e.pointerType==='touch') return; /* touch scrolls the page, which drives the dive */
  dragging=true; lastY=e.clientY;
  try{ canvas.setPointerCapture(e.pointerId); }catch(err){}
  canvas.classList.add('dragging');
  hideHint();
});
canvas.addEventListener('pointermove',function(e){
  if(!dragging) return;
  var dy=e.clientY-lastY;
  lastY=e.clientY;
  addImpulse(-dy*0.004);
});
function endDrag(){
  dragging=false;
  canvas.classList.remove('dragging');
}
canvas.addEventListener('pointerup',endDrag);
canvas.addEventListener('pointercancel',endDrag);

window.addEventListener('keydown',function(e){
  var el=document.activeElement;
  var tag=el?el.tagName:'';
  var inField=tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||(el&&el.isContentEditable);
  if(inField||document.body.classList.contains('panel-open')) return;
  if(e.code==='Space'){
    if(tag==='A'||tag==='BUTTON') return;
    if(!heroInView()) return;
    e.preventDefault();
    paused=!paused;
    hideHint();
  }else if(e.key==='ArrowDown'||e.key==='PageDown'){
    addImpulse(e.key==='PageDown'?0.7:0.35);
  }else if(e.key==='ArrowUp'||e.key==='PageUp'){
    addImpulse(e.key==='PageUp'?-0.7:-0.35);
  }
});

nextCard.addEventListener('click',function(){ addImpulse(1); });

/* header solid state, scroll hint, floating WhatsApp */
function onScroll(){
  var y=window.scrollY;
  topbar.classList.toggle('solid',y>40);
  if(y>24) hideHint();
  var pastHero=y>hero.offsetTop+hero.offsetHeight-window.innerHeight*0.55;
  if(floatWa) floatWa.classList.toggle('show',pastHero&&!document.body.classList.contains('panel-open'));
}
window.addEventListener('scroll',onScroll,{passive:true});

/* ================= render loop ================= */
var lastTime=0,lastSchedule=0;
function frame(now){
  requestAnimationFrame(frame);
  if(!lastTime) lastTime=now;
  var dt=Math.min(0.05,(now-lastTime)/1000);
  lastTime=now;
  if(!opened) return;

  var target=scrollTargetT();
  if(reduced){
    T=target; impulse=0;
  }else{
    T+=(target-T)*(1-Math.exp(-5.5*dt));
    if(Math.abs(target-T)<0.0004) T=target;
    if(!paused){
      impulse*=Math.exp(-2.1*dt);
      if(Math.abs(impulse)<0.0004) impulse=0;
    }
  }
  prevDisplayT=displayT;
  displayT=T+impulse;
  /* Cap displayT velocity: a flick must not teleport across chapters.
     Max ~3 pictures/second (non-reduced only; reduced motion jumps
     straight to the scroll position by design). */
  if(!reduced&&dt>0){
    var maxStep=3*dt;
    var dD=displayT-prevDisplayT;
    if(dD>maxStep) displayT=prevDisplayT+maxStep;
    else if(dD<-maxStep) displayT=prevDisplayT-maxStep;
  }
  if(dt>0){
    var instVel=(displayT-prevDisplayT)/dt;
    displayVel+=(instVel-displayVel)*Math.min(1,dt*6);
    if(Math.abs(displayVel)>0.05) travelDirState=displayVel>0?1:-1;
  }

  if(!heroInView()) return; /* sticky has released; skip GL work below the hero */

  var kFloat=Math.floor(displayT);
  var k=mod(kFloat,N);
  var f=displayT-kFloat;
  requestChapter(chapterNow());
  setNext(mod(Math.round(displayT)+1,N));

  if(now-lastSchedule>200){ lastSchedule=now; schedule(); }

  if(!gl) return;
  var mixes=[1,1,1],sizeA=[512,512,512],sizeB=[512,512,512];
  for(var layer=0;layer<3;layer++){
    var pic=pics[mod(k+layer,N)];
    if(pic.mix<1){
      pic.mix=Math.min(1,(now-pic.mixStart)/450);
    }
    mixes[layer]=pic.mix;
    sizeA[layer]=pic.prevSize;
    sizeB[layer]=pic.curSize;
    gl.activeTexture(gl.TEXTURE0+layer*2);
    gl.bindTexture(gl.TEXTURE_2D,pic.prevTex||pic.curTex||placeholderTex);
    gl.activeTexture(gl.TEXTURE0+layer*2+1);
    gl.bindTexture(gl.TEXTURE_2D,pic.curTex||placeholderTex);
  }
  gl.uniform2f(uni.uRes,canvas.width,canvas.height);
  gl.uniform1f(uni.uF,f);
  gl.uniform3f(uni.uMix,mixes[0],mixes[1],mixes[2]);
  gl.uniform3f(uni.uSizeA,sizeA[0],sizeA[1],sizeA[2]);
  gl.uniform3f(uni.uSizeB,sizeB[0],sizeB[1],sizeB[2]);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
}

/* ================= open ================= */
function openPage(){
  opened=true;
  for(var i=0;i<N;i++) upgradePic(i,0);
  T=scrollTargetT(); displayT=T; prevDisplayT=T;
  setNext(mod(Math.round(displayT)+1,N));
  document.body.classList.add('ready');
  loader.classList.add('done');
  setTimeout(function(){ loader.style.display='none'; },1100);
  onScroll();
  schedule();
}

setTimeout(function(){
  if(!opened){
    for(var i=0;i<N;i++){
      if(sources[i][0].status!=='loaded'){
        sources[i][0].status='loaded';
        sources[i][0].img=placeholderImage();
      }
    }
    openPage();
  }
},12000);

initGL();
(function(){var fb=document.querySelector('.hero-fallback img'); if(fb) fb.src=assetUrl(0,0);})();
resize();

/* demo ribbon: measure its wrapped height so the fixed topbar sits below it
   (on phones the ribbon wraps to 2-3 lines; a fixed 30px offset clips the
   wordmark). No ribbon on real client sites -> height 0, topbar at top:0. */
function syncRibbon(){
  var r=document.querySelector('.demo-ribbon');
  document.documentElement.style.setProperty('--ribbon-h',(r?r.offsetHeight:0)+'px');
}
syncRibbon();
window.addEventListener('resize',syncRibbon);
if(document.fonts&&document.fonts.ready) document.fonts.ready.then(syncRibbon);

applyChapterText(0);
requestAnimationFrame(frame);
for(var j=0;j<N;j++) loadSource(j,0);
})();
