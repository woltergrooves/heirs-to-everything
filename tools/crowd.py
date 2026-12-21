"""Rigged, low-poly townspeople c. 1384 from the same human base. One GLB per type; colours are set in the game."""
import sys,os,json,math,glob; sys.path.insert(0,os.path.dirname(__file__))
from portrait import *
RIG=json.load(open(mh.D+'/rigs/standard/rig.game_engine.json')); RIG=RIG.get('bones',RIG); WG=json.load(open(mh.D+'/rigs/standard/weights.game_engine.json'))['weights']
JV={}
for g,vi,_ in mh.BASE_F:
    if g.startswith('joint-'): JV.setdefault(g,set()).update(vi)
def joint(b,d):
    if d['strategy']=='CUBE': return b[list(JV[d['cube_name']])].mean(0)
    k=d.get('vertex_indices') or [d['vertex_index']]; return b[k].mean(0)
ORDER=[]; 
def visit(n):
    p=RIG[n]['parent']
    if p and p not in ORDER: visit(p)
    if n not in ORDER: ORDER.append(n)
for n in RIG: visit(n)
SKIP=[n for n in ORDER if any(k in n for k in('index','middle','ring','pinky','thumb','ball'))]
def up(n):
    while n in SKIP: n=RIG[n]['parent']
    return n
W=np.zeros((len(mh.BASE_V),len(ORDER)),np.float32)
for n,l in WG.items():
    if n in RIG:
        k=ORDER.index(up(n))
        for i,w in l: W[i,k]+=w
