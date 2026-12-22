# post-process the built pages: one message per screen, calm layout, SEO. Runs from build.py.
import re,json,os
H=open(f'{OUT}/index.html').read()
def cut(pat,flags=re.S):
    global H
    H=re.sub(pat,'',H,flags=flags)
cut(r'<section class="blk qa" id="start".*?</section>')
cut(r'<svg class="abs lines".*?</svg>')
cut(r'<a class="card card[LR]".*?</a>(?=\s*(<a class="card|<div class="abs badge))')
cut(r'<div class="abs badge.*?</div>\s*(?=</div>|<section)')
cut(r'<div class="float" id="float">.*?</div>')
cut(r'<section class="cs" id="reach".*?</section>')
H=H.replace('<a class="btn soft mag" href="/#problems">See problems</a>','')
H=re.sub(r'\s*--tint:[^;"]+;?','',H)
H=re.sub(r' style=""','',H)
H=H.replace('style="padding-top:60px"','').replace('style="padding-top:60px;"','')
H=H.replace('<section class="blk" style="padding:20px 0"><div class="wrap rv"><div class="tz">','<section class="blk" id="talent-cta"><div class="wrap rv"><div class="tz">')
H=H.replace('<a class="btn pri mag" href="/talent#seeker">Create my profile</a><a class="btn soft mag" href="/talent#recruiter">Find talent</a>','<a class="btn pri" href="/talent">Open the talent hub</a>')
H=H.replace('<div class="wt-mode"><span>Online</span><span>Onsite</span></div>','')
H=re.sub(r'<div class="wt-alt">.*?</div></div>(?=</div></aside>)','</div>',H,flags=re.S) if False else H
H=re.sub(r'<div class="wt-alt">.*?</div></div>','',H,count=1,flags=re.S)
H=H.replace('<a class="btn pri mag"','<a class="btn pri"').replace('<a class="btn soft mag"','<a class="btn soft"').replace(' mag"','"')
H=H.replace('<div class="cta" style="margin-top:28px"><a class="btn pri" href="/lectures">All lectures</a><a class="btn soft" href="/#learn">Free learning notes</a></div>','<div class="cta" style="margin-top:28px"><a class="btn pri" href="/lectures">All lectures</a></div>')
# learn: keep the first three cards, drop the CTA card
ls=H.find('<section class="blk band" id="learn"');le=H.find('</section>',ls)+10
L=H[ls:le]
cards=re.findall(r'<article class="lrc.*?</article>',L,re.S)
if cards:
    L2=L[:L.find('<div class="lrn">')]+'<div class="lrn">'+''.join(cards[:3])+'</div></div></section>'
    H=H[:ls]+L2+H[le:]
