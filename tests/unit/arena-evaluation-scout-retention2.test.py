"""Synthetic independent public distance-two retention certificates only."""
from pathlib import Path
import runpy,copy,json
root=Path(__file__).resolve().parents[2];ns=runpy.run_path(str(root/'tools/arena-evaluation-audit.py'));factory=ns['versioned_travel_audit'];new=ns['SCOUT_RETENTION2_BUILD']
old=ns['QUIET_RANGED_BUILD'];occupied=ns['OCCUPIED_FLAG_APPROACH_BUILD']
def creep(id,x,y,my,body):return dict(id=id,x=x,y=y,my=my,hits=1200,hitsMax=1200,fatigue=0,activeBodyParts=body)
a=creep('a',20,20,True,{'move':6,'tough':6});b=creep('b',30,30,True,{'move':6,'tough':6});e=creep('e',22,20,False,{'move':6,'heal':6});e2=creep('e2',32,30,False,{'move':6,'heal':6});cs=[a,b,e,e2]
z={'tick':100,'phase':'before-actions','buildId':new,'creeps':cs,'flags':[dict(owner='me',x=20,y=20),dict(owner='me',x=30,y=30)],'flagRaid':{'phase':'active','ownedMask':3,'evadingMask':0,'contest':{'members':[]},'targets':[],'routes':[],'armyTargets':[],'scoutRetention2':[0]}}
birth={'owners':{c['id']:c['my']for c in cs},'roster':{c['id']:copy.deepcopy(c['activeBodyParts'])for c in cs}}
records=[dict(type='action-decision',channel='movement',actorId=c['id'],reason='flag-raid-route-hold',actions=[])for c in [a,b]]
checks=[]
def run(name,change=None,want=None,expected=new,strict=lambda*z:[]):
 zz,rr,bb=copy.deepcopy(z),copy.deepcopy(records),copy.deepcopy(birth)
 if change:change(zz,rr,bb)
 audit=factory(strict,expected);issues=audit(zz,rr,expected,bb)
 if want is None:assert not issues,(name,issues)
 else:
  assert issues,(name,issues)
  if want is not True:assert want in issues,(name,want,issues)
  assert not audit.scout_retention2_ticks,(name,audit.scout_retention2_ticks)
 checks.append(name);return audit
assert run('exact distance-two hold qualifies').scout_retention2_ticks=={100}
assert run('late selected hold qualifies',lambda z,*_:z.update(tick=1759)).scout_retention2_ticks=={1759}
assert run('two held scouts count one tick',lambda z,*_:z['flagRaid'].update(scoutRetention2=[0,1])).scout_retention2_ticks=={100}
audit=run('repeated invocation deduplicates');audit(z,records,new,birth);assert audit.scout_retention2_ticks=={100}
for label,build in [('old',old),('occupied',occupied),('unknown','a'*64)]:run(label+' marker rejects',lambda z,*_,v=build:z.update(buildId=v),want='scout-retention2-build',expected=build)
run('emitted build mismatch',lambda z,*_:z.update(buildId=old),want='travel-build-binding')
run('after-actions not qualifying',lambda z,*_:z.update(phase='after-actions'),want='scout-retention2-phase')
for value in [None,[],False,[True],[-1],[4],[0,0],[0,1,2],[[0]]]:run('bad marker '+str(value),lambda z,*_,v=value:z['flagRaid'].update(scoutRetention2=v),want=True)
run('inactive raid',lambda z,*_:z['flagRaid'].update(phase='finished'),want='scout-retention2-shape')
run('enemy actor',lambda z,*_:z['creeps'][0].update(my=False),want='scout-retention2-actor')
run('dead actor',lambda z,*_:z['creeps'][0].update(hits=0),want='scout-retention2-actor')
run('fatigued actor',lambda z,*_:z['creeps'][0].update(fatigue=1),want='scout-retention2-actor')
run('boolean fatigue actor',lambda z,*_:z['creeps'][0].update(fatigue=False),want='scout-retention2-actor')
run('no MOVE actor',lambda z,*_:z['creeps'][0]['activeBodyParts'].update(move=0),want='scout-retention2-actor')
run('birth missing',lambda z,r,b:b['roster'].pop('a'),want='scout-retention2-actor')
run('birth owner mismatch',lambda z,r,b:b['owners'].update(a=False),want='scout-retention2-actor')
for part in ['attack','ranged_attack','heal']:run('nominal non-scout '+part,lambda z,r,b,p=part:b['roster']['a'].update({p:1}),want='scout-retention2-actor')
run('not owned flag',lambda z,*_:z['flags'][0].update(owner='enemy'),want='scout-retention2-owned-flag')
run('off flag actor',lambda z,*_:z['creeps'][0].update(x=19),want='scout-retention2-owned-flag')
for key,value in [('ownedMask',0),('evadingMask',1)]:run(key,lambda z,*_,k=key,v=value:z['flagRaid'].update({k:v}),want='scout-retention2-ownership-or-escape')
run('contest overlap',lambda z,*_:z['flagRaid']['contest'].update(members=[0]),want='scout-retention2-ownership-or-escape')
for distance in [0,1,3,4]:run('foe at '+str(distance),lambda z,*_,d=distance:z['creeps'][2].update(x=20+d),want='scout-retention2-no-ready-foe-at2')
run('dead foe',lambda z,*_:z['creeps'][2].update(hits=0),want='scout-retention2-no-ready-foe-at2')
run('fatigued foe',lambda z,*_:z['creeps'][2].update(fatigue=1),want='scout-retention2-no-ready-foe-at2')
run('no MOVE foe',lambda z,*_:z['creeps'][2]['activeBodyParts'].update(move=0),want='scout-retention2-no-ready-foe-at2')
for part in ['attack','ranged_attack']:run('armed nearby foe '+part,lambda z,*_,p=part:z['creeps'][2]['activeBodyParts'].update({p:1}),want='scout-retention2-buffer')
def add_old(z,r,b,ready=True):
 c=creep('old',21,20,False,{'move':6,'heal':6});c['fatigue']=0 if ready else 1;z['creeps'].append(c);b['owners']['old']=False;b['roster']['old']=c['activeBodyParts']