def I(n): return ORDER.index(n)
class Folk:
    def __init__(s,name,sex,age,fat,mods=None,skin='middleage_caucasian_male'):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.name=name; b=mh.shape(sex,age,fat,.5,mods); B=mh.m(b); s.floor=B[[i for g,v,_ in mh.BASE_F if g=='body' for i in v]][:,1].min(); B[:,1]-=s.floor; s.B=B; s.b=b; s.skin=skin; s.parts=[]
        s.J={n:(mh.m(joint(b,RIG[n]['head']))-[0,s.floor,0],mh.m(joint(b,RIG[n]['tail']))-[0,s.floor,0]) for n in ORDER if n not in SKIP}
        F=[(v,t) for g,v,t in mh.BASE_F if g=='body']; s.F=F; o=mesh('n',B,[v for v,_ in F]); n=np.empty(len(B)*3); o.data.vertices.foreach_get('normal',n); n=n.reshape(-1,3); s.N=np.stack([n[:,0],n[:,2],-n[:,1]],1); s.bvh=BVHTree.FromPolygons([Vector(p) for p in Y(B)],[v for v,_ in F]); bpy.data.objects.remove(o)
        s.dom=W.argmax(1); arm={I(n) for n in ORDER if any(k in n for k in('arm_','hand_'))}; BF=[v for v,_ in F if not any(W[i].argmax() in arm for i in v)]; s.core=BVHTree.FromPolygons([Vector(p) for p in Y(B)],BF); s.height=B[[i for v,_ in F for i in v]][:,1].max()
    def region(s,names,mat_,off=0,ratio=.3,cond=None,smooth_=0):
        ids={I(n) for n in names}; fs=[(v,t) for v,t in s.F if sum(s.dom[i] in ids for i in v)>=2 and (cond is None or cond(s.B[v].mean(0)))]
        u=sorted({i for v,_ in fs for i in v}); q={k:i for i,k in enumerate(u)}; V=(s.B+s.N*off)[u]; F=[[q[i] for i in v] for v,_ in fs]
        for _ in range(smooth_):
            a=np.zeros_like(V);c=np.zeros(len(V))
            for f in F:
                m_=V[f].mean(0)
                for k in f: a[k]+=m_;c[k]+=1
            V=np.where((c<4)[:,None],V,.4*V+.6*a/c[:,None])
        s.add(V,F,[mh.BASE_UV[x] for _,t in fs for x in t],W[u],mat_,ratio)
    def add(s,V,F,UV,w,mat_,ratio=1):
        o=mesh(mat_,V,F,UV,mat(mat_)); 
        for n in ORDER:
            if n in SKIP: continue
            k=I(n); ix=np.nonzero(w[:,k]>.01)[0]
            if len(ix):
                g=o.vertex_groups.new(name=n)
                for i in ix: g.add([int(i)],float(w[i,k]),'REPLACE')
        if ratio<1:
            m_=o.modifiers.new('d','DECIMATE'); m_.ratio=ratio; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
        s.parts.append(o)
    def near(s,V):
        """borrow bone weights from the closest skin"""
        out=np.zeros((len(V),len(ORDER)),np.float32)
        for i,p in enumerate(V):
            h=s.bvh.find_nearest(Vector((p[0],-p[2],p[1]))); f=s.F[h[2]][0]; out[i]=W[f].mean(0)
        return out
    def skirt(s,y0,y1,flare,mat_,folds=9,amp=.02,n=14,m=40,front=None,slit=0,seed=1):
        rng=np.random.default_rng(seed); ph=rng.uniform(0,6,3); V=np.zeros((n,m,3)); L=[]
        for i in range(n):
            u=i/(n-1); y=y0+(y1-y0)*u
            for j in range(m):
                a=2*math.pi*j/m; d=Vector((math.sin(a),-math.cos(a),0)); c=s.J['pelvis'][0]; o=Vector((c[0],-c[2],y0-.02*0))+d*.6; h=s.core.ray_cast(o,-d,.62) if y0<s.J['spine_03'][0][1] else (None,)
                r0=(.6-h[3]) if h[0] else .15; r=max(r0,.11)+.012+flare*u**.9+ss(.1,1,u)*amp*(math.sin(a*folds+ph[0])+.5*math.sin(a*(folds*2-1)+ph[1])); V[i,j]=(c[0]+math.sin(a)*r,y,c[2]+math.cos(a)*r*.92)
        w=np.zeros((n*m,len(ORDER)),np.float32)
        for i in range(n):
            u=i/(n-1)
            for j in range(m):
                a=2*math.pi*j/m; x=math.sin(a); k=.62*ss(0,1,u); l=.5+.5*np.clip(x*1.6,-1,1); w[i*m+j,I('pelvis')]=1-k; w[i*m+j,I('thigh_l')]=k*l; w[i*m+j,I('thigh_r')]=k*(1-l)
        F=grid(n,m,True); s.add(V.reshape(-1,3),F,[((k%m)/m*3,(k//m)/n*1.5) for f in F for k in f],w,mat_)
    def shell(s,fn,n,m,mat_,wrap=True,gap=.012,bone=None,uv=(3,1),it=2):
        V=np.array([[fn(i/(n-1),2*math.pi*j/m if wrap else j/(m-1)) for j in range(m)] for i in range(n)]).reshape(-1,3)
        if gap is not None: V=push(V,s.bvh,gap,it)
        F=grid(n,m,wrap); w=s.near(V)
        if bone: w[:]=0; w[:,I(bone)]=1
        s.add(V,F,[((k%m)/m*uv[0],(k//m)/n*uv[1]) for f in F for k in f],w,mat_)
    def head_frame(s):
        H=s.B[[i for v,_ in s.F for i in v]]; e=s.J['head'][0]; top=s.height; H=H[H[:,1]>top-.17]; return top,np.array([0,top-.11,(H[:,2].max()+H[:,2].min())/2]),np.abs(H[:,0]).max(),(H[:,2].max()-H[:,2].min())/2
    def hood(s,mat_='cloth2',cape=.2,up_=True,face=62,drop=.2):
        top,c,hx,hz=s.head_frame(); yh=top-.045; ye=top-.13
        if up_:
            def f(u,a):
                y=top+.014-(.235)*u; t=np.clip((yh-y)/.09,0,1); a0=math.radians(face)*math.sqrt(t); az=a0+(2*math.pi-2*a0)*a; k=(y-c[1])/(top-c[1]+.014); r=math.sqrt(max(0,1-min(1,k)**2.2)) if k>0 else 1; pk=.05*math.exp(-((az-math.pi)/.5)**2)*(1-abs(u-.45))
                return (math.sin(az)*(hx+.012)*r,y,c[2]+math.cos(az)*((hz+.010)*r+pk))
            s.shell(f,15,26,mat_,wrap=False)
        def g(u,a):
            sd=abs(math.sin(a)); r=.075+.125*ss(0,.8,u)*(.5+.5*sd); return (math.sin(a)*r*(1+.32*sd*u),top-.235-(.03+cape*.62)*u-.05*ss(.4,1,u)*sd,c[2]-.03+math.cos(a)*r*.75)
        s.shell(g,8,30,mat_,gap=.036)
    def veil(s,mat_='white',drop=.33):
        top,c,hx,hz=s.head_frame(); yh=top-.05
        def f(u,a):
            y=top+.012-(.12+drop)*u; t=np.clip((yh-y)/.1,0,1); a0=math.radians(60+20*ss(.4,1,u))*math.sqrt(t); az=a0+(2*math.pi-2*a0)*a; k=(y-c[1])/(top-c[1]+.012); r=math.sqrt(max(0,1-min(1,k)**2.2)) if k>0 else 1; g=ss(.45,1,u)
            return (math.sin(az)*((hx+.012)*r+.06*g+.008*g*math.sin(az*9)),y,c[2]+math.cos(az)*((hz+.010)*r+.02*g+.008*g*math.sin(az*9)))
        s.shell(f,18,34,mat_,wrap=False,gap=.012)
    def hat(s,kind,mat_='cloth2'):
        top,c,hx,hz=s.head_frame()
        if kind=='chaperon':
            A=np.linspace(0,2*math.pi,25); P=[(math.sin(a)*(hx+.012),top-.055,c[2]+math.cos(a)*(hz+.01)) for a in A]; v,f=tube(P,.024,7); w=np.zeros((len(v),len(ORDER)),np.float32); w[:,I('head')]=1; s.add(v,f,[(0,0)]*sum(len(q) for q in f),w,mat_)
            s.shell(lambda u,a:(math.sin(a)*(hx+.014)*math.cos(u*1.5)*(1+.07*math.sin(a*5))+.03*u,top-.05+.075*math.sin(u*1.57),c[2]+math.cos(a)*(hz+.012)*math.cos(u*1.5)),6,22,mat_,gap=None,bone='head')
            s.shell(lambda u,t:(hx+.03+.03*u,top-.05-.32*u,c[2]-.02+(t-.5)*.09),8,4,mat_,wrap=False,gap=.02,bone='head')
        if kind=='straw': s.shell(lambda u,a:(math.sin(a)*((hx+.012)*math.cos(u*1.5) if u>.4 else (hx+.012)+.1*(1-u/.4)),top-.06+(.07*math.sin((u-.4)/.6*1.57) if u>.4 else -.012*(1-u/.4)),c[2]+math.cos(a)*((hz+.012)*math.cos((u-.4)/.6*1.5) if u>.4 else hz+.012+.1*(1-u/.4))),10,24,mat_,gap=None,bone='head')
        if kind=='kettle': s.shell(lambda u,a:(math.sin(a)*((hx+.018)*math.cos((u-.35)/.65*1.5) if u>.35 else hx+.018+.062*(1-u/.35)),top-.055+(.085*math.sin((u-.35)/.65*1.57) if u>.35 else -.028*(1-u/.35)),c[2]+math.cos(a)*((hz+.016)*math.cos((u-.35)/.65*1.5) if u>.35 else hz+.016+.062*(1-u/.35))),11,26,'steel',gap=None,bone='head')
        if kind=='coif': s.shell(lambda u,a:(math.sin(a)*(hx+.006)*math.cos(u*1.5),top-.075+.082*math.sin(u*1.57)+.02*math.cos(a)*(1-u),c[2]+math.cos(a)*(hz+.006)*math.cos(u*1.5)),7,22,'white',gap=None,bone='head')
    def rod(s,p,q,r,mat_,bone):
        v,f=tube([p,(np.array(p)+q)/2,q],r,6); w=np.zeros((len(v),len(ORDER)),np.float32); w[:,I(bone)]=1; s.add(v,f,[(0,0)]*sum(len(x) for x in f),w,mat_)
    def base(s,top='cloth1',legs='hose',sleeve=None,tight=.006):
        s.region(['head','neck_01'],'skin',0,.42); s.region(['hand_l','hand_r'],'skin',0,.16)
        s.region(['foot_l','foot_r'],'leather',.006,.12)
        s.region(['spine_01','spine_02','spine_03','pelvis','clavicle_l','clavicle_r'],top,.013,.14,lambda p:p[1]<s.J['neck_01'][0][1]+.012,4)
        s.region(['upperarm_l','upperarm_r','lowerarm_l','lowerarm_r'],sleeve or top,.012,.16,None,2)
        if legs: s.region(['thigh_l','thigh_r','calf_l','calf_r'],legs,tight,.12)
    def belt(s,y,mat_='leather',purse=True,extra=.022):
        c=s.J['pelvis'][0]; P=[]
        for a in np.linspace(0,2*math.pi,33):
            d=Vector((math.sin(a),-math.cos(a),0)); h=s.core.ray_cast(Vector((c[0],-c[2],y))+d*.6,-d,.62); r=(.6-h[3] if h[0] else .15)+extra; P.append((c[0]+math.sin(a)*r,y-.012*math.cos(a),c[2]+math.cos(a)*r))
        v,f=tube(P,.013,6); w=np.zeros((len(v),len(ORDER)),np.float32); w[:,I('pelvis')]=1; s.add(v,f,[(0,0)]*sum(len(q) for q in f),w,mat_)
        if purse:
            q=np.array(P[4]); s.shell(lambda u,a:(q[0]+.045*math.sin(a)*math.sin(.35+u*2.5),q[1]-.02-.12*u,q[2]+.012+.03*math.cos(a)*math.sin(.35+u*2.5)),7,10,mat_,gap=None,bone='pelvis')
            s.rod((P[6][0],q[1],P[6][2]+.012),(P[6][0]+.02,q[1]-.2,P[6][2]+.02),.009,'wood','pelvis')
    def save(s):
        a=bpy.data.armatures.new('rig'); r=bpy.data.objects.new('rig',a); bpy.context.collection.objects.link(r); bpy.context.view_layer.objects.active=r; bpy.ops.object.mode_set(mode='EDIT')
        for n in ORDER:
            if n in SKIP: continue
            h,t=s.J[n]; e=a.edit_bones.new(n); e.head=(h[0],-h[2],h[1]); e.tail=(t[0],-t[2],t[1]); p=RIG[n]['parent']
            if p: e.parent=a.edit_bones[p]
        bpy.ops.object.mode_set(mode='OBJECT')
        by={}
        for o in s.parts: by.setdefault(o.data.materials[0].name,[]).append(o)
        for k,l in by.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in l: o.select_set(True)
            bpy.context.view_layer.objects.active=l[0]
            if len(l)>1: bpy.ops.object.join()
            o=l[0]; o.name=k; o.parent=r; m_=o.modifiers.new('a','ARMATURE'); m_.object=r
        p=f'{OUT}/folk_{s.name}.glb'; bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',export_yup=True,export_skins=True,export_animations=False,export_materials='EXPORT',export_influence_nb=4)
        q=glob.glob(f'{mh.R}/mh/skins/{s.skin}/*.png')[0]; Image.open(q).convert('RGB').resize((1024,1024),Image.LANCZOS).save(f'{OUT}/folk_{s.name}_skin.webp',quality=80)
        print(s.name,sum(len(p.vertices)-2 for l in by.values() for p in l[0].data.polygons),'tris',round(os.path.getsize(p)/1e6,2),'MB')
def merchant(): s=Folk('merchant','male',48,.66,{'nose/nose-hump-incr':.3}); s.base(legs=None); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.13,.10,'cloth1',13,.034); s.belt(y-.02); s.hood(up_=False,cape=.12); s.hat('chaperon'); s.save()
def craft(): s=Folk('craft','male',33,.45,{'head/head-square':.3},'young_caucasian_male'); s.base(); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.56,.055,'cloth1',9,.018,9,34); s.belt(y-.01,purse=False); s.shell(lambda u,t:((t-.5)*.30*(1+.2*u),y+.02-u*.42,s.J['pelvis'][0][2]+.135+.045*u-abs(t-.5)*.09),7,7,'white',wrap=False,gap=.055,bone='pelvis'); s.hood(up_=False); s.hat('coif'); s.save()
def porter(): s=Folk('porter','male',27,.5,{'nose/nose-scale-horiz-incr':.4},'young_caucasian_male2'); s.base(); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.62,.05,'cloth1',8,.018,9,34); s.belt(y-.01); s.hood(); s.save()
def woman(): s=Folk('woman','female',36,.62,None,'middleage_caucasian_female'); s.base(legs=None); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.06,.17,'cloth1',13,.036); s.belt(y-.005); s.shell(lambda u,t:((t-.5)*.32*(1+.3*u),y+.02-u*.62,s.J['pelvis'][0][2]+.15+.10*u-abs(t-.5)*.1),8,8,'white',wrap=False,gap=.055,bone='pelvis'); s.veil(); s.save()
def maid(): s=Folk('maid','female',22,.45,None,'young_caucasian_female'); s.base(legs=None,sleeve='cloth2'); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.05,.15,'cloth1',12,.034); s.belt(y-.005,purse=False); s.hood('cloth2',cape=.16); s.save()
def friar(): s=Folk('friar','male',52,.6,None,'old_caucasian_male'); s.base(legs=None); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.07,.12,'cloth1',12,.034); s.belt(y-.01,'white',False); s.hood('cloth1',cape=.22); s.rod((.05,y-.03,s.J['pelvis'][0][2]+.17),(.07,y-.5,s.J['pelvis'][0][2]+.2),.007,'white','pelvis'); s.save()
def guard(): s=Folk('guard','male',34,.5,{'head/head-square':.4,'chin/chin-width-incr':.4}); s.base(sleeve='steel2'); y=s.J['spine_01'][0][1]+.05; s.skirt(y,.64,.05,'cloth1',10,.016,8,34); s.belt(y-.01); s.hood('steel2',cape=.18); s.hat('kettle'); h=s.J['hand_r'][1]; s.rod((h[0]-.02,h[1]-.7,h[2]+.03),(h[0]-.02,h[1]+1.45,h[2]+.03),.014,'wood','hand_r'); s.rod((h[0]-.02,h[1]+1.45,h[2]+.03),(h[0]-.02,h[1]+1.68,h[2]+.03),.009,'steel','hand_r'); s.save()
if __name__=='__main__':
    for n in (sys.argv[1:] or 'merchant craft porter woman maid friar guard'.split()): globals()[n]()