# FAQ
FAQ=[
("What does an AI consultant do?","An AI consultant helps a company decide where AI is worth using, then gets the first use cases working. That means defining the problem and a measurable outcome, checking the data, building or guiding a small working system, and teaching your team to run it."),
("How do I stop an AI chatbot from making things up on company data?","Ground it in your own documents with retrieval-augmented generation (RAG), make it cite its sources, and have it say so when nothing relevant is found. RAG reduces wrong answers but does not remove them, so test the system on real questions and keep checking it after launch."),
("What is a forward deployed engineer (FDE)?","A forward deployed engineer works inside a customer's team and builds working systems on the customer's own data, instead of handing over slides. The title began at Palantir and is now common at AI companies. Dr. Wasim Ahmad Khan is an FDE at MachXel Technologies."),
("How do I choose an AI consultant?","Ask what problem they would solve first and how success will be measured. Ask who owns what is built, what your team will be able to run alone afterwards, and what happens in week one. Be wary of anyone who starts with tools instead of your problem."),
("What does an AI workshop for teams include?","A hands-on session on your team's real work: how modern AI models behave, where they fail, and how to use them safely on your tasks. Teams leave with working examples and a short plan. Length and depth are agreed beforehand, from a single session to several."),
("How does a 1:1 session work?","You describe the problem in the form below, pick a time, and we work on it together online or onsite. Tell me the problem and we agree the fix."),
("Do you give keynotes and talks?","Yes. Keynotes, workshops and guest lectures are available worldwide. Slides from past talks are on the lectures page."),
]
faq='<section class="blk" id="faq"><div class="wrap"><div class="sec-h rv"><span class="eyebrow" style="--cl:var(--s2);--cd:var(--s2-d)">QUESTIONS</span><h2>Common questions.</h2></div><div class="faq rv">'
for q,a in FAQ: faq+=f'<details><summary>{q}</summary><p>{a}</p></details>'
faq+='</div></div></section>\n'
H=H.replace('<section class="blk band" id="contact"',faq+'<section class="blk band" id="contact"',1)
# footer: learn column + fewer explore links
H=H.replace('<li><a href="/#learn">Learn free</a></li>','')
H=H.replace('<div><h4>CONNECT</h4>','<div><h4>LEARN FREE</h4><ul><li><a href="/Attention/">Attention is all you need</a></li><li><a href="/ai/ml">Modern AI engineering</a></li><li><a href="/ai/r">R programming</a></li><li><a href="/ai/ethics_ai">Ethics of AI</a></li><li><a href="/AIskp">AI unleashed</a></li></ul></div><div><h4>CONNECT</h4>',1)
H=H.replace('<li><a href="/#problems">Problems I solve</a></li>','<li><a href="/#problems">Problems I solve</a></li><li><a href="/#faq">Questions</a></li>',1)
# SEO
TITLE='AI Consultant &amp; Forward Deployed Engineer | Dr. Wasim Ahmad Khan'
DESC='1:1 AI consultancy, enterprise RAG, AI strategy, keynotes and team workshops with Dr. Wasim Ahmad Khan, Forward Deployed Engineer at MachXel Technologies.'
KW='AI consultant, forward deployed engineer, FDE, enterprise RAG, AI strategy, AI workshop for teams, AI keynote speaker, 1:1 AI consultancy, Wasim Ahmad Khan, MachXel'
IMG='https://iwasim.com/assets/images/og.jpg'
def seo(t,title,desc,kw,path,extra=''):
    t=re.sub(r'<title>.*?</title>',f'<title>{title}</title>',t,1,re.S)
    t=re.sub(r'<meta name="description" content="[^"]*">',f'<meta name="description" content="{desc}"><meta name="keywords" content="{kw}">',t,1)
    t=re.sub(r'<meta property="og:title" content="[^"]*">',f'<meta property="og:title" content="{title}">',t,1)
    t=re.sub(r'<meta property="og:description" content="[^"]*">',f'<meta property="og:description" content="{desc}"><meta property="og:image" content="{IMG}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:image" content="{IMG}"><meta name="twitter:title" content="{title}"><meta name="twitter:description" content="{desc}">',t,1)
    if extra: t=t.replace('</head>',extra+'</head>',1)
    return t
site={"@context":"https://schema.org","@graph":[
 {"@type":"WebSite","@id":"https://iwasim.com/#site","url":"https://iwasim.com/","name":"Dr. Wasim Ahmad Khan","inLanguage":"en"},
 {"@type":"ProfessionalService","@id":"https://iwasim.com/#service","name":"Dr. Wasim Ahmad Khan: AI consultancy","url":"https://iwasim.com/","description":"1:1 AI consultancy, enterprise RAG, AI strategy, keynotes and team workshops.","provider":{"@id":"https://iwasim.com/#person"},"areaServed":"Worldwide","serviceType":["AI consulting","AI workshops","Keynote speaking","Mentorship"]},
 {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in FAQ]}]}
