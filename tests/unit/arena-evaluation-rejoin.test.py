"""Generated exact-build rejoin proofs; no live replay, HTTP or engine claims.

Optional: FILE FRAME1 FRAME2 HELPER_PLAN. Prefix --baseline for a genuine
unchanged-build pair. Project runtime bytes are never replaced by these tests.
"""
from pathlib import Path
import copy, hashlib, json, runpy, sys
ROOT=Path(__file__).resolve().parents[2]
ns=runpy.run_path(str(ROOT/'tools/arena-evaluation-audit.py'))
factory=ns['versioned_travel_audit'];BUILD=ns['UNSUPPORTED_REJOIN_BUILD'];checks=[]
BASELINE_MODE=sys.argv[1:2]==['--baseline']
if BASELINE_MODE:sys.argv.pop(1)

def creep(id,x,y,my,body):return dict(id=id,x=x,y=y,my=my,hits=1200,hitsMax=1200,fatigue=0,activeBodyParts=body)
def fixture():
 h=creep('h',70,24,True,{'heal':6,'move':6});f=creep('f',66,25,True,{'attack':8,'move':8});e=creep('e',68,36,False,{'ranged_attack':6,'move':6});cs=[h,f,e]
 z={'tick':1,'phase':'before-actions','buildId':BUILD,'creeps':cs,'flags':[dict(id='goal',x=90,y=8,owner='neutral',scorePerTick=5)],'flagRaid':{'phase':'active','ownedMask':3,'evadingMask':2,'contest':{'members':[]},'pairEscape':{'reason':'no-pair'},'targets':[],'routes':[],'armyTargets':[],'work':{'fieldCells':100},'meleeTravel':{'version':2,'pairs':[],'rangedPairs':[],'rangedChanges':[],'work':{'links':0,'supportChecks':0}},'quietRejoinSpent':['h'],'quietRejoin':{'attempt':[[0,1,0,71,23,65,24,67,24]],'work':{'links':1,'choices':1,'supportChecks':3}}}}
 records=[dict(type='action-decision',channel='movement',actorId='h',reason='flag-raid-route-hold',actions=[]),dict(type='action-decision',channel='movement',actorId='f',reason='flag-raid-route-step',actions=[dict(method='move',target=dict(kind='position',x=67,y=24))])]
 birth={'owners':{c['id']:c['my'] for c in cs},'roster':{c['id']:copy.deepcopy(c['activeBodyParts']) for c in cs}}
 m={'terrain':{'rows':[[0]*100 for _ in range(100)]}};check={'matchId':'synthetic','map':m,'checksum':checksum(m)}
 return z,records,birth,check
def checksum(m):return hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()
def run(name,change=None,want=None,expected=BUILD,strict=lambda *args:[]):
 z,r,b,m=fixture()
 if change:change(z,r,b,m)
 a=factory(strict,expected,m,'synthetic');issues=a(z,r,expected,b)
 if want is None:assert not issues,(name,issues)
 else:
  assert issues,(name,'unexpected acceptance')
  if want is not True:assert want in issues,(name,want,issues)
  assert not a.unsupported_rejoin_ticks,(name,'failed proof counted')
 checks.append(name);return a
assert run('exact frozen rejoin public geometry and priorities qualify').unsupported_rejoin_ticks=={1}
assert run('80percent healer boundary qualifies',lambda z,*_:z['creeps'][0].update(hits=960)).unsupported_rejoin_ticks=={1}
assert run('late first-selected snapshot can qualify source-attested lifetime',lambda z,*_:z.update(tick=1850)).unsupported_rejoin_ticks=={1850}
a=run('same immutable frame audits idempotently');z,r,b,m=fixture();assert not a(z,r,BUILD,b);assert a.unsupported_rejoin_ticks=={1}
for build in [ns['DENSE_CPU_FIELD_BUILD'],ns['QUIET_HEALER_SUPPORT_BUILD'],'a'*64]:run('unknown build cannot borrow rejoin '+build[:6],lambda z,*_,v=build:z.update(buildId=v),want='unsupported-rejoin-build',expected=build)
run('emitted build identity mismatch',lambda z,*_:z.update(buildId='a'*64),want='travel-build-binding')
run('old strict failure is retained',strict=lambda *args:['old-safety-failure'],want='old-safety-failure')
run('old version2 shape remains required',lambda z,*_:z['flagRaid']['meleeTravel'].update(version=1),want='ranged-travel-shape')
run('missing always-published spent rejects',lambda z,*_:z['flagRaid'].pop('quietRejoinSpent'),want=True)
for v in [None,False,[],{}, {'attempt':[],'work':{}}, {'attempt':[[0,1,0,71,23,65,24,67,24]],'work':{},'extra':1}]:run('malformed positive marker '+str(v),lambda z,*_,v=v:z['flagRaid'].update(quietRejoin=v),want=True)
for field,cap in [('links',196),('choices',392),('supportChecks',784)]:
 for value in [-1,True,cap+1,'3',1.5]:run('work '+field+' '+str(value),lambda z,*_,k=field,v=value:z['flagRaid']['quietRejoin']['work'].update({k:v}),want='unsupported-rejoin-work')
