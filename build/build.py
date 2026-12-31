import re,os,shutil
P=open('/home/claude/preview/index.html').read()
OUT='/home/claude/site_out'
shutil.rmtree(OUT,ignore_errors=True)
for d in ['assets/css','assets/js','assets/images','api/storage','ai']: os.makedirs(f'{OUT}/{d}')
V='20261210'

css='\n'.join(re.findall(r'<style>(.*?)</style>',P,re.S))
css+='\n'+open('src/extra.css').read()
css=css.replace("images/","/assets/images/")
open(f'{OUT}/assets/css/site.css','w').write(css)
body=re.sub(r'<style>.*?</style>','',P,flags=re.S)

def cut(a,b,s=body):
    i=s.index(a);j=s.index(b,i)+len(b);return s[i:j]
header=cut('<header>','</header>')
home=cut('<main id="home">','</main>')
talent=cut('<main id="talent" hidden>','</main>')
modal=cut('<div class="mdl" id="mdl"','</div></div>\n')
footer=cut('<footer>','</footer>')
top_btn='<button class="top" id="top-btn" type="button" aria-label="Back to top">↑</button>'
mesh='<div class="mesh"></div><div class="prog" id="prog"></div>'
float_el=re.search(r'<div class="float" id="float">.*?</div>',home,re.S).group(0)

def fix_links(h):
    for a in ['problems','proof','ways','contact','learn','start']:
        h=h.replace(f'href="#{a}"',f'href="/#{a}"')
    h=h.replace('href="#top"','href="/"')
    h=h.replace('href="#talent-seeker"','href="/talent"').replace('href="#talent-recruiter"','href="/talent#recruiter"')
    h=h.replace('images/','/assets/images/')
    return h
header=fix_links(header);footer=fix_links(footer);home=fix_links(home);talent=fix_links(talent)
_bk='<a class="btn pri mag" href="/#contact">Book a 1:1</a>'
assert _bk in header
header=header.replace(_bk,'<a href="/#contact">Book a 1:1</a><a class="btn pri mag" href="/#student">Connect with me</a>')
# Lectures and learning material are unlisted: they live at /ai/ and nothing on the site links there.
footer=footer.replace('<li><a href="https://www.linkedin','<li><a rel="noopener" target="_blank" href="https://www.linkedin').replace('<li><a href="https://scholar','<li><a rel="noopener" target="_blank" href="https://scholar').replace('<li><a href="https://github','<li><a rel="noopener" target="_blank" href="https://github')
home=home.replace('href="/talent#recruiter">Find talent','href="/talent#recruiter">Find talent').replace('<a class="btn pri mag" href="/talent">Create my profile</a>','<a class="btn pri mag" href="/talent#seeker">Create my profile</a>')
header=header.replace('href="/talent">Talent hub','href="/talent">Talent hub')

# ---- closing photo-sphere scenes (contact, job seekers)
SC_C='<section class="cs" id="reach" aria-label="Write to me"><div class="cs-field" aria-hidden="true"><div class="cs-world"></div></div><div class="cs-copy"><h2>Got a problem<br>to <span class="grad">solve?</span></h2><a class="cs-btn" href="#contact"><span class="cs-av" aria-hidden="true"></span><span class="cs-t"><b>Write to me<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></b><small>Online or onsite</small></span></a></div></section>\n'
SC_T='<section class="cs" id="join" aria-label="Create my profile"><div class="cs-field" aria-hidden="true"><div class="cs-world"></div></div><div class="cs-copy"><h2>Looking for your <span class="grad">next role?</span></h2><a class="cs-btn" href="#talent-forms"><span class="cs-av" aria-hidden="true"></span><span class="cs-t"><b>Create my profile<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></b><small>Fresh grads and job seekers</small></span></a></div></section>\n'
home=home.replace('<section class="blk band" id="contact"',SC_C+'<section class="blk band" id="contact"',1)

talent=talent.replace('<section class="blk" style="padding-top:128px">',SC_T+'<section class="blk" id="talent-forms" style="padding-top:64px">',1)

mark='<section class="blk" style="padding:20px 0"><div class="wrap rv"><div class="tz">'
assert mark in home
ICO={'cal':'<path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1z"/>',
 'sl':'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
 'tal':'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.900 1.900 6.500 5.500M17 5.500a3.500 3.500 0 010 6.500M18.500 14.800c1.800.7 2.800 2.400 3 5.200"/>',
 'bk':'<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zM4 19a2 2 0 012-2h13"/>',
 'mic':'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>'}
