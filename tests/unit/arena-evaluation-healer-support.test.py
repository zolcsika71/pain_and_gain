"""Synthetic independent quiet-healer public proofs, not live gameplay.

The generated exact-build stand-in is confined to this runpy namespace. The
production build constant remains unset until source qualification is complete.
Optional invocation: FILE FRAME1 [FRAME2 explicit-helper-plan.json]. One frame
checks the sealed travel proof; a genuine consecutive pair also runs pinned
full audits and opening/tail counter runners through generated IO envelopes.
"""
from pathlib import Path
import copy, hashlib, json, runpy, sys

ROOT=Path(__file__).resolve().parents[2]
ns=runpy.run_path(str(ROOT/'tools/arena-evaluation-audit.py'))
factory=ns['versioned_travel_audit'];qualified=factory.__globals__
PRODUCTION_BUILD=qualified['QUIET_HEALER_SUPPORT_BUILD']
BUILD=('f' if PRODUCTION_BUILD!='f'*64 else 'e')*64
checks=[]

def creep(id,x,y,my,body):
 return dict(id=id,x=x,y=y,my=my,hits=1200,hitsMax=1200,fatigue=0,activeBodyParts=body)

def fixture():
 h=creep('h',40,40,True,{'move':6,'heal':6})
 f=creep('f',37,38,True,{'move':6,'ranged_attack':6})
 e=creep('e',26,38,False,{'move':6,'ranged_attack':6})
 cs=[h,f,e]
 z={'tick':100,'phase':'before-actions','buildId':BUILD,'creeps':cs,
    'flags':[dict(id='goal',owner='neutral',x=70,y=70,scorePerTick=5)],
    'flagRaid':{'phase':'active','ownedMask':3,'evadingMask':2,'contest':{'members':[]},
      'targets':[],'routes':[],'armyTargets':[],'work':{'fieldCells':100},
      'meleeTravel':{'version':2,'pairs':[],'rangedPairs':[],'rangedChanges':[],
                     'work':{'links':0,'supportChecks':0}},
      'quietHealerSupport':{'holds':[[0,1,0,41,41]],'work':{'links':1,'supportChecks':3}}}}
 r=[dict(type='action-decision',channel='movement',actorId='h',reason='flag-raid-route-hold',actions=[]),
    dict(type='action-decision',channel='movement',actorId='f',reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=38,y=37))])]
 b={'owners':{c['id']:c['my'] for c in cs},'roster':{c['id']:copy.deepcopy(c['activeBodyParts']) for c in cs}}
 m={'terrain':{'rows':[[0]*100 for _ in range(100)]}}
 check={'matchId':'synthetic','map':m,'checksum':hashlib.sha256((json.dumps(m,sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()}
 return z,r,b,check

def run(name,change=None,want=None,expected=BUILD,strict=lambda *args:[]):
 z,r,b,m=fixture()
 if change:change(z,r,b,m)
 audit=factory(strict,expected,m,'synthetic');issues=audit(z,r,expected,b)
 if want is None:assert not issues,(name,issues)
 else:
  assert issues,(name,'unexpected acceptance')
  if want is not True:assert want in issues,(name,want,issues)
  assert not audit.quiet_healer_hold_ticks,(name,'failed proof counted')
 checks.append(name);return audit

# Production placeholder admits no marker. Unit tests then bind one synthetic
# identity, without changing the source constant or accepting arbitrary builds.
run('unqualified synthetic identity remains fail closed before test binding',want='quiet-healer-build')
qualified['QUIET_HEALER_SUPPORT_BUILD']=BUILD
assert run('healthy quiet sole-healer hold qualifies').quiet_healer_hold_ticks=={100}
assert run('exact80percent HP qualifies',lambda z,*_:z['creeps'][0].update(hits=960)).quiet_healer_hold_ticks=={100}
assert run('late selected hold qualifies',lambda z,*_:z.update(tick=1759)).quiet_healer_hold_ticks=={1759}
a=run('duplicate audit invocation counts tick once');z,r,b,m=fixture();a(z,r,BUILD,b);assert a.quiet_healer_hold_ticks=={100}
for build in [ns['QUIET_RANGED_BUILD'],ns['DENSE_CPU_FIELD_BUILD'],'a'*64]:
 run('unqualified build cannot borrow marker '+build[:6],lambda z,*_,v=build:z.update(buildId=v),want='quiet-healer-build',expected=build)
run('emitted build mismatch',lambda z,*_:z.update(buildId='a'*64),want='travel-build-binding')
run('old strict failure retained',strict=lambda *args:['old-strict-failure'],want='old-strict-failure')
run('v2 shape remains mandatory',lambda z,*_:z['flagRaid']['meleeTravel'].update(version=1),want='ranged-travel-shape')
run('unmarked hold zero new exercise',lambda z,*_:z['flagRaid'].pop('quietHealerSupport'))
for marker,value in [('occupiedFlagApproach',[[0,1]]),('scoutRetention2',[0])]:
 run('new build cannot borrow '+marker,lambda z,*_,k=marker,v=value:z['flagRaid'].update({k:v}),want=True)
for value in [None,False,[],{}, {'holds':[],'work':{'links':1,'supportChecks':3}}, {'holds':[[0,1,0,41,41]],'work':{'links':1,'supportChecks':3},'extra':True}]:
 run('malformed marker '+str(value),lambda z,*_,v=value:z['flagRaid'].update(quietHealerSupport=v),want=True)
for key,cap in [('links',196),('supportChecks',588)]:
 for value in [-1,True,cap+1,1.5,'3']:
  run('work '+key+' '+str(value),lambda z,*_,k=key,v=value:z['flagRaid']['quietHealerSupport']['work'].update({k:v}),want='quiet-healer-work')
run('link count must match all actual providers',lambda z,*_:z['flagRaid']['quietHealerSupport']['work'].update(links=0),want='quiet-healer-link-accounting')
run('support count cannot underreport proof',lambda z,*_:z['flagRaid']['quietHealerSupport']['work'].update(supportChecks=2),want='quiet-healer-support-accounting')
for row in [None,[],[0,1,0,41],[-1,1,0,41,41],[0,99,0,41,41],[0,0,0,41,41],[0,1,99,41,41],[True,1,0,41,41]]:
 run('bad hold row '+str(row),lambda z,*_,v=row:z['flagRaid']['quietHealerSupport'].update(holds=[v]),want='quiet-healer-hold-shape')
run('duplicate healer certificate',lambda z,*_:z['flagRaid']['quietHealerSupport']['holds'].append([0,1,0,41,41]),want='quiet-healer-hold-shape')
for index in [0,1]:
 run('dead member '+str(index),lambda z,*_,i=index:z['creeps'][i].update(hits=0),want=True)
 run('enemy member '+str(index),lambda z,*_,i=index:z['creeps'][i].update(my=False),want=True)
 run('missing birth '+str(index),lambda z,r,b,m,i=index:b['roster'].pop(z['creeps'][i]['id']),want='quiet-healer-birth-owner')
 run('wrong birth owner '+str(index),lambda z,r,b,m,i=index:b['owners'].update({z['creeps'][i]['id']:False}),want='quiet-healer-birth-owner')
run('nominal armed healer rejects',lambda z,r,b,m:b['roster']['h'].update(attack=1),want='quiet-healer-roles')
run('current armed healer rejects',lambda z,*_:z['creeps'][0]['activeBodyParts'].update(attack=1),want='quiet-healer-roles')
run('lostHEAL rejects',lambda z,*_:z['creeps'][0]['activeBodyParts'].update(heal=0),want=True)
run('nominal noMOVE rejects',lambda z,r,b,m:b['roster']['h'].update(move=0),want='quiet-healer-roles')
run('lostMOVE rejects',lambda z,*_:z['creeps'][0]['activeBodyParts'].update(move=0),want='quiet-healer-ownership-or-health')
run('fatigue rejects',lambda z,*_:z['creeps'][0].update(fatigue=1),want='quiet-healer-ownership-or-health')
run('boolean fatigue rejects',lambda z,*_:z['creeps'][0].update(fatigue=False),want='quiet-healer-ownership-or-health')
run('below80percent rejects',lambda z,*_:z['creeps'][0].update(hits=959),want='quiet-healer-ownership-or-health')
run('lostweapon rejects',lambda z,*_:z['creeps'][1]['activeBodyParts'].update(ranged_attack=0),want=True)
run('not nominalweapon rejects',lambda z,r,b,m:b['roster']['f'].update(ranged_attack=0),want='quiet-healer-roles')
for key,val in [('ownedMask',2),('evadingMask',3)]:
 run('healer ownership '+key,lambda z,*_,k=key,v=val:z['flagRaid'].update({k:v}),want=True)
run('weapon not escaping',lambda z,*_:z['flagRaid'].update(evadingMask=0),want=True)
for index in [0,1]:run('contest member '+str(index),lambda z,*_,i=index:z['flagRaid']['contest'].update(members=[i]),want='quiet-healer-ownership-or-health')
run('healer threatened margin7',lambda z,*_:z['creeps'][2].update(x=29),want='quiet-healer-current-buffer')
run('canceledstep notquiet',lambda z,*_:z['flagRaid']['quietHealerSupport'].update(holds=[[0,1,0,39,39]]),want=True)
for key in ['targets','routes','armyTargets']:
 run('healer still targets '+key,lambda z,*_,k=key:z['flagRaid'][k].append([0,0]),want='quiet-healer-target-overlap')
run('healer still moves',lambda z,r,*_:r[0].update(reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=41,y=41))]),want='quiet-healer-unexpected-movement')
run('healer unexpected attempt',lambda z,r,*_:r.append(dict(type='action-attempt',channel='movement',actorId='h',method='move')),want='quiet-healer-unexpected-movement')
run('trigger holds instead ofescape',lambda z,r,*_:r[1].update(reason='flag-raid-route-hold',actions=[]),want='quiet-healer-trigger-escape')
run('opaque trigger route',lambda z,r,*_:r[1]['actions'][0].update(method='moveTo'),want='quiet-healer-step-binding')
run('healer duplicate decision',lambda z,r,*_:r.append(copy.deepcopy(r[0])),want='quiet-healer-decision-count')
run('missing movement decision',lambda z,r,*_:r.pop(0),want='quiet-healer-decision-count')
for key,value in [('fieldCells',0),('fieldCells',10001),('fieldCells',True)]:
 run('field source '+str(value),lambda z,*_,k=key,v=value:z['flagRaid']['work'].update({k:v}),want='quiet-healer-field-source')