run('old adjacent guard cannot qualify',add_old,want='scout-retention2-old-adjacent-hold')
run('fatigued adjacent foe does not trigger old guard',lambda z,r,b:add_old(z,r,b,False))
def distant(z,r,b,x,move):
 c=creep('gun',x,20,False,{'ranged_attack':6,'move':move});z['creeps'].append(c);b['owners']['gun']=False;b['roster']['gun']=c['activeBodyParts']
run('armed margin8 accepted',lambda z,r,b:distant(z,r,b,32,6))
run('armed margin7 rejected',lambda z,r,b:distant(z,r,b,31,6),want='scout-retention2-buffer')
run('damaged enemy MOVE changes reach legitimately',lambda z,r,b:distant(z,r,b,31,0))
for key in ['targets','routes','armyTargets']:run('overlap '+key,lambda z,*_,k=key:z['flagRaid'].update({k:[[0,0]]}),want='scout-retention2-target-overlap')
run('missing target shape',lambda z,*_:z['flagRaid'].pop('targets'),want='scout-retention2-target-shape')
run('not actual hold',lambda z,r,*_:r[0].update(reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=19,y=20))]),want='scout-retention2-hold')
run('wrong hold reason',lambda z,r,*_:r[0].update(reason='ordinary-hold'),want='scout-retention2-hold')
run('missing decision',lambda z,r,*_:r.pop(0),want='scout-retention2-hold')
run('duplicate decision',lambda z,r,*_:r.append(copy.deepcopy(r[0])),want='scout-retention2-hold')
run('unexpected movement attempt',lambda z,r,*_:r.append(dict(type='action-attempt',channel='movement',actorId='a',method='move')),want='scout-retention2-unexpected-attempt')
run('other strict failure retained',strict=lambda*z:['prior-safety-failure'],want='prior-safety-failure')
run('v2 schema cannot be hidden',lambda z,*_:z['flagRaid'].update(meleeTravel=None),want='ranged-travel-shape')
assert not run('unmarked hold zero exercise',lambda z,*_:z['flagRaid'].pop('scoutRetention2')).scout_retention2_ticks
print(json.dumps({'passed':len(checks),'checks':checks}))

# Real thin-runner wiring on generated IO. This tests propagation, not a game.
import tempfile,subprocess,sys,hashlib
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
  if bad:rr[0]['actions']=[dict(method='move',target=dict(x=19,y=20))];rr[0]['reason']='flag-raid-route-step'
  frame=t/'generated.json';frame.write_text(json.dumps({'z':zz,'records':rr,'birth':birth}))
  mm={};(slot/'map-check.json').write_text(json.dumps(mm))
  manifest={'legacyReviewSlot':str(legacy),'reviewHelpers':{str(legacy):hashlib.sha256(legacy.read_bytes()).hexdigest()},'testBuild':new,'testKind':kind,'testAudit':str(root/'tools/arena-evaluation-audit.py'),'testData':str(frame)}
  (t/'manifest.json').write_text(json.dumps(manifest));result=subprocess.run([sys.executable,str(runner)],capture_output=True,text=True)
  assert result.returncode==(1 if bad else 0),(kind,bad,result.stderr)
  metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
  if bad:assert 'scoutTwoStepRetentionTicks' not in metrics and 'scoutTwoStepRetentionTickIds' not in metrics
  else:assert metrics['scoutTwoStepRetentionTicks']==1 and metrics['scoutTwoStepRetentionTickIds']==[tick]
print('4 actual runner opening/tail/failure scout retention checks passed')