def _ic(k): return '<span class="qa-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICO[k]+'</svg></span>'
_qa=[('/#contact','cal','Book a 1:1','Describe the problem, pick a time','pri'),('/#ways','mic','Keynotes and workshops','For your event or team',''),('/talent','tal','Talent hub','Hire or get hired','')]
quick='<section class="blk qa" id="start" aria-label="Where to go"><div class="wrap"><div class="sec-h rv"><span class="eyebrow" style="--cl:var(--s2);--cd:var(--s2-d)">START HERE</span><h2>What do you <span class="grad">need?</span></h2></div><div class="qa-g">'
for _i,(_h_,_k,_t,_d,_c) in enumerate(_qa):
    quick+='<a class="qa-c rv %s" href="%s" style="transition-delay:%.2fs">%s<span class="qa-t"><b>%s</b><small>%s</small></span><span class="qa-go" aria-hidden="true">\u2192</span></a>'%(_c,_h_,_i*.06,_ic(_k),_t,_d)
quick+='</div></div></section>\n'
_LR=[('/Attention/','board','Learning hub','Attention is all you need','A visual guide to the transformer paper.',[('Open hub','/Attention/',0)]),
 ('/ai/ml','slide','Slide deck','Modern AI Engineering','Agents, RAG and ML in short, clear steps.',[('Open deck','/ai/ml',0)]),
 ('/ai/r','hall','Workshop','R programming','From R basics to statistics and graphics.',[('Open page','/ai/r',0),('Notebook','/ai/r.ipynb',1)]),
 ('/ai/ethics_ai','group','Slides','Ethics of AI','Fairness, risk and responsible use.',[('Open slides','/ai/ethics_ai',0)]),
 ('/AIskp','present','Talk','AI unleashed','From using AI to building with it.',[('Open talk','/AIskp',0)]),
 ('/ai/zeroBudget/','ai-workshop','Slides','Zero Budget AI Engineering','Set up free AI coding tools, step by step.',[('Open slides','/ai/zeroBudget/',0)]),
 ('/ai/seo/','seo-toolkit','Tools','SEO toolkit','Check a site, plan a launch, and learn SEO.',[('Open tools','/ai/seo/',0),('Urdu','/ai/seo/ur/',0)])]
learn='<section class="blk band" id="learn"><div class="wrap"><div class="sec-h rv"><span class="eyebrow" style="--cl:var(--s2);--cd:var(--s2-d)">DECKS AND NOTEBOOKS</span><h2>Guides, decks <span class="grad">and notebooks.</span></h2></div><div class="lrn">'
for _i,(_u,_im,_tg,_t,_d,_bt) in enumerate(_LR):
    learn+='<article class="lrc rv" style="transition-delay:%.2fs"><a class="lri" href="%s" tabindex="-1" aria-hidden="true"><img src="/assets/images/%s.webp" alt="" width="1000" height="563" loading="lazy" decoding="async"><b>%s</b></a><div class="lrb"><h3>%s</h3><p>%s</p><div class="lra">'%(_i*.07,_u,_im,_tg,_t,_d)
    for _j,(_l,_hh,_dl) in enumerate(_bt):
        learn+='<a class="btn %s sm" href="%s"%s>%s</a>'%('pri' if _j==0 else 'soft',_hh,' download' if _dl else '',_l)
    learn+='</div></div></article>'
learn+='</div></div></section>\n'