run('ranged changes must be cleared',lambda z,*_:z['flagRaid']['meleeTravel']['rangedChanges'].append([0,41,41,None,None]),want=True)
for xy in [[40,40],[42,42],[-1,41],[True,41]]:
 run('canceledstep invalid '+str(xy),lambda z,*_,v=xy:z['flagRaid']['quietHealerSupport'].update(holds=[[0,1,0,*v]]),want=True)
for tile in [1,2]:
 def terrain(z,r,b,m,tile=tile):
  m['map']['terrain']['rows'][41][41]=tile;m['checksum']=hashlib.sha256((json.dumps(m['map'],sort_keys=True,separators=(',',':'))+'\n').encode()).hexdigest()
 run('canceledstep tile '+str(tile),terrain,want='quiet-healer-canceled-step')
run('owned originalgoal rejects',lambda z,*_:z['flags'][0].update(owner='me'),want='quiet-healer-original-goal')
run('unsafe originalgoal rejects',lambda z,*_:z['flags'][0].update(x=26,y=39),want='quiet-healer-original-goal')
run('no support contrast rejects',lambda z,*_:z['flagRaid']['quietHealerSupport'].update(holds=[[0,1,0,39,40]]),want='quiet-healer-no-support-loss')
run('hold cannot cover preparedescape',lambda z,r,*_:r[1]['actions'][0].update(target=dict(x=36,y=37)),want='quiet-healer-hold-support')

