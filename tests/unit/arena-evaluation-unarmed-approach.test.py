"""Generated exact-build C3 public proofs; no live replay or engine claims."""
from pathlib import Path
import copy,hashlib,json,runpy,sys
ROOT=Path(__file__).resolve().parents[2]
SOURCE=ROOT/'tools/arena-evaluation-audit.py'
ns=runpy.run_path(str(SOURCE));PRODUCTION_BUILD=ns['UNARMED_CONTEST_APPROACH_BUILD'];BUILD='c'*64
factory=ns['versioned_travel_audit'];factory.__globals__['UNARMED_CONTEST_APPROACH_BUILD']=BUILD
checks=[]
BASELINE_MODE=sys.argv[1:2]==['--baseline']
if BASELINE_MODE:sys.argv.pop(1)
def creep(id,x,y,my,body):return dict(id=id,x=x,y=y,my=my,hits=1200,hitsMax=1200,fatigue=0,activeBodyParts=body)
def checksum(m):return hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()
def fixture():
 cs=[creep('h',75,14,True,{'heal':6,'move':6}),creep('g1',75,15,True,{'ranged_attack':6,'move':6}),creep('g2',76,14,True,{'ranged_attack':6,'move':6}),creep('g3',76,15,True,{'ranged_attack':6,'move':6}),creep('camper',90,8,False,{'move':1})]
 z={'tick':185,'phase':'before-actions','buildId':BUILD,'creeps':cs,'flags':[dict(id='flag',x=90,y=8,owner='enemy',scorePerTick=4)],'flagRaid':{'phase':'active','ownedMask':15,'evadingMask':0,'contest':{'phase':'travel','budget':'travel','flag':0,'members':[0,1,2,3],'deadline':225,'detour':{'status':'planned','reason':'bounded-field','work':{'cells':384}}},'unarmedContestApproach':{'root':[0,90,7],'work':{'neighbors':8}},'work':{'fieldCells':100},'pairEscape':{'reason':'no-pair'},'meleeTravel':{'version':2,'pairs':[],'rangedPairs':[],'rangedChanges':[],'work':{'links':0,'supportChecks':0}}}}
 r=[dict(type='action-decision',channel='movement',actorId=c['id'],reason='flag-raid-route-hold',actions=[]) for c in cs[:4]]
 r[1].update(reason='flag-raid-route-step',actions=[dict(method='move',target=dict(kind='position',x=74,y=15))])
 birth={'owners':{c['id']:c['my'] for c in cs},'roster':{c['id']:copy.deepcopy(c['activeBodyParts']) for c in cs}}
 m={'terrain':{'rows':[[0]*100 for _ in range(100)]}}
 return z,r,birth,{'matchId':'GENERATED-c3','map':m,'checksum':checksum(m)}
def run(name,change=None,want=None,expected=BUILD,strict=lambda *args:[]):
 z,r,b,m=fixture()
 if change:change(z,r,b,m)
 a=factory(strict,expected,m,'GENERATED-c3');issues=a(z,r,expected,b)
 if want is None:assert not issues,(name,issues)
 else:
  assert issues,(name,'unexpected acceptance')
  if want is not True:assert want in issues,(name,want,issues)
  assert not a.unarmed_approach_ticks,(name,'failed proof counted')
 checks.append(name);return a
