"""Generated public geometry only; no retained replay payloads or runtime policy."""
from pathlib import Path
import copy,hashlib,json,runpy
root=Path(__file__).resolve().parents[2]
ns=runpy.run_path(str(root/'tools/arena-evaluation-audit.py'))
strict=runpy.run_path('/Users/zoltanka/.local/share/pain-and-gain-evidence/melee-travel-support-20261030-15fzjd81/live-preparation/audit-paired-retreat.py')['audit_pair']
build=ns['URGENT_PAIR_BUILD'] or 'c'*64
# Only generated dispatch tests substitute a candidate while qualification is pending.
ns['versioned_pair_audit'].__globals__['URGENT_PAIR_BUILD']=build
baseline='c8d9ecd60b7866f1821bada51f9236036e5dfaa01b2996687048093470a046f5'
def creep(id,x,y,my,body):return dict(id=id,x=x,y=y,my=my,hits=100,hitsMax=100,fatigue=0,activeBodyParts=body)
h=creep('h',20,20,True,{'heal':1,'move':1});f=creep('f',20,22,True,{'attack':1,'move':1});e=creep('e',26,20,False,{'ranged_attack':1,'move':1})
z={'tick':1,'buildId':build,'creeps':[h,f,e],'flagRaid':{'phase':'active','ownedMask':3,'evadingMask':3,'pairEscape':{'reason':'supported','work':{'links':1,'allyChecks':1,'assignments':1,'supportPairs':4},'members':[0,1]}}}
birth={'owners':{'h':True,'f':True},'roster':{'h':h['activeBodyParts'],'f':f['activeBodyParts']}}
records=[{'type':'action-decision','channel':'movement','actorId':c['id'],'reason':'flag-raid-route-step','actions':[{'method':'move','target':{'x':19,'y':c['y']}}]} for c in [h,f]]
def checked_map(rows=None):
 m={'terrain':{'rows':rows or [[0]*100 for _ in range(100)]}}
 return {'matchId':'match','map':m,'checksum':hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()}
checks=0
def run(snapshot=None,actions=None,mapcheck=None,expected=build,required=None,b=None):
 global checks
 zz=copy.deepcopy(z if snapshot is None else snapshot);rr=copy.deepcopy(records if actions is None else actions)
 audit=ns['versioned_pair_audit'](strict,expected,checked_map() if mapcheck is None else mapcheck,'match')
 got=audit(zz,rr,expected,birth if b is None else b)
 if required is None:assert got==[],got
 else:assert required in got,(required,got)
 checks+=1
 return audit
assert strict(z,records,build,birth)==['pair-buffer']
a=run();assert a.urgent_ticks=={1};a(z,records,build,birth);assert a.urgent_ticks=={1}
for old in [baseline,'a'*64]:
 zz=copy.deepcopy(z);zz['buildId']=old;run(zz,expected=old,required='pair-buffer')
run(expected=baseline,required='pair-build-binding')
for x in [24,25,32]:
 zz=copy.deepcopy(z);zz['creeps'][2]['x']=x;run(zz,required='pair-handoff-admission')
rr=copy.deepcopy(records);rr[0]['actions']=[];rr[0]['reason']='flag-raid-route-hold';run(actions=rr,required='pair-handoff-dominance')
zz=copy.deepcopy(z);zz['creeps'][0]['fatigue']=1;run(zz,rr)
for key,value in [('ownedMask',0),('evadingMask',0)]:
 zz=copy.deepcopy(z);zz['flagRaid'][key]=value;run(zz,required='pair-'+key)