def add_provider(z,r,b,m,body=None,hits=1200,fatigue=0):
 c=creep('other',38,39,True,body or {'move':6,'heal':6});c.update(hits=hits,fatigue=fatigue);z['creeps'].append(c);b['owners'][c['id']]=True;b['roster'][c['id']]=copy.deepcopy(c['activeBodyParts']);z['flagRaid']['ownedMask']|=1<<3;z['flagRaid']['quietHealerSupport']['work']['links']=2;r.append(dict(type='action-decision',channel='movement',actorId='other',reason='flag-raid-route-hold',actions=[]))
for name,opts in [('ordinary',{}),('fatigued',{'fatigue':3}),('injured',{'hits':1}),('hybrid',{'body':{'move':6,'heal':3,'attack':3}})]:
 run('second functioningprovider '+name,lambda z,r,b,m,kw=opts:add_provider(z,r,b,m,**kw),want='quiet-healer-not-sole-provider')
def self_provider(z,r,b,m):
 z['creeps'][1]['activeBodyParts']['heal']=1;b['roster']['f']['heal']=1;z['flagRaid']['quietHealerSupport']['work']['links']=2
run('armed selfHEAL counts asotherprovider',self_provider,want='quiet-healer-not-sole-provider')
run('lostHEAL nominalhybrid can beprotected',lambda z,r,b,m:b['roster']['f'].update(heal=1))