run('no choices cannot prove selected alternative',lambda z,*_:z['flagRaid']['quietRejoin']['work'].update(choices=0),want='unsupported-rejoin-choice-accounting')
run('all functioning weapon/healer links independently counted',lambda z,*_:z['flagRaid']['quietRejoin']['work'].update(links=0),want='unsupported-rejoin-link-accounting')
run('support accounting lower bound',lambda z,*_:z['flagRaid']['quietRejoin']['work'].update(supportChecks=2),want='unsupported-rejoin-support-accounting')
for v in [None,[],[0,1,0,71,23,65,24,67],[-1,1,0,71,23,65,24,67,24],[0,99,0,71,23,65,24,67,24],[0,0,0,71,23,65,24,67,24],[0,1,99,71,23,65,24,67,24],[True,1,0,71,23,65,24,67,24]]:run('bad nine-field attempt '+str(v),lambda z,*_,v=v:z['flagRaid']['quietRejoin'].update(attempt=[v]),want=True)
run('more than one attempt rejects',lambda z,*_:z['flagRaid']['quietRejoin']['attempt'].append([0,1,0,71,23,65,24,67,24]),want=True)
for i in [0,1]:
 run('dead member '+str(i),lambda z,*_,i=i:z['creeps'][i].update(hits=0),want=True)
 run('enemy member '+str(i),lambda z,*_,i=i:z['creeps'][i].update(my=False),want=True)
 run('birth missing '+str(i),lambda z,r,b,m,i=i:b['roster'].pop(z['creeps'][i]['id']),want=True)
 run('birth owner changed '+str(i),lambda z,r,b,m,i=i:b['owners'].update({z['creeps'][i]['id']:False}),want=True)
 run('fatigued member '+str(i),lambda z,*_,i=i:z['creeps'][i].update(fatigue=1),want='unsupported-rejoin-capability-or-health')
 run('noMOVE member '+str(i),lambda z,*_,i=i:z['creeps'][i]['activeBodyParts'].update(move=0),want='unsupported-rejoin-capability-or-health')
run('below80percent healer rejects',lambda z,*_:z['creeps'][0].update(hits=959),want='unsupported-rejoin-capability-or-health')
run('nominal hybrid healer cannot anchor',lambda z,r,b,m:b['roster']['h'].update(attack=1),want=True)
run('lost healerHEAL rejects',lambda z,*_:z['creeps'][0]['activeBodyParts'].update(heal=0),want=True)
run('lost weapon capability rejects',lambda z,*_:z['creeps'][1]['activeBodyParts'].update(attack=0),want='unsupported-rejoin-role')
run('weapon nominalHEAL rejects even if nonfunctioning',lambda z,r,b,m:b['roster']['f'].update(heal=1),want='unsupported-rejoin-role')
for field,value in [('ownedMask',2),('ownedMask',1),('evadingMask',3),('evadingMask',0),('evadingMask',False)]:run('ownership '+field+str(value),lambda z,*_,k=field,v=value:z['flagRaid'].update({k:v}),want=True)
for container in ['contest','pairEscape']:
 for i in [0,1]:run(container+' owns member '+str(i),lambda z,*_,c=container,i=i:z['flagRaid'][c].update(members=[i]),want='unsupported-rejoin-controller-overlap')