# ---- real contact form
i=home.index('<form id="f"');j=home.index('</form>',i)+7
form='''<form id="f" class="rv" novalidate autocomplete="on">
    <label>NAME<input name="full_name" required autocomplete="name" maxlength="80"></label>
    <label>EMAIL<input name="email" type="email" required autocomplete="email" inputmode="email" maxlength="120"></label>
    <label><span id="phl">PHONE</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="+92 300 1234567" maxlength="30"></label>
    <label><span id="orl">ORGANIZATION OR SCHOOL (OPTIONAL)</span><input name="organization" autocomplete="organization" maxlength="120"></label>
    <div><span class="cap">PREFERRED DATE AND TIME</span><button type="button" class="field dtbtn" id="dtbtn" aria-haspopup="dialog"><span id="dttxt" class="ph">Select date &amp; time</span><span aria-hidden="true">▦</span></button>
      <input type="hidden" name="preferred_date" value=""><input type="hidden" name="preferred_time" value=""></div>
    <label class="bk">MODE<select name="mode"><option value="" disabled selected>Choose mode</option><option value="Online">Online, anywhere</option><option value="Onsite">Onsite, in person</option></select></label>
    <label class="full">WHAT IS THE PROBLEM?<textarea name="message" required maxlength="3000" rows="4"></textarea></label>
    <label class="full" for="hca"><span id="hcq" class="hcq" role="button" tabindex="0">QUICK CHECK</span><input id="hca" inputmode="numeric" autocomplete="off" maxlength="3" aria-describedby="hcq"></label>
    <input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
    <div class="full" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><button class="btn pri mag" id="send" type="submit"><span id="sendt">Send inquiry</span> <span aria-hidden="true">→</span></button><span class="note" id="note" role="status"></span></div>
  </form>'''
home=home[:i]+form+home[j:]

# --- contact: work-together redesign
_m=re.search(r'<div class="rv"><span class="eyebrow">WRITE TO[^<]*</span><h2>.*?</ol></div>',home,re.S)
assert _m,'contact head not found'
WT=('<aside class="wt rv" id="wt"><div class="wt-card"><i class="wt-r r1" data-px=".14" aria-hidden="true"></i><i class="wt-r r2" data-px="-.1" aria-hidden="true"></i>'
 '<span class="eyebrow" id="wte">FOR STUDENTS</span><h2 id="wth">Students, let\'s connect.</h2>'
 '<ol class="wt-steps"><li><b>01</b><span>Say who you are</span></li><li><b>02</b><span>Write a short message</span></li><li><b>03</b><span>I reply by email</span></li></ol>'
 '<div class="wt-mode"><span>Online</span><span>Onsite</span></div>'
 '<div class="wt-alt"><small>Prefer another way?</small><div class="wt-lk"><a href="https://www.linkedin.com/in/wasimahmadkhan/" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="https://scholar.google.com/citations?user=v9ERPtQAAAAJ&amp;hl=en" target="_blank" rel="noopener noreferrer">Google Scholar</a><a href="https://github.com/drwasimahmadkhan" target="_blank" rel="noopener noreferrer">GitHub</a></div></div></div></aside>')
home=home.replace(_m.group(0),WT,1)
home=home.replace('<form id="f" class="rv" novalidate autocomplete="on">','<form id="f" class="rv" novalidate autocomplete="on"><fieldset class="full" style="border:0;padding:0;min-width:0"><legend class="cap">I AM A</legend><div class="aud"><label><input type="radio" name="audience" value="Student" checked><span>Student</span></label><label><input type="radio" name="audience" value="Company"><span>Company</span></label><label><input type="radio" name="audience" value="Researcher"><span>Researcher</span></label><label><input type="radio" name="audience" value="Individual"><span>Individual</span></label></div></fieldset><div class="full fs"><b>01</b><span>About you</span></div>',1)
home=home.replace('<div><span class="cap">PREFERRED DATE AND TIME</span>','<div class="full fs bk"><b>02</b><span>When and how</span></div><div class="bk"><span class="cap">PREFERRED DATE AND TIME</span>',1)
home=home.replace('<label class="full">WHAT IS THE PROBLEM?','<div class="full fs"><b id="msn">03</b><span id="msh">The problem</span></div><label class="full"><span id="msl">WHAT IS THE PROBLEM?</span>',1)
# --- order: "In action" (proof) right after the hero
_pr=re.search(r'<section class="blk band" id="proof".*?</section>',home,re.S)
_pb=home.find('<section class="blk band" id="problems"')
assert _pr and _pb>-1,'proof/problems not found'
if _pr.start()>_pb:
    _blk=_pr.group(0);home=home.replace(_blk,'',1);_pb=home.find('<section class="blk band" id="problems"');home=home[:_pb]+_blk+'\n'+home[_pb:]
