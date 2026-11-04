"""Generated dispatch regression; installed strict checker is read-only source."""
from pathlib import Path
import runpy,copy

p=Path(__file__).resolve().parents[2]
ns=runpy.run_path(str(p/'tools/arena-evaluation-audit.py'))
legacy=ns['PRE_PAIR_BUILD'];candidate='c8d9ecd60b7866f1821bada51f9236036e5dfaa01b2996687048093470a046f5'
strict=runpy.run_path('/Users/zoltanka/.local/share/pain-and-gain-evidence/melee-travel-support-20261030-15fzjd81/live-preparation/audit-paired-retreat.py')['audit_pair']
checks=0
def check(expected,z,required):
 global checks
 got=ns['versioned_pair_audit'](strict,expected)(z,[],expected,None)
 assert got==required,(expected,z,got,required)
 checks+=1
base={'buildId':legacy,'flagRaid':{'phase':'active'}}
# The original failure is reproduced by the unchanged strict current checker.
assert strict(base,[],legacy,None)==['pair-shape']
check(legacy,base,[])
for value in [None,{},False,{'reason':'supported','work':{},'members':[0,1]}]:
 z=copy.deepcopy(base);z['flagRaid']['pairEscape']=value
 check(legacy,z,['pair-unexpected-legacy-certificate'])
for build in [candidate,'a'*64]:
 z={'buildId':build,'flagRaid':{'phase':'active'}}
 check(build,z,['pair-shape'])
 z['flagRaid']['pairEscape']=None;check(build,z,['pair-shape'])
 for wrong in [legacy,'b'*64,None]:
  z['buildId']=wrong;check(build,z,['pair-build-binding'])
for wrong in [candidate,None]:
 z=copy.deepcopy(base);z['buildId']=wrong;check(legacy,z,['pair-build-binding'])
check(legacy,{'buildId':legacy},['pair-legacy-raid-shape'])
sentinel=lambda *args:['existing-safety-failure']
wrapped=ns['versioned_pair_audit'](sentinel,candidate)
assert wrapped({'buildId':candidate},[],candidate,None)==['existing-safety-failure'];checks+=1
assert wrapped({'buildId':candidate},[],legacy,None)==['pair-build-binding'];checks+=1
print(f'{checks} pair contract checks passed; original pair-shape reproduced')

# Exercise the actual thin entry point and exact anchor wiring on generated IO.
import tempfile,hashlib,subprocess,sys,json
with tempfile.TemporaryDirectory() as tmp:
 root=Path(tmp);execution=root/'execution';execution.mkdir()
 runner=execution/'review-slot.py';runner.write_bytes((p/'tools/arena-evaluation-review.py').read_bytes())
 legacy_runner=root/'legacy.py'
 source="""import runpy,json
slot={'expectedBuild':m['testBuild'],'replayId':'synthetic'}
s=b
travelfile=Path(m['testAudit'])
pairaudit=lambda *args:['pair-shape']
if True:
 travelaudit=runpy.run_path(str(travelfile))['audit_travel']
print(json.dumps(['other-safety-failure']+pairaudit({'buildId':m['testBuild'],'flagRaid':{'phase':'active'}},[],m['testBuild'],None)))
"""
 legacy_runner.write_text(source)
 (execution/'map-check.json').write_text('{}')
 for build,issues in [(legacy,['other-safety-failure']),(candidate,['other-safety-failure','pair-shape'])]:
  manifest={'legacyReviewSlot':str(legacy_runner),'reviewHelpers':{str(legacy_runner):hashlib.sha256(legacy_runner.read_bytes()).hexdigest()},'testBuild':build,'testAudit':str(p/'tools/arena-evaluation-audit.py')}
  (root/'manifest.json').write_text(json.dumps(manifest))
  result=subprocess.run([sys.executable,str(runner)],capture_output=True,text=True)
  assert result.returncode==0,result.stderr
  assert json.loads(result.stdout)==issues
 legacy_runner.write_text(source+'# changed\n')
 assert subprocess.run([sys.executable,str(runner)],capture_output=True).returncode!=0
print('3 versioned runner wiring/tamper checks passed')
