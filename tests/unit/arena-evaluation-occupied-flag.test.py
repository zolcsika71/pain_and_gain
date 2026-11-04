"""Synthetic public-certificate adversaries; no match payload or network."""
from pathlib import Path
import copy,hashlib,json,runpy
root=Path(__file__).resolve().parents[2]
ns=runpy.run_path(str(root/'tools/arena-evaluation-audit.py'));factory=ns['versioned_travel_audit'];new=ns['OCCUPIED_FLAG_APPROACH_BUILD'];old=ns['QUIET_RANGED_BUILD']
cs=[dict(id='h',my=True,x=10,y=10,hits=100,hitsMax=100,fatigue=0,activeBodyParts={'heal':1,'move':1}),dict(id='r',my=True,x=11,y=12,hits=100,hitsMax=100,fatigue=0,activeBodyParts={'ranged_attack':1,'move':1}),dict(id='e',my=False,x=20,y=20,hits=100,hitsMax=100,fatigue=0,activeBodyParts={'heal':1,'move':1})]
z={'tick':200,'buildId':new,'creeps':cs,'flags':[dict(id='f'+str(i),owner='enemy' if i==0 else 'me',x=20 if i==0 else 50+i,y=20 if i==0 else 50)for i in range(7)],'flagRaid':{'phase':'active','ownedMask':3,'evadingMask':0,'contest':{'members':[]},'armyTargets':[[1,0]],'occupiedFlagApproach':[[0,2]]}}
birth={'owners':{c['id']:c['my']for c in cs},'roster':{c['id']:copy.deepcopy(c['activeBodyParts'])for c in cs}}
records=[dict(type='action-decision',channel='movement',actorId='h',reason='flag-raid-route-hold',actions=[]),dict(type='action-decision',channel='movement',actorId='r',reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=12,y=13))])]
def mapcheck():
 m={'terrain':{'rows':[[0]*100 for _ in range(100)]}};return {'matchId':'match','map':m,'checksum':hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()}
checks=[]
def run(name,change=None,want=None,expected=new,strict=lambda*z:[]):
 zz,rr,bb,mm=copy.deepcopy(z),copy.deepcopy(records),copy.deepcopy(birth),mapcheck()
 if change:change(zz,rr,bb,mm)
 audit=factory(strict,expected,mm,'match');issues=audit(zz,rr,expected,bb)
 if want is None:assert not issues,(name,issues)
 else:
  assert issues,(name,issues)
  if want is not True:assert want in issues,(name,want,issues)
  assert not audit.occupied_ticks,(name,audit.occupied_ticks)
 checks.append(name);return audit
assert run('tail-window actual branch qualifies').occupied_ticks=={200}
assert run('opening actual branch qualifies',lambda z,*_:z.update(tick=100)).occupied_ticks=={100}
for label,b in [('old',old),('unknown','a'*64)]:run(label+' marker cannot qualify',lambda z,*_,b=b:z.update(buildId=b),want='occupied-flag-build',expected=b)
run('emitted build mismatch',lambda z,*_:z.update(buildId=old),want='travel-build-binding')
run('missing actual marker',lambda z,*_:z['flagRaid'].pop('occupiedFlagApproach'),want='occupied-flag-marker-missing')
for value in [None,[],True,[[True,2]],[[0,True]],[[7,2]],[[0,3]],[[0,2,1]],[[0,2]]*8]:run('malformed marker '+str(value),lambda z,*_,v=value:z['flagRaid'].update(occupiedFlagApproach=v),want=True)
run('duplicate flag marker',lambda z,*_:z['flagRaid']['occupiedFlagApproach'].append([0,2]),want='occupied-flag-marker-duplicate')
run('own occupied flag',lambda z,*_:z['flags'][0].update(owner='me'),want='occupied-flag-occupant')
run('dead occupant',lambda z,*_:z['creeps'][2].update(hits=0),want='occupied-flag-occupant')
run('friendly occupant',lambda z,*_:z['creeps'][2].update(my=True),want=True)
run('wrong occupant position',lambda z,*_:z['creeps'][2].update(x=21),want='occupied-flag-occupant')
run('birth owner mismatch',lambda z,r,b,m:b['owners'].update(e=True),want='occupied-flag-occupant')
for part in ['attack','ranged_attack']:run('armed occupant '+part,lambda z,*_,p=part:z['creeps'][2]['activeBodyParts'].update({p:1}),want='occupied-flag-occupant')
run('no actual target',lambda z,*_:z['flagRaid'].update(armyTargets=[]),want='occupied-flag-no-actual-target')
run('target row out of bound',lambda z,*_:z['flagRaid'].update(armyTargets=[[9,0]]),want='occupied-flag-target-shape')
run('duplicate army actor',lambda z,*_:z['flagRaid'].update(armyTargets=[[1,0],[1,1]]),want='occupied-flag-target-shape')
run('target row boolean',lambda z,*_:z['flagRaid'].update(armyTargets=[[True,0]]),want='occupied-flag-target-shape')
run('hold cannot exercise',lambda z,r,*_:r[1].update(reason='flag-raid-route-hold',actions=[]),want='occupied-flag-step')
run('moveTo cannot exercise',lambda z,r,*_:r[1]['actions'][0].update(method='moveTo'),want=True)
run('nonadjacent command',lambda z,r,*_:r[1]['actions'][0].update(target=dict(x=15,y=15)),want='occupied-flag-step')
run('actor currently capturing another nonowned flag',lambda z,*_:z['flags'][1].update(owner='enemy',x=11,y=12),want='occupied-flag-actor')
run('fatigued actor',lambda z,*_:z['creeps'][1].update(fatigue=1),want='occupied-flag-actor')
run('lost move actor',lambda z,*_:z['creeps'][1]['activeBodyParts'].update(move=0),want='occupied-flag-actor')
run('not owned actor',lambda z,*_:z['flagRaid'].update(ownedMask=1),want='occupied-flag-actor')
run('evading actor',lambda z,*_:z['flagRaid'].update(evadingMask=2),want='occupied-flag-actor')
run('contest actor',lambda z,*_:z['flagRaid']['contest'].update(members=[1]),want='occupied-flag-actor')
def scout(z,r,b,m):b['roster']['r']={'move':1}
run('nominal scout actor',scout,want='occupied-flag-actor')
def allhealers(z,r,b,m):z['creeps'][1]['activeBodyParts']={'heal':1,'move':1};b['roster']['r']={'heal':1,'move':1}
run('no weapon traveller',allhealers,want='occupied-flag-no-weapon-traveller')
def blocked(z,r,b,m):
 c=copy.deepcopy(z['creeps'][0]);c.update(id='block',x=12,y=13);z['creeps'].append(c);b['owners']['block']=True;b['roster']['block']=c['activeBodyParts'];r.append(dict(type='action-decision',channel='movement',actorId='block',reason='flag-raid-route-hold',actions=[]))
