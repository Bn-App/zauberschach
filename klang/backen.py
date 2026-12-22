# Schneidet, mischt und pegelt die Aufnahmen aus quellen/ und schreibt ../src/01b_samples.js
import subprocess,numpy as np,base64,os,json,concurrent.futures as cf
os.chdir(os.path.dirname(os.path.abspath(__file__)))
SR=44100;Q='quellen/'
from functools import lru_cache
@lru_cache(None)
def raw(n):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{Q}{n}.ogg','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
    return x
def eq(x,hp=0,lp=0,shelf=None):
    X=np.fft.rfft(x,len(x)+4096);f=np.fft.rfftfreq(len(x)+4096,1/SR);g=np.ones_like(f)
    if hp:g*=1/np.sqrt(1+(hp/np.maximum(f,1))**4)
    if lp:g*=1/np.sqrt(1+(f/lp)**4)
    if shelf:g*=10**(shelf[1]/20/(1+(shelf[0]/np.maximum(f,1))**3))
    return np.fft.irfft(X*g)[:len(x)]
def S(n,a=None,d=None,p=1,hp=0,lp=0,shelf=None,fi=.0015,fo=.06):
    """Ausschnitt: a=Anfang (None: am ersten Anschlag), d=Dauer, p=Tonhöhe"""
    x=raw(n)
    if a is None:
        e=np.array([abs(x[i:i+88]).max() for i in range(0,len(x)-88,88)]);a=max(0,np.argmax(e>e.max()*.22)*88/SR-.002)
    x=x[int(a*SR):];x=x[:int(d*SR*p)] if d else x
    if p!=1: x=np.interp(np.arange(0,len(x)-1,p),np.arange(len(x)),eq(x,lp=min(20000,20000/p)))
    x=eq(x,hp,lp,shelf) if hp or lp or shelf else x.copy()
    i,o=max(2,int(fi*SR)),min(len(x)//2,int(fo*SR));x[:i]*=np.linspace(0,1,i);x[-o:]*=np.linspace(1,0,o)**2
    return x/abs(x).max()
def M(*L):
    n=max(int(at*SR)+len(x) for x,g,at in L);o=np.zeros(n)
    for x,g,at in L:o[int(at*SR):int(at*SR)+len(x)]+=x*g
    return o
def loud(x):
    w=int(.04*SR);e=np.convolve(x*x,np.ones(w)/w,'same');return np.sqrt(e.max())
def level(x,t):
    x=x*t/loud(x);k=.7 # weiche Spitzenbegrenzung
    a=abs(x);return np.where(a>k,np.sign(x)*(k+(.97-k)*np.tanh((a-k)/(.97-k))),x)
def loop(x,f=.6):
    n=int(f*SR);h=x[:n];t=x[-n:];y=x[:-n].copy();r=np.linspace(0,1,n);y[:n]=h*np.sqrt(r)+t*np.sqrt(1-r);return y
def peaks(n,gap=.06,th=.12):
    x=raw(n);e=np.array([abs(x[i:i+220]).max() for i in range(0,len(x)-220,220)]);r=[];last=-9
    for i,v in enumerate(e):
        if v>e.max()*th and i*220/SR-last>gap: r.append(i*220/SR);last=r[-1]
    return r
sh=(5000,-5)
B={}
B['clang']=(.34,[M((S(a,d=L,p=.84,shelf=sh,fo=.3),1,0),(S(b,d=L,p=.72,shelf=(4500,-6),fo=.4),.3,.002),(S(c,d=.2,lp=900),.3,0)) for a,b,c,L in[('swordhit_13','shield_metal_01','sling_metal_01',1.6),('swordhit_14','shield_metal_03','sling_metal_05',1.25),('swordhit_17b','shield_metal_06','sling_metal_09',1.6),('swordhit_16b','shield_metal_05','sling_metal_01',.9),('swordhit_12','shield_metal_09','sling_metal_08',.7),('swordhit_10a','shield_metal_11','sling_metal_05',.75),('swordhit_16a','shield_metal_12','sling_metal_09',.75),('swordhit_18a','shield_metal_14','sling_metal_06',.6)]])
B['chop']=(.36,[M((S(a,d=.45,p=.78,shelf=(4500,-7),fo=.2),.5,0),(S(b,d=.55,p=.9,fo=.2),1,.002),(S(c,d=.13,p=.7,lp=5000,fo=.07),.7,.004)) for a,b,c in[('swordhit_10','sling_stone_08','mine_stone_10'),('swordhit_11a','sling_stone_05','mine_stone_06'),('swordhit_13a','sling_stone_07','mine_stone_05'),('swordhit_15a','sling_stone_09','mine_stone_12'),('swordhit_17','sling_stone_06','mine_stone_13')]])
B['break']=(.4,[M((S(a,d=L,p=p,hp=55,fo=.8),1,0),(S(b,d=.6,p=.8,fo=.2),.75,0),(S(c,d=.5,p=.65,fo=.2),.6,.03)) for a,p,b,c,L in[('siegeprojectilehit_01',1,'mine_stone_13','sling_stone_08',2),('siegeprojectilehit_02',1.05,'mine_stone_10','sling_stone_05',1.8),('siegeprojectilehit_03',.95,'mine_stone_04','sling_stone_07',2),('siegeprojectilehit_04',.9,'mine_stone_08','sling_stone_09',1.9)]])
B['crumble']=(.3,[S('fl_falling_rocks',.7,2.2,hp=90,fi=.15,fo=.9),S('building_collapse_large_01',2.2,2.4,p=1.1,hp=110,fi=.2,fo=1.2),S('building_collapse_large_02',2.0,2.2,p=1.15,hp=110,fi=.2,fo=1.1)])
B['thud']=(.42,[M((S(a,d=.9,p=.72,hp=38,lp=4500,fo=.5),1,0),(S(b,d=.45,p=.6,fo=.2),.5,0)) for a,b in[('siegeprojectilehit_03','mine_stone_12'),('siegeprojectilehit_01','mine_stone_06'),('siegeprojectilehit_04','mine_stone_10')]])
B['stoneS']=(.26,[S(n,d=.2,p=1.15,hp=140,fo=.1) for n in['sling_stone_01','sling_stone_05','sling_stone_06','sling_stone_07','sling_stone_08','sling_stone_09','sling_stone_10','mine_stone_03']])
B['stoneM']=(.3,[S(n,d=.42,p=.92,hp=80,shelf=(5000,-4),fo=.18) for n in['mine_stone_04','mine_stone_05','mine_stone_06','mine_stone_08','mine_stone_10','mine_stone_11','mine_stone_12','sling_stone_07']])
B['stoneL']=(.36,[M((S(a,d=.6,p=.62,shelf=(4000,-4),fo=.3),1,0),(S(b,d=.45,p=.85,hp=45,lp=2500,fo=.35),.55,0)) for a,b in[('mine_stone_06','siegeprojectilehit_01'),('mine_stone_10','siegeprojectilehit_02'),('mine_stone_12','siegeprojectilehit_03'),('mine_stone_05','siegeprojectilehit_04'),('mine_stone_13','siegeprojectilehit_01')]])
B['metal']=(.26,[S(n,d=.75,p=p,shelf=(5500,-5),fo=.35) for n,p in[('shield_metal_02',.75),('shield_metal_04',.8),('shield_metal_07',.75),('shield_metal_10',.8),('mine_metal_17',.85),('mine_metal_05',.8),('swordhit_19',.9)]])
B['swish']=(.24,[S(n,a=.02,d=.5,p=p,hp=170,fi=.02,fo=.18) for n,p in[('jav_attack_01',.95),('jav_attack_02',.95),('jav_attack_03',.9),('jav_attack_04',.95),('jav_attack_05',.85),('jav_attack_06',.85)]])
B['mail']=(.18,[S('fl_inventory_maille',0,.42,p=p,hp=250) for p in(1,.88)])
B['plate']=(.2,[S('fl_inventory_metal',0,.36,p=p,hp=200,shelf=(5000,-6)) for p in(.8,.7)])
B['step']=(.3,[M((S(a,a=q,d=.36,hp=90,fi=.01,fo=.15),.6,0),(S(b,d=.12,p=.75,lp=2600,fo=.06),.9,.012)) for a,b,q in[('fs_rock1','mine_stone_05',.12),('fs_rock2','mine_stone_11',.19),('fs_rock4','mine_stone_12',.15),('fs_rock6','mine_stone_10',.17)]])
hv=[(n,t) for n in('mstep110','mstep112','mstep113') for t in peaks(n)]
B['hoof']=(.3,[S(n,a=max(0,t-.004),d=.085,p=.85,hp=60,fo=.03) for n,t in hv[:9]])
B['scrape']=(.24,[S('stonegate_close_22',.55,.8,hp=70,fi=.06,fo=.25),S('stonegate_open_21',1.0,1.0,hp=70,fi=.08,fo=.3),S('fl_stone_open',.7,1.1,hp=70,fi=.08,fo=.35)])
B['bolt']=(.4,[M((S('fl_thunder',a=0,d=2.4,p=1.1,hp=45,fo=1.2),1,.02),(S('fl_shock',a=.05,d=1,p=p,hp=200,fi=.004,fo=.5),.6,0),(S(s,d=.15,p=1,fo=.08),.5,0)) for p,s in((1,'sling_stone_08'),(1.12,'sling_stone_07'))])
B['neigh']=(.26,[S(n,a=0,p=p,hp=120,fi=.02,fo=.2) for n,p in[('horse_attack1',.95),('horse_attack2',.95),('horse_attack3',.95),('death_horse_12',.92)]])
B['draw']=(.2,[S('swordhit_19',.36,.43,p=.9,hp=300,fi=.05,fo=.2),S('swordhit_12a',.5,.65,p=.9,hp=300,fi=.12,fo=.2)])
B['magic']=(.24,[S('fl_teleport',0,1.05,hp=90,fi=.05,fo=.15),S('fl_heal',0,1.9,hp=120,fi=.05,fo=.6)])
B['check']=(.3,[S('alarmcreatepriest_1',.75,2.3,p=.8,hp=45,fi=.004,fo=1.2)])
B['win']=(.28,[S('alarmvictory_1',0,None,hp=60,fo=.8)])
B['fire']=(.12,[loop(S('fl_open_fire_loop',0,2.7,hp=120,fi=.002,fo=.002),.4)])
B['wind']=(.12,[loop(S('fl_cave_wind_loop',2,13,p=.8,hp=60,lp=1500,fi=.002,fo=.002),2)])
os.makedirs('fertig',exist_ok=True)
for f in os.listdir('fertig'): os.remove('fertig/'+f)
jobs=[(k,i,level(x,t)) for k,(t,L) in B.items() for i,x in enumerate(L)]
def enc(j):
    k,i,x=j;p=f'fertig/{k}_{i+1}.ogg';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-map_metadata','-1','-fflags','+bitexact','-c:a','libvorbis','-q:a','2' if k in('wind','win') else '4',p],input=x.astype('<f4').tobytes(),check=True);return k,base64.b64encode(open(p,'rb').read()).decode()
with cf.ThreadPoolExecutor(4) as ex:r=list(ex.map(enc,jobs))
o={}
for k,b in r:o.setdefault(k,[]).append(b)
with open('../src/01b_samples.js','w') as f:
    f.write('// ───────────────────────── 4b. Aufnahmen ─────────────────────────\n// Bearbeitete Aufnahmen aus 0 A.D. (Wildfire Games) und Flare (Clint Bellanger u. a.), CC BY-SA 3.0. Erzeugt von klang/backen.py.\nconst SAMPLES = {\n')
    for k,L in o.items():f.write(f"  {k}: {json.dumps(L)},\n")
    f.write('};\n')
print({k:len(v) for k,v in o.items()},os.path.getsize('../src/01b_samples.js'),'Hufschläge gefunden',len(hv))
