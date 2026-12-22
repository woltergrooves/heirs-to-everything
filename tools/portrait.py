"""Build a close-up bust (skin with expressions, eyes, lashes, brows, period dress) and export one GLB per person."""
import sys, os, math, numpy as np, bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0,os.path.dirname(__file__)); import mh
from PIL import Image
OUT='/home/claude/raw/out'; os.makedirs(OUT,exist_ok=True)
def Y(v): v=np.asarray(v); return np.stack([v[:,0],-v[:,2],v[:,1]],1)      # y-up to blender z-up
def mesh(name,V,F,UV=None,mat=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata(Y(V).tolist(),[],[list(map(int,f)) for f in F]); 
    if UV is not None:
        l=me.uv_layers.new(name='UV'); l.data.foreach_set('uv',np.asarray(UV,float).ravel())
    if smooth: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if mat: me.materials.append(mat)
    me.validate(); return o
def mat(n):
    m=bpy.data.materials.get(n) or bpy.data.materials.new(n); m.use_nodes=True; return m
def subsurf(V,F,UVf):
    o=mesh('tmp',V,F,UVf); md=o.modifiers.new('s','SUBSURF'); md.levels=1; md.render_levels=1; md.uv_smooth='PRESERVE_BOUNDARIES'
    dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg).to_mesh()
    v=np.empty(len(e.vertices)*3); e.vertices.foreach_get('co',v); v=v.reshape(-1,3); v=np.stack([v[:,0],v[:,2],-v[:,1]],1)
    f=[list(p.vertices) for p in e.polygons]; uv=np.empty(len(e.loops)*2); e.uv_layers[0].data.foreach_get('uv',uv)
    o.to_mesh_clear(); bpy.data.objects.remove(o); return v,f,uv.reshape(-1,2)
def add_keys(o,V,keys):
    if not keys: return
    o.shape_key_add(name='Basis')
    for k,W in keys.items():
        s=o.shape_key_add(name=k); s.data.foreach_set('co',Y(W).ravel())
def grid(n,m,wrap=False):
    return [(i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j) for i in range(n-1) for j in range(m if wrap else m-1)]