zz=copy.deepcopy(z);zz['creeps'][0]['hits']=79;run(zz,required='pair-health')
zz=copy.deepcopy(z);zz['flagRaid']['pairEscape']['work']['supportPairs']=3;run(zz,required='pair-empty-proof')
zz=copy.deepcopy(z);zz['flagRaid']['pairEscape']=None;run(zz,required='pair-shape')
for malformed in [{},{'matchId':'wrong'}, {'matchId':'match','map':{'terrain':{'rows':[]}},'checksum':'x'}]:run(mapcheck=malformed,required='pair-handoff-map-or-evidence')
mm=checked_map();mm['map']['terrain']['rows'][0][0]=1;run(mapcheck=mm,required='pair-handoff-map-or-evidence')
mm=checked_map([[0]*99 for _ in range(100)]);run(mapcheck=mm,required='pair-handoff-map-or-evidence')
mm=checked_map([[False]*100 for _ in range(100)]);run(mapcheck=mm,required='pair-handoff-map-or-evidence')
# Ordinary >=3 certificates still use the exact old strict checks and do not count.
zz=copy.deepcopy(z)
for c in zz['creeps'][:2]:c['x']=19
rr=copy.deepcopy(records)
for row in rr:row['actions'][0]['target']['x']=18
a=run(zz,rr);assert not a.urgent_ticks
zz=copy.deepcopy(z);zz['creeps'][0]['activeBodyParts']['move']=0
rr=copy.deepcopy(records);rr[0]['actions']=[];rr[0]['reason']='flag-raid-route-hold';run(zz,rr)
for mode in ['missing','extra']:
 zz=copy.deepcopy(z)
 if mode=='missing':del zz['flagRaid']['pairEscape']
 else:zz['flagRaid']['pairEscape']['handoff']={'version':1,'maximumSafety':[999,999]}
 run(zz,required='pair-shape')
rr=copy.deepcopy(records);rr[0]['actions'][0]['target']['y']=19;rr[1]['actions'][0]['target']['y']=23
run(actions=rr,required='pair-independent-support')
mm=checked_map();mm['matchId']='other';run(mapcheck=mm,required='pair-handoff-map-or-evidence')
print(f'{checks} urgent public pair contract checks passed')

# Actual thin runner must publish only fully audited exercise, for both windows.
import tempfile,subprocess,sys
with tempfile.TemporaryDirectory() as tmp:
 t=Path(tmp);ex=t/'execution';out=ex/'slot01';out.mkdir(parents=True)
 runner=ex/'review-slot.py';runner.write_bytes((root/'tools/arena-evaluation-review.py').read_bytes())
 auditfile=t/'audit.py';auditfile.write_text((root/'tools/arena-evaluation-audit.py').read_text().replace('URGENT_PAIR_BUILD=None',"URGENT_PAIR_BUILD="+repr(build)))
 legacyfile=t/'legacy.py'
 legacyfile.write_text("""import runpy,json,sys
s=b/'slot01';kind=m['testKind'];slot={'expectedBuild':m['testBuild'],'replayId':'match'}
travelfile=Path(m['testAudit'])
pairaudit=runpy.run_path(m['strict'])['audit_pair']
if True:
 travelaudit=runpy.run_path(str(travelfile))['audit_travel']
f=json.loads((s/'fixture.json').read_text())
issues=pairaudit(f['z'],f['records'],slot['expectedBuild'],f['birth'])
metrics={'matchId':'match','issues':issues,'observableAcceptance':not issues}
(s/('metrics.json' if kind=='opening' else 'tail-metrics.json')).write_text(json.dumps(metrics))
sys.exit(0 if not issues else 1)
""")
 for kind,valid in [('opening',True),('tail',True),('opening',False)]:
  rr=copy.deepcopy(records)
  if not valid:rr[0]['actions']=[];rr[0]['reason']='flag-raid-route-hold'
  (out/'fixture.json').write_text(json.dumps({'z':z,'records':rr,'birth':birth}))
  (out/'map-check.json').write_text(json.dumps(checked_map()))
  (t/'manifest.json').write_text(json.dumps({'legacyReviewSlot':str(legacyfile),'reviewHelpers':{str(legacyfile):hashlib.sha256(legacyfile.read_bytes()).hexdigest()},'testKind':kind,'testBuild':build,'testAudit':str(auditfile),'strict':'/Users/zoltanka/.local/share/pain-and-gain-evidence/melee-travel-support-20261030-15fzjd81/live-preparation/audit-paired-retreat.py'}))
  result=subprocess.run([sys.executable,str(runner)],capture_output=True,text=True)
  assert result.returncode==(0 if valid else 1),result.stderr
  metrics=json.loads((out/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
  if valid:assert metrics['urgentPairHandoffTicks']==1
  else:assert 'urgentPairHandoffTicks' not in metrics and metrics['issues']
print('3 actual runner opening/tail/failure exercise checks passed')
