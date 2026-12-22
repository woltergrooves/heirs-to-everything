import sys,os,math; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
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
# ---- the family: five faces from young to old. They carry the key 'kin' (the family nose), set per person in the game ----
def fillet(s,r=.0042,y=.045): s.ring_on_skin(lambda a:s.top-y-.012*max(0,math.cos(a)),r,'gold',gap=.016)
def boy():
    s=Person('boy','male',12,.55,{'head/head-age-decr':.55,'head/head-round':.25,'nose/nose-scale-vert-decr':.25,'nose/nose-point-up':.2,'cheek/*-cheek-volume-incr':.35,'chin/chin-height-decr':.25,'mouth/mouth-scale-horiz-decr':.15},
      {'young_caucasian_male2':.35,'young_caucasian_female':.65},'brown','eyebrow006',eye_at=.60,kin=True)
    s.hairdo('short02',front=1); s.bodice(lambda x,z:s.ec[1]-.135+.02*ss(.03,.1,abs(x))+(.02 if z<s.hc[2]-.05 else 0),gap=.010); s.collar(y=s.ec[1]-.125,h=.026); s.buttons(n=8,dy=.024,y0=.150); s.mantle(gape=.34,size=.97,neck=.140); s.save()
def lass():
    s=Person('lass','female',12,.52,{'head/head-age-decr':.5,'head/head-oval':.25,'nose/nose-scale-vert-decr':.2,'nose/nose-point-up':.25,'cheek/*-cheek-volume-incr':.3,'chin/chin-height-decr':.2,'eyes/*-eye-scale-incr':.15},
      {'young_caucasian_female':1},'brown','eyebrow006',eye_at=.60,kin=True)
    s.hairdo('long01',front=1); fillet(s); s.bodice(lambda x,z:s.ec[1]-.150+.03*ss(.03,.1,abs(x))+(.03 if z<s.hc[2]-.05 else 0),gap=.009)
    s.ring_on_skin(lambda a:s.ec[1]-.149+.03*ss(.03,.1,abs(math.sin(a)*.10))+.001,.0035,'gold',gap=.008); s.mantle(gape=.13,size=.96,neck=.135); s.save()
def youth():
    s=Person('youth','male',19,.45,{'head/head-oval':.3,'nose/nose-greek-incr':.2,'cheek/*-cheek-bones-incr':.2,'chin/chin-width-decr':.15,'mouth/mouth-scale-vert-incr':.15,'head/head-age-decr':.15},
      {'young_caucasian_male':.6,'young_caucasian_male2':.4},'brown','eyebrow010',kin=True)
    s.hairdo('short02',front=1); male_dress(s,'fur'); s.save()
def maiden():
    s=Person('maiden','female',19,.48,{'head/head-oval':.4,'nose/nose-point-width-decr':.25,'nose/nose-scale-vert-incr':.1,'eyes/*-eye-height2-incr':.1,'mouth/mouth-scale-horiz-decr':.12,'neck/neck-scale-vert-incr':.3,'forehead/forehead-scale-vert-incr':.2},
      {'young_caucasian_female':.7,'young_caucasian_female2':.3},'grey','eyebrow006',kin=True)
    neck=lambda x,z: s.ec[1]-.215+.045*ss(.05,.17,abs(x))+(.05 if z<s.hc[2]-.06 else 0)
    s.hairdo('long01',front=1); fillet(s); s.bodice(neck); s.ring_on_skin(lambda a:neck(math.sin(a)*.13,s.hc[2]+math.cos(a)*.08)+.001,.0045,'gold',gap=.008); s.mantle(collar='fur'); s.save()
def lady():
    s=Person('lady','female',44,.56,{'head/head-rectangular':.2,'nose/nose-scale-vert-incr':.3,'nose/nose-hump-incr':.15,'eyes/*-eye-bag-incr':.3,'cheek/*-cheek-bones-incr':.3,'mouth/mouth-scale-vert-decr':.2,'chin/chin-prominent-incr':.15},
      {'middleage_caucasian_female':.75,'young_caucasian_female':.25},'brown','eyebrow006',kin=True)
    neck=lambda x,z: s.ec[1]-.190+.040*ss(.05,.17,abs(x))+(.04 if z<s.hc[2]-.06 else 0)
    s.bodice(neck); P=s.ring_on_skin(lambda a:s.ec[1]-.168-.02*max(0,math.cos(a))**1.5,.0012,'gold',gap=.0035,a0=-1.9,a1=1.9); s.beads(P,.004,.010,'gold'); s.veil(hair=.036,layers=2,face_az=52,seed=8); s.mantle(collar='fur'); s.save()
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[n]()