home+='<a class="fab off" id="fab" href="/#student">Connect with me</a>'
home=home.replace('<section class="blk band" id="proof"',quick+'<section class="blk band" id="proof"',1)
# --- hero centrepiece: animated canvas instead of the neural-network picture
_m=re.search(r'<img class="man lt"[^>]*>\s*<img class="man dk"[^>]*>',home)
assert _m,'hero picture not found'
home=home.replace(_m.group(0),'<canvas class="man orbcv" width="420" height="420" aria-hidden="true"></canvas>',1)
# --- four ways in: cards
_w=re.search(r'<div class="ways rv">.*?</div>\s*</div></section>',home,re.S)
assert _w,'ways block not found'
_cards=[('smile','50% 20%','1:1 consultancy','Private sessions'),('talk','50% 20%','Keynotes','On stage'),('board','50% 20%','Workshops','Hands-on'),('award','50% 20%','Mentorship','Guided growth')]
_h='<div class="wcs">'
for _i,(_im,_pos,_t,_d) in enumerate(_cards):
    _h+=('<a class="wc rv" href="#contact" style="transition-delay:%.2fs"><span class="im"><img src="/assets/images/%s.webp" alt="" loading="lazy" decoding="async" style="object-position:%s"><i class="n">0%d</i></span>'
         '<span class="bd"><span><h3>%s</h3><small>%s</small></span><b class="go" aria-hidden="true">\u2192</b></span></a>')%(_i*.08,_im,_pos,_i+1,_t,_d)
_h+='</div></div></section>'
home=home.replace(_w.group(0),_h,1)


# ---- talent page edits
talent=talent.replace('<main id="talent" hidden>','<main id="talent">')
talent=re.sub(r'<div class="notice" id="tnote">.*?</div>','<div class="notice">Profiles go live after review. Your email stays private.</div>',talent,flags=re.S)
talent=talent.replace('<h3>Create your profile</h3>','<h3 id="s-title">Create your profile</h3><div id="pstatus"></div>')
talent=talent.replace('<button class="btn pri" type="submit">Save my profile</button>','<button class="btn pri" id="s-save" type="submit">Save my profile</button>')
talent=talent.replace('<div class="full err" id="s-err"','<label class="full" id="hcrow" for="s-hc"><span id="s-hcq" class="hcq" role="button" tabindex="0">QUICK CHECK</span><input id="s-hc" inputmode="numeric" autocomplete="off" maxlength="3"></label>\n          <input class="hp" id="s-web" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">\n          <div class="full err" id="s-err"')
talent=talent.replace('<span class="ok" id="s-ok" role="status"></span>','<button class="btn soft sm" type="button" id="forget" hidden>Not me, start a new profile</button><span class="ok" id="s-ok" role="status"></span>')
restore='''<div class="panel" id="restore"><h3>Already have a profile?</h3><p class="sub2">Paste the profile code you got when you created it.</p><div class="rowb"><input id="r-code" aria-label="Profile code" placeholder="Profile code" style="flex:1;min-width:180px" autocomplete="off"><button class="btn soft sm" id="r-go" type="button">Open</button></div><div class="err" id="r-err" role="alert"></div></div>
        '''
talent=talent.replace('<div class="panel"><h3>Messages for you</h3>',restore+'<div class="panel"><h3>Messages for you</h3>')

