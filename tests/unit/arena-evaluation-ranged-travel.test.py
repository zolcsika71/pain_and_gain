"""Generated certificates only; no match payload, runtime replay or network."""
from pathlib import Path
import copy,hashlib,json,runpy,tempfile,subprocess,sys
root=Path(__file__).resolve().parents[2]
ns=runpy.run_path(str(root/'tools/arena-evaluation-audit.py'))
factory=ns['versioned_travel_audit'];build=ns['QUIET_RANGED_BUILD'] or 'd'*64
factory.__globals__['QUIET_RANGED_BUILD']=build
strict=ns['audit_travel'];baseline='c8d9ecd60b7866f1821bada51f9236036e5dfaa01b2996687048093470a046f5'
def creep(id,x,y,body):return dict(id=id,x=x,y=y,my=True,hits=100,hitsMax=100,fatigue=0,activeBodyParts=body)
h=creep('h',20,20,{'heal':1,'move':1});f=creep('r',23,20,{'ranged_attack':1,'move':1})
z={'tick':1,'buildId':build,'creeps':[h,f],'flags':[],'flagRaid':{'phase':'active','ownedMask':3,'evadingMask':0,'contest':{'members':[]},'meleeTravel':{'version':2,'pairs':[],'rangedPairs':[[0,1]],'work':{'links':1,'supportChecks':8},'rangedChanges':[[0,19,20,21,21]]}}}
birth={'owners':{'h':True,'r':True},'roster':{'h':h['activeBodyParts'],'r':f['activeBodyParts']}}
records=[{'type':'action-decision','channel':'movement','actorId':c['id'],'reason':'flag-raid-route-step','actions':[{'method':'move','target':p}]} for c,p in [(h,{'x':21,'y':21}),(f,{'x':23,'y':21})]]
def checked_map():
 m={'terrain':{'rows':[[0]*100 for _ in range(100)]}}
 return {'matchId':'match','map':m,'checksum':hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()}
checks=[]
def run(name,change=None,expected=build,want=None):
 zz,rr,bb,mm=copy.deepcopy(z),copy.deepcopy(records),copy.deepcopy(birth),checked_map()
 if change:change(zz,rr,bb,mm)
 audit=factory(strict,expected,mm,'match');issues=audit(zz,rr,expected,bb)
 if want is None:assert issues==[],(name,issues)
 else:
  assert issues,(name,issues)
  if want is not True:assert want in issues,(name,want,issues)
  assert not audit.changed_ticks,(name,audit.changed_ticks)
 checks.append(name);return audit
assert run('healer local winner contrast').changed_ticks=={1}
run('follower local winner contrast',lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(rangedChanges=[[1,24,20,23,21]]))
run('mere admission is zero exercise',lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(rangedChanges=[]))
a=run('absent whole field is zero',lambda z,r,b,m:z['flagRaid'].pop('meleeTravel'));assert not a.changed_ticks
run('null field rejected',lambda z,r,b,m:z['flagRaid'].update(meleeTravel=None),want='ranged-travel-shape')
for key in ['version','rangedPairs','rangedChanges']:
 run('missing '+key,lambda z,r,b,m,k=key:z['flagRaid']['meleeTravel'].pop(k),want='ranged-travel-shape')
for version in [1,True,3]:run('wrong version '+str(version),lambda z,r,b,m,v=version:z['flagRaid']['meleeTravel'].update(version=v),want='ranged-travel-shape')
run('extra field',lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(extra=1),want='ranged-travel-shape')
run('emitted mismatch',lambda z,r,b,m:z.update(buildId=baseline),want='travel-build-binding')
for old in [baseline,'a'*64,ns['PRE_PAIR_BUILD'],ns['URGENT_PAIR_BUILD']]:run('old/unknown v2 '+old[:6],lambda z,r,b,m,v=old:z.update(buildId=v),expected=old,want='travel-shape')
for key,cap in [('links',196),('supportChecks',336)]:
 for v in [-1,True,cap+1]:run('shared cap '+key+str(v),lambda z,r,b,m,k=key,v=v:z['flagRaid']['meleeTravel']['work'].update({k:v}),want='travel-work')