assert run('positive originalflag occupied, adjacentroot, finalgroupstep').unarmed_approach_ticks=={185}
run('old strict safety failure cannot be bypassed',strict=lambda *args:['old-failure'],want='old-failure')
run('old version2 shape remains strict',lambda z,*_:z['flagRaid']['meleeTravel'].update(version=1),want='ranged-travel-shape')
for build in [ns['DENSE_CPU_FIELD_BUILD'],ns['UNSUPPORTED_REJOIN_BUILD'],'a'*64]:run('unknown markerbuild '+build[:6],lambda z,*_,v=build:z.update(buildId=v),want='unarmed-approach-build',expected=build)
for value in [None,False,[],{},dict(root=[0,90,7]),dict(root=[0,90,7],work={'neighbors':8},extra=1)]:run('marker malformed '+str(value),lambda z,*_,v=value:z['flagRaid'].update(unarmedContestApproach=v),want=True)
for value in [-1,0,7,9,True,8.0,'8']:run('bounded eight classifications '+str(value),lambda z,*_,v=value:z['flagRaid']['unarmedContestApproach']['work'].update(neighbors=v),want='unarmed-approach-work')
for value in [[],[0,90],[0,90,7,1],[True,90,7],[1,90,7],[0,-1,7],[0,90,100]]:run('root shape '+str(value),lambda z,*_,v=value:z['flagRaid']['unarmedContestApproach'].update(root=v),want=True)
for phase in ['finished','inactive']:run('inactive raid '+phase,lambda z,*_,v=phase:z['flagRaid'].update(phase=v),want='unarmed-approach-phase')
for key,value in [('phase','assemble'),('budget','defense'),('flag',1)]:run('contest '+key,lambda z,*_,k=key,v=value:z['flagRaid']['contest'].update({k:v}),want='unarmed-approach-contest-binding')
for key,value in [('status','unchanged'),('reason','bounded-staging-field'),('reason','bounded-assembly-field')]:run('detour '+key+str(value),lambda z,*_,k=key,v=value:z['flagRaid']['contest']['detour'].update({k:v}),want='unarmed-approach-detour-binding')
for slots in [[0,1,2],[0,1,2,2],[0,1,2,99],[0,1,2,True]]:run('members '+str(slots),lambda z,*_,v=slots:z['flagRaid']['contest'].update(members=v),want=True)
run('ownedflag rejects',lambda z,*_:z['flags'][0].update(owner='me'),want='unarmed-approach-flag-occupancy')
run('vacant flag must resume oldroot',lambda z,*_:z['creeps'][4].update(x=91),want='unarmed-approach-flag-occupancy')
run('dead camper no intervention',lambda z,*_:z['creeps'][4].update(hits=0),want='unarmed-approach-flag-occupancy')
run('friendly camper no intervention',lambda z,*_:z['creeps'][4].update(my=True),want='unarmed-approach-unarmed-occupant')
run('current armed camper rejects',lambda z,*_:z['creeps'][4]['activeBodyParts'].update(attack=1),want='unarmed-approach-unarmed-occupant')
for weapon in ['attack','ranged_attack']:run('destroyed nominal weapon still armed '+weapon,lambda z,r,b,m,k=weapon:b['roster']['camper'].update({k:1}),want='unarmed-approach-unarmed-occupant')
run('missing enemybirth rejects',lambda z,r,b,m:b['roster'].pop('camper'),want='unarmed-approach-unarmed-occupant')
def terrain(z,r,b,m,x,y,t):m['map']['terrain']['rows'][y][x]=t;m['checksum']=checksum(m['map'])
for tile in [1,2]:
 run('originalflag terrain '+str(tile),lambda z,r,b,m,t=tile:terrain(z,r,b,m,90,8,t),want='unarmed-approach-original-root-eligibility')
 run('adjacentroot terrain '+str(tile),lambda z,r,b,m,t=tile:terrain(z,r,b,m,90,7,t),want='unarmed-approach-root-eligibility')
run('root cannot equal occupiedflag',lambda z,*_:z['flagRaid']['unarmedContestApproach']['root'].__setitem__(2,8),want='unarmed-approach-root-eligibility')
run('root must be adjacent',lambda z,*_:z['flagRaid']['unarmedContestApproach']['root'].__setitem__(2,6),want='unarmed-approach-root-eligibility')
def extra(z,r,b,m,id,x,y,my=True,body=None):
 c=creep(id,x,y,my,body or {'move':1});z['creeps'].append(c);b['owners'][id]=my;b['roster'][id]=copy.deepcopy(c['activeBodyParts'])
 return c
