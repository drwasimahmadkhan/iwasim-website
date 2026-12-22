/* Hero centrepiece: a liquid "AI core" that breathes, with three tilted rings and glowing beads orbiting it. Canvas, no images. */
(function(){
var cv=document.querySelector('.oh .orbcv');if(!cv||!cv.getContext)return;
var ctx=cv.getContext('2d'),S=cv.width,C=S/2,TAU=Math.PI*2;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var RINGS=[{r:.40,tilt:1.15,sp:.00018,ph:0,n:3,bs:.0007},{r:.35,tilt:.55,sp:-.00026,ph:2.1,n:2,bs:-.0010},{r:.44,tilt:1.42,sp:.00011,ph:4.0,n:2,bs:.0005}];
var SPARK=[];for(var i=0;i<26;i++)SPARK.push({a:Math.random()*TAU,d:.2+Math.random()*.3,s:.00004+Math.random()*.00008,z:1+Math.random()*2.2,o:Math.random()});
function pal(){var dk=document.documentElement.getAttribute('data-theme')==='dark';
 return dk?{glow:'255,196,130',c0:'#fff1dc',c1:'#e8b27a',c2:'#a8612f',c3:'#4a2614',ring:'255,214,170',bead:'#ffe3bd',spark:'255,214,170'}
          :{glow:'199,136,73',c0:'#fff3df',c1:'#e3b07c',c2:'#b4713f',c3:'#74421f',ring:'111,61,34',bead:'#7b4220',spark:'156,95,56'}}
function pt(R,th,tilt,ph){var x=R*Math.cos(th),y=R*Math.sin(th),y2=y*Math.cos(tilt),z=y*Math.sin(tilt);
 return [x*Math.cos(ph)-y2*Math.sin(ph),x*Math.sin(ph)+y2*Math.cos(ph),z]}
function ring(rg,t,p,front){var R=rg.r*S,ph=rg.ph+t*rg.sp,N=96,prev=null;
 ctx.lineWidth=front?2.2:1.4;
 for(var i=0;i<=N;i++){var th=i/N*TAU,q=pt(R,th,rg.tilt,ph),f=q[2]>=0;
  if(prev&&f===front&&prev.f===front){ctx.strokeStyle='rgba('+p.ring+','+(front?.55:.2)+')';ctx.beginPath();ctx.moveTo(C+prev.x,C+prev.y);ctx.lineTo(C+q[0],C+q[1]);ctx.stroke()}
  prev={x:q[0],y:q[1],f:f}}
 for(var b=0;b<rg.n;b++){var a=t*rg.bs+b*TAU/rg.n,q2=pt(R,a,rg.tilt,ph),f2=q2[2]>=0;if(f2!==front)continue;
  var sc=.75+.45*(q2[2]/R+.5),x=C+q2[0],y=C+q2[1],rad=(front?9:6)*sc,g=ctx.createRadialGradient(x,y,0,x,y,rad*3.2);
  g.addColorStop(0,'rgba('+p.glow+','+(front?.75:.35)+')');g.addColorStop(1,'rgba('+p.glow+',0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad*3.2,0,TAU);ctx.fill();
  ctx.fillStyle=p.bead;ctx.globalAlpha=front?1:.6;ctx.beginPath();ctx.arc(x,y,rad*.55,0,TAU);ctx.fill();ctx.globalAlpha=1}}
function blob(R,t,k,off){ctx.beginPath();var N=72;
 for(var i=0;i<=N;i++){var a=i/N*TAU,r=R*(1+.034*Math.sin(3*a+t*.0011+off)+.024*Math.sin(5*a-t*.0016+off*1.7)+.013*Math.sin(7*a+t*.0023)+.008*Math.sin(2*a+t*.0007)*k);
  var x=C+r*Math.cos(a),y=C+r*Math.sin(a);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}
function draw(t){var p=pal();ctx.clearRect(0,0,S,S);
 /* ambient glow */
 var pulse=1+.04*Math.sin(t*.0014),g=ctx.createRadialGradient(C,C,S*.08,C,C,S*.5*pulse);
 g.addColorStop(0,'rgba('+p.glow+',.38)');g.addColorStop(.55,'rgba('+p.glow+',.12)');g.addColorStop(1,'rgba('+p.glow+',0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,S,S);
 RINGS.forEach(function(r){ring(r,t,p,false)});
 /* body: a polished sphere inside a liquid shell */
 var R=S*.215*pulse;
 for(var q=0;q<2;q++){blob(R*(1.16+q*.1),t*(q?-1:1),1,1.3+q*2);ctx.strokeStyle='rgba('+p.ring+','+(q?.18:.3)+')';ctx.lineWidth=1.6;ctx.stroke();ctx.fillStyle='rgba('+p.glow+','+(q?.05:.1)+')';ctx.fill()}
 ctx.beginPath();ctx.arc(C,C,R,0,TAU);
 var hx=C-R*.34+Math.sin(t*.0009)*R*.08,hy=C-R*.38+Math.cos(t*.0011)*R*.06;
 var gr=ctx.createRadialGradient(hx,hy,R*.05,C+R*.08,C+R*.12,R*1.2);
 gr.addColorStop(0,p.c0);gr.addColorStop(.3,p.c1);gr.addColorStop(.72,p.c2);gr.addColorStop(1,p.c3);
 ctx.fillStyle=gr;ctx.fill();
 /* inner flowing light */
 ctx.save();ctx.clip();
 for(var k=0;k<3;k++){var a=t*.0006*(k+1)+k*2.1,x=C+Math.cos(a)*R*.5,y=C+Math.sin(a*1.3)*R*.45,rr=R*(.55+.12*k),
   lg=ctx.createRadialGradient(x,y,0,x,y,rr);lg.addColorStop(0,'rgba(255,236,205,'+(.34-k*.07)+')');lg.addColorStop(1,'rgba(255,236,205,0)');
   ctx.fillStyle=lg;ctx.fillRect(C-R*1.2,C-R*1.2,R*2.4,R*2.4)}
 var sh=ctx.createRadialGradient(C+R*.2,C+R*.6,R*.1,C+R*.2,C+R*.6,R*.9);sh.addColorStop(0,'rgba(30,12,4,0)');sh.addColorStop(1,'rgba(30,12,4,.28)');
 ctx.fillStyle=sh;ctx.fillRect(C-R*1.2,C-R*1.2,R*2.4,R*2.4);ctx.restore();
 /* gloss */
 var gl=ctx.createRadialGradient(hx,hy,0,hx,hy,R*.34);gl.addColorStop(0,'rgba(255,255,255,.85)');gl.addColorStop(1,'rgba(255,255,255,0)');
 ctx.fillStyle=gl;ctx.beginPath();ctx.ellipse(hx,hy,R*.3,R*.2,-.5,0,TAU);ctx.fill();
 RINGS.forEach(function(r){ring(r,t,p,true)});
 /* sparks */
 SPARK.forEach(function(s){var a=s.a+t*s.s*3,d=s.d*S+Math.sin(t*.0008+s.o*9)*8,x=C+Math.cos(a)*d,y=C+Math.sin(a)*d*.8,al=.25+.5*Math.abs(Math.sin(t*.001+s.o*6));
  ctx.fillStyle='rgba('+p.spark+','+al.toFixed(2)+')';ctx.beginPath();ctx.arc(x,y,s.z,0,TAU);ctx.fill()})}
draw(reduce?0:2400);
if(reduce)return;
var raf=0,vis=true,hid=false;
var SLOW=.4;
var lastT=0;function f(now){raf=requestAnimationFrame(f);if(now-lastT<33)return;lastT=now;draw(now*SLOW)}
function run(){if(!raf&&vis&&!hid)raf=requestAnimationFrame(f)}
function stop(){if(raf){cancelAnimationFrame(raf);raf=0}}
if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[0].isIntersecting;vis?run():stop()}).observe(cv);
document.addEventListener('visibilitychange',function(){hid=document.hidden;hid?stop():run()});
run();
})();