def add_follower(z,r,b,m,prepared=None):
 c=creep('other-weapon',37,41,True,{'move':6,'attack':6});z['creeps'].append(c);b['owners'][c['id']]=True;b['roster'][c['id']]=copy.deepcopy(c['activeBodyParts']);z['flagRaid']['ownedMask']|=1<<3;z['flagRaid']['evadingMask']|=1<<3;z['flagRaid']['quietHealerSupport']['work'].update(links=2,supportChecks=4)
 r.append(dict(type='action-decision',channel='movement',actorId=c['id'],reason='flag-raid-route-step' if prepared else 'flag-raid-route-hold',actions=[dict(method='move',target=prepared)] if prepared else []))
run('all supportedpressurefollowers held safely',add_follower)
run('all supportedpressurefollowers prepared safely',lambda z,r,b,m:add_follower(z,r,b,m,dict(x=37,y=42)))
run('one follower would lose hold support rejectsentireh',lambda z,r,b,m:add_follower(z,r,b,m,dict(x=36,y=42)),want='quiet-healer-hold-support')
run('allfollower work lowerbound',lambda z,r,b,m:(add_follower(z,r,b,m),z['flagRaid']['quietHealerSupport']['work'].update(supportChecks=3)),want='quiet-healer-support-accounting')
def reserve_canceled(z,r,b,m):
 c=creep('traveller',42,42,True,{'move':6,'attack':6});z['creeps'].append(c);b['owners'][c['id']]=True;b['roster'][c['id']]=copy.deepcopy(c['activeBodyParts']);z['flagRaid']['ownedMask']|=1<<3
 r.append(dict(type='action-decision',channel='movement',actorId=c['id'],reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=41,y=41))]))
run('ordinary othermove reserves canceledcell',reserve_canceled,want='quiet-healer-canceled-step')
for result in [0,-11,None]:
 run('prepared escape support does not assume move success '+str(result),lambda z,r,*_,v=result:r.append(dict(type='action-attempt',channel='movement',actorId='f',method='move',returnCode=v)))