run('combined links minimum',lambda z,r,b,m:z['flagRaid']['meleeTravel']['work'].update(links=0),want='ranged-travel-link-count')
for key,value in [('ownedMask',0),('evadingMask',1)]:run(key,lambda z,r,b,m,k=key,v=value:z['flagRaid'].update({k:v}),want=True)
run('contest overlap',lambda z,r,b,m:z['flagRaid'].update(contest={'members':[1]}),want='ranged-travel-contest-overlap')
run('weak healer',lambda z,r,b,m:z['creeps'][0].update(hits=79),want='ranged-travel-health')
run('injured ranged allowed',lambda z,r,b,m:z['creeps'][1].update(hits=1))
for actor,part in [(0,'attack'),(0,'ranged_attack'),(1,'heal'),(1,'attack')]:run('nominal hybrid '+str((actor,part)),lambda z,r,b,m,a=actor,p=part:b['roster'][z['creeps'][a]['id']].update({p:1}),want='ranged-travel-role')
run('lost ranged weapon',lambda z,r,b,m:z['creeps'][1]['activeBodyParts'].update(ranged_attack=0),want='ranged-travel-role')
run('birth missing',lambda z,r,b,m:b['roster'].pop('r'),want='ranged-travel-birth')
run('duplicate follower',lambda z,r,b,m:z['flagRaid']['meleeTravel']['rangedPairs'].append([0,1]),want='ranged-travel-pair-slots')
run('unsafe partial outcome',lambda z,r,b,m:r[1]['actions'][0].update(target={'x':24,'y':21}),want='ranged-travel-independent-support')
run('missing action',lambda z,r,b,m:r.pop(),want=True)
run('opaque movement',lambda z,r,b,m:r[0]['actions'][0].update(method='moveTo'),want=True)
run('fatigued movement',lambda z,r,b,m:z['creeps'][0].update(fatigue=1),want=True)
run('bad map binding',lambda z,r,b,m:m.update(matchId='other'),want=True)
run('bad map checksum',lambda z,r,b,m:m['map']['terrain']['rows'][19].__setitem__(19,1),want=True)
run('oldpoint current occupied',lambda z,r,b,m:z['creeps'].append(creep('blocker',19,20,{'move':1})),want='ranged-travel-old-step')
run('oldpoint boolean',lambda z,r,b,m:z['flagRaid']['meleeTravel']['rangedChanges'][0].__setitem__(1,True),want='ranged-travel-old-step')
run('unchanged point cannot exercise',lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(rangedChanges=[[0,21,21,21,21]]),want='ranged-travel-change-binding')
run('marker different actual command',lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(rangedChanges=[[0,19,20,20,21]]),want='ranged-travel-change-binding')
run("marker does not violate new filter",lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(rangedChanges=[[0,20,21,21,21]]),want='ranged-travel-no-new-constraint')
run('duplicate changed actor',lambda z,r,b,m:z['flagRaid']['meleeTravel']['rangedChanges'].append([0,19,20,21,21]),want='ranged-travel-change-shape')
run('half-null hold',lambda z,r,b,m:z['flagRaid']['meleeTravel'].update(rangedChanges=[[0,19,20,None,21]]),want='ranged-travel-change-shape')
def hold(z,r,b,m):
 r[0].update(actions=[],reason='flag-raid-route-hold');z['flagRaid']['meleeTravel'].update(rangedChanges=[[0,19,20,None,None]])
run('changed to actual hold',hold)
def unsafe_old(z,r,b,m):
 e=creep('e',8,20,{'ranged_attack':1,'move':1});e['my']=False;z['creeps'].append(e)
run('old point army margin7 rejected',unsafe_old,want='ranged-travel-old-step')
def melee(z,r,b,m):
 c=creep('m',22,23,{'attack':1,'move':1});z['creeps'].append(c);b['owners']['m']=True;b['roster']['m']=c['activeBodyParts'];z['flagRaid']['ownedMask']=7
 d=z['flagRaid']['meleeTravel'];d['pairs']=[[0,2]];d['work']['links']=2
 r.append({'type':'action-decision','channel':'movement','actorId':'m','reason':'flag-raid-route-step','actions':[{'method':'move','target':{'x':23,'y':23}}]})
run('old healer comparison excludes later follower step',melee)
def badmelee(z,r,b,m):
 melee(z,r,b,m);z['flagRaid']['meleeTravel']['rangedChanges']=[[0,19,19,21,21]]
run('old helper current melee constraint enforced',badmelee,want='ranged-travel-old-melee-constraint')
for kind in ['scout','evader','contest']:
 def prior(z,r,b,m,k=kind):
  c=creep('prior',18,20,{'move':1} if k=='scout' else {'attack':1,'move':1});z['creeps'].append(c);b['owners']['prior']=True;b['roster']['prior']=c['activeBodyParts']
  if k=='evader':z['flagRaid']['evadingMask']=4
  if k=='contest':z['flagRaid']['contest']['members']=[2]
  r.append({'type':'action-decision','channel':'movement','actorId':'prior','reason':'flag-raid-route-step','actions':[{'method':'move','target':{'x':19,'y':20}}]})
 run('known earlier '+kind+' reservation',prior,want='ranged-travel-old-reservation')
