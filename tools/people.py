import sys,math; sys.path.insert(0,'/home/claude/heirs/tools')
from portrait import *
def margaret():
    s=Person('margaret','female',36,.56,{'head/head-oval':.35,'nose/nose-scale-vert-incr':.3,'nose/nose-hump-incr':.22,'nose/nose-point-width-decr':.3,'nose/nose-width2-decr':.2,'eyes/*-eye-height2-decr':.18,'eyes/*-eye-bag-incr':.15,'mouth/mouth-scale-horiz-decr':.22,'chin/chin-height-incr':.15,'cheek/*-cheek-volume-incr':.25,'forehead/forehead-scale-vert-incr':.25,'neck/neck-scale-vert-incr':.35},
      {'young_caucasian_female':.55,'middleage_caucasian_female':.45},'grey','eyebrow006')
    yn=s.ec[1]-.225
    neck=lambda x,z: yn+.045*ss(.05,.17,abs(x))+(.05 if z<s.hc[2]-.06 else 0)
    s.bodice(neck)
    s.ring_on_skin(lambda a:neck(math.sin(a)*.13,s.hc[2]+math.cos(a)*.08)+.001,.0055,'gold',gap=.008)
    P=s.ring_on_skin(lambda a:s.ec[1]-.172-.034*max(0,math.cos(a))**1.5,.0012,'gold',gap=.0035,a0=-1.9,a1=1.9); s.beads(P,.0042,.0105,'pearl')
    s.veil(); s.mantle(collar='ermine'); s.save()
def male_dress(s,mantle=None,collar=True,chain=False,buttons=True):
    s.bodice(lambda x,z:s.ec[1]-.165+.02*ss(.04,.12,abs(x))+(.02 if z<s.hc[2]-.05 else 0),gap=.012)
    if collar: s.collar()
    if buttons: s.buttons()
    if mantle: s.mantle(collar=mantle,out=.05)
    if chain: s.chain()
def philip():
    s=Person('philip','male',43,.62,{'nose/nose-hump-incr':.45,'nose/nose-scale-vert-incr':.35,'nose/nose-point-down':.3,'chin/chin-prominent-incr':.35,'chin/chin-width-incr':.3,'head/head-rectangular':.35,'eyes/*-eye-height2-decr':.2,'mouth/mouth-scale-horiz-incr':.12,'eyes/*-eye-bag-incr':.3,'cheek/*-cheek-bones-incr':.3},
      {'middleage_caucasian_male':.75,'young_caucasian_male':.25},'brown','eyebrow010')
    s.hairdo('bob02',s.top-.045); male_dress(s,'fur',chain=True); s.chaperon(); s.save()
def john():
    s=Person('john','male',31,.42,{'nose/nose-hump-incr':.7,'nose/nose-scale-vert-incr':.6,'nose/nose-point-down':.45,'nose/nose-scale-depth-incr':.45,'head/head-oval':.3,'head/head-scale-vert-incr':.15,'eyes/*-eye-height2-decr':.3,'mouth/mouth-lowerlip-volume-incr':.3,'chin/chin-height-decr':.2,'cheek/*-cheek-volume-decr':.3},
      {'young_caucasian_male':.8,'middleage_caucasian_male':.2},'brown','eyebrow010')
    s.hairdo('bob02',s.top-.045); male_dress(s,'fur',chain=True); s.chaperon(side=-1); s.save()
def ackerman():
    s=Person('ackerman','male',46,.5,{'nose/nose-scale-horiz-incr':.35,'nose/nose-flaring-incr':.3,'nose/nose-curve-convex':.3,'head/head-square':.45,'chin/chin-width-incr':.4,'eyes/*-eye-bag-incr':.55,'forehead/forehead-trans-forward':.2,'mouth/mouth-scale-horiz-incr':.25,'cheek/*-cheek-inner-decr':.4},
      {'middleage_caucasian_male':.7,'old_caucasian_male':.3},'blue','eyebrow010')
    male_dress(s,None,collar=False,buttons=False); s.hood(); s.save()
def steward():
    s=Person('steward','male',61,.42,{'nose/nose-scale-vert-incr':.3,'nose/nose-point-width-decr':.3,'head/head-triangular':.35,'eyes/*-eye-bag-incr':.4,'mouth/mouth-scale-vert-decr':.35,'cheek/*-cheek-volume-decr':.5},
      {'old_caucasian_male':.6,'middleage_caucasian_male':.4},'grey','eyebrow010')
    male_dress(s,'fur',collar=True,buttons=False); s.cap(hair=.085,h=.022); s.save()
def joanna():
    s=Person('joanna','female',61,.55,{'head/head-round':.2,'nose/nose-scale-vert-incr':.25,'eyes/*-eye-bag-incr':.4,'mouth/mouth-scale-vert-decr':.3,'neck/neck-double-incr':.3,'cheek/*-cheek-volume-incr':.2},
      {'old_caucasian_female':.5,'middleage_caucasian_female':.5},'blue','eyebrow006')
    s.bodice(lambda x,z:s.ec[1]-.17+.03*ss(.05,.15,abs(x))+(.03 if z<s.hc[2]-.05 else 0)); s.collar(mat_='veil',h=.055,r=.006,gold=False)
    s.veil(hair=.046,layers=2,face_az=50); s.mantle(collar='fur'); s.save()
def noble():
    s=Person('noble','male',37,.5,{'nose/nose-greek-incr':.4,'head/head-diamond':.35,'chin/chin-prominent-incr':.3,'eyes/*-eye-eyefold-down':.4,'cheek/*-cheek-bones-incr':.5,'mouth/mouth-angles-down':.35,'eyebrows/eyebrows-angle-down':.4},
      {'young_caucasian_male2':.6,'middleage_caucasian_male':.4},'grey','eyebrow010')
    s.hairdo('bob02',s.top-.045); male_dress(s,'fur'); s.chaperon(roll=.019,side=-1); s.save()
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