SITE='https://iwasim.com'
def head(title,desc,path,extra='',noindex=False,og=True):
    robots='<meta name="robots" content="noindex,nofollow">' if noindex else ''
    ogs=f'''<link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Dr. Wasim Ahmad Khan"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{SITE}{path}"><meta property="og:image" content="{SITE}/assets/images/smile.webp">
<meta name="twitter:card" content="summary_large_image">''' if og and not noindex else ''
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
{robots}
{ogs}
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/webp" href="/assets/images/icon.webp">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,600;0,9..144,700;1,9..144,400&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/css/site.css?v={V}">
<script src="/assets/js/theme-init.js?v={V}"></script>
{extra}
</head>
<body>
'''
import re as _re, os as _os
from PIL import Image as _Im
_dims={}
def _dim(src):
    if src not in _dims:
        try:
            with _Im.open('/home/claude/preview/images'+src[len('/assets/images'):]) as im: _dims[src]=im.size
        except Exception: _dims[src]=None
    return _dims[src]
def fix_imgs(h):
    n=[0]
    def f(m):
        t=m.group(0); n[0]+=1
        s=_re.search(r'src="(/assets/images/[^"]+)"',t)
        add=''
        if s and 'width=' not in t and _dim(s.group(1)): add+=' width="%d" height="%d"'%_dim(s.group(1))
        if n[0]>1 and 'loading=' not in t: add+=' loading="lazy" decoding="async"'
        return t[:-1].rstrip()+add+'>' if add else t
    return _re.sub(r'<img\b[^>]*>',f,h)

def trim(h):
    R=[
     (r'<section class="blk" id="about2".*?</section>',''),
     (r'<p class="lead">.*?</p>',''),
     (r'<div class="facts">.*?</div>',''),
     (r'(<h3>[^<]*</h3>)<p>[^<]*</p>(<div class="tags">)',r'\1\2'),
     (r'<h2>Pick the one that sounds <span class="grad">like yours.</span></h2><p>Each one has a clear fix\. Scroll and the cards stack up\.</p>','<h2>Which one is <span class="grad">yours?</span></h2>'),
     (r'<p>Hover or tap a panel\.</p>',''),
     (r'(<small>[^<]*</small><h3>[^<]*</h3>)<p>[^<]*</p>',r'\1'),
     (r'(<h3><i>\d+</i>[^<]*</h3>)<span>[^<]*</span>',r'\1'),
     (r'<p>Fresh grads and job seekers create a profile\. Recruiters find a match and write directly\.</p>',''),
     (r'<ol class="steps">.*?</ol>',''),
     (r'<p style="margin-top:10px;max-width:36ch">Forward Deployed Engineer (FDE) at MachXel Technologies\. 1:1 AI consultancy, keynotes and workshops worldwide\.</p>',''),
     (r'<p>Fresh graduates and job seekers create a profile\. Recruiters search, match and write directly\.</p>',''),
     (r'<p class="sub2">Takes two minutes\.[^<]*</p>',''),
     (r'<p class="sub2">This is what recruiters see\.</p>',''),
     (r'<p class="sub2">Pick the skills you need\.[^<]*</p>',''),
     (r'(<p class="sub2" id="msub">)[^<]*(</p>)',r'\1\2'),
     (r'<p>Slides from (?:every lecture and talk|talks and lectures), free to view and download\.</p>',''),
     (r'<p>Approve talent profiles and publish lecture slides\.</p>',''),
     (r'<p class="sub2">Enter the admin token from api/config\.php\.</p>',''),
    ]
    for a,c in R: h=re.sub(a,c,h,flags=re.S)
    return h
def page(title,desc,path,main,scripts,extra='',noindex=False,use_float=False,og=True):
    main=main.replace('<main>','<main id="x">',1) if '<main>' in main else main
    main=main.replace('<main ','<main tabindex="-1" ',1) if '<main tabindex' not in main else main
    main=main.replace('<main id="x">','<main tabindex="-1" id="x">',1)
    h=head(title,desc,path,extra,noindex,og)+mesh+'\n'+header+'\n'+main+'\n'+modal+'\n'+footer+'\n'+top_btn+'\n'+scripts+'\n</body>\n</html>\n'
    h=_re.sub(r'(<body[^>]*>)',r'\1<a class="skip" href="#content">Skip to content</a>',h,1)
    h=_re.sub(r'<main tabindex="-1" id="[^"]+"','<main tabindex="-1" id="content"',h,1)
    return fix_imgs(trim(h))
S=lambda *f:'\n'.join(f'<script src="/assets/js/{x}?v={V}" defer></script>' for x in f)

DESC='1:1 AI consultancy with Dr. Wasim Ahmad Khan, Forward Deployed Engineer (FDE) at MachXel Technologies. Tell me the problem and we agree the fix. Keynotes, workshops and mentorship worldwide.'
ld='<script type="application/ld+json">{"@context":"https://schema.org","@type":"Person","name":"Dr. Wasim Ahmad Khan","jobTitle":"Forward Deployed Engineer","worksFor":{"@type":"Organization","name":"MachXel Technologies"},"url":"https://iwasim.com/","sameAs":["https://www.linkedin.com/in/wasimahmadkhan/","https://scholar.google.com/citations?user=v9ERPtQAAAAJ&hl=en","https://github.com/drwasimahmadkhan"]}</script>'
open(f'{OUT}/index.html','w').write(page('Dr. Wasim Ahmad Khan | Forward Deployed Engineer (FDE) at MachXel Technologies',DESC,'/',home,S('site.js','hero.js','heroorb.js','sphere.js','orbit.js','fx.js','lectures.js','home.js'),ld))
open(f'{OUT}/talent.html','w').write(page('Talent hub | Dr. Wasim Ahmad Khan','Fresh graduates and job seekers create a profile. Recruiters search by skills and write directly.','/talent',talent.replace('<section class="blk" style="padding-top:128px">','<section class="blk" style="padding-top:128px">'),S('site.js','sphere.js','fx.js','talent.js')))

admin_main='''<main id="admin"><section class="blk" style="padding-top:128px"><div class="wrap">
  <div class="sec-h"><span class="eyebrow" style="--cl:var(--s4-l);--cd:var(--s4-d)">ADMIN</span><h2>Manage your <span class="grad">site.</span></h2><p>Approve talent profiles and publish lecture slides.</p></div>
  <div id="login"><form class="panel" id="lf" style="max-width:520px;display:block" novalidate><h3>Sign in</h3><p class="sub2">Enter the admin token from api/config.php.</p>
    <label>ADMIN TOKEN<input id="tok" type="password" autocomplete="off" aria-label="Admin token"></label><div class="err" id="lerr" role="alert"></div><div class="rowb" style="margin-top:12px"><button class="btn pri" type="submit">Sign in</button></div></form></div>
  <div id="panel" hidden>
    <div class="tabs2" role="tablist"><button id="m-prof" type="button" aria-pressed="true">Talent profiles</button><button id="m-lec" type="button" aria-pressed="false">Lectures</button><button id="m-inq" type="button" aria-pressed="false">Student messages</button><button id="m-msg" type="button" aria-pressed="false">Recruiter messages</button><button id="m-mail" type="button" aria-pressed="false">Email settings</button><button id="exp" type="button" style="margin-left:auto">Download backup</button><button id="out" type="button">Sign out</button></div>
    <div id="pane-prof">
      <div class="tabs2"><button id="t-all" type="button" aria-pressed="true">All</button><button id="t-pending" type="button" aria-pressed="false">Pending</button><button id="t-approved" type="button" aria-pressed="false">Approved</button><button id="t-rejected" type="button" aria-pressed="false">Rejected</button></div>
      <div id="amsg" role="status"></div><div class="adm" id="alist"></div>
    </div>
    <div id="pane-inq" hidden><div id="imsg" role="status"></div><div class="adm one" id="i-list"></div></div>
    <div id="pane-msg" hidden><div id="gmsg" role="status"></div><div class="adm one" id="g-list"></div></div>
    <div id="pane-mail" hidden><div class="hint2" id="e-state" role="status" style="margin-bottom:16px"></div>
      <form class="panel" id="ef" novalidate autocomplete="off" style="max-width:640px">
        <h3 class="full">Send the site's emails from your Gmail</h3>
        <ol class="full" style="margin:0 0 6px 20px;line-height:1.7"><li>Turn on 2-Step Verification in your Google account.</li><li>Open <a class="lk" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">Google app passwords</a> and create one named "iwasim".</li><li>Paste the 16 letters here. Do not use your normal Gmail password.</li></ol>
        <label class="full">GMAIL ADDRESS<input id="e-user" type="email" maxlength="120" autocomplete="off"></label>
        <label class="full">APP PASSWORD<input id="e-pass" type="password" maxlength="200" autocomplete="new-password"></label>
        <details class="full"><summary>Not using Gmail?</summary><div class="fgrid" style="margin-top:12px"><label>MAIL SERVER<input id="e-host" maxlength="120" placeholder="smtp.gmail.com"></label><label>PORT<select id="e-port"><option value="465">465</option><option value="587">587</option></select></label></div></details>
        <div class="full err" id="e-err" role="alert"></div>
        <div class="full rowb"><button class="btn pri" id="e-save" type="submit">Save and send a test</button><button class="btn soft" id="e-off" type="button" hidden>Disconnect</button></div>
      </form></div>
    <div id="pane-lec" hidden>
      <div class="rowb" style="margin-bottom:18px"><button class="btn pri sm" id="l-new" type="button">+ New lecture</button><span class="hint2" id="l-limit"></span></div>
      <form class="panel" id="lf2" hidden novalidate style="margin-bottom:22px">
        <h3 id="l-ft" class="full">New lecture</h3>
        <label class="full">TITLE<input id="l-title" maxlength="160"></label>
        <label>EVENT OR OCCASION<input id="l-event" maxlength="160" placeholder="e.g. Guest lecture, Keynote"></label>
        <label>VENUE / CITY<input id="l-venue" maxlength="120"></label>
        <label>DATE<input id="l-date" type="date"></label>
        <label>TAGS (COMMA SEPARATED)<input id="l-tags" placeholder="AI, Keynote, Students"></label>
        <label class="full">SHORT SUMMARY<textarea id="l-sum" maxlength="600"></textarea></label>
        <label class="check full" for="l-pub"><input type="checkbox" id="l-pub" checked><span>Publish on the website</span></label>
        <div class="full err" id="l-err" role="alert"></div>
        <div class="full rowb"><button class="btn pri" id="l-save" type="submit">Save lecture</button><button class="btn soft" id="l-cancel" type="button">Cancel</button></div>
      </form>
      <div id="lmsg" role="status"></div><div class="adm one" id="l-list"></div>
    </div>
  </div>
