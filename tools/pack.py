"""Turn raw downloads into small web assets under public/assets."""
import os, subprocess, glob, sys
from PIL import Image
R='/home/claude/raw'; H=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); O=H+'/public/assets'
os.makedirs(O+'/tex',exist_ok=True); os.makedirs(O+'/mdl',exist_ok=True)
def img(src,dst,size,q=80,mode='RGB'):
    if os.path.exists(dst) and os.path.getmtime(dst)>os.path.getmtime(src): return
    im=Image.open(src).convert(mode); im=im.resize((size,size) if isinstance(size,int) else size,Image.LANCZOS) if im.size!=(size,size) else im; im.save(dst,quality=q,method=6)
for f in glob.glob(R+'/tex/*.jpg'):
    n=os.path.basename(f)[:-4]
    if n.startswith('brick_wall_10') or n.startswith('patterned_brick'): continue
    if n.endswith('_rough') or n.endswith('_ao'): continue
    img(f,f'{O}/tex/{n}.webp',1024 if not n.endswith('arm') else 512,78 if n.endswith('diff') else 84)
A=R+'/mh/'
for c in ('grey','brown','blue'): img(f'{A}eyes/materials/{c}_eye.png',f'{O}/tex/eye_{c}.webp',1024,88,'RGBA')
for b in ('eyebrow006','eyebrow001','eyebrow010'): img(f'{A}eyebrows/{b}/{b}.png',f'{O}/tex/{b}.webp',512,90,'RGBA')
img(glob.glob(f'{A}eyelashes/eyelashes02/*.png')[0],f'{O}/tex/lash.webp',512,90,'RGBA')
def grey(src,dst): # hair is coloured in the game, so the picture itself only holds light and dark
    import numpy as np; a=np.asarray(Image.open(src).convert('RGBA').resize((1024,1024),Image.LANCZOS),float); l=a[...,:3].mean(2); on=a[...,3]>128; l=(l/l[on].mean()*150).clip(0,255); Image.fromarray(np.dstack([l,l,l,a[...,3]]).astype('uint8')).save(dst,quality=86,method=6)
for h in ('bob02',): img(glob.glob(f'{A}hair/{h}/*diffuse*.png')[0],f'{O}/tex/{h}.webp',1024,86,'RGBA')
for h in ('long01','short02'):
    if not os.path.exists(f'{O}/tex/{h}.webp'): grey(glob.glob(f'{A}hair/{h}/*diffuse*.png')[0],f'{O}/tex/{h}.webp')
G=H+'/node_modules/.bin/gltf-transform'
def run(*a): subprocess.run([G,*a],check=True,stdout=subprocess.DEVNULL)
for p in glob.glob(R+'/out/*.glb'):
    d=f'{O}/mdl/{os.path.basename(p)}'
    if os.path.exists(d) and os.path.getmtime(d)>os.path.getmtime(p): continue
    run('weld',p,'/tmp/a.glb'); run('quantize','/tmp/a.glb','/tmp/b.glb','--quantize-position','14'); run('sparse','/tmp/b.glb',d)
for p in glob.glob(R+'/out/*_skin.webp'): img(p,f'{O}/tex/{os.path.basename(p)}',1024 if 'folk_' in p else 2048,80)
for m in sorted(os.listdir(R+'/mdl')):
    d=f'{O}/mdl/{m}.glb'
    if os.path.exists(d): continue
    run('optimize',f'{R}/mdl/{m}/{m}.gltf',d,'--compress','quantize','--texture-compress','webp','--texture-size','512','--simplify','true','--simplify-error','0.004')
print(subprocess.run(f'du -sh {O} {O}/*; ls -la {O}/mdl | awk "{{print \\$5,\\$9}}"',shell=True,capture_output=True,text=True).stdout)