def quiet_prior(z,r,b,m):
 c=creep('h2',18,20,{'heal':1,'move':1});f2=creep('m2',18,22,{'attack':1,'move':1});z['creeps'].extend([c,f2]);z['flagRaid']['ownedMask']=15
 for a in [c,f2]:b['owners'][a['id']]=True;b['roster'][a['id']]=a['activeBodyParts']
 z['flagRaid']['meleeTravel']['pairs']=[[2,3]];z['flagRaid']['meleeTravel']['work']['links']=2
 r.extend([{'type':'action-decision','channel':'movement','actorId':'h2','reason':'flag-raid-route-step','actions':[{'method':'move','target':{'x':19,'y':20}}]},{'type':'action-decision','channel':'movement','actorId':'m2','reason':'flag-raid-route-hold','actions':[]}])
run('old melee healer precedes ranged-only healer',quiet_prior,want='ranged-travel-old-reservation')
def capturing(z,r,b,m):z['flags']=[{'owner':'enemy','x':20,'y':20}]
run('capturing flag actor cannot claim changed traveller',capturing,want='ranged-travel-not-traveller')
for mask in range(4):
 def partial(z,r,b,m,mask=mask):
  z['flagRaid']['meleeTravel']['rangedChanges']=[]
  for i in [0,1]:
   if not mask&(1<<i):r[i].update(actions=[],reason='flag-raid-route-hold')
 a=run('independent movement success subset '+str(mask),partial);assert not a.changed_ticks
# Legacy pairs remain exclusively melee even inside the exact v2 build.
def bad_legacy(z,r,b,m):z['flagRaid']['meleeTravel'].update(pairs=[[0,1]],rangedPairs=[],rangedChanges=[])
run('v2 does not broaden original melee role',bad_legacy,want='travel-role')
print(f'{len(checks)} ranged-travel public contract checks passed')

# Exercise the actual injected runner, including the final full-audit exit gate.
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);ex=t/'execution';out=ex/'slot01';out.mkdir(parents=True)
 runner=ex/'review-slot.py';runner.write_bytes((root/'tools/arena-evaluation-review.py').read_bytes())
 auditfile=t/'audit.py';auditfile.write_text((root/'tools/arena-evaluation-audit.py').read_text().replace('QUIET_RANGED_BUILD=None','QUIET_RANGED_BUILD='+repr(build)))
 legacyfile=t/'legacy.py'
 legacyfile.write_text("""import runpy,json,sys
s=b/'slot01';kind=m['testKind'];slot={'expectedBuild':m['testBuild'],'replayId':'match'}
travelfile=Path(m['testAudit'])
pairaudit=lambda *args:[]
if True:
 travelaudit=runpy.run_path(str(travelfile))['audit_travel']
f=json.loads((s/'fixture.json').read_text())
issues=pairaudit(f['z'],f['records'],slot['expectedBuild'],f['birth'])+travelaudit(f['z'],f['records'],slot['expectedBuild'],f['birth'])
if m.get('otherIssue'):issues.append('independent-full-audit-rejection')
metrics={'matchId':'match','issues':issues,'observableAcceptance':not issues}
(s/('metrics.json' if kind=='opening' else 'tail-metrics.json')).write_text(json.dumps(metrics))
sys.exit(0 if not issues else 1)
""")
 for kind,mode in [('opening','valid'),('tail','valid'),('opening','false-marker'),('opening','other-issue'),('opening','absent')]:
  zz=copy.deepcopy(z)
  if mode=='false-marker':zz['flagRaid']['meleeTravel']['rangedChanges']=[[0,20,21,21,21]]
  if mode=='absent':zz['flagRaid'].pop('meleeTravel')
  (out/'fixture.json').write_text(json.dumps({'z':zz,'records':records,'birth':birth}))
  (out/'map-check.json').write_text(json.dumps(checked_map()))
  (t/'manifest.json').write_text(json.dumps({'legacyReviewSlot':str(legacyfile),'reviewHelpers':{str(legacyfile):hashlib.sha256(legacyfile.read_bytes()).hexdigest()},'testKind':kind,'testBuild':build,'testAudit':str(auditfile),'otherIssue':mode=='other-issue'}))
  result=subprocess.run([sys.executable,str(runner)],capture_output=True,text=True)
  valid=mode in ['valid','absent'];assert result.returncode==(0 if valid else 1),(mode,result.stderr)
  metrics=json.loads((out/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
  if valid:assert metrics['quietRangedConstraintTicks']==(0 if mode=='absent' else 1)
  else:assert 'quietRangedConstraintTicks' not in metrics and metrics['issues']
print('5 actual runner opening/tail/failure ranged exercise checks passed')