</div></section></main>'''
# login form hides when logged in: JS toggles #login, so wrap form in #login
ai_main='''<main id="ai"><section class="blk lp"><div class="wrap">
  <div class="lh rv"><div><span class="eyebrow">LEARNING</span><h1>Lectures &amp; <span class="grad">learning material.</span></h1><p>Slides, guides and notebooks, free to view and download.</p>
   <div class="lh-c"><a class="btn soft sm" href="#learn">Guides and decks</a><a class="btn soft sm" href="#slides">Lecture slides</a></div></div>
   <div class="lh-m" aria-hidden="true"><img src="/assets/images/hall.webp" alt="" width="1100" height="828"><img src="/assets/images/group.webp" alt="" width="1100" height="825"><img src="/assets/images/present.webp" alt="" width="828" height="1100"></div></div>
</div></section>
'''+learn+'''<section class="blk" id="slides"><div class="wrap"><div class="sec-h"><span class="eyebrow">SLIDES</span><h2>Lecture slides</h2></div>
  <div class="panel" style="padding:22px"><div class="lbar"><label>SEARCH<input id="lec-q" maxlength="80" placeholder="Title, topic, venue"></label><div class="sugg" id="lec-tags" aria-label="Filter by topic" style="margin-top:0"></div></div></div>
  <div class="cnt" id="lec-count" role="status"></div>
  <div class="lgrid" id="lec-grid"><div class="empty">Loading…</div></div>
