"""Post-build optimisation: self-hosted fonts, bundled+minified JS, minified CSS, lighter images, cache-busting."""
import os,re,glob,shutil,subprocess,hashlib,sys
from PIL import Image
OUT='/home/claude/site_out';FN='/tmp/fnt/node_modules'
ESB=FN+'/.bin/esbuild'
def rd(p):return open(p,encoding='utf-8').read()
def wr(p,t):open(p,'w',encoding='utf-8').write(t)
saved={}
# ---- fonts (latin subset, same origin, no third-party round trips)
os.makedirs(OUT+'/assets/fonts',exist_ok=True)
for src,dst in [('@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','manrope.woff2'),
                ('@fontsource-variable/fraunces/files/fraunces-latin-opsz-normal.woff2','fraunces.woff2'),
                ('@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2','fraunces-italic.woff2')]:
    shutil.copy(f'{FN}/{src}',f'{OUT}/assets/fonts/{dst}')
FF=("@font-face{font-family:Manrope;font-style:normal;font-weight:200 800;font-display:swap;src:url(/assets/fonts/manrope.woff2) format('woff2')}"
    "@font-face{font-family:Fraunces;font-style:normal;font-weight:100 900;font-display:swap;src:url(/assets/fonts/fraunces.woff2) format('woff2')}"
    "@font-face{font-family:Fraunces;font-style:italic;font-weight:100 900;font-display:swap;src:url(/assets/fonts/fraunces-italic.woff2) format('woff2')}")
css=OUT+'/assets/css/site.css';wr(css,FF+rd(css))
PRE='<link rel="preload" href="/assets/fonts/manrope.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/fraunces.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/fraunces-italic.woff2" as="font" type="font/woff2" crossorigin>'
htmls=[p for p in glob.glob(OUT+'/*.html') if not p.endswith('AIskp.html')]
for p in htmls:
    t=rd(p)
    t=re.sub(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\s*<link rel="preconnect" href="https://fonts\.gstatic\.com" crossorigin>\s*','',t)
    t=re.sub(r'<link href="https://fonts\.googleapis\.com/css2[^>]*>',PRE,t)
    wr(p,t)
# ---- hover-only photos load on demand (see fx.js)
for p in htmls:
    t=rd(p);t=re.sub(r'<img class="b" src="(/assets/images/[^"]+)"',r'<img class="b" data-src="\1"',t)
    if 'class="moments' in t:  # the first card shows its second photo by default, so keep that one eager
        t=t.replace('<img class="b" data-src=','<img class="b" src=',1)
    wr(p,t)
# ---- bundle deferred scripts per page
for p in htmls:
    t=rd(p);tags=re.findall(r'<script src="/assets/js/([\w.-]+\.js)\?v=\d+" defer></script>',t)
    if len(tags)<2:continue
    name='app-'+os.path.basename(p)[:-5]+'.js'
    LATE={'heroorb.js','orbit.js','lectures.js','sphere.js','home.js'}
    def _w(n):
        c=rd(OUT+'/assets/js/'+n)
        return ("(window.requestIdleCallback||function(f){setTimeout(f,120)})(function(){"+c+"\n},{timeout:1800});") if n in LATE else c
    wr(OUT+'/assets/js/'+name,';\n'.join(_w(n) for n in tags)+';\n')
    first=True
    def rep(m):
        global first
        if first:first=False;return '<script src="/assets/js/%s?v=BUILDID" defer></script>'%name
        return ''
    t=re.sub(r'<script src="/assets/js/[\w.-]+\.js\?v=\d+" defer></script>',rep,t);wr(p,t)
# ---- drop scripts no page references any more (they live inside the bundles)
_all=''.join(rd(p) for p in glob.glob(OUT+'/*.html'))
for f in glob.glob(OUT+'/assets/js/*.js'):
    if '/assets/js/'+os.path.basename(f) not in _all: os.remove(f)
# ---- images: drop unused, recompress
texts=''.join(rd(p) for p in glob.glob(OUT+'/*.html')+glob.glob(OUT+'/assets/js/*.js')+glob.glob(OUT+'/assets/css/*.css'))
before=after=0
for f in glob.glob(OUT+'/assets/images/*.webp'):
    n=os.path.basename(f)[:-5];sz=os.path.getsize(f);before+=sz
    if (n+'.webp') not in texts and ("'"+n+"'") not in texts:
        os.remove(f);continue
    im=Image.open(f)
    if n=='hero-ai':
        im=im.convert('RGBA');im.thumbnail((620,620),Image.LANCZOS);im.save(f,'WEBP',quality=74,alpha_quality=65,method=6)
    elif sz>45000:
        im.save(f,'WEBP',quality=68,method=6)
    if os.path.getsize(f)>sz:
        pass
    after+=os.path.getsize(f)
print('images %dKB -> %dKB'%(before//1024,after//1024))
# ---- minify
def mini(p,loader):
    t=open(p,'rb').read();r=subprocess.run([ESB,'--minify','--loader='+loader,'--log-level=error'],input=t,capture_output=True)
    if r.returncode==0 and r.stdout:
        open(p,'wb').write(r.stdout);return len(t),len(r.stdout)
    print('minify failed',p,r.stderr[:200]);return len(t),len(t)
a=b=0
for p in glob.glob(OUT+'/assets/js/*.js'):
    x,y=mini(p,'js');a+=x;b+=y
x,y=mini(css,'css');a+=x;b+=y
print('js+css %dKB -> %dKB'%(a//1024,b//1024))
# ---- cache bust
bid=hashlib.md5(b''.join(open(p,'rb').read() for p in sorted(glob.glob(OUT+'/assets/js/*.js')+[css]))).hexdigest()[:8]
for p in htmls:
    t=rd(p);t=re.sub(r'(\.(?:js|css))\?v=\d+(?![\w])',r'\1?v=BUILDID',t);t=t.replace('BUILDID',bid);wr(p,t)
print('build id',bid)