run('current vacancy required',blocked,want='occupied-flag-step')
def reserved(z,r,b,m):r[0].update(reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=12,y=13))])
run('prior reservation required',reserved,want='occupied-flag-step')
run('ordinary vacant goal prevents fallback',lambda z,*_:z['flags'][1].update(owner='enemy'),want='occupied-flag-ordinary-goal-exists')
def reserved_goal(z,r,b,m):
 z['flags'][1].update(owner='enemy');r[0].update(reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=51,y=50))])
run('prior reserved ordinary flag is unavailable',reserved_goal)
def wallring(z,r,b,m):
 for dy in [-1,0,1]:
  for dx in [-1,0,1]:
   if dx or dy:m['map']['terrain']['rows'][20+dy][20+dx]=1
 mm=m['map'];m['checksum']=hashlib.sha256((json.dumps(mm,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()
run('no safe adjacent seed',wallring,want='occupied-flag-no-safe-seed')
run('map mismatch',lambda z,r,b,m:m.update(matchId='other'),want=True)
run('map checksum changed',lambda z,r,b,m:m['map']['terrain']['rows'][13].__setitem__(12,1),want=True)
run('full strict failure not hidden',strict=lambda*z:['original-audit-failure'],want='original-audit-failure')
run('new branch cannot hide v2 shape',lambda z,*_:z['flagRaid'].update(meleeTravel=None),want='ranged-travel-shape')
def zero(z,r,b,m):z['flagRaid'].pop('occupiedFlagApproach');z['flagRaid']['armyTargets']=[];r[1].update(reason='flag-raid-route-hold',actions=[])
assert not run('no branch zero exercise',zero).occupied_ticks
print(json.dumps({'passed':len(checks),'checks':checks}))

# Real thin-runner wiring on generated IO. This tests propagation, not a game.
import tempfile,subprocess,sys
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);ex=t/'execution';slot=ex/'slot01';slot.mkdir(parents=True)
 runner=ex/'review-slot.py';runner.write_bytes((root/'tools/arena-evaluation-review.py').read_bytes())
 legacy=t/'legacy.py'
 legacy.write_text("""import runpy,json,sys
slot={'expectedBuild':m['testBuild'],'replayId':'synthetic'}
s=b/'slot01';kind=m['testKind'];travelfile=Path(m['testAudit']);pairaudit=lambda *args:[]
if True:
 travelaudit=runpy.run_path(str(travelfile))['audit_travel']
f=json.loads(Path(m['testData']).read_text());issues=travelaudit(f['z'],f['records'],m['testBuild'],f['birth'])
(s/('metrics.json' if kind=='opening' else 'tail-metrics.json')).write_text(json.dumps({'matchId':'synthetic','issues':issues,'observableAcceptance':not issues}))
sys.exit(1 if issues else 0)
""")
 for kind,tick,bad in [('opening',1,False),('tail',1759,False),('opening',1,True),('tail',1759,True)]:
  zz=copy.deepcopy(z);zz['tick']=tick;rr=copy.deepcopy(records)
  if bad:rr[1]['actions']=[];rr[1]['reason']='flag-raid-route-hold'
  frame=t/'generated.json';frame.write_text(json.dumps({'z':zz,'records':rr,'birth':birth}))
  mm=mapcheck();mm['matchId']='synthetic';(slot/'map-check.json').write_text(json.dumps(mm))
  manifest={'legacyReviewSlot':str(legacy),'reviewHelpers':{str(legacy):hashlib.sha256(legacy.read_bytes()).hexdigest()},'testBuild':new,'testKind':kind,'testAudit':str(root/'tools/arena-evaluation-audit.py'),'testData':str(frame)}
  (t/'manifest.json').write_text(json.dumps(manifest));result=subprocess.run([sys.executable,str(runner)],capture_output=True,text=True)
  assert result.returncode==(1 if bad else 0),(kind,bad,result.stderr)
  metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
  if bad:assert 'occupiedFlagApproachTicks' not in metrics and 'occupiedFlagApproachTickIds' not in metrics
  else:assert metrics['occupiedFlagApproachTicks']==1 and metrics['occupiedFlagApproachTickIds']==[tick]
print('4 actual runner opening/tail/failure occupied exercise checks passed')
