/* Closing scene: a field of photo tiles on the inside of a slowly turning sphere, with a call to action.
   Vanilla port of the "closing tiles sphere" component (layout and projection maths kept), tied to page scroll. */
(function(){
var roots=[].slice.call(document.querySelectorAll('.cs'));if(!roots.length)return;
var RAD=Math.PI/180,TAU=Math.PI*2;
var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var DEF=['talk','award','ai-ring','board','present','gesture','ai-panels','group','slide','hall','walk','audience','side','ai'].map(function(n){return '/assets/images/'+n+'.webp'});
function clamp(a,v,b){return Math.min(b,Math.max(a,v))}
function smooth(a,b,v){var t=clamp(0,(v-a)/(b-a),1);return t*t*(3-2*t)}
function layout(W,H,safe,rows,fov,fill,n){
 var F=Math.max(W,H*1.2,560)/2/Math.tan(clamp(25,fov,65)*RAD),span=2*Math.atan(Math.sqrt(W*H)/2/F),l=clamp(.7,Math.sqrt(W*H)/1138,1),
 d=span/clamp(2,rows*l,16)*1.06,c=clamp(.4,fill,.9),u=(safe.y1-safe.y0)/2,p=Math.max(8,H/2-u),big=F*d*c>.75*p,
 m=big?Math.max(d,Math.atan((u+p/2)/F)):d,h=big?Math.min(.6*p,F*m*c):F*m*c,w=h*4/3,
 I=Math.min(Math.floor(72*RAD/m),Math.max(1,Math.ceil((Math.atan((H/2+Math.abs(safe.y0+safe.y1)/2)/F)+h/F/2)/m-1e-9)-1)),
 B=Math.cos(Math.min(I*m+h/F/2,Math.PI/2-.01)),D=2*Math.max(1,Math.floor(Math.PI*B/(m*4/3))),j=TAU/D,lat=[],lon=[],img=[];
 for(var V=-I;V<=I;V++)for(var L=V&1;L<D;L+=2){lat.push(V*m);lon.push(L*j);img.push(((((L>>1)+(V+I)*5)%n)+n)%n)}
 return {F:F,w:w,h:h,W:W,H:H,safe:safe,lat:lat,lon:lon,img:img}}
function wash(o,lat,lon){
 var F=o.F,w=o.w,h=o.h,W=o.W,H=o.H,safe=o.safe,cl=Math.cos(lat),sl=Math.sin(lat),co=Math.cos(lon),so=Math.sin(lon),
 ctr=[F*cl*so,F*sl,F*cl*co],ex=[co,0,-so],ey=[-sl*so,cl,-sl*co],xs=[],ys=[],q=[[-1,1],[1,1],[1,-1],[-1,-1]];
 for(var i=0;i<4;i++){var a=q[i][0],b=q[i][1],z=ctr[2]+(a*w*ex[2]+b*h*ey[2])/2;if(z<.15*F)return 1;
  xs.push(F*(ctr[0]+(a*w*ex[0]+b*h*ey[0])/2)/z);ys.push(-F*(ctr[1]+(a*w*ex[1]+b*h*ey[1])/2)/z)}
 var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys);
 if(x0>W/2||x1<-W/2||y0>H/2||y1<-H/2)return 1;
 var A=cl*co,mx=F*cl*so/A,my=-F*sl/A,k=1.08,bx0=mx+(x0-mx)*k,bx1=mx+(x1-mx)*k,by0=my+(y0-my)*k,by1=my+(y1-my)*k,
 ft=Math.max(smooth(0,1.5*w,Math.max(safe.x0-2-bx1,bx0-safe.x1-2)),smooth(0,.15*h,Math.max(safe.y0-2-by1,by0-safe.y1-2))),
 X=.34*smooth(.7,1.3,Math.hypot(mx/(W/2),my/(H/2))),facing=cl*co-(w*Math.abs(so)+h*Math.abs(sl*co))/2/F;
 return 1-(1-X)*ft*smooth(.15,.32,facing)}

roots.forEach(function(root){
 var field=root.querySelector('.cs-field'),world=root.querySelector('.cs-world'),copy=root.querySelector('.cs-copy'),btn=root.querySelector('.cs-btn');
 var tiles=(root.getAttribute('data-tiles')||'').split(',').filter(Boolean);if(!tiles.length)tiles=DEF;
 var speed=1.3,boost=2.5,rows=10,fov=47,fill=.9;
 var lay=null,els=[],focus=-1,hot=false,vis=false,raf=0,last=0,t=0,drag=0,vel=0,push=0,rate=reduce?1:boost,sc=0,scT=0,down=null;
 var ov=null;

 function build(){
  var r=root.getBoundingClientRect(),c=copy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,mg=r.width<768?32/3:16,
  safe={x0:c.left-cx-mg,y0:c.top-cy-mg,x1:c.right-cx+mg,y1:c.bottom-cy+mg};
  if(r.width<10)return;
  var nl=layout(r.width,r.height,safe,rows,fov,fill,tiles.length);
  var same=lay&&lay.lat.length===nl.lat.length&&Math.abs(lay.w-nl.w)<.5;
  lay=nl;field.style.perspective=lay.F+'px';
  if(!same){world.innerHTML='';els=[];
   for(var i=0;i<lay.lat.length;i++){var d=document.createElement('div');d.className='cs-tile';d.setAttribute('data-i',i);
    var im=new Image();im.src=tiles[lay.img[i]];im.alt='';im.draggable=false;im.decoding='async';d.appendChild(im);world.appendChild(d);els.push(d)}}
  els.forEach(function(d){d.style.width=lay.w+'px';d.style.height=lay.h+'px';d.style.left=-lay.w/2+'px';d.style.top=-lay.h/2+'px'});
  field.classList.add('on');draw()}

 function draw(){
  if(!lay)return;
  for(var i=0;i<lay.lat.length;i++){var el=els[i];if(!el)continue;
   var lon=(lay.lon[i]+4*RAD*t+drag+sc)%TAU;if(lon<0)lon+=TAU;if(lon>Math.PI)lon-=TAU;
   var lat=lay.lat[i],ws=Math.abs(lon)>1.45?1:wash(lay,lat,lon);
   if(ws>=.995){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue}
   el.style.visibility='visible';el.style.opacity=(1-ws).toFixed(3);el.style.pointerEvents=ws>.6?'none':'auto';
   el.style.transform='translateZ('+lay.F+'px) rotateY('+(-lon)+'rad) rotateX('+(-lat)+'rad) translateZ('+(-lay.F)+'px)'}}

 function progress(){var r=root.getBoundingClientRect(),p=(r.top+r.height/2-innerHeight/2)/innerHeight;p=clamp(-1.2,p,1.2);
  root.style.setProperty('--sp',p.toFixed(3));return p}

 function frame(now){
  var dt=Math.min(.034,((now-last)/1000)||0);last=now;
  var target=hot?boost:1;rate+=(target-rate)*(1-Math.exp(-dt/(target>rate?.23:1.17)));
  var p=progress();scT=reduce?0:p*1.1;sc+=(scT-sc)*(1-Math.exp(-dt*5));
  if(!reduce&&focus<0)t+=dt*speed*rate;
  if(!down){vel=reduce?0:(vel+push)*.972;push*=.965;drag+=vel*dt*60}
  draw();raf=vis&&!document.hidden?requestAnimationFrame(frame):0}
 function start(){if(!raf&&vis&&lay){last=performance.now();raf=requestAnimationFrame(frame)}}

 /* pointer: drag to turn, click a tile to open it */
 field.addEventListener('pointerdown',function(e){if(e.button!==0)return;down={x:e.clientX,id:e.pointerId,moved:false};vel=push=0});
 addEventListener('pointermove',function(e){if(!down||e.pointerId!==down.id||!lay)return;var dx=e.clientX-down.x;
  if(!down.moved&&Math.abs(dx)<4)return;
  if(!down.moved){down.moved=true;try{field.setPointerCapture(e.pointerId)}catch(_){}field.style.cursor='grabbing'}
  down.x=e.clientX;drag+=dx/lay.F;push+=((dx/lay.F)*.24-push)*.36});
 function up(e){if(!down||e.pointerId!==down.id)return;var moved=down.moved;down=null;field.style.cursor='';
  try{if(field.hasPointerCapture(e.pointerId))field.releasePointerCapture(e.pointerId)}catch(_){}
  if(!moved){var h=document.elementFromPoint(e.clientX,e.clientY);h=h&&h.closest&&h.closest('.cs-tile');if(h&&field.contains(h))open(+h.getAttribute('data-i'))}}
 addEventListener('pointerup',up);addEventListener('pointercancel',up);

 function open(i){if(!lay)return;focus=i;
  ov=document.createElement('div');ov.className='cs-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Photo preview');
  ov.innerHTML='<img alt="" src="'+tiles[lay.img[i]]+'"><button type="button" class="cs-x" aria-label="Close">&times;</button>';
  root.appendChild(ov);root.classList.add('zoom');var x=ov.querySelector('.cs-x');x.focus();
  ov.addEventListener('click',close);document.addEventListener('keydown',key)}
 function key(e){if(e.key==='Escape')close()}
 function close(){if(!ov)return;ov.remove();ov=null;focus=-1;root.classList.remove('zoom');document.removeEventListener('keydown',key);btn.focus({preventScroll:true})}

 /* button: faster turn and a soft light that follows the pointer */
 btn.addEventListener('pointerenter',function(){hot=true});btn.addEventListener('pointerleave',function(){hot=false});
 btn.addEventListener('focus',function(){hot=true});btn.addEventListener('blur',function(){hot=false});
 btn.addEventListener('pointermove',function(e){var r=btn.getBoundingClientRect();btn.style.setProperty('--mx',((e.clientX-r.left)/r.width*100).toFixed(1)+'%');btn.style.setProperty('--my',((e.clientY-r.top)/r.height*100).toFixed(1)+'%')});

 var ready=false;function gate(){if(ready)build()}
 if(window.ResizeObserver){var ro=new ResizeObserver(gate);ro.observe(root);ro.observe(copy)}else addEventListener('resize',gate);
 /* only create the tiles (and fetch their photos) when the scene is about to be reached */
 if(window.IntersectionObserver){var near=new IntersectionObserver(function(es){if(es[0].isIntersecting){ready=true;build();start();near.disconnect()}},{rootMargin:'900px 0px'});near.observe(root)}else{ready=true;build()}
 var io=new IntersectionObserver(function(es){vis=es[0].isIntersecting;if(vis){root.classList.add('in');start()}},{rootMargin:'120px 0px'});io.observe(root);
 document.addEventListener('visibilitychange',start);
 if(reduce){root.classList.add('in');progress()}
});

/* scroll reveal for the form fields that follow the scenes */
var items=[].slice.call(document.querySelectorAll('#f>*,#sf .fgrid>*,#rf>*'));
if(items.length){items.forEach(function(x,i){x.classList.add('rv');x.style.transitionDelay=Math.min(i,10)*55+'ms'});
 if(reduce||!window.IntersectionObserver)items.forEach(function(x){x.classList.add('in')});
 else{var o=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');o.unobserve(e.target)}})},{threshold:.12});items.forEach(function(x){o.observe(x)})}}
})();