run('current friendlyrootoccupancy rejects',lambda z,r,b,m:extra(z,r,b,m,'blocker',90,7),want='unarmed-approach-root-eligibility')
run('current enemyrootoccupancy rejects',lambda z,r,b,m:extra(z,r,b,m,'blocker',90,7,False),want='unarmed-approach-root-eligibility')
run('originalroot safety cannot relax',lambda z,r,b,m:extra(z,r,b,m,'threat',90,19,False,{'ranged_attack':6,'move':6}),want='unarmed-approach-original-root-eligibility')
def unsafe_root(z,r,b,m):
 z['flags'][0].update(x=50,y=50);z['creeps'][4].update(x=50,y=50);z['flagRaid']['unarmedContestApproach']['root']=[0,50,49]
 extra(z,r,b,m,'threat',50,38,False,{'ranged_attack':6,'move':6})
run('safeoriginalflag doesnotrelaxrootmargin8',unsafe_root,want='unarmed-approach-root-eligibility')
def outside_window(z,r,b,m):
 for c,(x,y) in zip(z['creeps'][:4],[(20,30),(20,31),(21,30),(21,31)]):c.update(x=x,y=y)
 z['flags'][0].update(x=90,y=50);z['creeps'][4].update(x=90,y=50);z['flagRaid']['unarmedContestApproach']['root']=[0,90,51];z['flagRaid']['contest']['detour']['work']['cells']=1491
run('adjacentroot cannotextendzero-paddingwindow',outside_window,want='unarmed-approach-window')
run('same originalwindow cells mustbind',lambda z,*_:z['flagRaid']['contest']['detour']['work'].update(cells=385),want='unarmed-approach-window')
for i in range(4):
 run('member death '+str(i),lambda z,*_,i=i:z['creeps'][i].update(hits=0),want=True)
 run('member below80health '+str(i),lambda z,*_,i=i:z['creeps'][i].update(hits=959),want='unarmed-approach-member-birth-or-health')
 run('member birthmissing '+str(i),lambda z,r,b,m,i=i:b['roster'].pop(z['creeps'][i]['id']),want=True)
 run('member unowned '+str(i),lambda z,*_,i=i:z['flagRaid'].update(ownedMask=15^(1<<i)),want='unarmed-approach-member-ownership-or-buffer')
 run('member evading '+str(i),lambda z,*_,i=i:z['flagRaid'].update(evadingMask=1<<i),want='unarmed-approach-member-ownership-or-buffer')
 run('member higherprioritypair '+str(i),lambda z,*_,i=i:z['flagRaid']['pairEscape'].update(members=[i]),want='unarmed-approach-member-ownership-or-buffer')
run('allpreparedholds no branchcredit',lambda z,r,*_:r[1].update(reason='flag-raid-route-hold',actions=[]),want='unarmed-approach-no-prepared-move')
run('unknown action no moveproof',lambda z,r,*_:r[1]['actions'][0].update(method='moveTo'),want='unarmed-approach-step')
run('fatigued movingactor rejects',lambda z,*_:z['creeps'][1].update(fatigue=1),want='unarmed-approach-step-eligibility')
run('moving into occupied member rejects',lambda z,r,*_:r[1]['actions'][0]['target'].update(x=75,y=14),want='unarmed-approach-step-eligibility')
run('step unadjacent rejects',lambda z,r,*_:r[1]['actions'][0]['target'].update(x=73,y=15),want='unarmed-approach-step')
run('missing actor decision rejects',lambda z,r,*_:r.pop(),want='unarmed-approach-decision-count')
run('duplicate actor decision rejects',lambda z,r,*_:r.append(copy.deepcopy(r[0])),want='unarmed-approach-decision-count')
def outsiders(z,r,b,m):
 extra(z,r,b,m,'outside',89,6);r.append(dict(type='action-decision',channel='movement',actorId='outside',reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=90,y=7))]))