</div></section></main>'''
# built at the top level so every later step treats it like the other pages; moved to /ai/index.html at the end
open(f'{OUT}/ai-hub.html','w').write(page('Lectures and learning material | Dr. Wasim Ahmad Khan','Slides, guides and notebooks by Dr. Wasim Ahmad Khan on AI, transformers and ethics. View online or download.','/ai/',ai_main,S('site.js','lectures.js')))
adm_header=header.replace('<a class="btn pri mag" href="/#student">Connect with me</a>','')
open(f'{OUT}/talent-admin.html','w').write(head('Admin | Talent profiles','Private admin panel.','/talent-admin','',True)+mesh+'<a class="skip" href="#admin">Skip to content</a>\n'+adm_header+'\n'+admin_main.replace('<main id="admin">','<main tabindex="-1" id="admin">')+'\n'+modal+'\n'+top_btn+'\n'+S('site.js','admin.js')+'\n</body>\n</html>\n')

nf='''<main><section class="nf"><div class="wrap"><span class="eyebrow" style="--cl:var(--s4-l);--cd:var(--s4-d)">PAGE NOT FOUND</span><h1 class="grad">404</h1><a class="btn pri mag" href="/">Back to home</a></div></section></main>'''
open(f'{OUT}/404.html','w').write(page('404 | Dr. Wasim Ahmad Khan','Page not found.','/404',nf,S('site.js'),'',True))

shutil.copy('/home/claude/build/htaccess.txt',f'{OUT}/.htaccess')
for f in os.listdir('static'):
    if f in ('CHANGELOG.txt','DEPLOY-STEPS.txt','SECURITY-REPORT.txt'): continue
    shutil.copy('static/'+f,f'{OUT}/'+f)
if os.environ.get('INCLUDE_ATTENTION')=='1':
    shutil.copytree('/home/claude/site_src/Attention',f'{OUT}/Attention',ignore=shutil.ignore_patterns('.git','.gitignore','.DS_Store'),dirs_exist_ok=True)
# images
for f in os.listdir('/home/claude/preview/images'): shutil.copy('/home/claude/preview/images/'+f,f'{OUT}/assets/images/'+f)
for f in ['site.js','home.js','talent.js','admin.js','lectures.js','hero.js','heroorb.js','sphere.js','orbit.js','fx.js','theme-init.js']: shutil.copy('src/'+f,f'{OUT}/assets/js/'+f)
# untouched decks
shutil.copy('/home/claude/site_src/AIskp.html',f'{OUT}/AIskp.html');shutil.copytree('/home/claude/site_src/ai',f'{OUT}/ai',dirs_exist_ok=True)
# cloud robotics research site: hand-built, served as-is at /cloudr/
shutil.copytree('/home/claude/site_src/cloudr',f'{OUT}/cloudr',dirs_exist_ok=True)
shutil.copy('/home/claude/hardened/inquire.php',f'{OUT}/inquire.php')
for _f in ('hc-lib.php','human-check.php'): shutil.copy('/home/claude/hardened/'+_f,f'{OUT}/'+_f)
# api
for f in os.listdir('/home/claude/backend/api'):
    p='/home/claude/backend/api/'+f
    if os.path.isfile(p) and f!='config.php': shutil.copy(p,f'{OUT}/api/{f}')
shutil.copytree('/home/claude/backend/api/phpmailer',f'{OUT}/api/phpmailer')
for f in ['.htaccess','index.html']: shutil.copy('/home/claude/backend/api/storage/'+f,f'{OUT}/api/storage/{f}')
print('built')


exec(open('/home/claude/build/simplify.py').read())
# ---------- chocolate-brown palette: recolour every blue/cyan/indigo colour in the built pages ----------
import colorsys,glob
_PRE=("href=\"","href='","url(","getElementById(","querySelector(\"","$('","$(\"")
def _tohex(r,g,b): return '#%02x%02x%02x'%(round(r*255),round(g*255),round(b*255))
def _map(r,g,b):
    h,l,s=colorsys.rgb_to_hls(r,g,b); hd=h*360
    if s<0.06 or not (150<=hd<=295): return None
    nh=(18+(hd-150)*0.17)/360
    ns=min(s,0.62)*0.85
    if l>=0.965: return colorsys.hls_to_rgb(nh,1.0 if l>=0.985 else 0.985,0.30)   # clean white surfaces
    if l>=0.90:  ns=min(ns,0.35)                                                    # soft cream tints
    return colorsys.hls_to_rgb(nh,l,ns)
def _hexsub(m):
    s=m.group(0); full=m.group(1)
    if len(full) in (3,4): full=''.join(c*2 for c in full)
    if len(full) not in (6,8): return s
    r,g,b=[int(full[i:i+2],16)/255 for i in (0,2,4)]
    o=_map(r,g,b)
    if not o: return s
    return _tohex(*o)+full[6:]
def _rgbsub(m):
    r,g,b=[int(float(m.group(i)))/255 for i in (1,2,3)]
    o=_map(r,g,b)
    if not o: return m.group(0)
    a=m.group(4)
    return 'rgba(%d,%d,%d,%s)'%(round(o[0]*255),round(o[1]*255),round(o[2]*255),a) if a else 'rgb(%d,%d,%d)'%tuple(round(x*255) for x in o)
def recolor(t):
    def hx(m):
        pre=t[max(0,m.start()-14):m.start()]
        if any(pre.endswith(p) for p in _PRE): return m.group(0)
        return _hexsub(m)
    t=re.sub(r'#([0-9a-fA-F]{3,8})(?![\w-])',hx,t)
    t=re.sub(r'rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*(?:,\s*([\d.]+)\s*)?\)',_rgbsub,t)
    return t
for _p in glob.glob(OUT+'/*.html')+glob.glob(OUT+'/assets/css/*.css')+glob.glob(OUT+'/assets/js/*.js'):
    if _p.endswith('/AIskp.html'): continue
    _t=open(_p,encoding='utf-8').read(); _n=recolor(_t)
    if _n!=_t: open(_p,'w',encoding='utf-8').write(_n)

import subprocess as _sp
_sp.run(['python3','/home/claude/build/optimize.py'],check=True)
# the unlisted learning page goes to /ai/ (site_src/ai pages sit next to it, untouched)
os.replace(f'{OUT}/ai-hub.html',f'{OUT}/ai/index.html')
