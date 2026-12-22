"""MakeHuman (CC0) base mesh in plain numpy: shape it, fit eyes/lashes/brows, crop, export through bpy."""
import gzip, os, functools, numpy as np
R='/home/claude/raw'; D=R+'/mpfb2/src/mpfb/data'; T=D+'/targets'; S=0.1
def load_obj(p):
    v=[];vt=[];f=[];g=''
    for l in open(p,errors='ignore'):
        a=l.split()
        if not a: continue
        if a[0]=='v': v.append([float(x) for x in a[1:4]])
        elif a[0]=='vt': vt.append([float(x) for x in a[1:3]])
        elif a[0]=='g': g=a[1] if len(a)>1 else ''
        elif a[0]=='f':
            c=[(x.split('/')+[''])[:2] for x in a[1:]]
            f.append((g,[int(x[0])-1 for x in c],[int(x[1])-1 if x[1] else 0 for x in c]))
    return np.array(v),np.array(vt),f
BASE_V,BASE_UV,BASE_F=load_obj(D+'/3dobjs/base.obj')
@functools.lru_cache(None)
def target(n):
    p=f'{T}/{n}.target.gz'
    idx=[];d=[]
    for l in gzip.open(p,'rt'):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); idx.append(int(a[0])); d.append([float(x) for x in a[1:4]])
    o=np.zeros_like(BASE_V)
    if idx: o[idx]=d
    return o
def shape(sex='female',age=34,fat=.5,muscle=.5,mods=None):
    """age in years; mods {target path: weight}; '*' in 'eyes/*-eye-x' means left and right"""
    v=BASE_V.copy()
    ks=[('child',12),('young',25),('old',80)]
    w={}
    if age<=25: t=max(0,(age-12)/13); w={'child':1-t,'young':t}
    else: t=min(1,(age-25)/55); w={'young':1-t,'old':t}
    for k,x in w.items():
        if x<=0: continue
        v+=x*target(f'macrodetails/caucasian-{sex}-{k}')
        W=[('minweight',max(0,.5-fat)*2),('averageweight',1-abs(fat-.5)*2),('maxweight',max(0,fat-.5)*2)]
        M=[('minmuscle',max(0,.5-muscle)*2),('averagemuscle',1-abs(muscle-.5)*2),('maxmuscle',max(0,muscle-.5)*2)]
        for mn,mw in M:
            for wn,ww in W:
                if mw*ww>0: v+=x*mw*ww*target(f'macrodetails/universal-{sex}-{k}-{mn}-{wn}')
    for n,x in (mods or {}).items():
        for m in ([n.replace('*','l'),n.replace('*','r')] if '*' in n else [n]): v+=x*target(m)
    return v
EXP='expression/units/caucasian/'
MORPHS={'blink':{'eye-left-closure':1,'eye-right-closure':1},
 'smile':{'mouth-corner-puller':.75,'eye-left-slit':.18,'eye-right-slit':.18},
 'frown':{'eyebrows-left-down':.7,'eyebrows-right-down':.7,'mouth-compression':.35,'eye-left-slit':.2,'eye-right-slit':.2},
 'sad':{'eyebrows-left-inner-up':.9,'eyebrows-right-inner-up':.9,'mouth-depression':.55},
 'surprise':{'eyebrows-left-up':.7,'eyebrows-right-up':.7,'eye-left-opened-up':.5,'eye-right-opened-up':.5,'mouth-open':.12},
 'open':{'mouth-open':.38},'purse':{'mouth-pursing':.5}}
KIN={'nose/nose-hump-incr':.8,'nose/nose-scale-vert-incr':.6,'nose/nose-point-down':.45,'nose/nose-scale-depth-incr':.4} # the nose of the house
def morph(v,k): return v+sum(x*target(n) for n,x in KIN.items()) if k=='kin' else v+sum(x*target(EXP+n) for n,x in MORPHS[k].items())
class Clo:
    def __init__(s,p,obj=None):
        s.scale={};s.off=[];s.v0=0;rows=[];on=False
        for l in open(p,errors='ignore'):
            a=l.split()
            if not a or a[0][0]=='#': continue
            if a[0] in('x_scale','y_scale','z_scale'): s.scale[a[0][0]]=(int(a[1]),int(a[2]),float(a[3]))
            elif a[0]=='obj_file': o=a[1]
            elif a[0]=='verts': on=True
            elif on and (a[0].lstrip('-').isdigit()): rows.append([float(x) for x in a])
            elif on and rows: on=False
        s.rows=rows; s.V,s.UV,s.F=load_obj(os.path.dirname(p)+'/'+(obj or o))
    def fit(s,b):
        sc=np.array([abs(b[s.scale[k][0]][i]-b[s.scale[k][1]][i])/s.scale[k][2] if k in s.scale else 1 for i,k in enumerate('xyz')])
        out=np.empty((len(s.rows),3))
        for i,r in enumerate(s.rows):
            if len(r)==1: out[i]=b[int(r[0])]
            else:
                a=[int(x) for x in r[:3]]; out[i]=r[3]*b[a[0]]+r[4]*b[a[1]]+r[5]*b[a[2]]+(np.array(r[6:9])*sc if len(r)>=9 else 0)
        return out
def m(v): return np.asarray(v)*S    # decimetres to metres, y up, z forward
