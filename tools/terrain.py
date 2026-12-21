"""Real relief (Mapzen/AWS terrarium) + Natural Earth rivers and coast -> height, colour, normal and mask maps.
Coast is modern except where noted: IJsselmeer and polders become the open Zuiderzee (approximate, labelled so in the game)."""
import json, math, numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
R='/home/claude/raw/geo'; O='/home/claude/heirs/public/assets/map'; os.makedirs(O,exist_ok=True)
Z=9; W,E,S,N=0.0,9.0,46.3,53.6; KM=111.32; C=math.cos(math.radians(50))
def tx(lo): return (lo+180)/360*2**Z*256
def ty(la): return (1-np.arcsinh(np.tan(np.radians(la)))/math.pi)/2*2**Z*256
x0,y0=int(tx(W)//256),int(ty(N)//256); x1,y1=int(tx(E)//256),int(ty(S)//256)
big=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
for i in range(x0,x1+1):
    for j in range(y0,y1+1):
        a=np.asarray(Image.open(f'{R}/t/{i}_{j}.png').convert('RGB'),np.float32); big[(j-y0)*256:(j-y0+1)*256,(i-x0)*256:(i-x0+1)*256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
kmw=(E-W)*KM*C; kmh=(N-S)*KM; WD=2048; HT=int(round(WD*kmh/kmw)); print('size km',kmw,kmh,WD,HT)
lon=W+(np.arange(WD)+.5)/WD*(E-W); lat=N-(np.arange(HT)+.5)/HT*(N-S)
px=tx(lon)-x0*256; py=ty(lat)-y0*256
h=nd.map_coordinates(big,np.meshgrid(py,px,indexing='ij'),order=1).astype(np.float32)
def P(lo,la): return ((lo-W)/(E-W)*WD,(N-la)/(N-S)*HT)
def polys(g): return [g['coordinates']] if g['type']=='Polygon' else g['coordinates'] if g['type']=='MultiPolygon' else []
from shapely.geometry import shape, box
BOX=box(W-.3,S-.3,E+.3,N+.3)
def fill(names,val,im):
    d=ImageDraw.Draw(im)
    for f in json.load(open(f'{R}/{names}.geojson'))['features']:
        if not f['geometry']: continue
        g=shape(f['geometry']).buffer(0).intersection(BOX)
        for p in getattr(g,'geoms',[g]):
            if p.is_empty or p.geom_type!='Polygon': continue
            d.polygon([P(*q[:2]) for q in p.exterior.coords],fill=val)
            for hole in p.interiors: d.polygon([P(*q[:2]) for q in hole.coords],fill=255-val)
im=Image.new('L',(WD,HT),0); fill('ne_10m_land',255,im); fill('ne_10m_lakes',0,im)
Zui=[(4.98,52.36),(5.12,52.31),(5.33,52.29),(5.55,52.34),(5.72,52.47),(5.82,52.58),(5.86,52.70),(5.74,52.83),(5.45,52.87),(5.41,52.98),(5.42,53.15),(5.0,53.15),(4.84,52.98),(5.03,52.92),(5.05,52.75),(5.28,52.72),(5.20,52.62),(5.03,52.62),(5.07,52.50),(4.98,52.42)]
ImageDraw.Draw(im).polygon([P(*q) for q in Zui],fill=0)
land=np.asarray(im.filter(ImageFilter.GaussianBlur(1.1)),np.float32)/255
# rivers
rv=Image.new('L',(WD*2,HT*2),0); d=ImageDraw.Draw(rv)
for fn in ('ne_10m_rivers_europe','ne_10m_rivers_lake_centerlines'):
    for f in json.load(open(f'{R}/{fn}.geojson'))['features']:
        g=f['geometry']
        if not g: continue
        L=[g['coordinates']] if g['type']=='LineString' else g['coordinates']; pr=f['properties']; nm=(pr.get('name') or '')
        if 'anal' in nm or pr.get('featurecla')=='Canal': continue
        w=7 if nm in('Rhine','Rhein','Rhin','Waal','Seine','Meuse','Maas','Schelde','Saône','Escaut','Scheldt') else 4
        for l in L:
            q=[(a*2,b*2) for a,b in (P(*c[:2]) for c in l)]; d.line(q,fill=255,width=w,joint='curve')
river=np.asarray(rv.resize((WD,HT),Image.LANCZOS).filter(ImageFilter.GaussianBlur(.6)),np.float32)/255
rng=np.random.default_rng(5)
def noise(f,seed,oc=4):
    r=np.random.default_rng(seed); o=np.zeros((HT,WD),np.float32); a=1; t=0
    for k in range(oc):
        n=max(2,int(f*2**k)); g=r.random((int(n*HT/WD)+3,n+3)).astype(np.float32); o+=a*nd.zoom(g,(HT/(g.shape[0]-2.0),WD/(g.shape[1]-2.0)),order=3)[:HT,:WD]; t+=a; a*=.5
    return np.clip(o/t,0,1)
h=np.where(land>.5,np.maximum(h,1.5),np.minimum(h,-3)); hs=nd.gaussian_filter(h,.8)
gy,gx=np.gradient(nd.gaussian_filter(h,1.2)); kmpx=kmw/WD*1000; slope=np.hypot(gx,gy)/kmpx
n1,n2,n3=noise(9,1,5),noise(40,2,4),noise(180,3,3)
forest=np.clip((n1-.50)*7+(h-170)/170+slope*16+(n2-.5)*3.2,0,1); forest*=np.clip((h-3)/14,0,1)*.98
LA,LO=np.meshgrid(lat,lon,indexing='ij')
ard=np.exp(-(((LO-5.6)/1.0)**2+((LA-50.1)/.42)**2)); forest=np.clip(forest+ard*.8*(n2>.36),0,1)
# strips of open fields as irregular cells
pts=rng.random((9000,2))*[HT,WD]; from scipy.spatial import cKDTree
yy,xx=np.mgrid[0:HT,0:WD]; warp=(n3-.5)*16
_,idx=cKDTree(pts).query(np.stack([(yy+warp).ravel(),(xx+warp).ravel()],1),workers=2); idx=idx.reshape(HT,WD)
pal=np.array([[126,122,66],[104,112,58],[150,138,82],[92,104,54],[138,126,74],[114,118,64],[160,146,92],[98,98,56]],np.float32); fcol=pal[rng.integers(0,8,9000)][idx]*(.9+.2*rng.random(9000)[idx])[...,None]
fcol=nd.gaussian_filter(fcol,(.7,.7,0)); 
grass=np.array([96,108,56],np.float32)*(.85+.35*n2[...,None]); wet=np.clip(1-h/9,0,1)*land; low=np.array([84,104,60],np.float32)*(.85+.3*n3[...,None])
heath=np.clip((n1-.55)*8,0,1)*np.clip((LA-50.9)*3,0,1)*(h>12)
col=fcol*.75+grass*.25; col=col*(1-wet[...,None]*.75)+low*wet[...,None]*.75; col=col*(1-heath[...,None]*.6)+np.array([112,92,70],np.float32)*heath[...,None]*.6
fg=np.array([44,58,32],np.float32)*(.75+.6*n3[...,None]); col=col*(1-forest[...,None])+fg*forest[...,None]
rock=np.clip((h-900)/700,0,1)[...,None]; col=col*(1-rock)+np.array([118,112,100],np.float32)*rock
coast=np.clip(1-nd.distance_transform_edt(land>.5)/2.2,0,1)[...,None]*(land>.5)[...,None]; col=col*(1-coast*.7)+np.array([176,162,122],np.float32)*coast*.7
# hillshade and hollows baked in softly
ao=np.clip(1-(nd.gaussian_filter(hs,14)-hs)/170,.62,1.18)[...,None]; col=col*ao
Rw=np.clip(river*1.5,0,1)*(land>.5); col=col*(1-Rw[...,None]*.92)+np.array([40,58,62],np.float32)*Rw[...,None]*.92
Image.fromarray(np.clip(col,0,255).astype('uint8')).save(O+'/color.webp',quality=84,method=6)
hd=nd.gaussian_filter(h,.7)+forest*(26+30*n3)*(land>.5)-Rw*14; gy,gx=np.gradient(hd); k=9/kmpx; nx,ny,nz=-gx*k,gy*k,np.ones_like(gx); l=np.sqrt(nx**2+ny**2+1)
Image.fromarray(np.stack([(nx/l*.5+.5)*255,(ny/l*.5+.5)*255,(nz/l*.5+.5)*255],2).astype('uint8')).save(O+'/normal.webp',quality=88,method=6)
snow=np.clip(n2*.6+n3*.4,0,1); sh=nd.gaussian_filter((land>.5).astype(np.float32),9)
mask=np.stack([forest*255,np.maximum(Rw,1-land)*255,np.where(land>.5,snow,sh)*255],2).astype('uint8'); Image.fromarray(mask).resize((1024,HT//2),Image.LANCZOS).save(O+'/mask.webp',quality=88,method=6)
g=640; gh=int(round(g*HT/WD)); H=nd.zoom(np.where(land>.5,nd.gaussian_filter(h,1.6),-6),(gh/HT,g/WD),order=1)
H16=np.clip((H+50)/3000*65535,0,65535).astype(np.uint16); np.save('/tmp/h.npy',H)
Image.fromarray(np.stack([H16>>8,H16&255,np.zeros_like(H16)],2).astype('uint8')).save(O+'/height.png',optimize=True)
json.dump(dict(w=W,e=E,s=S,n=N,kmw=kmw,kmh=kmh,gw=g,gh=gh,hmin=-50,hrange=3000),open(O+'/meta.json','w'))
Image.fromarray(np.clip(col,0,255).astype('uint8')).resize((768,int(768*HT/WD))).save('/tmp/col.jpg')
