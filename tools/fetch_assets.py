"""Fetch CC0 textures/models (Poly Haven) and relief tiles + rivers/land for the map. Output goes to /home/claude/raw."""
import json, os, urllib.request, concurrent.futures as cf, math
RAW='/home/claude/raw'
UA={'User-Agent':'heirs-to-everything-asset-fetch/1.0'}
def get(u,p):
    if os.path.exists(p) and os.path.getsize(p)>0: return p
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for i in range(4):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read(); open(p,'wb').write(d); return p
        except Exception as e: err=e
    print('FAIL',u,err)
def js(u): return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
TEX='medieval_red_brick brick_wall_10 clay_roof_tiles_02 cobblestone_floor_04 medieval_wood plastered_wall_04 reed_roof_03 rough_linen velour_velvet quatrefoil_jacquard_fabric medieval_blocks_05 patterned_brick_floor wooden_planks'.split()
MDL='wine_barrel_01 wicker_basket_01 wicker_basket_02 wooden_crate_02 food_apple_01 brass_goblets brass_candleholders wooden_bucket_01 wooden_stool_01 jug_01 wooden_bowl_01'.split()
jobs=[]
for t in TEX:
    try: f=js(f'https://api.polyhaven.com/files/{t}')
    except Exception as e: print('no',t,e); continue
    for k,n in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm'),('Rough','rough'),('AO','ao')):
        if k in f and '1k' in f[k]: jobs.append((f[k]['1k']['jpg']['url'],f'{RAW}/tex/{t}_{n}.jpg'))
for m in MDL:
    try: g=js(f'https://api.polyhaven.com/files/{m}')['gltf']['1k']['gltf']
    except Exception as e: print('no',m,e); continue
    jobs.append((g['url'],f'{RAW}/mdl/{m}/{m}.gltf'))
    for p,v in g['include'].items(): jobs.append((v['url'],f'{RAW}/mdl/{m}/{p}'))
jobs.append(('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_48d_partly_cloudy_puresky_1k.hdr',f'{RAW}/sky.hdr'))
Z=9; W,E,S,N=-0.5,9.5,45.9,53.9
x=lambda lo:int((lo+180)/360*2**Z); y=lambda la:int((1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*2**Z)
for i in range(x(W),x(E)+1):
    for j in range(y(N),y(S)+1): jobs.append((f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{i}/{j}.png',f'{RAW}/geo/t/{i}_{j}.png'))
B='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
for n in ('ne_10m_rivers_europe','ne_10m_rivers_lake_centerlines','ne_10m_land','ne_10m_lakes'): jobs.append((B+n+'.geojson',f'{RAW}/geo/{n}.geojson'))
with cf.ThreadPoolExecutor(12) as ex: list(ex.map(lambda a:get(*a),jobs))
print(len(jobs),'files')