for x in [65,67]:run('weapon not exactly current range4 '+str(x),lambda z,*_,x=x:z['creeps'][1].update(x=x),want=True)
run('weapon current ordinary pressure required',lambda z,*_:z['creeps'][2].update(y=37),want='unsupported-rejoin-pressure')
run('healer current margin7 rejects',lambda z,*_:z['creeps'][2].update(y=35),want='unsupported-rejoin-pressure')
run('healer actual movement rejects',lambda z,r,*_:r[0].update(reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=71,y=23))]),want='unsupported-rejoin-actual-choice')
run('healer unexpected attempt rejects',lambda z,r,*_:r.append(dict(type='action-attempt',channel='movement',actorId='h',method='move')),want='unsupported-rejoin-healer-attempt')
run('weapon actual hold rejects',lambda z,r,*_:r[1].update(reason='flag-raid-route-hold',actions=[]),want='unsupported-rejoin-actual-choice')
run('weapon opaque route rejects',lambda z,r,*_:r[1]['actions'][0].update(method='moveTo'),want='unsupported-rejoin-step-binding')
run('actual alternate must match marker',lambda z,r,*_:r[1]['actions'][0]['target'].update(y=26),want='unsupported-rejoin-actual-choice')
run('missing actual decision rejects',lambda z,r,*_:r.pop(0),want='unsupported-rejoin-decision-count')
run('duplicate actual decision rejects',lambda z,r,*_:r.append(copy.deepcopy(r[0])),want='unsupported-rejoin-decision-count')
for k in ['targets','routes','armyTargets']:run('healer target retained '+k,lambda z,*_,k=k:z['flagRaid'][k].append([0,0]),want='unsupported-rejoin-target-overlap')
for cells in [0,10001,True]:run('no valid ordinary field '+str(cells),lambda z,*_,v=cells:z['flagRaid']['work'].update(fieldCells=v),want='unsupported-rejoin-field-source')
run('ranged comparison witnesses must be cleared',lambda z,*_:z['flagRaid']['meleeTravel']['rangedChanges'].append([0,71,23,None,None]),want=True)
for tile in [1,2]:
 def change_terrain(z,r,b,m,tile=tile):m['map']['terrain']['rows'][24][67]=tile;m['checksum']=checksum(m['map'])
 run('new alternate terrain '+str(tile),change_terrain,want='unsupported-rejoin-vacancy-or-terrain')
for value in [-1,100,True]:run('invalid original canceled coordinate '+str(value),lambda z,*_,v=value:z['flagRaid']['quietRejoin']['attempt'][0].__setitem__(3,v),want=True)
run('owned original flag rejects',lambda z,*_:z['flags'][0].update(owner='me'),want='unsupported-rejoin-original-goal')
run('unsafe original flag rejects',lambda z,*_:z['flags'][0].update(x=68,y=36),want='unsupported-rejoin-original-goal')
run('healer-only baseline gain cannot be removed',lambda z,*_:z['flagRaid']['quietRejoin']['attempt'][0].__setitem__(3,69),want=True)
run('already rejoining baseline both-move cannot be changed',lambda z,*_:z['flagRaid']['quietRejoin']['attempt'][0].__setitem__(5,69),want=True)
run('raw margin must match the original escape',lambda z,*_:z['creeps'][2].update(x=55,y=35),want='unsupported-rejoin-original-priority')
def room_loss(z,r,b,m):m['map']['terrain']['rows'][23][68]=1;m['checksum']=checksum(m['map'])
run('equal margin but lower original room priority rejects',room_loss,want='unsupported-rejoin-original-priority')
def provider(z,r,b,m,body=None,hits=1200,fatigue=0):
 c=creep('provider',66,28,True,body or {'heal':6,'move':6});c.update(hits=hits,fatigue=fatigue);z['creeps'].append(c);b['owners']['provider']=True;b['roster']['provider']=copy.deepcopy(c['activeBodyParts']);r.append(dict(type='action-decision',channel='movement',actorId='provider',reason='flag-raid-route-hold',actions=[]));z['flagRaid']['ownedMask']|=8;z['flagRaid']['quietRejoin']['work']['links']=2
for label,kw in [('ordinary',{}),('injured',{'hits':1}),('fatigued',{'fatigue':5}),('hybrid',{'body':{'heal':3,'move':3,'attack':3}})]:run('already supported by '+label,lambda z,r,b,m,kw=kw:provider(z,r,b,m,**kw),want=True)
def follower(z,r,b,m,unsafe=False):
 c=creep('follower',73,24,True,{'move':6,'ranged_attack':6});z['creeps'].append(c);b['owners'][c['id']]=True;b['roster'][c['id']]=copy.deepcopy(c['activeBodyParts']);z['flagRaid']['ownedMask']|=8;z['flagRaid']['quietRejoin']['work'].update(links=2,supportChecks=4)
 r.append(dict(type='action-decision',channel='movement',actorId=c['id'],reason='flag-raid-route-step' if unsafe else 'flag-raid-route-hold',actions=[dict(method='move',target=dict(x=74,y=24))] if unsafe else []))
