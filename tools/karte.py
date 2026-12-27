# Zeichnet die handgezeichnete Karte nach spiel/bilder/karte.svg (gleicher Zufall, gleiches Bild).
import random,math,json,pathlib
w=pathlib.Path(__file__).resolve().parent.parent/'spiel'
ab=json.loads((w/'daten/abenteuer-01.json').read_text(encoding='utf-8'))
P={f['id']:(f['x'],f['y']) for f in ab['felder']}
r=random.Random(7); T='#3a2a1a'; o=[]
def j(a=2): return r.uniform(-a,a)
def pfad(d,f='none',s=T,sw=1.2,extra=''): o.append(f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round" {extra}/>')
def frei(x,y,rad=30):
    if any(math.hypot(x-a,y-b)<rad or (abs(x-a)<42 and 14<y-b<46) for a,b in P.values()): return False
    return not any(math.hypot(x-(P[a][0]+(P[b][0]-P[a][0])*t/20),y-(P[a][1]+(P[b][1]-P[a][1])*t/20))<9 for a,b in ab['wege'] for t in range(21))
def streu(x0,y0,x1,y1,n,abst,mal,rad=28):
    da=[]
    for _ in range(n*30):
        x,y=r.uniform(x0,x1),r.uniform(y0,y1)
        if frei(x,y,rad) and all(math.hypot(x-a,y-b)>abst for a,b in da): da.append((x,y))
        if len(da)>=n: break
    for x,y in sorted(da,key=lambda p:p[1]): mal(x,y)
def tanne(x,y):
    h=r.uniform(13,19)
    pfad(f'M{x} {y+4}V{y}M{x-h*.42} {y}L{x} {y-h}L{x+h*.42} {y}Z','#8c9a63')
    pfad(f'M{x} {y-h}L{x+h*.42} {y}L{x+1} {y}Z','#657445',sw=.6)
def baum(x,y):
    pfad(f'M{x} {y+7}V{y}','none',sw=1.4); o.append(f'<circle cx="{x}" cy="{y-3}" r="{r.uniform(4.5,6.5):.1f}" fill="#a8ab6c" stroke="{T}" stroke-width="1"/>')
def berg(x,y):
    b,h=r.uniform(20,30),r.uniform(22,36)
    pfad(f'M{x-b} {y}L{x-b*.4} {y-h*.55}L{x} {y-h}L{x+b*.35} {y-h*.6}L{x+b} {y}','#d9c49a',sw=1.4)
    pfad(f'M{x} {y-h}L{x+b*.35} {y-h*.6}L{x+b} {y}L{x+b*.25} {y}L{x+b*.1} {y-h*.45}Z','#a98f68',sw=.7)
    pfad(f'M{x-b*.22} {y-h*.75}L{x-3} {y-h*.66}L{x+1} {y-h*.75}L{x+b*.18} {y-h*.79}L{x} {y-h}Z','#fbf5e6',sw=.8)
def gras(x,y): pfad(f'M{x-4} {y}q1-5 3-1M{x} {y}q0-8 2-2M{x+3} {y}q2-5 4-3',sw=.8,s='#6b5a35')
def aehre(x,y):
    for i in range(4): pfad(f'M{x+i*5} {y+6}q{j(2)} -6 {j(2)} -11',s='#9a7420',sw=1.1)
def schilf(x,y):
    pfad(f'M{x-6} {y}h12M{x-8} {y+3}h9',s='#3f6066',sw=1); pfad(f'M{x-2} {y}V{y-9}M{x+2} {y}V{y-7}',sw=.9)
    o.append(f'<ellipse cx="{x-2}" cy="{y-10}" rx="1.6" ry="3.4" fill="#6a4a25"/>')
def haus(x,y,s=1.0):
    pfad(f'M{x-7*s} {y}V{y-9*s}H{x+7*s}V{y}Z','#f3e3bd'); pfad(f'M{x-10*s} {y-8*s}L{x} {y-18*s}L{x+10*s} {y-8*s}Z','#9c4a2c')
    pfad(f'M{x-2*s} {y}V{y-5*s}H{x+2*s}V{y}',T)
o.append('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 600">')
o.append('<defs><filter id="korn"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 0 0 .22 0"/></filter><radialGradient id="rand" r=".75"><stop offset=".55" stop-color="#f4e5bf"/><stop offset="1" stop-color="#c7a86c"/></radialGradient></defs>')
o.append('<rect width="360" height="600" fill="url(#rand)"/>')
# Flecken: Moor, Wald, Schattenland
for x,y,rx,ry,f,op in [(305,265,62,55,'#5d8a86',.28),(55,385,66,78,'#6f8040',.25),(180,95,120,62,'#4a3560',.2),(75,495,62,38,'#d8a93a',.25)]:
    o.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{f}" opacity="{op}"/>')
# Fluss
fl='M372 345C330 350 320 320 250 355S205 395 235 425S330 455 320 500S250 560 265 612'
pfad(fl,s=T,sw=15); pfad(fl,s='#9fc0bb',sw=12.5); pfad(fl,s='#e8f1e8',sw=1.2,extra='stroke-dasharray="7 14"')
# Wege
for a,b in ab['wege']:
    (x1,y1),(x2,y2)=P[a],P[b]
    pfad(f'M{x1} {y1}Q{(x1+x2)/2+j(12)} {(y1+y2)/2+j(12)} {x2} {y2}',s='#f8edcf',sw=6)
    pfad(f'M{x1} {y1}Q{(x1+x2)/2+j(2)} {(y1+y2)/2+j(2)} {x2} {y2}',s='#6b3f22',sw=1.6,extra='stroke-dasharray="2 5"')
streu(12,70,120,150,7,22,berg); streu(235,55,350,135,8,22,berg); streu(318,140,352,215,4,18,berg)
streu(8,330,132,455,48,11,tanne); streu(8,200,34,330,8,13,tanne)
streu(235,230,355,320,20,16,schilf); streu(12,465,130,560,16,17,aehre)
streu(115,250,250,420,14,20,baum); streu(30,150,330,585,60,16,gras); streu(320,390,355,580,12,16,baum)
# Dorf
for x,y,s in [(143,562,1),(221,566,.9),(128,540,.8),(236,540,1),(160,583,.8),(202,585,1)]: haus(x,y,s)
# Ruine
for x,h in [(128,40),(146,26),(214,30),(232,46)]:
    pfad(f'M{x-6} 122V{122-h}l3 4l3-7l3 6l3-3V122Z','#5b4a63')
    pfad(f'M{x-2} {130-h}v5',s='#f2c14e',sw=2)
# Titelband und Kompass
pfad('M80 14H280L268 30L280 46H80L92 30Z','#f7ebc8',sw=1.6)
o.append(f'<text x="180" y="35" text-anchor="middle" font-family="IM Fell English SC,Georgia,serif" font-size="17" fill="{T}">Tal von Nebelfurt</text>')
o.append('<g transform="translate(36 572)"><circle r="17" fill="#f7ebc8" stroke="#3a2a1a"/><path d="M0-22L4-4L22 0L4 4L0 22L-4 4L-22 0L-4-4Z" fill="#8c2f1b" stroke="#3a2a1a"/><text y="-24" text-anchor="middle" font-size="10" font-family="Georgia" fill="#3a2a1a">N</text></g>')
o.append('<rect width="360" height="600" filter="url(#korn)"/>')
pfad('M6 6H354V594H6Z',sw=2.5); pfad('M11 11H349V589H11Z',sw=.8)
(w/'bilder/karte.svg').write_text(''.join(o)+'</svg>',encoding='utf-8')