H=seo(H,TITLE,DESC,KW,'/','<script type="application/ld+json">'+json.dumps(site,ensure_ascii=False)+'</script>')
H=H.replace('</head>','<link rel="preload" as="image" href="/assets/images/gesture.webp" type="image/webp" fetchpriority="high"></head>',1)
H=H.replace('<img class="a" src="/assets/images/gesture.webp"','<img class="a" fetchpriority="high" src="/assets/images/gesture.webp"',1)
open(f'{OUT}/index.html','w').write(H)
for fn,title,desc,kw in [
 ('lectures.html','AI Lecture Slides: Talks and Decks | Dr. Wasim Ahmad Khan','Slides from AI lectures, keynotes and guest talks by Dr. Wasim Ahmad Khan on transformers, RAG, machine learning and AI ethics. View online or download.','AI lecture slides, AI keynote slides, transformers lecture, machine learning slides, AI ethics talk'),
 ('talent.html','AI Talent Hub: Jobs for Fresh Graduates | Dr. Wasim Ahmad Khan','Fresh graduates and job seekers create a profile. Recruiters search by skills and write directly. Free talent hub by Dr. Wasim Ahmad Khan.','AI jobs for fresh graduates, talent hub, hire AI engineers, recruiters, job seekers profile')]:
    t=open(f'{OUT}/{fn}').read();open(f'{OUT}/{fn}','w').write(seo(t,title,desc,kw,'/'+fn[:-5]))

t=open(f'{OUT}/talent.html').read()
t=re.sub(r'(<div class="cs-copy">)<h2>(.*?)</h2>',r'\1<h1>\2</h1>',t,1,flags=re.S)
open(f'{OUT}/talent.html','w').write(t)

import glob as _g
for _f in _g.glob(f'{OUT}/*.html'):
    if _f.endswith('AIskp.html'):continue
    _t=open(_f).read()
    if '<h4>' in _t:
        open(_f,'w').write(_t.replace('<h4>','<h3>').replace('</h4>','</h3>'))


# ---- unslop pass (credit: unslop by @heydamir, CC BY 4.0) ----
import glob as _g,re as _r
for _f in _g.glob(OUT+'/*.html'):
    if _f.endswith('AIskp.html'): continue
    _h=open(_f).read()
    _h=_r.sub(r'<span class="grad">(.*?)</span>',r'\1',_h)
    def _dot(m):
        t=m.group(2)
        return m.group(1)+(t[:-1] if t.endswith('.') and not t.endswith('..') else t)+m.group(3)
    _h=_r.sub(r'(<h[12][^>]*>(?:(?!</h[12]>).)*?)(?=</h[12]>)',lambda m:_r.sub(r'\.(?=\s*(?:</span>)*$)','',m.group(1)),_h,flags=_r.S)
    _h=_r.sub(r'(<span class="eyebrow"[^>]*>)([^<]+)(</span>)',lambda m:m.group(1)+((m.group(2)[:1]+m.group(2)[1:].lower()) if m.group(2).isupper() else m.group(2))+m.group(3),_h)
    _h=_r.sub(r'(<h3>)(EXPLORE|LEARN FREE|CONNECT)(</h3>)',lambda m:m.group(1)+m.group(2)[:1]+m.group(2)[1:].lower()+m.group(3),_h)
    if _f.endswith('index.html') and 'unslop' not in _h:
        _h=_h.replace('<body','<!-- design pass: unslop by @heydamir (CC BY 4.0) -->\n<body',1)
    _h=_h.replace('Problems i solve','Problems I solve').replace('Write to dr. wasim ahmad khan','Write to Dr. Wasim Ahmad Khan')
    open(_f,'w').write(_h)
for _f in _g.glob(OUT+'/assets/css/*.css'):
    _c=open(_f).read()
    _c=_r.sub(r'font:(?:700|800|900) ','font:600 ',_c)
    _c=_r.sub(r'font-weight:(?:700|800|900)','font-weight:600',_c)
    _c=_r.sub(r'text-transform:uppercase;?','',_c)
    _c=_r.sub(r'letter-spacing:\.\d+em','letter-spacing:0',_c)
    _c+=open('/home/claude/build/src/unslop.css').read()
    open(_f,'w').write(_c)