def two_holds(z,r,b,m,duplicate=False):
 h=creep('h2',42,40,True,{'move':6,'heal':6});f=creep('f2',45,38,True,{'move':6,'attack':6});e=creep('e2',56,38,False,{'move':6,'ranged_attack':6})
 for c in [h,f,e]:
  z['creeps'].append(c);b['owners'][c['id']]=c['my'];b['roster'][c['id']]=copy.deepcopy(c['activeBodyParts'])
 r.extend([dict(type='action-decision',channel='movement',actorId='h2',reason='flag-raid-route-hold',actions=[]),dict(type='action-decision',channel='movement',actorId='f2',reason='flag-raid-route-step',actions=[dict(method='move',target=dict(x=44,y=37))])])
 z['flagRaid'].update(ownedMask=27,evadingMask=18)
 z['flagRaid']['quietHealerSupport']['holds'].append([3,4,0,41 if duplicate else 43,41])
 z['flagRaid']['quietHealerSupport']['work'].update(links=4,supportChecks=6)
assert run('two independent heldhealers count one tick',two_holds).quiet_healer_hold_ticks=={100}
run('different heldhealers cannot claim same canceledreservation',lambda z,r,b,m:two_holds(z,r,b,m,True),want='quiet-healer-canceled-step')
print(json.dumps({'passed':len(checks),'checks':checks,'scope':'Synthetic exact-build namespace only; no game, parser or source-rank reconstruction.'}))

if sys.argv[1:]:
 assert len(sys.argv) in [2,4],'Pass FRAME1, or FRAME1 FRAME2 explicit-helper-plan.json'
 f=json.loads(Path(sys.argv[1]).read_text());build=f['snapshot']['buildId']
 assert PRODUCTION_BUILD is not None and build==PRODUCTION_BUILD,'Actual generated frame must match the frozen production build identity'
 assert qualified['QUIET_HEALER_SUPPORT_BUILD']==BUILD
 qualified['QUIET_HEALER_SUPPORT_BUILD']=build
 check=f['mapCheck'];audit=factory(ns['audit_travel'],build,check,f['matchId'])
 issues=audit(f['snapshot'],f['records'],build,f['birth'])
 assert not issues,issues
 assert audit.quiet_healer_hold_ticks=={f['snapshot']['tick']}
 print('Actual newly generated configured-loop frame public proof passed; no live gameplay claim')
 if len(sys.argv)==4:
  import tempfile,subprocess
  second=json.loads(Path(sys.argv[2]).read_text());plan=json.loads(Path(sys.argv[3]).read_text());frames=[f,second]
  assert [a['snapshot']['tick'] for a in frames]==[1,2],'Use genuine consecutive configured frames; do not relabel'
  assert all(a['snapshot']['buildId']==PRODUCTION_BUILD for a in frames)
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
    assert metrics['observableAcceptance'] is True and metrics['quietHealerEscapeHoldTicks']==1 and metrics['quietHealerEscapeHoldTickIds']==[1],(kind,metrics)
    print('Actual '+kind+' thin-runner exposes new counter1/tickIds[1] after all unchanged gates')
   print('2 actual opening/tail thin-runner checks expose exact new counter1/tickIds[1]; overlapping windows are not independent samples')
   broken=copy.deepcopy(observation);zz=json.loads(broken['ticks'][0]['snapshots'][0]['raw']);hi=zz['flagRaid']['quietHealerSupport']['holds'][0][0];zz['flagRaid']['quietHealerSupport']['holds'][0][3:]=[zz['creeps'][hi]['x'],zz['creeps'][hi]['y']];broken['ticks'][0]['snapshots'][0]['raw']=json.dumps(zz)
   for name in ['review','review-tail']:(slot/name/'observations.json').write_text(json.dumps(broken))
   for kind in ['opening','tail']:
    result=subprocess.run([sys.executable,str(runner),'1',kind],capture_output=True,text=True)
    assert result.returncode==1,(kind,result.stdout,result.stderr)
    metrics=json.loads((slot/('metrics.json' if kind=='opening' else 'tail-metrics.json')).read_text())
    assert metrics['observableAcceptance'] is False and 'quietHealerEscapeHoldTicks' not in metrics and 'quietHealerEscapeHoldTickIds' not in metrics
   print('2 actual thin-runner malformed-marker checks reject and omit new counter; generated fault injection only')