run('all current supported quietweapons remain supported',follower)
run('existing follower cannot lose support',lambda z,r,b,m:follower(z,r,b,m,True),want='unsupported-rejoin-current-support-loss')
run('all current follower checks accounted',lambda z,r,b,m:(follower(z,r,b,m),z['flagRaid']['quietRejoin']['work'].update(supportChecks=3)),want='unsupported-rejoin-support-accounting')
def edge(z,r,b,m):
 z['creeps'][0].update(x=9,y=5);z['creeps'][1].update(x=5,y=5);z['creeps'][2].update(x=0,y=0,activeBodyParts={'attack':6});z['flagRaid']['quietRejoin']['attempt']=[[0,1,0,10,4,5,6,6,5]];r[1]['actions'][0]['target'].update(x=6,y=5)
run('buffered edge fullfourcomponent priority equality qualifies',edge)
run('edge priority cannot sacrifice nearest edge',lambda z,r,b,m:(edge(z,r,b,m),z['flagRaid']['quietRejoin']['attempt'][0].__setitem__(5,4)),want='unsupported-rejoin-original-priority')
for result in [0,-11,None]:run('prepared rejoin is not presumed successful '+str(result),lambda z,r,*_,v=result:r.append(dict(type='action-attempt',channel='movement',actorId='f',method='move',returnCode=v)))
def unmarked(z,r,b,m):z['flagRaid'].pop('quietRejoin');z['flagRaid']['quietRejoinSpent']=[]
assert not run('unmarked candidate cannot borrow other mechanism exercise',unmarked).unsupported_rejoin_ticks
for build in [ns['DENSE_CPU_FIELD_BUILD'],ns['QUIET_HEALER_SUPPORT_BUILD']]:
 assert not run('unchanged build no new marker exposes zero counter '+build[:6],lambda z,r,b,m,v=build:(unmarked(z,r,b,m),z['flagRaid'].pop('quietRejoinSpent'),z.update(buildId=v)),expected=build).unsupported_rejoin_ticks

def lifecycle(name,alter=None,want=None):
 z,r,b,m=fixture();later=copy.deepcopy(z);later['tick']=2;later['flagRaid'].pop('quietRejoin');states={1:z,2:later}
 if alter:alter(states,b)
 issues=ns['unsupported_rejoin_lifecycle'](states,b,BUILD)
 if want is None:assert not issues,(name,issues)
 else:assert issues and (want is True or any(want in str(i) for i in issues)),(name,issues)
 checks.append(name)
lifecycle('once-per-healer spent persists without another marker')
lifecycle('stopped state does not reset spent',lambda ss,b:ss[2]['flagRaid'].update(phase='finished'))
lifecycle('dead/absent healer IDs persist',lambda ss,b:ss[2].update(creeps=ss[2]['creeps'][1:]))
lifecycle('spent reset rejects',lambda ss,b:ss[2]['flagRaid'].update(quietRejoinSpent=[]),want='spent-reset')
lifecycle('spent missing rejects',lambda ss,b:ss[2]['flagRaid'].pop('quietRejoinSpent'),want=True)
lifecycle('attempt does not record spent rejects',lambda ss,b:ss[1]['flagRaid'].update(quietRejoinSpent=[]),want='attempt-not-spent')
lifecycle('same healer cannot reattempt',lambda ss,b:ss[2]['flagRaid'].update(quietRejoin=copy.deepcopy(ss[1]['flagRaid']['quietRejoin'])),want='reused-healer')
lifecycle('monotonic observed gap rejects reset',lambda ss,b:(ss[2].update(tick=900),ss.__setitem__(900,ss.pop(2)),ss[900]['flagRaid'].update(quietRejoinSpent=[])),want='spent-reset')
def second_spent(ss,b,gap=False):
 b['owners']['h2']=True;b['roster']['h2']={'heal':6,'move':6};ss[2]['flagRaid']['quietRejoinSpent']=['h','h2']
 if gap:ss[2]['tick']=900;ss[900]=ss.pop(2)
lifecycle('consecutive unexplained spending rejects',second_spent,want='unexplained-spent')
lifecycle('gap allows source-attested unseen additional healer attempt',lambda ss,b:second_spent(ss,b,True))
for spent in [None,False,['unknown'],['h','h'],[True],['h2','h']]:lifecycle('invalid spent '+str(spent),lambda ss,b,v=spent:ss[2]['flagRaid'].update(quietRejoinSpent=v),want=True)
print(json.dumps({'passed':len(checks),'checks':checks,'limits':'Synthetic public geometry/priority/lifecycle; private original winner and unobserved history remain source-attested.'}))

