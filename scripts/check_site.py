"""CI gate: broken internal links/assets, forbidden secret files, SEO basics. Usage: check_site.py <dir>"""
import os,re,sys,glob,urllib.parse
R=os.path.abspath(sys.argv[1]);bad=[]
def ex(p):
    p=p.split('#')[0].split('?')[0]
    if p in('','/'):return True
    q=R+urllib.parse.unquote(p)
    return os.path.isfile(q) or os.path.isfile(q+'.html') or os.path.isfile(q.rstrip('/')+'/index.html') or p.startswith(('/Attention','/api/')) or p=='/inquire.php'
pages=glob.glob(R+'/*.html')+[R+'/ai/index.html'];nm=lambda f:os.path.relpath(f,R);ids={nm(f):set(re.findall(r'id="([^"]+)"',open(f,encoding='utf-8').read())) for f in pages}
for f in pages:
    t=open(f,encoding='utf-8').read();n=nm(f)
    for u in re.findall(r'(?:href|src)="([^"]+)"',t):
        if u.startswith(('http','mailto:','tel:','data:','javascript')):continue
        if u.startswith('#'):
            if u[1:] and u[1:] not in ids[n]:bad.append(f'{n}: missing anchor {u}')
        elif not ex(u):bad.append(f'{n}: broken link {u}')
    if n in('index.html','talent.html','404.html') and re.search(r'href="/(lectures|ai|AIskp|Attention)\b',t):bad.append(f'{n}: links to the unlisted learning material')
    if n in('index.html','ai/index.html','talent.html'):
        if not re.search(r'<title>[^<]{10,}</title>',t):bad.append(f'{n}: title')
        if not re.search(r'name="description" content="[^"]{60,}',t):bad.append(f'{n}: meta description')
        if 'rel="canonical"' not in t:bad.append(f'{n}: canonical')
        if len(re.findall(r'<h1[ >]',t))!=1:bad.append(f'{n}: need exactly one h1')
for pat in('config.php','.env*','*.sqlite*','mail-config.php','gas-mail.php','.hc_secret','*.bak*','*.zip'):
    for root,_,fs in os.walk(R):
        import fnmatch
        for f in fs:
            if fnmatch.fnmatch(f,pat) and not root.endswith('/api'):bad.append('forbidden file: '+os.path.join(root,f))
for must in('robots.txt','sitemap.xml','.htaccess','404.html'):
    if not os.path.isfile(R+'/'+must):bad.append('missing '+must)
print('\n'.join(bad) if bad else 'site checks OK');sys.exit(1 if bad else 0)
