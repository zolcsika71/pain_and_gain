"""Generated version dispatch/counter propagation only; not real field execution."""
from pathlib import Path
import runpy,copy,hashlib,json,tempfile,subprocess,sys
root=Path(__file__).resolve().parents[2];base=root/'tools';ns=runpy.run_path(str(base/'arena-evaluation-audit.py'));factory=ns['versioned_travel_audit'];new=ns['CPU_FIELD_BUILD'];old=ns['QUIET_RANGED_BUILD']
z={'tick':100,'phase':'before-actions','buildId':new,'creeps':[],'flags':[],'flagRaid':{'phase':'active','ownedMask':0,'evadingMask':0,'targets':[],'routes':[],'armyTargets':[],'contest':None,'work':{'fieldCells':100},'meleeTravel':{'version':2,'pairs':[],'rangedPairs':[],'rangedChanges':[],'work':{'links':0,'supportChecks':0}}}}
birth={'roster':{},'owners':{}};checks=[]
def mapcheck():
 m={'terrain':{'rows':[[0]*100 for _ in range(100)]}};return {'matchId':'synthetic','map':m,'checksum':hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()}
def run(name,change=None,expected=new,want=None,strict=None):
 zz=copy.deepcopy(z);mm=mapcheck()
 if change:change(zz,mm)
 audit=factory(strict or ns['audit_travel'],expected,mm,'synthetic');issues=audit(zz,[],expected,birth)
 if want is None:assert not issues,(name,issues)
 else:assert issues and(want is True or want in issues),(name,issues)
 if issues:assert not audit.army_field_ticks,(name,audit.army_field_ticks)
 checks.append(name);return audit
assert run('exact declared CPU build accepts unchanged v2 public proof').army_field_ticks=={100}
assert run('baseline unchanged v2 proof can report existing field execution',lambda z,m:z.update(buildId=old),expected=old).army_field_ticks=={100}
assert run('late field execution can qualify',lambda z,m:z.update(tick=1759)).army_field_ticks=={1759}
a=run('repeated frame deduplicates');a(z,[],new,birth);assert a.army_field_ticks=={100}
for cells in [0,-1,10001,None,True,1.5,'100']:
 a=run('nonpositive malformed or out-of-cap cells cannot count '+str(cells),lambda z,m,v=cells:z['flagRaid']['work'].update(fieldCells=v));assert not a.army_field_ticks
for phase in ['after-actions',None]:assert not run('not before-actions '+str(phase),lambda z,m,v=phase:z.update(phase=v)).army_field_ticks
assert not run('inactive field cannot count',lambda z,m:(z['flagRaid'].update(phase='finished'),z['flagRaid'].pop('meleeTravel'))).army_field_ticks
assert not run('missing field work cannot count',lambda z,m:z['flagRaid'].pop('work')).army_field_ticks
for tick in [0,2000,True]:assert not run('outside selected tick '+str(tick),lambda z,m,t=tick:z.update(tick=t)).army_field_ticks
run('unknown build keeps strict v2 rejection',lambda z,m:z.update(buildId='a'*64),expected='a'*64,want='travel-shape')
a=run('unknown legacy no field witness',lambda z,m:(z.update(buildId='a'*64),z['flagRaid'].pop('meleeTravel')),expected='a'*64);assert not a.army_field_ticks
run('emitted build must match',lambda z,m:z.update(buildId=old),want='travel-build-binding')
run('existing strict failure cannot be hidden',strict=lambda*args:['retained-strict-failure'],want='retained-strict-failure')
run('malformed v2 cannot be hidden',lambda z,m:z['flagRaid']['meleeTravel'].update(version=1),want='ranged-travel-shape')
run('changed map checksum still rejects',lambda z,m:m.update(checksum='f'*64),want=True)
run('different map identity still rejects',lambda z,m:m.update(matchId='other'),want=True)
for marker,value,reason in [('scoutRetention2',[0],'scout-retention2-build'),('occupiedFlagApproach',[[0,0]],'occupied-flag-build')]:run('new CPU build cannot borrow '+marker,lambda z,m,k=marker,v=value:z['flagRaid'].update({k:v}),want=reason)
print(json.dumps({'passed':len(checks),'checks':checks}))
# Real thin-runner wiring on generated IO, without a replay or whole-raid claim.
with tempfile.TemporaryDirectory()as tmp:
 t=Path(tmp);ex=t/'execution';slot=ex/'slot01';slot.mkdir(parents=True);runner=ex/'review-slot.py';runner.write_bytes((base/'arena-evaluation-review.py').read_bytes());legacy=t/'legacy.py'
 legacy.write_text("""import runpy,json,sys
slot={'expectedBuild':m['testBuild'],'replayId':'synthetic'}
s=b/'slot01';kind=m['testKind'];travelfile=Path(m['testAudit']);pairaudit=lambda *args:[]
if True:
 travelaudit=runpy.run_path(str(travelfile))['audit_travel']
f=json.loads(Path(m['testData']).read_text());issues=travelaudit(f['z'],[],m['testBuild'],f['birth'])
(s/('metrics.json'if kind=='opening'else'tail-metrics.json')).write_text(json.dumps({'matchId':'synthetic','issues':issues,'observableAcceptance':not issues}))
sys.exit(1 if issues else 0)
""")
 for kind,tick,bad in [('opening',1,False),('tail',1759,False),('opening',1,True),('tail',1759,True)]:
  zz=copy.deepcopy(z);zz['tick']=tick
  if bad:zz['flagRaid']['meleeTravel']['version']=1
  frame=t/'generated.json';frame.write_text(json.dumps({'z':zz,'birth':birth}));(slot/'map-check.json').write_text(json.dumps(mapcheck()));manifest={'legacyReviewSlot':str(legacy),'reviewHelpers':{str(legacy):hashlib.sha256(legacy.read_bytes()).hexdigest()},'testBuild':new,'testKind':kind,'testAudit':str(base/'arena-evaluation-audit.py'),'testData':str(frame)};(t/'manifest.json').write_text(json.dumps(manifest));out=subprocess.run([sys.executable,str(runner)],capture_output=True,text=True);assert out.returncode==(1 if bad else 0),(kind,bad,out.stderr)
  metrics=json.loads((slot/('metrics.json'if kind=='opening'else'tail-metrics.json')).read_text())
  if bad:assert 'armyFieldTicks'not in metrics and 'armyFieldTickIds'not in metrics
  else:assert metrics['armyFieldTicks']==1 and metrics['armyFieldTickIds']==[tick]
print('4 actual thin-runner opening/tail/failure army field checks passed')

# New exact dense-cache build, identical public proof; old CPU build remains covered above.
dense=ns['DENSE_CPU_FIELD_BUILD']
assert run('exact dense CPU build retains v2 proof and field counter',lambda z,m:z.update(buildId=dense),expected=dense).army_field_ticks=={100}
run('dense emitted build cannot bind prior CPU identity',lambda z,m:z.update(buildId=dense),want='travel-build-binding')
print('2 exact dense dispatch checks passed')