if sys.argv[1:]:
 assert len(sys.argv)==4,'Pass explicit FRAME1 FRAME2 HELPER_PLAN, with optional --baseline prefix'
 f=json.loads(Path(sys.argv[1]).read_text());build=f['snapshot']['buildId']
 assert build==(ns['DENSE_CPU_FIELD_BUILD'] if BASELINE_MODE else BUILD)
 check=f['mapCheck'];audit=factory(ns['audit_travel'],build,check,f['matchId'])
 issues=audit(f['snapshot'],f['records'],build,f['birth']);assert not issues,issues
 assert audit.unsupported_rejoin_ticks==(set() if BASELINE_MODE else {f['snapshot']['tick']})
 print('Actual newly generated exact-byte configured frame public proof passed; no live gameplay claim')
 if len(sys.argv)==4:
  import tempfile,subprocess
  second=json.loads(Path(sys.argv[2]).read_text());plan=json.loads(Path(sys.argv[3]).read_text());frames=[f,second]
  assert [a['snapshot']['tick'] for a in frames]==[1,2],'Use genuine consecutive configured frames; do not relabel'
  assert all(a['snapshot']['buildId']==build for a in frames)
  helpers=plan['adapter']['reviewHelpers'];digest=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
  def helper(name):
   paths=[Path(p) for p in helpers if Path(p).name==name]
   assert len(paths)==1 and digest(paths[0])==helpers[str(paths[0])]
   return paths[0]
  raid=helper('review-raid.py');shared={}
  exec(compile(raid.read_text().split("if sys.argv[1:]==['--self-test']:")[0],str(raid),'exec'),shared)
  for name in ['audit-focus.py','audit-healing.py','birth-roster.py']:helper(name)
  additional={name:Path(plan['adapter']['auditRoot'])/name for name in ['audit-detour.py','audit-paired-retreat.py']}
  for name,path in additional.items():assert digest(path)==plan['adapter']['auditPins'][name]
  full=runpy.run_path(str(additional['audit-detour.py']))['augment_audit'](shared['audit_frame'],build)
  pairstrict=runpy.run_path(str(additional['audit-paired-retreat.py']))['audit_pair']
  tactics=runpy.run_path(str(helper('audit-healing.py')))['check_tactics']
  scouts={c['id'] for c in f['birthSnapshot']['creeps'] if c['my'] is True and not any(c['activeBodyParts'].get(k) for k in ['attack','ranged_attack','heal'])}
  previous=None;states={};records={}
  for frame in frames:
   z=frame['snapshot'];rr=frame['records'];bb=frame['birth'];mm=frame['mapCheck'];identity=frame['matchId']
   assert bb==runpy.run_path(str(helper('birth-roster.py')))['derive'](f['birthSnapshot'],build)
   assert not full(z,rr,scouts,mm['rows'])
   assert not ns['versioned_pair_audit'](pairstrict,build,mm,identity)(z,rr,build,bb,previous)
   assert not factory(ns['audit_travel'],build,mm,identity)(z,rr,build,bb)
   assert not tactics(z,rr,bb['roster'],True,True,build)[0]
   states[z['tick']]=z;records[z['tick']]=rr;previous=z
  assert not shared['audit_lifecycle'](states,records)
  assert not ns['unsupported_rejoin_lifecycle'](states,f['birth'],build)
  print('2 exact configured frames pass full pinned raid/detour/pair/travel/healing/focus/lifecycle audits')
  with tempfile.TemporaryDirectory(prefix='pag-healer-runner-generated-') as temporary:
   base=Path(temporary).resolve();execution=base/'execution';slot=execution/'slot01';slot.mkdir(parents=True)
   runner=execution/'review-slot.py';runner.write_bytes((ROOT/'tools/arena-evaluation-review.py').read_bytes())
   manifest={'legacyReviewSlot':plan['adapter']['legacyReviewSlot'],'reviewHelpers':copy.deepcopy(helpers)}
   for name,source in additional.items():
    target=base/name;target.write_bytes(source.read_bytes());manifest['reviewHelpers'][str(target)]=digest(target)
   travel=base/'audit-melee-travel.py';travel.write_bytes((ROOT/'tools/arena-evaluation-audit.py').read_bytes());manifest['reviewHelpers'][str(travel)]=digest(travel)
   raw=json.dumps(manifest).encode();(base/'manifest.json').write_bytes(raw)
   execution_record={'manifestSha256':hashlib.sha256(raw).hexdigest(),'slots':[{'slot':1,'phase':'inactive-awaiting-independent-review','replayId':f['matchId'],'expectedBuild':build,'terminalUI':{'ticks':3}}]}
   (base/'execution-record.json').write_text(json.dumps(execution_record))
   (slot/'transport.json').write_text(json.dumps({'kind':'GENERATED synthetic IO, no authentication/GET/real match','matchId':f['matchId'],'terminalMetadata':{'identity':{'duration':3}},'reviewWindows':{'opening':[1,2],'tail':[1,2]},'shutdown':'ticket-release-acknowledged-and-child-exit-confirmed','requests':[]}))
   ticks=[{'tick':frame['snapshot']['tick'],'snapshots':[{'raw':json.dumps(frame['snapshot'])}],'diagnostics':[{'raw':json.dumps(r)} for r in frame['records']]} for frame in frames]
   observation={'ticks':ticks,'gaps':[],'conflicts':[],'diagnosticCoverage':{'completeTicks':[1,2],'missingClosures':[],'gaps':[],'conflicts':[],'correlationIssues':[]}}
   for name in ['review','review-tail']:
    (slot/name).mkdir();(slot/name/'observations.json').write_text(json.dumps(observation));(slot/name/'report.json').write_text(json.dumps({'status':'extracted'}))
   mapcheck=copy.deepcopy(f['mapCheck']);mapcheck['rows']=[row for frame in frames for row in frame['mapCheck']['rows']]
   for name in ['map-check.json','map-check-tail.json']:(slot/name).write_text(json.dumps(mapcheck))
   for kind in ['tail','opening']:
    result=subprocess.run([sys.executable,str(runner),'1',kind],capture_output=True,text=True)
    assert result.returncode==0,(kind,result.stdout,result.stderr)
    metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
    assert metrics['observableAcceptance'] is True and metrics['unsupportedEscapeRejoinTicks']==(0 if BASELINE_MODE else 1) and metrics['unsupportedEscapeRejoinTickIds']==([] if BASELINE_MODE else [1]),(kind,metrics)
    print('Actual '+kind+' thin-runner exposes expected counter '+str(0 if BASELINE_MODE else 1)+' after all unchanged gates')
   print('2 actual opening/tail thin-runner checks expose expected counter '+str(0 if BASELINE_MODE else 1)+'; overlapping windows are not independent samples')
   if not BASELINE_MODE:
    broken=copy.deepcopy(observation);zz=json.loads(broken['ticks'][0]['snapshots'][0]['raw']);hi=zz['flagRaid']['quietRejoin']['attempt'][0][0];zz['flagRaid']['quietRejoin']['attempt'][0][3:5]=[zz['creeps'][hi]['x'],zz['creeps'][hi]['y']];broken['ticks'][0]['snapshots'][0]['raw']=json.dumps(zz)
    for name in ['review','review-tail']:(slot/name/'observations.json').write_text(json.dumps(broken))
    for kind in ['opening','tail']:
     result=subprocess.run([sys.executable,str(runner),'1',kind],capture_output=True,text=True)
     assert result.returncode==1,(kind,result.stdout,result.stderr)
     metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
     assert metrics['observableAcceptance'] is False and 'unsupportedEscapeRejoinTicks' not in metrics and 'unsupportedEscapeRejoinTickIds' not in metrics
    print('2 actual thin-runner malformed-marker checks reject and omit new counter; generated fault injection only')
    reset=copy.deepcopy(observation);zz=json.loads(reset['ticks'][1]['snapshots'][0]['raw']);zz['flagRaid']['quietRejoinSpent']=[];reset['ticks'][1]['snapshots'][0]['raw']=json.dumps(zz)
    for name in ['review','review-tail']:(slot/name/'observations.json').write_text(json.dumps(reset))
    for kind in ['opening','tail']:
     result=subprocess.run([sys.executable,str(runner),'1',kind],capture_output=True,text=True)
     assert result.returncode==1,(kind,result.stdout,result.stderr)
     metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
     assert metrics['observableAcceptance'] is False and 'unsupportedEscapeRejoinTicks' not in metrics
    print('2 actual thin-runner spent-reset checks reject and omit new counter; generated fault injection only')