def guv(F,n,m,su,sv): return [((k%m)/(m-1)*su,(k//m)/(n-1)*sv) for f in F for k in f]
def push(V,bvh,gap,it=2):
    """keep cloth outside the body"""
    V=V.copy()
    for _ in range(it):
        for i,p in enumerate(V):
            q=Vector((p[0],-p[2],p[1])); h=bvh.find_nearest(q)
            if h[0] is None: continue
            d=(q-h[0]).dot(h[1])
            if d<gap and h[3]<.09:
                q=h[0]+h[1]*gap; V[i]=(q.x,q.z,-q.y)
    return V
def tube(P,r,n=10,closed=False):
    P=np.asarray(P,float); L=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9
    up=np.array([0,1,.01]); V=[]
    for p,t in zip(P,T):
        a=np.cross(t,up); a/=np.linalg.norm(a)+1e-9; b=np.cross(a,t)
        rr=r if np.isscalar(r) else r[len(V)//n]
        for k in range(n): w=2*math.pi*k/n; V.append(p+rr*(math.cos(w)*a+math.sin(w)*b))
    F=grid(L,n,True); return np.array(V),F
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
class Person:
    def __init__(s,name,sex,age,fat,mods,skin,eye='brown',brow='eyebrow001',lash='eyelashes02',top=None,eye_at=None,kin=False):
        bpy.ops.wm.read_factory_settings(use_empty=True); s.name=name
        b=mh.shape(sex,age,fat,.5,mods)
        if eye_at: # children stand on something, so that everyone's eyes are near the same height
            e=mh.Clo(mh.R+'/mh/eyes/high-poly/high-poly.mhclo').fit(b); b[:,1]+=eye_at/mh.S-(e[:,1].max()+e[:,1].min())/2
        s.b=b; s.M={**mh.MORPHS,**({'kin':None} if kin else {})}
        keep=[(vi,ti) for g,vi,ti in mh.BASE_F if g=='body']
        B=mh.m(b); ymax=B[[i for v,_ in keep for i in v]][:,1].max(); s.top=ymax
        cut=ymax-.62
        keep=[(v,t) for v,t in keep if min(B[i][1] for i in v)>cut]
        used=sorted({i for v,_ in keep for i in v}); ix={k:i for i,k in enumerate(used)}
        F=[[ix[i] for i in v] for v,_ in keep]; UVf=[mh.BASE_UV[t] for _,ts in keep for t in ts]
        s.V,s.F,s.UV=subsurf(B[used],F,UVf)
        s.keys={k:subsurf(mh.m(mh.morph(b,k))[used],F,UVf)[0] for k in s.M}
        s.bvh=BVHTree.FromPolygons([Vector(p) for p in Y(s.V)],s.F)
        s.skin=skin; s.eye=eye
        A=mh.R+'/mh/'
        o=mesh('skin',s.V,s.F,s.UV,mat('skin')); add_keys(o,s.V,s.keys)
        for n,p,m in (('lashes',f'eyelashes/{lash}/{lash}.mhclo','lashes'),('brows',f'eyebrows/{brow}/{brow}.mhclo','brows')):
            c=mh.Clo(A+p); v=mh.m(c.fit(b)); o=mesh(n,v,[f for _,f,_ in c.F],[c.UV[t] for _,_,ts in c.F for t in ts],mat(m)); add_keys(o,v,{k:mh.m(c.fit(mh.morph(b,k))) for k in s.M})
        c=mh.Clo(A+'eyes/high-poly/high-poly.mhclo'); v=mh.m(c.fit(b)); s.eyes=[]
        for n,sg in (('eyeL',1),('eyeR',-1)):
            fs=[(f,t) for _,f,t in c.F if v[f][:,0].mean()*sg>0 and not (c.UV[t][:,0].min()>.85 and c.UV[t][:,1].max()<.15)]; u=sorted({i for f,_ in fs for i in f}); q={k:i for i,k in enumerate(u)}
            W=v[u]; ctr=(W.max(0)+W.min(0))/2; o=mesh(n,W-ctr,[[q[i] for i in f] for f,_ in fs],[c.UV[x] for _,t in fs for x in t],mat('eye')); o.location=(ctr[0],-ctr[2],ctr[1]); s.eyes.append(ctr)
        s.ec=(s.eyes[0]+s.eyes[1])/2
        # head frame: measured on the skin above the jaw
        H=s.V[s.V[:,1]>s.ec[1]-.02]; s.hc=np.array([0,s.ec[1],(H[:,2].max()+H[:,2].min())/2]); s.hz=(H[:,2].max()-H[:,2].min())/2; s.hx=np.abs(H[:,0][np.abs(H[:,2]-s.hc[2])<.03]).max(); s.hy=s.top-s.ec[1]
    # ---- cloth -------------------------------------------------------------
    def bodice(s,neck,gap=.007,mat_='gown',ythick=0):
        """neck(x,z)->height of the neckline; covers everything below"""
        c=s.V[s.F_arr()].mean(1) if False else np.array([s.V[f].mean(0) for f in s.F])
        ok=[i for i,p in enumerate(c) if p[1]<neck(p[0],p[2])]
        o=mesh('n',s.V,s.F); nrm=np.empty(len(s.V)*3); o.data.vertices.foreach_get('normal',nrm); nrm=nrm.reshape(-1,3); nrm=np.stack([nrm[:,0],nrm[:,2],-nrm[:,1]],1); bpy.data.objects.remove(o)
        u=sorted({k for i in ok for k in s.F[i]}); q={k:i for i,k in enumerate(u)}; V=(s.V+nrm*gap)[u]
        for a in range(len(V)): 
            n=neck(V[a][0],V[a][2]); V[a][1]=min(V[a][1],n+.002)
        F=[[q[k] for k in s.F[i]] for i in ok]
        for _ in range(3):   # relax so skin detail does not print through
            acc=np.zeros_like(V); cnt=np.zeros(len(V))
            for f in F:
                ce=V[f].mean(0)
                for k in f: acc[k]+=ce; cnt[k]+=1
            N=acc/cnt[:,None]; bnd=cnt<4; V=np.where(bnd[:,None],V,V*.5+N*.5)
        V=push(V,s.bvh,gap*.8,1)
        return mesh(mat_,V,F,[(V[k][0]*4+V[k][2]*2,V[k][1]*4) for f in F for k in f],mat(mat_))
    def veil(s,hair=.040,layers=5,drop=.33,seed=3,frill=True,mat_='veil',face_az=56,gapx=.010):
        rng=np.random.default_rng(seed); hc=s.hc; top=s.top+.014; yh=s.top-hair    # yh: height of the front edge above the brow
        ybot=s.ec[1]-drop; n,m=70,150; V=np.zeros((n,m,3)); 
        def az0(y): 
            t=np.clip((yh-y)/(yh-(s.ec[1]-.035)),0,1); return math.radians(face_az*t**.5+26*ss(.08,.24,s.ec[1]-y))
        ph=rng.uniform(0,6.28,6)
        def surf(az,y,extra=0):
            t=(y-hc[1])/(s.hy+.014)
            if t>0: k=math.sqrt(max(0,1-min(1,t)**2.3)); rx=(s.hx+gapx)*k; rz=(s.hz+gapx)*k; sh=0
            else:
                d=-t*(s.hy+.014); g=ss(0,.12,d); g2=ss(.1,.30,d); rx=s.hx+gapx-.006*g+.075*g2; rz=s.hz+gapx-.022*g+.03*g2; sh=g
            f=sh*(.006*math.sin(az*9+ph[0]+y*6)+.005*math.sin(az*15+ph[1]-y*9)+.003*math.sin(az*27+ph[2]))
            return np.array([hc[0]+(rx+f+extra)*math.sin(az),y,hc[2]+(rz+f+extra)*math.cos(az)])
        ys=np.concatenate([top-(top-hc[1])*(1-np.cos(np.linspace(0,math.pi/2,26))),np.linspace(hc[1],ybot,n-25)[1:]])
        for i,y in enumerate(ys):
            a0=az0(y)
            for j in range(m): V[i,j]=surf(a0+(2*math.pi-2*a0)*j/(m-1),y)
        F=[f[::-1] for f in grid(n,m)]; P=push(V.reshape(-1,3),s.bvh,.007)
        mesh(mat_,P,F,guv(F,n,m,5,4),mat(mat_)); P=P.reshape(n,m,3)
        if not frill: return
        r0=int(np.argmax(ys<=yh+.0005)); edge=np.concatenate([P[r0:,0][::-1],P[r0+1:,-1]]); 
        keep=edge[:,1]>s.ec[1]-.118; edge=edge[keep]; d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(edge,axis=0),axis=1))]; K=460; t=np.linspace(0,d[-1],K); E=np.stack([np.interp(t,d,edge[:,k]) for k in range(3)],1)
        for _ in range(12): E[1:-1]=(E[:-2]+2*E[1:-1]+E[2:])/4
        Tn=np.gradient(E,axis=0); Tn/=np.linalg.norm(Tn,axis=1)[:,None]; out=E-np.array([0,s.ec[1]-.01,hc[2]-.02]); out-= (out*Tn).sum(1)[:,None]*Tn; out/=np.linalg.norm(out,axis=1)[:,None]
        fw=np.cross(Tn,out); fw*=np.sign(fw[K//2][2])
        fade=np.minimum(1,np.minimum(np.arange(K),np.arange(K)[::-1])/26)
        for L in range(layers):
            w=8; Q=np.zeros((w,K,3)); wl=.0098; p0=rng.uniform(0,6.28)
            for i in range(w):
                u=i/(w-1); amp=.0040*u**.8; wob=np.sin(t/wl*2*math.pi+p0+.5*np.sin(t*23+L)); wob2=np.cos(t/wl*2*math.pi+p0+.5*np.sin(t*23+L))
                Q[i]=E+out*((.002+L*.0052)*fade+amp*wob*fade)[:,None]+fw*(-.012-L*.0045+u*.021)[None] if False else E+out*((.001+L*.0040)*fade+amp*wob*fade)[:,None]+fw*(-.013-L*.0046+u*.021)+Tn*(amp*.7*wob2*fade)[:,None]
            G=grid(w,K); mesh('frill',Q.reshape(-1,3),G,guv(G,w,K,14,.4),mat(mat_))
    def mantle(s,mat_='mantle',gape=.42,size=1,neck=.19,drop=.55,out=.05,seed=5,collar=None):
        """cloak lying on the shoulders, open at the front"""
        rng=np.random.default_rng(seed); ph=rng.uniform(0,6.28,5); yn=s.ec[1]-neck; n,m=46,150; V=np.zeros((n,m,3))
        nz=s.hc[2]-.035
        for i in range(n):
            u=i/(n-1)
            for j in range(m):
                a=gape+(2*math.pi-2*gape)*j/(m-1); sd=abs(math.sin(a)); fr=math.cos(a)
                rr=(.085+.125*ss(0,.42,u)*(.55+.45*sd)+.03*u)*size; y=yn-.012*0-.055*ss(0,.42,u)*(1 if sd>.3 else 1.2)-drop*ss(.28,1,u)*u
                f=ss(.22,.75,u)*(.020*math.sin(a*8+ph[0])+.012*math.sin(a*17+ph[1]+u*2)+.006*math.sin(a*31+ph[2]))
                V[i,j]=(math.sin(a)*(rr*(1+.35*sd*ss(.1,.5,u))+f),y+.02*(1-u)*(-fr),nz+math.cos(a)*(rr*(.62 if fr>0 else .72)+f))
        P=push(V.reshape(-1,3),s.bvh,.016,2); P=P.reshape(n,m,3)
        for _ in range(3): P[1:-1,1:-1]=(P[1:-1,1:-1]*2+P[:-2,1:-1]+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:])/6
        P=push(P.reshape(-1,3),s.bvh,.014 if size==1 else .022,1 if size==1 else 3); F=grid(n,m); mesh(mat_,P,F,guv(F,n,m,7,4),mat(mat_)); P=P.reshape(n,m,3)
        if collar:
            nr=np.cross(np.gradient(P,axis=0),np.gradient(P,axis=1)); nr/=np.linalg.norm(nr,axis=2)[:,:,None]+1e-9
            if nr[20,75][2]*(P[20,75][2]-s.hc[2])<0: nr=-nr
            def band(Q,N,su,sv,wd):
                n_,m_=Q.shape[:2]; b=np.sin(np.linspace(0,math.pi,m_))**.45*.0085; W=Q+N*(b[None,:,None]+.0015); f=grid(n_,m_)
                L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q[:,m_//2],axis=0),axis=1))]; mesh(collar,W.reshape(-1,3),f,[((k%m_)/(m_-1)*wd,L[k//m_]*sv) for q in f for k in q],mat(collar))
            band(P[:,:9],nr[:,:9],1,14,1); band(P[:,-9:][:,::-1],nr[:,-9:][:,::-1],1,14,1); band(P[:7].transpose(1,0,2),nr[:7].transpose(1,0,2),1,14,1)
        return P
    def hood(s,mat_='wool',cape=.17):
        """a hood worn up, with its shoulder cape"""
        s.veil(hair=.034,frill=False,mat_=mat_,face_az=60,drop=.17,gapx=.014)
        n,m=26,140; V=np.zeros((n,m,3)); y0=s.ec[1]-.125; rng=np.random.default_rng(7); ph=rng.uniform(0,6,3)
        for i in range(n):
            u=i/(n-1)
            for j in range(m):
                a=2*math.pi*j/m; sd=abs(math.sin(a)); r=.082+.118*ss(0,.8,u)*(.5+.5*sd)+.02*u; f=ss(.2,1,u)*.007*math.sin(a*13+ph[0])
                V[i,j]=(math.sin(a)*(r*(1+.3*sd*u)+f),y0-(.05+cape*.55)*u-.05*ss(.4,1,u)*sd,s.hc[2]-.03+math.cos(a)*(r*.72+f))
        P=push(V.reshape(-1,3),s.bvh,.018,2).reshape(n,m,3)
        for _ in range(4): P[1:-1]=(P[1:-1]*2+P[:-2]+P[2:]+np.roll(P[1:-1],1,1)+np.roll(P[1:-1],-1,1))/6
        F=grid(n,m,True); mesh(mat_,P.reshape(-1,3),F,[((k%m)/m*6,(k//m)/n*1.4) for f in F for k in f],mat(mat_))
    def chaperon(s,mat_='wool',roll=.021,side=1,tail=True):
        """hood turned into a hat: padded roll, cloth crown, hanging tail"""
        c=np.array([0,s.top-.052,s.hc[2]+.002]); A=np.linspace(0,2*math.pi,97); rx=s.hx+.012; rz=s.hz+.008
        P=np.array([c+(rx*math.sin(a),.016*math.cos(a)+.004*math.sin(3*a),rz*math.cos(a)) for a in A]); R=[roll*(1+.10*math.sin(a*13)+.05*math.sin(a*29)) for a in A]
        v,f=tube(P,R,16); mesh(mat_,v,f,[((k%16)/16*.6,(k//16)*.06) for q in f for k in q],mat(mat_))
        n,m=22,90; V=np.zeros((n,m,3)); rng=np.random.default_rng(3); ph=rng.uniform(0,6,4)
        for i in range(n):
            u=i/(n-1); k=math.cos(u*math.pi/2)
            for j in range(m):
                a=2*math.pi*j/m; b=1+.09*math.sin(a*5+ph[0]+u*3)+.05*math.sin(a*11+ph[1]); fl=.05*(1-k)*side
                V[i,j]=c+(rx*1.03*k*b*math.sin(a)+fl,.012+.075*math.sin(u*math.pi/2)*(1+.12*math.sin(a+ph[2])),rz*1.03*k*b*math.cos(a)-.01*u)
        f=grid(n,m,True); mesh(mat_,V.reshape(-1,3),f,[((k%m)/m*3,(k//m)/n) for q in f for k in q],mat(mat_))
        if tail:
            n,m=48,22; V=np.zeros((n,m,3))
            for i in range(n):
                u=i/(n-1); w=.045+.02*u
                for j in range(m):
                    t=(j/(m-1)-.5)*2; V[i,j]=(side*(rx+.012+.008*math.sin(t*7+u*3)+.05*ss(.2,.75,u)),c[1]+.035-.36*u+.012*math.cos(t*3)*(1-u),c[2]-.012+t*w+.012*math.sin(u*5))
                if u>.93: V[i,:,1]+= .012*np.abs(np.sin(np.linspace(0,5*math.pi,m)))*(u-.93)/.07
            P=push(V.reshape(-1,3),s.bvh,.02,2); f=grid(n,m); mesh(mat_,P,f,guv(f,n,m,.6,2),mat(mat_))
    def cap(s,mat_='wool',hair=.05,h=.05):
        c=np.array([0,s.top-hair,s.hc[2]]); n,m=20,80; V=np.zeros((n,m,3))
        for i in range(n):
            u=i/(n-1); k=math.cos(min(1,max(0,(u-.35)/.65))*math.pi/2)**.45 if u>.35 else 1
            for j in range(m): a=2*math.pi*j/m; V[i,j]=c+((s.hx+.007)*k*math.sin(a),(hair+h)*u*(.86+.03*math.sin(a*7))+.012*math.cos(a)*(1-u),(s.hz+.006)*k*math.cos(a))
        f=grid(n,m,True); mesh(mat_,V.reshape(-1,3),f,[((k%m)/m*4,(k//m)/n) for q in f for k in q],mat(mat_))
    def hairdo(s,kind,below=None,front=-.045):
        c=mh.Clo(f'{mh.R}/mh/hair/{kind}/{kind}.mhclo'); v=mh.m(c.fit(s.b)); fs=[(f,t) for _,f,t in c.F if (below is None or max(v[k][1] for k in f)<below) and not (max(v[k][2] for k in f)>s.ec[2]+front)]
        u=sorted({k for f,_ in fs for k in f}); q={k:i for i,k in enumerate(u)}; mesh('strands',v[u],[[q[k] for k in f] for f,_ in fs],[c.UV[x] for _,t in fs for x in t],mat('strands'))
    def collar(s,mat_='gown',h=.045,y=None,r=.004,gold=True):
        y=y or s.ec[1]-.155; n,m=12,90; V=np.zeros((n,m,3)); c=s.hc[2]-.035
        for i in range(n):
            u=i/(n-1)
            for j in range(m):
                a=2*math.pi*j/m; yy=y-.035+(h+.035)*u; o=Vector((math.sin(a)*.4,-(c+math.cos(a)*.4),yy)); h_=s.bvh.ray_cast(o,Vector((-math.sin(a),math.cos(a),0)))
                rr=.4-h_[3] if h_[0] else .06; rr=min(rr,.105); V[i,j]=(math.sin(a)*(rr+r+.004*u),yy-.010*max(0,math.cos(a))*(1-u*.4),c+math.cos(a)*(rr+r+.004*u))
        for _ in range(4): V=(V*2+np.roll(V,1,1)+np.roll(V,-1,1))/4
        f=grid(n,m,True); mesh(mat_,V.reshape(-1,3),f,[((k%m)/m*3,(k//m)/n*.4) for q in f for k in q],mat(mat_)); P=V[-1]
        if not gold: return
        v,ff=tube(np.vstack([P,P[:1]]),.0035,8); mesh('gold',v,ff,[(0,0)]*sum(len(q) for q in ff),mat('gold'))
    def chain(s,mat_='gold',low=.13,wide=.155):
        P=[]
        for t in np.linspace(-1,1,60):
            x=t*wide; y=s.ec[1]-.185-low*(1-abs(t)**1.6); h=s.bvh.ray_cast(Vector((x,-.6,y)),Vector((0,1,0))); P.append((x,y,(-h[0].y if h[0] else .1)+.028))
        s.beads(np.array(P),.0052,.0125,mat_)
    def buttons(s,mat_='gold',n=9,dy=.03,y0=.185):
        P=[]
        for i in range(n):
            y=s.ec[1]-y0-i*dy; h=s.bvh.ray_cast(Vector((0,-.6,y)),Vector((0,1,0))); 
            if h[0]: P.append((0,y,-h[0].y+.011))
        P=np.array(P); bm=bmesh.new()
        for p in P: g=bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=.0055); bmesh.ops.translate(bm,verts=g['verts'],vec=(p[0],-p[2],p[1]))
        me=bpy.data.meshes.new(mat_); bm.to_mesh(me); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mat(mat_)); bpy.context.collection.objects.link(bpy.data.objects.new(mat_,me))
    def ring_on_skin(s,fn,r,mat_,n=160,gap=.004,a0=0,a1=2*math.pi):
        """a cord that lies on the skin: fn(angle)->height; radius found by casting inwards"""
        P=[]; c=np.array([0,0,s.hc[2]-.03])
        for a in np.linspace(a0,a1,n):
            y=fn(a); o=np.array([math.sin(a)*.5,y,c[2]+math.cos(a)*.5]); d=np.array([-math.sin(a),0,-math.cos(a)])
            h=s.bvh.ray_cast(Vector((o[0],-o[2],o[1])),Vector((d[0],-d[2],d[1])))
            if h[0]: P.append(np.array([h[0].x,h[0].z,-h[0].y])-d*gap)
        v,f=tube(P,r,8); mesh(mat_,v,f,[((k%8)/8,(k//8)*.1) for q in f for k in q],mat(mat_)); return np.array(P)
    def beads(s,P,r,step,mat_,skip=0):
        d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]; bm=bmesh.new()
        for t in np.arange(step/2,d[-1],step):
            p=[np.interp(t,d,P[:,k]) for k in range(3)]; g=bmesh.ops.create_uvsphere(bm,u_segments=12,v_segments=8,radius=r); bmesh.ops.translate(bm,verts=g['verts'],vec=(p[0],-p[2],p[1]))
        me=bpy.data.meshes.new(mat_); bm.to_mesh(me); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mat(mat_)); o=bpy.data.objects.new(mat_,me); bpy.context.collection.objects.link(o)
    def save(s):
        p=f'{OUT}/{s.name}.glb'
        bpy.ops.export_scene.gltf(filepath=p,export_format='GLB',export_apply=False,export_yup=True,export_morph=True,export_morph_normal=False,export_materials='EXPORT',export_tangents=False)
        w=[(n,x) for n,x in s.skin.items()]; im=None; t=0
        for n,x in w:
            import glob; q=[f for f in glob.glob(f'{mh.R}/mh/skins/{n}/*.png')][0]; a=np.asarray(Image.open(q).convert('RGB').resize((2048,2048),Image.LANCZOS),float); im=a*x if im is None else im+a*x; t+=x
        Image.fromarray((im/t).clip(0,255).astype('uint8')).save(f'{OUT}/{s.name}_skin.webp',quality=86)
        print(s.name,round(os.path.getsize(p)/1e6,1),'MB','eye',s.ec.round(3).tolist())