run('advisory root doesnotpromisefuturevacancy',outsiders)
def supportloss(z,r,b,m):z['creeps'][1].update(x=78,y=15);r[1]['actions'][0]['target'].update(x=79,y=15)
run('onefailedhealermove stillmustsupportgunstep',supportloss,want='unarmed-approach-independent-support')
for code in [0,-11,None]:run('API result no arrivalassumption '+str(code),lambda z,r,*_,v=code:r.append(dict(type='action-attempt',channel='movement',actorId='g1',method='move',returnCode=v)))
assert not run('qualifiedbuild withmarkerabsentnoexercise',lambda z,*_:z['flagRaid'].pop('unarmedContestApproach')).unarmed_approach_ticks
for build in [ns['DENSE_CPU_FIELD_BUILD'],'a'*64]:
 assert not run('unchangedbuild exposeszero '+build[:6],lambda z,*_,v=build:(z['flagRaid'].pop('unarmedContestApproach'),z.update(buildId=v)),expected=build).unarmed_approach_ticks
print(str(len(checks))+' generated exact-build C3 public-proof checks passed')

if sys.argv[1:]:
 assert len(sys.argv)==4,'Use explicit genuine FRAME1 FRAME2 HELPER_PLAN'
 f,second=[json.loads(Path(p).read_text()) for p in sys.argv[1:3]];plan=json.loads(Path(sys.argv[3]).read_text());frames=[f,second];build=f['snapshot']['buildId']
 assert build==ns['DENSE_CPU_FIELD_BUILD'] if BASELINE_MODE else PRODUCTION_BUILD is not None and build==PRODUCTION_BUILD,'Freeze exact qualified build before actual configured qualification'
 factory.__globals__['UNARMED_CONTEST_APPROACH_BUILD']=PRODUCTION_BUILD
 assert [frame['snapshot']['tick'] for frame in frames]==[1,2],'Use genuine consecutive calls; never relabel frames'
 helpers=plan['adapter']['reviewHelpers'];digest=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
 def helper(name):
  paths=[Path(p) for p in helpers if Path(p).name==name]
  assert len(paths)==1 and digest(paths[0])==helpers[str(paths[0])]
  return paths[0]
 raid=helper('review-raid.py');shared={}
 exec(compile(raid.read_text().split("if sys.argv[1:]==['--self-test']:")[0],str(raid),'exec'),shared)
 additional={name:Path(plan['adapter']['auditRoot'])/name for name in ['audit-detour.py','audit-paired-retreat.py']}
 for name,path in additional.items():assert digest(path)==plan['adapter']['auditPins'][name]
 full=runpy.run_path(str(additional['audit-detour.py']))['augment_audit'](shared['audit_frame'],build)
 pairstrict=runpy.run_path(str(additional['audit-paired-retreat.py']))['audit_pair']
 tactics=runpy.run_path(str(helper('audit-healing.py')))['check_tactics']
 scouts={c['id'] for c in f['birthSnapshot']['creeps'] if c['my'] is True and not any(c['activeBodyParts'].get(k) for k in ['attack','ranged_attack','heal'])}
 previous=None;states={};records={};expected=set()
 for frame in frames:
  z=frame['snapshot'];rr=frame['records'];bb=frame['birth'];mm=frame['mapCheck'];identity=frame['matchId']
  assert z['buildId']==build
  assert bb==runpy.run_path(str(helper('birth-roster.py')))['derive'](f['birthSnapshot'],build)
  assert not full(z,rr,scouts,mm['rows'])
  assert not ns['versioned_pair_audit'](pairstrict,build,mm,identity)(z,rr,build,bb,previous)
  a=factory(ns['audit_travel'],build,mm,identity);issues=a(z,rr,build,bb);assert not issues,issues
  assert not tactics(z,rr,bb['roster'],True,True,build)[0]
  if z['flagRaid'].get('unarmedContestApproach'):expected.add(z['tick'])
  assert a.unarmed_approach_ticks==({z['tick']} if z['tick'] in expected else set())
  states[z['tick']]=z;records[z['tick']]=rr;previous=z
 assert not expected if BASELINE_MODE else expected,'Candidate must exercise newbranch; baseline cannot borrow exercise'
 assert not shared['audit_lifecycle'](states,records)
 print('2 genuine configured frames pass full old raid/detour/pair/travel/healing/focus/lifecycle plus new proof; generated API only')
 import tempfile,subprocess
 repo=ROOT
 with tempfile.TemporaryDirectory(prefix='pag-c3-generated-public-') as temporary:
  base=Path(temporary).resolve();execution=base/'execution';slot=execution/'slot01';slot.mkdir(parents=True)
  runner=execution/'review-slot.py';runner.write_bytes((repo/'tools/arena-evaluation-review.py').read_bytes())
  manifest={'legacyReviewSlot':plan['adapter']['legacyReviewSlot'],'reviewHelpers':copy.deepcopy(helpers)}
  for name,source in additional.items():
   target=base/name;target.write_bytes(source.read_bytes());manifest['reviewHelpers'][str(target)]=digest(target)
  travel=base/'audit-melee-travel.py';travel.write_bytes(SOURCE.read_bytes());manifest['reviewHelpers'][str(travel)]=digest(travel)
  raw=json.dumps(manifest).encode();(base/'manifest.json').write_bytes(raw)
  (base/'execution-record.json').write_text(json.dumps({'manifestSha256':hashlib.sha256(raw).hexdigest(),'slots':[{'slot':1,'phase':'inactive-awaiting-independent-review','replayId':f['matchId'],'expectedBuild':build,'terminalUI':{'ticks':3}}]}))
  (slot/'transport.json').write_text(json.dumps({'kind':'GENERATED synthetic IO, no authentication/GET/real match','matchId':f['matchId'],'terminalMetadata':{'identity':{'duration':3}},'reviewWindows':{'opening':[1,2],'tail':[1,2]},'shutdown':'ticket-release-acknowledged-and-child-exit-confirmed','requests':[]}))
  ticks=[{'tick':frame['snapshot']['tick'],'snapshots':[{'raw':json.dumps(frame['snapshot'])}],'diagnostics':[{'raw':json.dumps(r)} for r in frame['records']]} for frame in frames]
  observation={'ticks':ticks,'gaps':[],'conflicts':[],'diagnosticCoverage':{'completeTicks':[1,2],'missingClosures':[],'gaps':[],'conflicts':[],'correlationIssues':[]}}
  for name in ['review','review-tail']:
   (slot/name).mkdir();(slot/name/'observations.json').write_text(json.dumps(observation));(slot/name/'report.json').write_text(json.dumps({'status':'extracted'}))
  mapcheck=copy.deepcopy(f['mapCheck']);mapcheck['rows']=[row for frame in frames for row in frame['mapCheck']['rows']]
  for name in ['map-check.json','map-check-tail.json']:(slot/name).write_text(json.dumps(mapcheck))
  for kind in ['opening','tail']:
   result=subprocess.run([sys.executable,str(runner),'1',kind],capture_output=True,text=True)
   assert result.returncode==0,(kind,result.stdout,result.stderr)
   metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
   assert metrics['observableAcceptance'] is True and metrics['unarmedContestApproachTicks']==len(expected) and metrics['unarmedContestApproachTickIds']==sorted(expected),(kind,metrics)
  print('2 actual opening/tail thin-runner positives expose new counter only after all unchanged full gates')
  if BASELINE_MODE:sys.exit(0)
  broken=copy.deepcopy(observation);zz=json.loads(broken['ticks'][0]['snapshots'][0]['raw']);ff=zz['flags'][zz['flagRaid']['unarmedContestApproach']['root'][0]];zz['flagRaid']['unarmedContestApproach']['root'][1:]=[ff['x'],ff['y']];broken['ticks'][0]['snapshots'][0]['raw']=json.dumps(zz)
  for name in ['review','review-tail']:(slot/name/'observations.json').write_text(json.dumps(broken))
  for kind in ['opening','tail']:
   result=subprocess.run([sys.executable,str(runner),'1',kind],capture_output=True,text=True)
   assert result.returncode==1,(kind,result.stdout,result.stderr)
   metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
   assert metrics['observableAcceptance'] is False and 'unarmedContestApproachTicks' not in metrics and 'unarmedContestApproachTickIds' not in metrics
  print('2 actual malformed-root thin-runner checks reject and omit new counter; generated injection only')
