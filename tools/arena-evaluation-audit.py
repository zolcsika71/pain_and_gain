"""Independent optional quiet-travel certificate checks; augment full raid audit."""
from functools import lru_cache

# This exact qualified pre-pair build has no pairEscape emitter. Unknown builds
# remain on the strict current contract; absence is never inferred from data.
PRE_PAIR_BUILD='75f9a90b272de0c1f24b9112e17635510385c5ee9eae802df6ce9f1a51bc8b36'
# Filled only with the independently qualified isolated candidate's exact build.
URGENT_PAIR_BUILD='6c80b7e852992bca3d44dd0f9365999b3cfda0416076ecebcd0fb92abda42c1c'

def public_pair_map(check,match_id):
 import hashlib,json
 if not isinstance(check,dict) or not match_id or check.get('matchId')!=match_id:raise ValueError('map binding')
 m=check.get('map');payload={k:v for k,v in m.items() if k!='checksum'}
 digest=hashlib.sha256((json.dumps(payload,sort_keys=True,separators=(',',':'),ensure_ascii=False)+'\n').encode()).hexdigest()
 if digest!=check.get('checksum'):raise ValueError('map checksum')
 rows=payload['terrain']['rows']
 if not isinstance(rows,list) or len(rows)!=100 or any(not isinstance(r,list) or len(r)!=100 or any(type(v) is not int or v not in [0,1,2] for v in r) for r in rows):raise ValueError('map shape')
 return rows

def urgent_pair_proof(z,records,terrain):
 # Called only after the unchanged strict checker found no issue besides its
 # versioned >=3 admission. No runtime-provided safety scalar is trusted.
 cs=z['creeps'];slots=z['flagRaid']['pairEscape']['members'];members=[cs[i] for i in slots]
 foes=[c for c in cs if c['my'] is False and c['hits']>0 and (c['activeBodyParts'].get('attack') or c['activeBodyParts'].get('ranged_attack'))]
 def margin(p):return min((gap(p,e)-(3 if e['activeBodyParts'].get('ranged_attack') else 1)-(1 if e['activeBodyParts'].get('move') else 0) for e in foes),default=float('inf'))
 current=[margin(c) for c in members]
 if min(current)!=2 or any(not 2<=v<8 for v in current):return ['pair-handoff-admission']
 occupied={(c['x'],c['y']) for c in cs if c['hits']>0}
 for c,now in zip(members,current):
  bound=now
  if c['fatigue']==0 and c['activeBodyParts'].get('move'):
   for dy in [-1,0,1]:
    for dx in [-1,0,1]:
     x,y=c['x']+dx,c['y']+dy
     if (dx or dy) and 0<=x<100 and 0<=y<100 and (x,y) not in occupied and terrain[y][x]==0:bound=max(bound,margin({'x':x,'y':y}))
  row=next(r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id'])
  proposed=row['actions'][0]['target'] if row['actions'] else c
  if margin(proposed)<bound:return ['pair-handoff-dominance']
 return []

def versioned_pair_audit(strict,expected_build,map_check=None,match_id=None):
 urgent_ticks=set()
 def audit(z,records,build,birth,previous=None):
  if build!=expected_build or z.get('buildId')!=expected_build:return ['pair-build-binding']
  if expected_build==PRE_PAIR_BUILD:
   raid=z.get('flagRaid')
   if not isinstance(raid,dict):return ['pair-legacy-raid-shape']
   if 'pairEscape' in raid:return ['pair-unexpected-legacy-certificate']
   return [] # Applicability only; full raid/detour/travel audits still run.
  issues=strict(z,records,build,birth,previous)
  if URGENT_PAIR_BUILD is None or expected_build!=URGENT_PAIR_BUILD:return issues
  try:
   terrain=public_pair_map(map_check,match_id)
   # Ordinary buffered certificates retain the old checker verbatim.
   if 'pair-buffer' not in issues:return issues
   if issues!=['pair-buffer']:return issues
   proof=urgent_pair_proof(z,records,terrain)
   if proof:return issues+proof
   urgent_ticks.add(z['tick'])
   return []
  except (KeyError,TypeError,ValueError,IndexError,AttributeError,StopIteration,OverflowError):return issues+['pair-handoff-map-or-evidence']
 audit.urgent_ticks=urgent_ticks
 return audit

def audit_middle_window(observation,opening,report,map_check,opening_map,duration,expected_build,match_id,frame_audit,lifecycle_audit):
 """Diagnostic-only public window; callbacks are the pinned full existing audits.

 Tick150 supplies boundary context, never middle CPU/exercise/sample credit.
 A complete negative proof is evidence; malformed/unbound inputs raise instead.
 """
 import json,math
 if type(duration) is not int or not 152<=duration<=2000:raise ValueError('middle duration')
 first,last=151,min(400,duration-1);expected=list(range(first,last+1))
 public_pair_map(map_check,match_id)
 if map_check['checksum']!=opening_map['checksum']:raise ValueError('middle map binding')
 if report.get('status')!='extracted':raise ValueError('middle reader incomplete')
 if [r.get('tick') for r in observation['ticks']]!=expected:raise ValueError('middle snapshot window')
 coverage=observation['diagnosticCoverage']
 if coverage.get('completeTicks')!=expected or any(coverage.get(k)!=[] for k in ['missingClosures','gaps','conflicts','correlationIssues']):raise ValueError('middle closure window')
 if observation.get('gaps')!=[] or observation.get('conflicts')!=[]:raise ValueError('middle reader gap/conflict')
 contexts=[t for t in opening['ticks'] if t.get('tick')==150]
 if len(contexts)!=1:raise ValueError('middle context missing/duplicate')
 def decode(t):
  if len(t['snapshots'])!=1:raise ValueError('middle snapshot multiplicity')
  z=json.loads(t['snapshots'][0]['raw']);ds=[json.loads(d['raw']) for d in t['diagnostics']]
  if type(t['tick']) is not int or z.get('tick')!=t['tick'] or z.get('buildId')!=expected_build or z.get('phase')!='before-actions':raise ValueError('middle source binding')
  if any(d.get('tick')!=t['tick'] or d.get('buildId')!=expected_build for d in ds):raise ValueError('middle diagnostic binding')
  return z,ds
 context,context_records=decode(contexts[0]);states={150:context};records={150:context_records}
 def flag_identity(z):
  flags={f['id']:(f.get('x'),f.get('y'),f['scorePerTick']) for f in z['flags']}
  if len(flags)!=len(z['flags']):raise ValueError('middle duplicate flag identity')
  return flags
 initial_flags=flag_identity(context)
 for tick in observation['ticks']:
  states[tick['tick']],records[tick['tick']]=decode(tick)
 issues=[];rows=[];cpus=[];changes=[]
 previous=context
 for tick in expected:
  z=states[tick];ds=records[tick]
  if flag_identity(z)!=initial_flags:raise ValueError('middle flag identity/properties changed')
  issues.extend([tick,i] for i in frame_audit(z,ds,states[tick-1],[r for r in map_check['rows'] if r['tick']==tick]))
  samples=[d for d in ds if d.get('type')=='runtime-cpu']
  if len(samples)!=1 or samples[0].get('limitKind')!='ordinary-tick':issues.append([tick,'middle-ordinary-cpu-coverage'])
  else:
   c=samples[0];elapsed=c.get('elapsedNs');limit=c.get('limitNs')
   if type(elapsed) not in (int,float) or not math.isfinite(elapsed) or elapsed<=0 or type(limit) is not int or limit!=100000000:issues.append([tick,'middle-ordinary-cpu-shape'])
   else:
    cpus.append(elapsed)
    if elapsed>=80000000:issues.append([tick,'ordinary-CPU-threshold'])
  before={f['id']:f['owner'] for f in previous['flags']}
  for f in z['flags']:
   if f['id'] not in before:raise ValueError('middle flag identity')
   if before[f['id']]!=f['owner']:changes.append({'tick':tick,'flag':f['id'],'scorePerTick':f['scorePerTick'],'from':before[f['id']],'to':f['owner']})
  friends=[c for c in z['creeps'] if c['my'] is True and c['hits']>0]
  rows.append({'tick':tick,'friendsAlive':len(friends),'enemiesAlive':sum(c['my'] is False and c['hits']>0 for c in z['creeps']),
   'injuredFriends':sum(c['hits']<c['hitsMax'] for c in friends),'flags':[{k:f[k] for k in ['id','owner','scorePerTick']} for f in z['flags']],
   'ourIncomeRate':sum(f['scorePerTick'] for f in z['flags'] if f['owner']=='me'),'enemyIncomeRate':sum(f['scorePerTick'] for f in z['flags'] if f['owner']=='enemy'),
   'phase':z['flagRaid']['phase'],'reason':z['flagRaid']['reason'],'contest':z['flagRaid'].get('contest')})
  previous=z
 issues.extend(lifecycle_audit(states,records))
 if map_check.get('ordinaryConsole'):issues.append('ordinary-console-unreviewed')
 return {'matchId':match_id,'build':expected_build,'auditCompleted':True,'selectedTicks':[first,last],'contextTick':150,'diagnosticTicks':len(expected),
  'issues':issues,'observableAcceptance':not issues,'ordinaryCpuMaxMs':max(cpus,default=0)/1e6,'rows':rows,'flagChanges':changes,
  'limits':['Diagnostic middle only; no retention, old exercise credit or CPU comparison-window change.','Before-action ownership transitions are observed changes, not attributed capture/damage causes.','Tick150 is context only; terminal and unselected later middle remain unknown.']}

def gap(a,b):return max(abs(a['x']-b['x']),abs(a['y']-b['y']))
def audit_legacy_travel(z,records,build,birth):
 issues=[]
 try:
  if z.get('buildId')!=build:return ['travel-build']
  raid=z.get('flagRaid',{});d=raid.get('meleeTravel')
  if d is None:return [] # Field not necessarily built; no private admission claim.
  if raid.get('phase')!='active':return ['travel-inactive']
  if not isinstance(d,dict) or set(d)!={'pairs','work'}:return ['travel-shape']
  caps={'links':196,'supportChecks':336};work=d['work']
  if not isinstance(work,dict) or set(work)!=set(caps) or any(type(work[k]) is not int or not 0<=work[k]<=cap for k,cap in caps.items()):return ['travel-work']
  pairs=d['pairs'];cs=z['creeps'];seen=set();foes=[c for c in cs if not c['my'] and c['hits']>0]
  if not isinstance(pairs,list) or len(pairs)>14:return ['travel-pairs']
  for pair in pairs:
   if not isinstance(pair,list) or len(pair)!=2 or any(type(i) is not int or not 0<=i<len(cs) for i in pair) or pair[0]==pair[1] or pair[1] in seen:return ['travel-pair-slots']
   seen.add(pair[1]);h,f=[cs[i] for i in pair]
   if any(c['hits']<=0 or c['my'] is not True for c in [h,f]):issues.append('travel-ownership')
   if not birth or any(birth['owners'].get(c['id']) is not True or c['id'] not in birth['roster'] for c in [h,f]):return ['travel-birth']
   hb,fb=[birth['roster'][c['id']] for c in [h,f]]
   if not h['activeBodyParts'].get('heal') or hb.get('attack') or hb.get('ranged_attack') or not f['activeBodyParts'].get('attack') or fb.get('heal') or fb.get('ranged_attack'):issues.append('travel-role')
   if h['hits']*5<h['hitsMax']*4:issues.append('travel-health')
   if work['links']<len(pairs):issues.append('travel-link-count')
   for i in pair:
    if type(raid.get('ownedMask')) is not int or not raid['ownedMask']&(1<<i):issues.append('travel-owned-mask')
    if type(raid.get('evadingMask')) is not int or raid['evadingMask']&(1<<i):issues.append('travel-pressure-overlap')
    if i in (raid.get('contest') or {}).get('members',[]):issues.append('travel-contest-overlap')
   for c in [h,f]:
    for e in foes:
     b=e['activeBodyParts']
     if b.get('attack') or b.get('ranged_attack'):
      if gap(c,e)-(3 if b.get('ranged_attack') else 1)-(1 if b.get('move') else 0)<8:issues.append('travel-buffer')
   nexts=[]
   for c in [h,f]:
    ds=[x for x in records if x.get('type')=='action-decision' and x.get('channel')=='movement' and x.get('actorId')==c['id']]
    if len(ds)!=1:return issues+['travel-decision-count']
    row=ds[0];actions=row.get('actions')
    if not isinstance(actions,list) or len(actions)>1:return issues+['travel-actions']
    if not actions:
     if row.get('reason')!='flag-raid-route-hold':issues.append('travel-hold')
     nexts.append(c);continue
    a=actions[0];p=a.get('target')
    if a.get('method')!='move' or row.get('reason')!='flag-raid-route-step' or not isinstance(p,dict) or any(type(p.get(k)) is not int or not 0<=p[k]<100 for k in ['x','y']) or gap(c,p)!=1:return issues+['travel-step']
    if c['fatigue'] or not c['activeBodyParts'].get('move'):issues.append('travel-incapable')
    nexts.append(p)
   if any(gap(a,b)>3 for a in [h,nexts[0]] for b in [f,nexts[1]]):issues.append('travel-independent-support')
 except (KeyError,TypeError,ValueError,IndexError,AttributeError):issues.append('travel-malformed')
 return issues

# Versioned extension of the qualified quiet-support audit. Validate the new
# certificate before projecting it out for the unchanged legacy checks.
def audit_travel(z,records,build,birth):
 import copy
 d=z.get('flagRaid',{}).get('meleeTravel')
 if not isinstance(d,dict) or 'passage' not in d:return audit_legacy_travel(z,records,build,birth)
 issues=[]
 try:
  if set(d)!={'pairs','work','passage'}:return ['passage-shape']
  p=d['passage'];caps={'cells':2304,'nodes':1600,'edges':12800,'goalNeighbours':8,'routeNeighbours':16,'neighbours':32,'supportPairs':256}
  if not isinstance(p,dict) or set(p)!={'status','reason','work','members','goal'}:return ['passage-shape']
  if p['status'] not in ['planned','unchanged']:return ['passage-status']
  if p['status']=='planned' and p['reason']!='shared-clearance-route':return ['passage-reason']
  if p['status']=='unchanged' and p['reason'] not in ['input-bound','not-supported','window-limit','goal-clearance','disconnected']:return ['passage-reason']
  w=p['work']
  if not isinstance(w,dict) or set(w)!=set(caps) or any(type(w[k]) is not int or not 0<=w[k]<=v for k,v in caps.items()):return ['passage-work']
  if w['edges']!=8*w['nodes'] or w['goalNeighbours']!=8:return ['passage-work-relation']
  if p['status']=='planned' and (w['cells']==0 or w['nodes']==0 or w['routeNeighbours']<8):issues.append('passage-planned-work')
  cs=z['creeps'];members=p['members'];goal=p['goal']
  if not isinstance(members,list) or not 3<=len(members)<=5 or any(type(i) is not int or not 0<=i<len(cs) for i in members) or len(set(members))!=len(members):return ['passage-members']
  if type(goal) is not int or not 0<=goal<len(z['flags']) or z['flags'][goal]['owner']=='me':return ['passage-goal']
  for f in members[1:]:
   if [members[0],f] not in d['pairs']:issues.append('passage-pair-binding')
  if p['status']=='planned':
   for i in members:
    c=cs[i]
    if c['my'] is not True or c['hits']<=0:issues.append('passage-owner')
    ds=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id']]
    if len(ds)!=1:return ['passage-decision-count']
    if ds[0].get('actions') and [i,goal] not in z['flagRaid']['armyTargets']:issues.append('passage-target-binding')
  projected=copy.deepcopy(z);projected['flagRaid']['meleeTravel'].pop('passage')
  return issues+audit_legacy_travel(projected,records,build,birth)
 except (KeyError,TypeError,ValueError,IndexError,AttributeError):return issues+['passage-malformed']

# Filled only after independent qualification of the exact isolated v2 runtime.
QUIET_RANGED_BUILD='377f7d8c333ff5e3b7bb0688d3ab7ee3f202ee6e38c95dcc3e47c83d9f5c88d4'

def ranged_travel_proof(z,records,birth,terrain):
 # The old-best ranking is attested by the qualified source's same-field scan,
 # not a replay of the baseline policy. Independently check its public contrast.
 cs=z['creeps'];raid=z['flagRaid'];d=raid['meleeTravel'];pairs=d['rangedPairs'];oldpairs=d['pairs']
 if not isinstance(pairs,list) or not isinstance(oldpairs,list) or len(pairs)+len(oldpairs)>14:return ['ranged-travel-pairs']
 seen=set()
 for pair in oldpairs+pairs:
  if not isinstance(pair,list) or len(pair)!=2 or any(type(i) is not int or not 0<=i<len(cs) for i in pair) or pair[0]==pair[1] or pair[1] in seen:return ['ranged-travel-pair-slots']
  seen.add(pair[1])
 if d['work']['links']<len(oldpairs)+len(pairs):return ['ranged-travel-link-count']
 foes=[c for c in cs if c['my'] is False and c['hits']>0 and (c['activeBodyParts'].get('attack') or c['activeBodyParts'].get('ranged_attack'))]
 def margin(p):return min((gap(p,e)-(3 if e['activeBodyParts'].get('ranged_attack') else 1)-(1 if e['activeBodyParts'].get('move') else 0) for e in foes),default=float('inf'))
 occupied={(c['x'],c['y']) for c in cs if c['hits']>0}
 def point(p):return isinstance(p,dict) and all(type(p.get(k)) is int and 0<=p[k]<100 for k in ['x','y'])
 def open_step(c,p):return point(p) and gap(c,p)==1 and terrain[p['y']][p['x']]==0 and (p['x'],p['y']) not in occupied and margin(p)>=8
 nexts={}
 def destination(i):
  if i in nexts:return nexts[i]
  c=cs[i];rows=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id']]
  if len(rows)!=1:raise ValueError('decision count')
  row=rows[0];actions=row.get('actions')
  if not isinstance(actions,list) or len(actions)>1:raise ValueError('actions')
  if not actions:
   if row.get('reason')!='flag-raid-route-hold':raise ValueError('hold')
   p={'x':c['x'],'y':c['y']}
  else:
   a=actions[0];p=a.get('target')
   if a.get('method')!='move' or row.get('reason')!='flag-raid-route-step' or c['fatigue'] or not c['activeBodyParts'].get('move') or not open_step(c,p):raise ValueError('step')
   p={'x':p['x'],'y':p['y']}
  nexts[i]=p;return p
 for hi,fi in pairs:
  h,f=cs[hi],cs[fi]
  if any(c['my'] is not True or c['hits']<=0 for c in [h,f]):return ['ranged-travel-ownership']
  if not birth or any(birth['owners'].get(c['id']) is not True or c['id'] not in birth['roster'] for c in [h,f]):return ['ranged-travel-birth']
  hb,fb=[birth['roster'][c['id']] for c in [h,f]]
  if not h['activeBodyParts'].get('heal') or not hb.get('heal') or hb.get('attack') or hb.get('ranged_attack') or not f['activeBodyParts'].get('ranged_attack') or not fb.get('ranged_attack') or fb.get('heal') or fb.get('attack'):return ['ranged-travel-role']
  if h['hits']*5<h['hitsMax']*4:return ['ranged-travel-health']
  for i in [hi,fi]:
   if type(raid.get('ownedMask')) is not int or not raid['ownedMask']&(1<<i):return ['ranged-travel-owned-mask']
   if type(raid.get('evadingMask')) is not int or raid['evadingMask']&(1<<i):return ['ranged-travel-pressure-overlap']
   if i in (raid.get('contest') or {}).get('members',[]):return ['ranged-travel-contest-overlap']
   if margin(cs[i])<8:return ['ranged-travel-buffer']
  hn,fn=destination(hi),destination(fi)
  if any(gap(a,b)>3 for a in [h,hn] for b in [f,fn]):return ['ranged-travel-independent-support']
 changes=d['rangedChanges']
 if not isinstance(changes,list) or len(changes)>14:return ['ranged-travel-changes']
 changed=set()
 # Mirrors each helper at the actor's turn: a healer covers CURRENT followers;
 # a follower covers its healer's current and already prepared destinations.
 def allows(i,p,links):
  for hi,fi in links:
   if hi==i and gap(p,cs[fi])>3:return False
   if fi==i and (gap(p,cs[hi])>3 or gap(p,destination(hi))>3):return False
  return True
 members={i for pair in pairs for i in pair}
 # These actions necessarily precede the quiet field. Later follower steps are
 # deliberately not reservations at the healer's old-choice comparison stage.
 prior_reserved=set()
 for i,c in enumerate(cs):
  if c['my'] is not True or c['hits']<=0:continue
  body=birth['roster'].get(c['id'],{})
  scout=bool(body) and not any(body.get(k) for k in ['attack','ranged_attack','heal'])
  if not (scout or raid['evadingMask']&(1<<i) or i in (raid.get('contest') or {}).get('members',[])):continue
  for row in records:
   if row.get('type')=='action-decision' and row.get('channel')=='movement' and row.get('actorId')==c['id']:
    for action in row.get('actions',[]):
     p=action.get('target')
     if action.get('method')=='move' and point(p):prior_reserved.add((p['x'],p['y']))
 # Snapshot order is the runtime's friends order. Reconstruct only its bounded
 # traveller prefix, not the shared distance field or the old winner's rank.
 oldhealers={hi for hi,_ in oldpairs};rangedhealers={hi for hi,_ in pairs}
 travellers=[]
 for i,c in enumerate(cs):
  body=birth['roster'].get(c['id'],{})
  scout=bool(body) and not any(body.get(k) for k in ['attack','ranged_attack','heal'])
  if c['my'] is not True or c['hits']<=0 or scout or raid['evadingMask']&(1<<i) or i in (raid.get('contest') or {}).get('members',[]) or c['fatigue'] or not c['activeBodyParts'].get('move'):continue
  if any(f['owner']!='me' and f['x']==c['x'] and f['y']==c['y'] for f in z['flags']):continue
  travellers.append(i)
 order=[i for i in travellers if i in oldhealers]+[i for i in travellers if i not in oldhealers and i in rangedhealers]+[i for i in travellers if i not in oldhealers and i not in rangedhealers]
 for row in changes:
  if not isinstance(row,list) or len(row)!=5 or type(row[0]) is not int or row[0] not in members or row[0] in changed:return ['ranged-travel-change-shape']
  i,ox,oy,nx,ny=row;changed.add(i);c=cs[i];old={'x':ox,'y':oy};actual=destination(i)
  if c['fatigue'] or not c['activeBodyParts'].get('move') or not open_step(c,old):return ['ranged-travel-old-step']
  if i not in order:return ['ranged-travel-not-traveller']
  earlier=prior_reserved|{(p['x'],p['y']) for j in order[:order.index(i)] for p in [destination(j)] if p!={'x':cs[j]['x'],'y':cs[j]['y']}}
  if (ox,oy) in earlier:return ['ranged-travel-old-reservation']
  if (nx is None)!=(ny is None):return ['ranged-travel-change-shape']
  proposed={'x':c['x'],'y':c['y']} if nx is None else {'x':nx,'y':ny}
  if not point(proposed) or proposed!=actual or old==actual:return ['ranged-travel-change-binding']
  # A null winner denotes a hold, not an adjacent source coordinate.
  if nx is not None and gap(c,proposed)!=1:return ['ranged-travel-change-binding']
  if not allows(i,old,oldpairs):return ['ranged-travel-old-melee-constraint']
  if allows(i,old,pairs):return ['ranged-travel-no-new-constraint']
 return []


# Set only to the independently qualified occupied-goal runtime build.
OCCUPIED_FLAG_APPROACH_BUILD='36b26fffe82b3a7d95b203aa50b1b5db03a8b650a47ea7142bb5f94a532e1f49'

def occupied_flag_approach_proof(z,records,birth,terrain):
 cs=z['creeps'];flags=z['flags'];raid=z['flagRaid'];marker=raid.get('occupiedFlagApproach')
 targets=raid.get('armyTargets',[])
 def live(c):return c['hits']>0
 def armed(c):return bool(c['activeBodyParts'].get('attack') or c['activeBodyParts'].get('ranged_attack'))
 def key(c):return (c['x'],c['y'])
 def point(p):return isinstance(p,dict) and all(type(p.get(k)) is int and 0<=p[k]<100 for k in ['x','y'])
 def scout(c):
  b=birth['roster'][c['id']];return not any(b.get(k) for k in ['attack','ranged_attack','heal'])
 foes=[c for c in cs if c['my'] is False and live(c) and armed(c)]
 def margin(p):return min((gap(p,e)-(3 if e['activeBodyParts'].get('ranged_attack') else 1)-(1 if e['activeBodyParts'].get('move') else 0) for e in foes),default=float('inf'))
 occupied={key(c) for c in cs if live(c)}
 def open_cell(p,reserved):return point(p) and key(p) not in occupied and key(p) not in reserved and terrain[p['y']][p['x']]==0 and margin(p)>=8
 if not isinstance(targets,list) or len(targets)>12:return ['occupied-flag-target-shape']
 if any(not isinstance(t,list) or len(t)!=2 or any(type(i) is not int for i in t) or not 0<=t[0]<len(cs) or not 0<=t[1]<len(flags) for t in targets):return ['occupied-flag-target-shape']
 if len({t[0] for t in targets})!=len(targets):return ['occupied-flag-target-shape']
 army_ids={cs[t[0]]['id'] for t in targets}
 def movement(c):
  rows=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id']]
  if len(rows)!=1:raise ValueError('movement count')
  row=rows[0];actions=row.get('actions')
  if not isinstance(actions,list) or len(actions)>1:raise ValueError('actions')
  if not actions:return None
  a=actions[0]
  if row.get('reason')!='flag-raid-route-step' or a.get('method')!='move' or not point(a.get('target')):raise ValueError('step')
  return a['target']
 # All non-army selected moves precede field construction in the qualified source.
 prior=set()
 for c in cs:
  if c['my'] is True and live(c) and c['id'] not in army_ids:
   p=movement(c)
   if p is not None:prior.add(key(p))
 occupied_target_flags={fi for _,fi in targets if any(c['my'] is False and live(c) and key(c)==key(flags[fi]) for c in cs)}
 if marker is None:return ['occupied-flag-marker-missing'] if occupied_target_flags else []
 if not isinstance(marker,list) or not 1<=len(marker)<=7:return ['occupied-flag-marker-shape']
 if raid.get('phase')!='active':return ['occupied-flag-phase']
 seen=set();occupants=set()
 for item in marker:
  if not isinstance(item,list) or len(item)!=2 or any(type(i) is not int for i in item) or not 0<=item[0]<len(flags) or not 0<=item[1]<len(cs):return ['occupied-flag-marker-shape']
  fi,ei=item
  if fi in seen or ei in occupants:return ['occupied-flag-marker-duplicate']
  seen.add(fi);occupants.add(ei);flag,enemy=flags[fi],cs[ei]
  if flag.get('owner')=='me' or enemy['my'] is not False or not live(enemy) or key(enemy)!=key(flag) or armed(enemy) or birth['owners'].get(enemy['id']) is not False:return ['occupied-flag-occupant']
  if terrain[flag['y']][flag['x']]!=0 or margin(flag)<8:return ['occupied-flag-target-buffer']
  ring=[{'x':flag['x']+dx,'y':flag['y']+dy} for dy in [-1,0,1] for dx in [-1,0,1] if dx or dy]
  if not any(open_cell(p,prior) for p in ring):return ['occupied-flag-no-safe-seed']
  actors=[cs[ai] for ai,tfi in targets if tfi==fi]
  if not actors:return ['occupied-flag-no-actual-target']
  for c in actors:
   if c['my'] is not True or not live(c) or birth['owners'].get(c['id']) is not True or scout(c) or any(f.get('owner')!='me' and key(f)==key(c) for f in flags) or c['fatigue'] or not c['activeBodyParts'].get('move') or margin(c)<8 or not raid.get('ownedMask',0)&(1<<cs.index(c)) or raid.get('evadingMask',0)&(1<<cs.index(c)) or cs.index(c) in (raid.get('contest') or {}).get('members',[]):return ['occupied-flag-actor']
   p=movement(c)
   if p is None or gap(c,p)!=1 or not open_cell(p,prior):return ['occupied-flag-step']
 if seen!=occupied_target_flags:return ['occupied-flag-target-marker-binding']
 if any(f.get('owner')!='me' and open_cell(f,prior) for f in flags):return ['occupied-flag-ordinary-goal-exists']
 def traveller(c):
  i=cs.index(c)
  return c['my'] is True and live(c) and not scout(c) and not c['fatigue'] and c['activeBodyParts'].get('move') and not raid.get('evadingMask',0)&(1<<i) and i not in (raid.get('contest') or {}).get('members',[]) and not any(f.get('owner')!='me' and key(f)==key(c) for f in flags)
 if not any(traveller(c) and armed(c) for c in cs):return ['occupied-flag-no-weapon-traveller']
 return []


# Filled only after independent qualification of the exact distance-two runtime.
SCOUT_RETENTION2_BUILD='d14dcd0cef5ad175544ce2803a352a91c293abb5ed659408ccadba1c26bbefa7'

def scout_retention2_proof(z,records,birth):
 raid=z['flagRaid']
 if 'scoutRetention2' not in raid:return []
 marker=raid['scoutRetention2']
 if z.get('phase')!='before-actions':return ['scout-retention2-phase']
 cs=z['creeps'];flags=z['flags']
 if raid.get('phase')!='active' or not isinstance(marker,list) or not 1<=len(marker)<=2 or any(type(i) is not int or not 0<=i<len(cs) for i in marker) or len(set(marker))!=len(marker):return ['scout-retention2-shape']
 def part(c,k):
  v=c['activeBodyParts'].get(k,0)
  if type(v) is not int or v<0:raise ValueError('part count')
  return v
 def ready(c):return c['hits']>0 and type(c['fatigue']) is int and c['fatigue']==0 and part(c,'move')>0
 foes=[c for c in cs if c['my'] is False and c['hits']>0]
 armed=[c for c in foes if part(c,'attack') or part(c,'ranged_attack')]
 unarmed=[c for c in foes if ready(c) and not part(c,'attack') and not part(c,'ranged_attack')]
 def margin(p):return min((gap(p,e)-(3 if part(e,'ranged_attack') else 1)-(1 if part(e,'move') else 0) for e in armed),default=float('inf'))
 for i in marker:
  c=cs[i];body=birth['roster'].get(c['id'])
  if c['my'] is not True or birth['owners'].get(c['id']) is not True or not isinstance(body,dict) or any(body.get(k) for k in ['attack','ranged_attack','heal']) or not body.get('move') or not ready(c):return ['scout-retention2-actor']
  if not any(f.get('owner')=='me' and gap(c,f)==0 for f in flags):return ['scout-retention2-owned-flag']
  if type(raid.get('ownedMask')) is not int or not raid['ownedMask']&(1<<i) or type(raid.get('evadingMask')) is not int or raid['evadingMask']&(1<<i) or i in (raid.get('contest') or {}).get('members',[]):return ['scout-retention2-ownership-or-escape']
  if margin(c)<8:return ['scout-retention2-buffer']
  near=[e for e in unarmed if gap(c,e)==2 and birth['owners'].get(e['id']) is False]
  if not near:return ['scout-retention2-no-ready-foe-at2']
  if any(gap(c,e)==1 for e in unarmed):return ['scout-retention2-old-adjacent-hold']
  for key in ['targets','routes','armyTargets']:
   rows=raid.get(key)
   if not isinstance(rows,list) or any(not isinstance(r,list) or len(r)<1 for r in rows):return ['scout-retention2-target-shape']
   if any(r[0]==i for r in rows):return ['scout-retention2-target-overlap']
  ds=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id']]
  if len(ds)!=1 or ds[0].get('reason')!='flag-raid-route-hold' or ds[0].get('actions')!=[]:return ['scout-retention2-hold']
  if any(r.get('type')=='action-attempt' and r.get('channel')=='movement' and r.get('actorId')==c['id'] for r in records):return ['scout-retention2-unexpected-attempt']
 return []

# Exact CPU-only build is filled only after independent source qualification.
CPU_FIELD_BUILD='2efec9c66c8cfed1276f9f6a36cae3b3789dc2eb719c5a5111b0fd4ab93476f0'
# Exact independently qualified dense private-cache runtime; prior proofs unchanged.
DENSE_CPU_FIELD_BUILD='a1a75c16ad8bf99c3299bc8ee0dc282766d1288284e908fcf525caf8a2af5402'
# Unset until the isolated cancellation-only runtime is frozen and qualified.
# This must name one exact build; a marker never enables its own schema.
QUIET_HEALER_SUPPORT_BUILD='8e351d1f8364a51648c7b46caf9d8c867772edd3d210fdec37857c3ad879f481'
# Candidate2 remains fail closed until its exact source/profile is qualified.
UNSUPPORTED_REJOIN_BUILD='01b2c37ec06a2ff7df1185468b2f3004f92a7e17024ba32fc0a4ae07406db4b9'

def _rejoin_spent_info(z,birth):
 raid=z['flagRaid'];spent=raid.get('quietRejoinSpent')
 if not isinstance(spent,list) or len(spent)>14 or any(not isinstance(s,str) or not 1<=len(s)<=128 for s in spent):raise ValueError('unsupported-rejoin-spent-shape')
 if len(set(spent))!=len(spent) or spent!=sorted(spent,key=lambda s:s.encode('utf-16-be','surrogatepass')):raise ValueError('unsupported-rejoin-spent-order')
 allowed={i for i,p in birth['roster'].items() if birth['owners'].get(i) is True and p.get('heal') and p.get('move') and not p.get('attack') and not p.get('ranged_attack')}
 if not set(spent)<=allowed:raise ValueError('unsupported-rejoin-spent-birth')
 marker=raid.get('quietRejoin');attempt_id=None
 if 'quietRejoin' in raid:
  if not isinstance(marker,dict) or set(marker)!={'attempt','work'} or not isinstance(marker['attempt'],list) or len(marker['attempt'])!=1:raise ValueError('unsupported-rejoin-shape')
  row=marker['attempt'][0]
  if not isinstance(row,list) or len(row)!=9 or any(type(i) is not int for i in row) or not 0<=row[0]<len(z['creeps']):raise ValueError('unsupported-rejoin-attempt-shape')
  attempt_id=z['creeps'][row[0]]['id']
  if attempt_id not in spent:raise ValueError('unsupported-rejoin-attempt-not-spent')
 return spent,attempt_id

def _rejoin_spent_transition(previous,z,birth):
 spent,attempt=_rejoin_spent_info(z,birth);tick=z['tick']
 if previous is None:
  if tick==1 and set(spent)!=({attempt} if attempt else set()):return ['unsupported-rejoin-initial-spent']
  return []
 old,old_attempt=_rejoin_spent_info(previous,birth)
 if tick==previous['tick']:
  return [] if spent==old and z['flagRaid'].get('quietRejoin')==previous['flagRaid'].get('quietRejoin') else ['unsupported-rejoin-conflicting-duplicate']
 if tick<previous['tick']:return ['unsupported-rejoin-tick-reset']
 if not set(old)<=set(spent):return ['unsupported-rejoin-spent-reset']
 if attempt in old:return ['unsupported-rejoin-reused-healer']
 if tick==previous['tick']+1 and set(spent)-set(old)!=({attempt} if attempt else set()):return ['unsupported-rejoin-unexplained-spent']
 return []

def unsupported_rejoin_lifecycle(states,birth,expected_build):
 """Observed monotonic lifetime only; gaps do not reveal unseen attempt counts.

 Tail callers combine selected opening and tail snapshots. Qualified source
 establishes the once-per-healer bound through the unobserved middle.
 """
 issues=[];previous=None
 for tick,z in sorted(states.items()):
  try:
   if type(tick) is not int or z.get('tick')!=tick or z.get('buildId')!=expected_build:raise ValueError('unsupported-rejoin-lifecycle-binding')
   if expected_build!=UNSUPPORTED_REJOIN_BUILD:
    if 'quietRejoin' in z.get('flagRaid',{}) or 'quietRejoinSpent' in z.get('flagRaid',{}):issues.append([tick,'unsupported-rejoin-build'])
    continue
   issues.extend([tick,i] for i in _rejoin_spent_transition(previous,z,birth));previous=z
  except (KeyError,TypeError,ValueError,IndexError,AttributeError) as error:issues.append([tick,str(error) if isinstance(error,ValueError) else 'unsupported-rejoin-lifecycle-malformed'])
 return issues

def unsupported_rejoin_proof(z,records,birth,terrain,previous=None):
 """Public legality and complete original escape-priority equality.

 Qualified source attests the original field/escape winners, retained-choice
 membership, unique eligible choice and private previous-contest exclusion.
 Current unsupported range4 is NOT a four-outcome range3 support certificate.
 """
 raid=z['flagRaid'];_rejoin_spent_info(z,birth)
 if 'quietRejoin' not in raid:return []
 if z.get('phase')!='before-actions' or type(z.get('tick')) is not int or not 1<=z['tick']<2000 or raid.get('phase')!='active':return ['unsupported-rejoin-phase']
 marker=raid['quietRejoin'];row=marker['attempt'][0];cs=z['creeps'];flags=z['flags'];work=marker['work']
 if not isinstance(work,dict) or set(work)!={'links','choices','supportChecks'} or any(type(work[k]) is not int or not 0<=work[k]<=cap for k,cap in [('links',196),('choices',392),('supportChecks',784)]):return ['unsupported-rejoin-work']
 if work['choices']<1:return ['unsupported-rejoin-choice-accounting']
 hi,fi,flag_slot,hx,hy,fx,fy,nx,ny=row
 if not 0<=hi<len(cs) or not 0<=fi<len(cs) or hi==fi or not 0<=flag_slot<len(flags):return ['unsupported-rejoin-attempt-shape']
 h,f=cs[hi],cs[fi];old_h={'x':hx,'y':hy};old_f={'x':fx,'y':fy};new_f={'x':nx,'y':ny};goal=flags[flag_slot]
 def part(c,k):
  n=c['activeBodyParts'].get(k,0)
  if type(n) is not int or n<0:raise ValueError('unsupported-rejoin-part')
  return n
 def live(c):return c['hits']>0
 def armed(c):return part(c,'attack') or part(c,'ranged_attack')
 def ready(c):return live(c) and type(c['fatigue']) is int and c['fatigue']==0 and part(c,'move')>0
 def point(p):return isinstance(p,dict) and all(type(p.get(k)) is int and 0<=p[k]<100 for k in ['x','y'])
 def cell(p):return p['x'],p['y']
 if any(c['my'] is not True or not live(c) or birth['owners'].get(c['id']) is not True or c['id'] not in birth['roster'] for c in [h,f]):return ['unsupported-rejoin-birth-owner']
 hb,fb=[birth['roster'][c['id']] for c in [h,f]]
 if not hb.get('heal') or not hb.get('move') or hb.get('attack') or hb.get('ranged_attack') or not part(h,'heal') or armed(h) or fb.get('heal') or not (fb.get('attack') or fb.get('ranged_attack')) or not armed(f):return ['unsupported-rejoin-role']
 if not ready(h) or not ready(f) or h['hits']*5<h['hitsMax']*4:return ['unsupported-rejoin-capability-or-health']
 if any(type(raid.get(k)) is not int or not 0<=raid[k]<(1<<len(cs)) for k in ['ownedMask','evadingMask']):return ['unsupported-rejoin-mask']
 if not all(raid['ownedMask']&(1<<i) for i in [hi,fi]) or raid['evadingMask']&(1<<hi) or not raid['evadingMask']&(1<<fi):return ['unsupported-rejoin-ownership']
 blocked=set((raid.get('contest') or {}).get('members',[]))|set((raid.get('pairEscape') or {}).get('members',[]))
 if hi in blocked or fi in blocked:return ['unsupported-rejoin-controller-overlap']
 if previous and previous.get('tick')==z['tick']-1:
  pc=previous.get('creeps',[]);ids={pc[i]['id'] for i in (previous.get('flagRaid',{}).get('contest') or {}).get('members',[]) if type(i) is int and 0<=i<len(pc)}
  if h['id'] in ids or f['id'] in ids:return ['unsupported-rejoin-previous-contest']
 friends=[(i,c) for i,c in enumerate(cs) if c['my'] is True and live(c)];weapons=[(i,c) for i,c in friends if armed(c)];healers=[(i,c) for i,c in friends if part(c,'heal')]
 if work['links']!=len(weapons)*len(healers):return ['unsupported-rejoin-link-accounting']
 if any(gap(f,c)<=3 for _,c in healers):return ['unsupported-rejoin-already-supported']
 if gap(h,f)!=4:return ['unsupported-rejoin-current-range']
 foes=[c for c in cs if c['my'] is False and live(c) and armed(c)]
 def margin(p):return min((gap(p,e)-(3 if part(e,'ranged_attack') else 1)-(1 if part(e,'move') else 0) for e in foes),default=float('inf'))
 current=margin(f)
 if not 3<=current<8 or margin(h)<8:return ['unsupported-rejoin-pressure']
 occupied={cell(c) for c in cs if live(c)};actual={};decisions={}
 for i,c in friends:
  ds=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id']]
  if len(ds)!=1:return ['unsupported-rejoin-decision-count']
  d=ds[0];aa=d.get('actions')
  if not isinstance(aa,list) or len(aa)>1:return ['unsupported-rejoin-action-shape']
  if aa:
   p=aa[0].get('target')
   if aa[0].get('method')!='move' or d.get('reason')!='flag-raid-route-step' or not point(p) or gap(c,p)!=1 or not ready(c):return ['unsupported-rejoin-step-binding']
   actual[i]=p
  else:
   if d.get('reason')!='flag-raid-route-hold':return ['unsupported-rejoin-hold-binding']
   actual[i]=c
  decisions[i]=d
 if decisions[hi]['actions'] or not decisions[fi]['actions'] or cell(actual[fi])!=cell(new_f):return ['unsupported-rejoin-actual-choice']
 if any(r.get('type')=='action-attempt' and r.get('channel')=='movement' and r.get('actorId')==h['id'] for r in records):return ['unsupported-rejoin-healer-attempt']
 other_reserved={cell(actual[i]) for i,c in friends if i not in [hi,fi] and decisions[i]['actions']}
 if any(not point(p) or gap(c,p)!=1 or cell(p) in occupied or cell(p) in other_reserved or terrain[p['y']][p['x']]!=0 for c,p in [(h,old_h),(f,old_f),(f,new_f)]):return ['unsupported-rejoin-vacancy-or-terrain']
 if cell(old_h) in [cell(old_f),cell(new_f)] or margin(old_h)<8:return ['unsupported-rejoin-canceled-healer-step']
 if gap(old_h,old_f)<=3 or gap(old_h,f)<=3 or gap(h,new_f)>3:return ['unsupported-rejoin-no-gain']
 for key in ['targets','routes','armyTargets']:
  rows=raid.get(key)
  if not isinstance(rows,list) or any(not isinstance(r,list) or not r for r in rows) or any(r[0]==hi for r in rows):return ['unsupported-rejoin-target-overlap']
 if any(q.get('owner')!='me' and cell(q)==cell(h) for q in flags):return ['unsupported-rejoin-original-traveller']
 prior_reserved={cell(actual[i]) for i,c in friends if decisions[i]['actions'] and (raid['evadingMask']&(1<<i) or i in blocked or not any(birth['roster'].get(c['id'],{}).get(k) for k in ['attack','ranged_attack','heal']))}
 # Original goal preceded ordinary army reservations; the changed weapon's
 # original escape, not its new destination, was reserved at that stage.
 prior_reserved.discard(cell(new_f));prior_reserved.add(cell(old_f))
 if not point(goal) or goal.get('owner')=='me' or cell(goal) in occupied or cell(goal) in prior_reserved or terrain[goal['y']][goal['x']]!=0 or margin(goal)<8:return ['unsupported-rejoin-original-goal']
 field=raid.get('work');travel=raid.get('meleeTravel')
 if not isinstance(field,dict) or type(field.get('fieldCells')) is not int or not 1<=field['fieldCells']<=10000 or not isinstance(travel,dict) or travel.get('rangedChanges')!=[]:return ['unsupported-rejoin-field-source']
 protected=[i for i,c in weapons if gap(h,c)<=3]
 if any(gap(h,actual[i])>3 for i in protected):return ['unsupported-rejoin-current-support-loss']
 if work['supportChecks']<len(protected)+3:return ['unsupported-rejoin-support-accounting']
 def edges(p):return sorted([min(p['x'],99-p['x']),min(p['y'],99-p['y'])])
 def room(p):
  return sum(1 for dy in [-1,0,1] for dx in [-1,0,1] if (dx or dy) for q in [{'x':p['x']+dx,'y':p['y']+dy}] if point(q) and cell(q) not in occupied and margin(q)>2 and terrain[q['y']][q['x']]==0)
 def score(p):return edges(p)+[min(8,margin(p)),room(p)] if edges(f)[0]<8 else [min(8,margin(p)),room(p),edges(p)[0]]
 if margin(old_f)!=margin(new_f) or margin(old_f)<=current or score(old_f)!=score(new_f):return ['unsupported-rejoin-original-priority']
 return []

def quiet_healer_support_proof(z,records,birth,terrain):
 """Public hold/escape contrast only, after unchanged full and pair audits.

 The original field winner/rank and cancellation-only ownership are attested by
 the exact qualified source. This does not rerun that private field, reconstruct
 baseline commands, assume an OK return moved, or allocate future healing.
 """
 raid=z['flagRaid']
 if 'quietHealerSupport' not in raid:return []
 marker=raid['quietHealerSupport'];cs=z['creeps'];flags=z['flags']
 if z.get('phase')!='before-actions' or type(z.get('tick')) is not int or not 1<=z['tick']<2000 or raid.get('phase')!='active':return ['quiet-healer-phase']
 if not isinstance(marker,dict) or set(marker)!={'holds','work'}:return ['quiet-healer-shape']
 holds=marker['holds'];work=marker['work']
 if not isinstance(holds,list) or not 1<=len(holds)<=14 or not isinstance(work,dict) or set(work)!={'links','supportChecks'}:return ['quiet-healer-shape']
 if any(type(work[k]) is not int or not 0<=work[k]<=cap for k,cap in [('links',196),('supportChecks',588)]):return ['quiet-healer-work']
 field=raid.get('work');travel=raid.get('meleeTravel')
 if not isinstance(field,dict) or type(field.get('fieldCells')) is not int or not 1<=field['fieldCells']<=10000 or not isinstance(travel,dict) or travel.get('version')!=2 or travel.get('rangedChanges')!=[]:return ['quiet-healer-field-source']
 def part(c,k):
  value=c['activeBodyParts'].get(k,0)
  if type(value) is not int or value<0:raise ValueError('part count')
  return value
 def live(c):return c['hits']>0
 def armed(c):return part(c,'attack') or part(c,'ranged_attack')
 def ready(c):return live(c) and type(c['fatigue']) is int and c['fatigue']==0 and part(c,'move')>0
 def point(p):return isinstance(p,dict) and all(type(p.get(k)) is int and 0<=p[k]<100 for k in ['x','y'])
 def cell(p):return p['x'],p['y']
 if any(type(raid.get(k)) is not int or not 0<=raid[k]<(1<<len(cs)) for k in ['ownedMask','evadingMask']):return ['quiet-healer-mask']
 contest=(raid.get('contest') or {}).get('members',[])
 foes=[c for c in cs if c['my'] is False and live(c) and armed(c)]
 def margin(p):return min((gap(p,e)-(3 if part(e,'ranged_attack') else 1)-(1 if part(e,'move') else 0) for e in foes),default=float('inf'))
 friends=[(i,c) for i,c in enumerate(cs) if c['my'] is True and live(c)]
 healers=[(i,c) for i,c in friends if part(c,'heal')]
 weapons=[(i,c) for i,c in friends if armed(c) and raid['evadingMask']&(1<<i)]
 if work['links']!=len(weapons)*len(healers):return ['quiet-healer-link-accounting']
 occupied={cell(c) for c in cs if live(c)};decisions={};destinations={};reserved=set()
 for i,c in friends:
  rows=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==c['id']]
  if len(rows)!=1:return ['quiet-healer-decision-count']
  row=rows[0];actions=row.get('actions')
  if not isinstance(actions,list) or len(actions)>1:return ['quiet-healer-actions']
  if actions:
   action=actions[0];target=action.get('target')
   if action.get('method')!='move' or row.get('reason')!='flag-raid-route-step' or not point(target) or gap(c,target)!=1 or not ready(c):return ['quiet-healer-step-binding']
   destinations[i]=target;reserved.add(cell(target))
  else:
   if row.get('reason')!='flag-raid-route-hold':return ['quiet-healer-hold-binding']
   destinations[i]=c
  decisions[i]=row
 prior_reserved={cell(destinations[i]) for i,c in friends if decisions[i]['actions'] and (raid['evadingMask']&(1<<i) or i in contest or not any(birth['roster'].get(c['id'],{}).get(k) for k in ['attack','ranged_attack','heal']))}
 seen=set();canceled=set();minimum_checks=0
 for row in holds:
  if not isinstance(row,list) or len(row)!=5 or any(type(i) is not int for i in row):return ['quiet-healer-hold-shape']
  hi,fi,flag_slot,x,y=row
  if not 0<=hi<len(cs) or not 0<=fi<len(cs) or hi==fi or not 0<=flag_slot<len(flags) or hi in seen:return ['quiet-healer-hold-shape']
  seen.add(hi);h,f=cs[hi],cs[fi];old={'x':x,'y':y};flag=flags[flag_slot]
  hb=birth['roster'].get(h['id']);fb=birth['roster'].get(f['id'])
  if any(c['my'] is not True or not live(c) or birth['owners'].get(c['id']) is not True for c in [h,f]) or not isinstance(hb,dict) or not isinstance(fb,dict):return ['quiet-healer-birth-owner']
  if not hb.get('heal') or not hb.get('move') or hb.get('attack') or hb.get('ranged_attack') or not part(h,'heal') or armed(h) or not (fb.get('attack') or fb.get('ranged_attack')) or not armed(f):return ['quiet-healer-roles']
  if not ready(h) or h['hits']*5<h['hitsMax']*4 or not raid['ownedMask']&(1<<hi) or raid['evadingMask']&(1<<hi) or hi in contest or fi in contest: return ['quiet-healer-ownership-or-health']
  if not raid['ownedMask']&(1<<fi) or not raid['evadingMask']&(1<<fi) or margin(f)>=8:return ['quiet-healer-trigger-escape']
  if margin(h)<8 or any(q.get('owner')!='me' and cell(q)==cell(h) for q in flags):return ['quiet-healer-current-buffer']
  if decisions[hi]['actions'] or any(r.get('type')=='action-attempt' and r.get('channel')=='movement' and r.get('actorId')==h['id'] for r in records):return ['quiet-healer-unexpected-movement']
  for key in ['targets','routes','armyTargets']:
   target_rows=raid.get(key)
   if not isinstance(target_rows,list) or any(not isinstance(t,list) or not t for t in target_rows) or any(t[0]==hi for t in target_rows):return ['quiet-healer-target-overlap']
  if not point(old) or gap(h,old)!=1 or cell(old) in occupied or cell(old) in reserved or cell(old) in canceled or terrain[y][x]!=0 or margin(old)<8:return ['quiet-healer-canceled-step']
  canceled.add(cell(old))
  if not point(flag) or flag.get('owner')=='me' or cell(flag) in occupied or cell(flag) in prior_reserved or terrain[flag['y']][flag['x']]!=0 or margin(flag)<8:return ['quiet-healer-original-goal']
  if not decisions[fi]['actions'] or gap(h,f)>3:return ['quiet-healer-trigger-escape']
  providers=[i for i,c in healers if gap(c,f)<=3]
  if providers!=[hi]:return ['quiet-healer-not-sole-provider']
  if gap(old,f)<=3 and gap(old,destinations[fi])<=3:return ['quiet-healer-no-support-loss']
  protected=[i for i,c in weapons if gap(h,c)<=3]
  if any(gap(h,destinations[i])>3 for i in protected):return ['quiet-healer-hold-support']
  minimum_checks+=len(protected)+2
 if work['supportChecks']<minimum_checks:return ['quiet-healer-support-accounting']
 return []

# Exact build is intentionally unqualified until the isolated source is frozen.
UNARMED_CONTEST_APPROACH_BUILD='0673f068ba47a54231a9eab6286447ed3374a5ba02e141f93711d802aa88681f'

def unarmed_contest_approach_proof(z,records,birth,terrain):
 """Public root/proposal eligibility; private field-root use is source-attested.

 Existing full raid/detour/pair/travel audits remain prerequisites. A prepared
 move proves neither arrival nor capture, and the enemy flag cell stays occupied.
 """
 raid=z['flagRaid']
 if 'unarmedContestApproach' not in raid:return []
 marker=raid['unarmedContestApproach']
 if not isinstance(marker,dict) or set(marker)!={'root','work'}:return ['unarmed-approach-shape']
 root=marker['root'];work=marker['work'];cs=z['creeps'];flags=z['flags'];c=raid.get('contest')
 if not isinstance(root,list) or len(root)!=3 or any(type(v) is not int for v in root) or not 0<=root[0]<len(flags) or any(not 0<=v<100 for v in root[1:]):return ['unarmed-approach-root-shape']
 if not isinstance(work,dict) or set(work)!={'neighbors'} or type(work['neighbors']) is not int or work['neighbors']!=8:return ['unarmed-approach-work']
 if raid.get('phase')!='active' or z.get('phase')!='before-actions' or type(z.get('tick')) is not int or not 1<=z['tick']<2000:return ['unarmed-approach-phase']
 if not isinstance(c,dict) or c.get('phase')!='travel' or c.get('budget')!='travel' or c.get('flag')!=root[0]:return ['unarmed-approach-contest-binding']
 d=c.get('detour')
 if not isinstance(d,dict) or d.get('status')!='planned' or d.get('reason')!='bounded-field':return ['unarmed-approach-detour-binding']
 slots=c.get('members')
 if not isinstance(slots,list) or len(slots)!=4 or len(set(slots))!=4 or any(type(i) is not int or not 0<=i<len(cs) for i in slots):return ['unarmed-approach-members']
 group=[cs[i] for i in slots];flag=flags[root[0]];point={'x':root[1],'y':root[2]}
 def key(p):return (p['x'],p['y'])
 def armed(p):return bool(p['activeBodyParts'].get('attack') or p['activeBodyParts'].get('ranged_attack'))
 foes=[p for p in cs if p['my'] is False and p['hits']>0 and armed(p)]
 def margin(p):return min((gap(p,e)-(3 if e['activeBodyParts'].get('ranged_attack') else 1)-(1 if e['activeBodyParts'].get('move') else 0) for e in foes),default=float('inf'))
 occupied={key(p) for p in cs if p['hits']>0}
 occupants=[p for p in cs if p['hits']>0 and key(p)==key(flag)]
 if flag.get('owner')=='me' or len(occupants)!=1:return ['unarmed-approach-flag-occupancy']
 occupant=occupants[0]
 if occupant['my'] is not False or not birth or birth['owners'].get(occupant['id']) is not False or occupant['id'] not in birth['roster'] or any(birth['roster'][occupant['id']].get(k) for k in ['attack','ranged_attack']) or armed(occupant):return ['unarmed-approach-unarmed-occupant']
 if terrain[flag['y']][flag['x']]!=0 or margin(flag)<8:return ['unarmed-approach-original-root-eligibility']
 if gap(point,flag)!=1 or key(point) in occupied or terrain[point['y']][point['x']]!=0 or margin(point)<8:return ['unarmed-approach-root-eligibility']
 # Reproduce only the unchanged arithmetic window, never the private flood.
 points=group+[flag]
 for padding in range(4,-1,-1):
  x0=max(0,min(p['x'] for p in points)-padding);x1=min(99,max(p['x'] for p in points)+padding)
  y0=max(0,min(p['y'] for p in points)-padding);y1=min(99,max(p['y'] for p in points)+padding)
  size=(x1-x0+1)*(y1-y0+1)
  if size<=1600:break
 if size>1600 or not x0<=point['x']<=x1 or not y0<=point['y']<=y1 or d.get('work',{}).get('cells')!=size:return ['unarmed-approach-window']
 moves=[];destinations=set();moved=False
 for n,(slot,actor) in enumerate(zip(slots,group)):
  if actor['my'] is not True or actor['hits']<=0 or actor['hits']*5<actor['hitsMax']*4 or birth['owners'].get(actor['id']) is not True or actor['id'] not in birth['roster']:return ['unarmed-approach-member-birth-or-health']
  nominal=birth['roster'][actor['id']];role='heal' if n==0 else 'ranged_attack'
  if not nominal.get(role) or not actor['activeBodyParts'].get(role) or not actor['activeBodyParts'].get('move') or any(nominal.get(k) for k in ['attack','ranged_attack','heal'] if k!=role):return ['unarmed-approach-member-role']
  if type(raid.get('ownedMask')) is not int or not raid['ownedMask']&(1<<slot) or type(raid.get('evadingMask')) is not int or raid['evadingMask']&(1<<slot) or slot in (raid.get('pairEscape') or {}).get('members',[]) or margin(actor)<8:return ['unarmed-approach-member-ownership-or-buffer']
  rows=[r for r in records if r.get('type')=='action-decision' and r.get('channel')=='movement' and r.get('actorId')==actor['id']]
  if len(rows)!=1:return ['unarmed-approach-decision-count']
  row=rows[0];actions=row.get('actions')
  if not isinstance(actions,list) or len(actions)>1:return ['unarmed-approach-action-shape']
  if not actions:
   if row.get('reason')!='flag-raid-route-hold':return ['unarmed-approach-hold']
   moves.append(actor);continue
  action=actions[0];p=action.get('target')
  if row.get('reason')!='flag-raid-route-step' or action.get('method')!='move' or not isinstance(p,dict) or any(type(p.get(k)) is not int or not 0<=p[k]<100 for k in ['x','y']) or gap(actor,p)!=1:return ['unarmed-approach-step']
  if actor['fatigue'] or key(p) in occupied or key(p) in destinations or terrain[p['y']][p['x']]!=0 or margin(p)<8:return ['unarmed-approach-step-eligibility']
  destinations.add(key(p));moves.append(p);moved=True
 if not moved:return ['unarmed-approach-no-prepared-move']
 for actor,p in zip(group[1:],moves[1:]):
  if any(gap(a,h)>3 for a in [actor,p] for h in [group[0],moves[0]]):return ['unarmed-approach-independent-support']
 return []

def versioned_travel_audit(strict,expected_build,map_check=None,match_id=None):
 import copy
 changed_ticks=set();occupied_ticks=set();scout_retention2_ticks=set();army_field_ticks=set();quiet_healer_hold_ticks=set();unsupported_rejoin_ticks=set();unarmed_approach_ticks=set()
 rejoin_previous=None
 def audit(z,records,build,birth):
  nonlocal rejoin_previous
  if build!=expected_build or z.get('buildId')!=expected_build:return ['travel-build-binding']
  raid=z.get('flagRaid',{})
  occupied_build=expected_build==OCCUPIED_FLAG_APPROACH_BUILD
  scout_retention2_build=expected_build==SCOUT_RETENTION2_BUILD
  quiet_healer_build=QUIET_HEALER_SUPPORT_BUILD is not None and expected_build==QUIET_HEALER_SUPPORT_BUILD
  rejoin_build=UNSUPPORTED_REJOIN_BUILD is not None and expected_build==UNSUPPORTED_REJOIN_BUILD
  unarmed_build=UNARMED_CONTEST_APPROACH_BUILD is not None and expected_build==UNARMED_CONTEST_APPROACH_BUILD
  if not unarmed_build and 'unarmedContestApproach' in raid:return ['unarmed-approach-build']
  if not rejoin_build and ('quietRejoin' in raid or 'quietRejoinSpent' in raid):return ['unsupported-rejoin-build']
  if not quiet_healer_build and 'quietHealerSupport' in raid:return ['quiet-healer-build']
  if not scout_retention2_build and 'scoutRetention2' in raid:return ['scout-retention2-build']
  if not occupied_build and 'occupiedFlagApproach' in raid:return ['occupied-flag-build']
  if expected_build not in [QUIET_RANGED_BUILD,OCCUPIED_FLAG_APPROACH_BUILD,SCOUT_RETENTION2_BUILD,CPU_FIELD_BUILD,DENSE_CPU_FIELD_BUILD] and not quiet_healer_build and not rejoin_build and not unarmed_build:return strict(z,records,build,birth)
  try:
   if 'meleeTravel' not in raid:issues=strict(z,records,build,birth)
   else:
    d=raid['meleeTravel']
    if not isinstance(d,dict) or set(d)!={'version','pairs','rangedPairs','work','rangedChanges'} or type(d['version']) is not int or d['version']!=2:return ['ranged-travel-shape']
    projected=copy.deepcopy(z);projected['flagRaid']['meleeTravel']={'pairs':d['pairs'],'work':d['work']}
    issues=strict(projected,records,build,birth)
    if not issues:issues=ranged_travel_proof(z,records,birth,public_pair_map(map_check,match_id))
   if issues:return issues
   if occupied_build:
    issues=occupied_flag_approach_proof(z,records,birth,public_pair_map(map_check,match_id))
    if issues:return issues
    if raid.get('occupiedFlagApproach'):occupied_ticks.add(z['tick'])
   if scout_retention2_build:
    issues=scout_retention2_proof(z,records,birth)
    if issues:return issues
    if raid.get('scoutRetention2'):scout_retention2_ticks.add(z['tick'])
   if quiet_healer_build:
    issues=quiet_healer_support_proof(z,records,birth,public_pair_map(map_check,match_id))
    if issues:return issues
    if raid.get('quietHealerSupport',{}).get('holds'):quiet_healer_hold_ticks.add(z['tick'])
   if rejoin_build:
    issues=unsupported_rejoin_proof(z,records,birth,public_pair_map(map_check,match_id),rejoin_previous)
    if not issues:issues=_rejoin_spent_transition(rejoin_previous,z,birth)
    if issues:return issues
    rejoin_previous=copy.deepcopy(z)
    if raid.get('quietRejoin',{}).get('attempt'):unsupported_rejoin_ticks.add(z['tick'])
   if unarmed_build:
    issues=unarmed_contest_approach_proof(z,records,birth,public_pair_map(map_check,match_id))
    if issues:return issues
    if raid.get('unarmedContestApproach'):unarmed_approach_ticks.add(z['tick'])
   work=raid.get('work');cells=work.get('fieldCells') if isinstance(work,dict) else None
   if type(z.get('tick')) is int and 1<=z['tick']<2000 and z.get('phase')=='before-actions' and raid.get('phase')=='active' and type(cells) is int and 0<cells<=10000:army_field_ticks.add(z['tick'])
   if raid.get('meleeTravel',{}).get('rangedChanges'):changed_ticks.add(z['tick'])
   return []
  except (KeyError,TypeError,ValueError,IndexError,AttributeError,StopIteration,OverflowError):return ['ranged-travel-malformed-or-map']
 audit.changed_ticks=changed_ticks;audit.occupied_ticks=occupied_ticks;audit.scout_retention2_ticks=scout_retention2_ticks;audit.army_field_ticks=army_field_ticks;audit.quiet_healer_hold_ticks=quiet_healer_hold_ticks;audit.unsupported_rejoin_ticks=unsupported_rejoin_ticks;audit.unarmed_approach_ticks=unarmed_approach_ticks
 return audit


# Diagnostic sessions restore the workspace before auditing. Bind the reserved
# profile, never a setting inferred from an absent field in the console.
BASELINE_BUILD = 'a11c1a24623ce2e984bc571bfe2d7af11f2b7ede4d8913db85f6520b04e09342'
PUBLISHED_BUILD = '451ae1694e49a0344ac59ab0e1fdb616fe0e90cae9f1c5feba147dbff4722ffb'
CURRENT_BUILD = '5e806d0945af2310d19007f33b35bf36008a19ec5edf1f43a8adcbde395c2e8e'
SPILLOVER_BUILDS = (PUBLISHED_BUILD, CURRENT_BUILD)
ORDINARY_BUILDS = (BASELINE_BUILD, *SPILLOVER_BUILDS)
BASELINE_CONFIG = '9f6f40789fc914e07f2bc83164ab2b8e9c32ee496beecf1d23a32718d367c6e8'
RAID_CONFIG = '0ff9a803ce454930e8fd6d0d4899fcb08680e3ffb51118917b4a96e40229c0f8'


def diagnostic_activation(variant, manifest, build):
    """Reconstruct build-id.js inputs from restored sources and the pinned trial pair."""
    import hashlib
    from pathlib import Path
    root, profile = Path(variant['workspace']), Path(variant['profiles'])
    config, generated = 'src/config.js', 'src/debug/build-id.js'
    pins = variant['pins']
    if (variant['build'] != build or manifest['variants']['meleeTravel']['build'] != build
            or manifest['workspace'] != str(root) or pins != manifest['trialBindings']
            or manifest['runtimeBindings'] != variant['inactivePins']
            or variant['profilePins'] != {key: pins[key] for key in (config, generated)}):
        raise ValueError('diagnostic trial binding')
    files = {}
    if (not root.is_absolute() or not profile.is_absolute() or root.resolve() != root
            or profile.resolve() != profile or (root/'src').is_symlink() or (profile/'src').is_symlink()):
        raise ValueError('diagnostic source link')
    for path in (root/'src').rglob('*'):
        key = path.relative_to(root).as_posix()
        if path.is_symlink():
            raise ValueError('diagnostic source link')
        if not path.is_file() or key.startswith('src/typings/') or path.suffix not in ('.js', '.mjs'):
            continue
        restored = path.read_bytes()
        if hashlib.sha256(restored).hexdigest() != variant['inactivePins'].get(key):
            raise ValueError('diagnostic restoration')
        source = profile/key if key in (config, generated) else path
        if source.is_symlink() or source.parent.is_symlink():
            raise ValueError('diagnostic profile link')
        files[key] = restored if source == path else source.read_bytes()
        if hashlib.sha256(files[key]).hexdigest() != pins.get(key):
            raise ValueError('diagnostic source pin')
    if (not {'src/main.mjs', config, generated} <= files.keys() or any(
            set(files) != {k for k in inventory if k.endswith(('.js', '.mjs')) and not k.startswith('src/typings/')}
            for inventory in (pins,variant['inactivePins']))):
        raise ValueError('diagnostic runtime inventory')
    digest = hashlib.sha256()
    for key in sorted(set(files) - {generated}):
        digest.update(key.encode() + b'\0' + files[key] + b'\0')
    module = "// Generated by node tools/build-id.js generate. Do not edit by hand.\nexport const buildId = '%s';\n" % build
    if digest.hexdigest() != build or files[generated] != module.encode():
        raise ValueError('diagnostic build mismatch')
    return diagnostic_features(files[config], build)


def diagnostic_features(config, build):
    """Only reviewed literal configurations. No evaluation of source expressions."""
    import hashlib
    raid = b'export const flagRaidExperiment = true;'
    detour = b'export const raidGroupTravelDetourExperiment = true;'
    if raid not in config:
        if build not in ORDINARY_BUILDS or hashlib.sha256(config).hexdigest() != BASELINE_CONFIG:
            raise ValueError('unknown non-raid diagnostic profile')
        return False, False
    # The installed raid profile requires the same strict raid checks even
    # when only the group detour switch has been turned off.
    normalized = config.replace(detour.replace(b'true', b'false'), detour)
    if hashlib.sha256(normalized).hexdigest() != RAID_CONFIG:
        raise ValueError('unknown raid diagnostic profile')
    return True, detour in config


def diagnostic_raid(z, raid, detour):
    if type(raid) is not bool or type(detour) is not bool or detour and not raid:
        raise ValueError('invalid diagnostic switches')
    if 'detour' in z or ('flagRaid' in z) != raid:
        raise ValueError('raid diagnostic activation mismatch')
    if raid:
        value = z['flagRaid']
        if not isinstance(value, dict) or value.get('phase') != 'active' or 'detour' in value:
            raise ValueError('malformed raid diagnostic')
        contest = value.get('contest')
        if contest is not None and (not isinstance(contest, dict) or not detour and 'detour' in contest):
            raise ValueError('unexpected contest diagnostic')
        # The installed audit_detour validates required phases, shape and work.


TACTICAL_REASONS = {
    'combat': ({'no-functioning-weapon','no-target-in-range','healing-compatibility'},
               {'target-in-range','ranged-spillover','ranged-spillover-fallback'}),
    'healing': ({'no-functioning-heal','no-injured-target-in-range','ineligible-healer'},
                {'self-heal','injured-ally-in-range','healing-redistribution'}),
}


def ordinary_donor(z, roster, baseline, pure, movers, capacity, key):
    """Choose one deferred healer from stationary nominal support, before returns."""
    import math
    by = {c['id']:c for c in z['creeps']}
    if len(pure) < 2 or any(baseline[i] == ('heal',i) for i in pure):
        return None
    targeted = {a[1] for a in baseline.values() if a}
    alternatives = [i for i in baseline if i not in targeted and i not in movers
                    and not roster[i].get('heal') and 0 < by[i]['hits'] < by[i]['hitsMax']]
    if not alternatives:
        return None

    def factor(side, effect, change):
        return 1 + change * sum(f['owner'] == side and f['effectType'] == effect for f in z['flags'])
    attack = factor('enemy','eff_attack_modifier',-.2)
    ranged = factor('enemy','eff_ranged_attack_modifier',-.2)
    damage = factor('me','eff_damage_taken_modifier',.1)
    proposals = []
    for i in pure - movers:
        if not baseline[i]:
            continue
        target = baseline[i][1]
        if target in movers or roster[target].get('heal'):
            continue
        c = by[target]
        support = sum(capacity(j,a) for j,a in baseline.items()
                      if j != i and j not in movers and a and a[1] == target)
        incoming = 0
        for e in z['creeps']:
            if e['my'] or e['hits'] <= 0:
                continue
            parts = e['activeBodyParts']
            distance = gap(c,e) - int(parts.get('move',0) > 0)
            if distance <= 1:
                incoming += parts.get('attack',0) * 30 * attack * damage
            if distance <= 3:
                incoming += parts.get('ranged_attack',0) * 10 * ranged * damage
        bound = math.ceil(incoming)
        floor = c['hitsMax'] - c['hits'] + bound
        if support < floor or c['hits'] <= bound:
            continue
        for j in alternatives:
            distance = gap(by[i],by[j])
            if distance <= 3:
                action = ('heal' if distance <= 1 else 'rangedHeal',j)
                gain = min(by[j]['hitsMax'] - by[j]['hits'], capacity(i,action))
                proposals.append(((-gain,distance,key(j),key(i)), (i,target,floor,action)))
    return min(proposals)[1] if proposals else None


def ordinary_healing(z, records, roster, baseline, pure, capacity, modifier, key):
    """Reconstruct executeTactics order and accepted capacity, never resolved HP."""
    by = {c['id']:c for c in z['creeps']}
    movers = {r['actorId'] for r in records if r.get('channel') == 'movement' and r['type'] == 'action-attempt'}
    proposal = ordinary_donor(z,roster,baseline,pure,movers,capacity,key)
    order = list(baseline)
    if proposal:
        donor, protected, floor, alternative = proposal
        order.remove(donor)
        order.append(donor)
    actions, reasons, direct = {}, {}, set()
    accepted = dict.fromkeys(order,0)
    redirected = False
    def remaining(i):
        return max(0,by[i]['hitsMax'] - by[i]['hits'] - accepted[i])

    # Bind the complete tactical stream before using any return for a later choice.
    stream = []
    for r in records:
        if r.get('channel') in ('healing','combat'):
            stream.append(r)
        elif stream and r.get('channel') == 'movement':
            raise ValueError('baseline tactics after movement required')
    rows = iter(stream)
    for i in order:
        actor, action = by[i], baseline[i]
        if not action:
            reason = ('ineligible-healer' if actor['hits'] <= 0 else
                      'no-injured-target-in-range' if actor['activeBodyParts'].get('heal') else 'no-functioning-heal')
        elif proposal and i == donor and accepted[protected] >= floor:
            action, reason = alternative, 'healing-redistribution'
        else:
            reason = 'self-heal' if action[1] == i else 'injured-ally-in-range'
            if (not redirected and modifier == 1 and i in pure and action == ('heal',i)
                    and actor['hits']*10 >= actor['hitsMax']*9 and i in direct and remaining(i) <= 12):
                power = capacity(i,action)
                best = min(remaining(i),power)
                for j in sorted(order,key=key):
                    ally = by[j]
                    parts = ally['activeBodyParts']
                    useful = min(remaining(j),power)
                    if (useful > best and ally['hits'] > 0 and gap(actor,ally) == 1
                            and (parts.get('attack') or parts.get('ranged_attack'))):
                        best, action, redirected = useful, ('heal',j), True
                        reason = 'injured-ally-in-range'
        actions[i], reasons[i] = action, reason
        for channel in ('healing','combat'):
            d = next(rows,None)
            if not d or (d['type'],d['actorId'],d['channel']) != ('action-decision',i,channel):
                raise ValueError('baseline tactics order')
            if channel == 'healing' and [(a['method'],a['target']['id']) for a in d['actions']] != ([action] if action else []):
                raise ValueError('baseline tactics healing choice')
            for a in d['actions']:
                r = next(rows,None)
                if (not r or r['type'] != 'action-attempt'
                        or (r['actorId'],r['channel'],r['decisionId'],r['actionId'],r['method'],r['target']) !=
                           (i,channel,d['decisionId'],a['actionId'],a['method'],a['target'])):
                    raise ValueError('baseline tactics attempt order')
                if channel == 'healing' and type(r['returnCode']) is int and r['returnCode'] == 0:
                    if not proposal or i not in movers:
                        accepted[action[1]] += capacity(i,action)
                    if action[0] == 'heal':
                        direct.add(action[1])
    if next(rows,None) is not None:
        raise ValueError('baseline tactics surplus')
    return order, actions, reasons


def ordinary_combat(z, records, heals):
    """Check current ordinary combat after healing and attempt order are verified."""
    actors = {c['id']:c for c in z['creeps']}
    enemies = [c for c in actors.values() if not c['my'] and c['hits'] > 0]
    neutral = not any(f['effectType'] in {
        'me': ('eff_attack_modifier','eff_ranged_attack_modifier'),
        'enemy': ('eff_heal_modifier','eff_damage_taken_modifier'),
        'neutral': (),
    }[f['owner']] for f in z['flags'])
    decisions = [d for d in records if d['type']=='action-decision' and d['channel']=='combat']
    attempts = {r['actionId']:r for r in records if r['type']=='action-attempt'}
    accepted = {e['id']:[] for e in enemies}
    spent = False
    counts = dict(focusShots=0, changedTargets=0, rangedShots=0, spilloverShots=0, focusTarget=None)

    def power(actor, reach):
        return actor['activeBodyParts'].get('attack' if reach == 1 else 'ranged_attack',0) * (30 if reach == 1 else 10)

    def rank(target):
        return gap(actor,target), target['id'].encode('utf-16-be','surrogatepass')

    def redirect(primary, melee, pending):
        hits = accepted[primary['id']]
        if not neutral or sum(n for _,_,n in hits) < primary['hits']:
            return None, False
        ranged = sum(n for _,reach,n in hits if reach == 1) < primary['hits']
        if ranged:
            if spent or heal or power(actor,1):
                return None, False
            # Every one-cell endpoint in the shooter's footprint needs earlier coverage.
            for x in range(max(0,primary['x']-1), min(100,primary['x']+2)):
                for y in range(max(0,primary['y']-1), min(100,primary['y']+2)):
                    cell = dict(x=x,y=y)
                    if gap(actor,cell) <= 3 and sum(n for a,r,n in hits if gap(a,cell)<=r) < primary['hits']:
                        return None, False
        def supported(target):
            return any(e['activeBodyParts'].get('heal') and gap(e,target) <= (5 if ranged else 3)
                       for e in enemies)
        if supported(primary):
            return None, False
        weapons = [(a,r,power(a,r)) for a in pending for r in (1,3) if a['hits']>0 and power(a,r)]
        whole, partial = [], []
        for e in enemies:
            if (e is primary or gap(actor,e)>3 or supported(e)
                    or not ranged and gap(actor,e)!=gap(actor,primary)):
                continue
            reserved = sum(n for _,_,n in accepted[e['id']])
            reserved += sum(n for a,r,n in weapons if gap(a,e)<=r)
            if e is melee:
                reserved += power(actor,1)
            remaining = e['hits'] - reserved
            if remaining >= power(actor,3):
                whole.append(e)
            elif remaining > 0 and reserved and not weapons and not heal and not power(actor,1):
                partial.append((-remaining,rank(e),e))
        target = min(whole,key=rank) if whole else min(partial)[2] if partial else None
        return target, ranged

    order = [actors[d['actorId']] for d in decisions]
    if (len(order) != len(heals) or {a['id'] for a in order} != set(heals)
            or any(not a['my'] or a['hits'] <= 0 for a in order)):
        raise ValueError('ordinary combat roster')
    for index, (actor,d) in enumerate(zip(order,decisions)):
        heal = heals[actor['id']]
        can_shoot = power(actor,3) and (not heal or heal[0]!='rangedHeal')
        ranged = min((e for e in enemies if gap(actor,e)<=3),key=rank,default=None) if can_shoot else None
        melee = min((e for e in enemies if gap(actor,e)<=1),key=rank,default=None) if power(actor,1) and not heal else None
        expected = []
        if ranged:
            other, backed = redirect(ranged,melee,order[index+1:])
            reason = 'ranged-spillover' if other else 'ranged-spillover-fallback'
            counts['rangedShots'] += 1
            if other:
                counts['spilloverShots'] += 1
                spent |= backed
            expected.append(('rangedAttack',other or ranged,3))
        elif melee:
            reason = 'target-in-range'
        elif not power(actor,1) and not power(actor,3):
            reason = 'no-functioning-weapon'
        elif heal and (heal[0]=='rangedHeal' or not power(actor,3)):
            reason = 'healing-compatibility'
        else:
            reason = 'no-target-in-range'
        if melee:
            expected.append(('attack',melee,1))
        if d['reason'] != reason or len(d['actions']) != len(expected):
            raise ValueError('ordinary combat choice')
        for action,(method,target,reach) in zip(d['actions'],expected):
            if (action['method'] != method or action['target'] !=
                    dict(kind='creep',id=target['id'],x=target['x'],y=target['y'])):
                raise ValueError('ordinary combat target')
            if attempts[action['actionId']]['returnCode'] == 0:
                accepted[target['id']].append((actor,reach,power(actor,reach)))
    return counts


def baseline_tactics(path):
    """Bind the ordinary policy to the pinned verifier in an isolated namespace."""
    import hashlib
    raw = path.read_bytes()
    if hashlib.sha256(raw).hexdigest() != '31223047cd7e7922fc2022b9e55dfc61c7493d88b0d059f7cb7d7924120b49ae':
        raise ValueError('unsupported healing policy interface')
    if hashlib.sha256(path.with_name('audit-focus.py').read_bytes()).hexdigest() != '5813a08480c0e247bbba96be87539871de8817ac2045b4f3eadc8b97b5eeb72c':
        raise ValueError('unsupported focus policy interface')
    # Adapt healing predictions only. Historical combat still runs through check_tactics.
    text = raw.decode()
    anchor = ' completed={};dirty=True;'
    for old,new in (
            (anchor,' order,choices,reasons=ordinary_healing(z,records,roster,baseline,pure,capacity,modifier,key)\n'+anchor),
            ("friends[next_index]['id']==i","order[next_index]==i"),
            ('expected=plan[i] if active and i in pure and plan is not None else baseline[i]','expected=choices[i]'),
            ("(r.get('reason')=='healing-redistribution')!=changed","r.get('reason')!=reasons[i]")):
        if text.count(old) != 1:
            raise ValueError('healing policy binding')
        text = text.replace(old,new)
    ns = {'__file__':str(path),'ordinary_healing':ordinary_healing}
    exec(compile(text,str(path),'exec'),ns)
    def check(z,records,roster,enabled,focus,expected_build):
        diagnostic_raid(z,False,False)
        if expected_build in SPILLOVER_BUILDS:
            # The legacy healing stage passes raid switches unconditionally.
            # Each spillover profile has no raid, shared focus or melee focus.
            issues,stats,verified = ns['check_healing'](z,records,roster,False,expected_build)
            if not issues:
                stats.update(ordinary_combat(z,records,verified))
            return issues,stats
        if expected_build != BASELINE_BUILD:
            raise ValueError('unknown ordinary tactics profile')
        return ns['check_tactics'](z,records,roster,enabled,focus,expected_build)
    return check


def baseline_actions(z, records, build, terrain):
    """Require the ordinary decision/attempt stream, never raid route credit."""
    tick = z['tick']
    diagnostic_raid(z, False, False)
    if (build not in ORDINARY_BUILDS or type(tick) is not int or not 1 <= tick <= 2000
            or set(z) != {'type','buildId','tick','phase','selectedFlagId','creeps','flags'}
            or z['type'] != 'game-state' or z['phase'] != 'before-actions' or z['buildId'] != build):
        raise ValueError('baseline snapshot')
    actors = {c['id']: c for c in z['creeps']}
    owned = {i for i,c in actors.items() if c['my'] is True}
    flags = {f['id']: f for f in z['flags']}
    if (len(actors) != len(z['creeps']) or len(flags) != len(z['flags']) or actors.keys() & flags.keys()
            or z['selectedFlagId'] != z['flags'][0]['id']):
        raise ValueError('baseline identity')
    pending, decisions, counts = {}, set(), {}
    movement = iter(c['id'] for c in z['creeps'] if c['my'])
    kinds = ['membership-baseline','membership-change','action-decision','action-attempt','runtime-cpu']
    for i, d in enumerate(records):
        kind = d['type']
        if (type(d['formatVersion']) is not int or d['buildId'] != build or type(d['tick']) is not int or d['tick'] != tick or
                type(d['sequence']) is not int or d['sequence'] != i or d['recordId'] != f'{tick}:{i}'
                or 'flagRaid' in d or 'detour' in d or 'pair' in d):
            raise ValueError('baseline diagnostic binding')
        if pending and (kind != 'action-attempt' or d['actionId'] != next(iter(pending))):
            raise ValueError('baseline attempt order')
        if kind != 'evidence-coverage':
            if kind not in kinds or d['formatVersion'] != 1:
                raise ValueError('baseline diagnostic type')
            counts[kind] = counts.get(kind, 0) + 1
        if kind in ('action-decision', 'action-attempt'):
            channel, actor = d['channel'], d['actorId']
            if (channel not in ('movement','healing','combat') or actor not in owned
                    or d['phase'] != ('movement' if channel == 'movement' else 'tactics')):
                raise ValueError('baseline action binding')
            if kind == 'action-decision':
                if (channel, actor) in decisions or d['decisionId'] != d['recordId']:
                    raise ValueError('baseline decision')
                decisions.add((channel, actor))
                if channel == 'movement':
                    if next(movement,None) != actor:
                        raise ValueError('baseline movement order')
                    baseline_movement(d, actors, flags, terrain)
                elif (d['outcome'] != ('selected' if d['actions'] else 'no-action')
                        or d['reason'] not in TACTICAL_REASONS[channel][bool(d['actions'])]
                        or any(a['target']['kind'] != 'creep' for a in d['actions'])):
                    raise ValueError('baseline tactical decision')
                for n, action in enumerate(d['actions']):
                    key = f"{d['decisionId']}#{n}"
                    if (action['actionId'] != key or any(type(action['target'][k]) is not int for k in ('x','y'))
                            or channel == 'healing' and action['target']['kind'] != 'creep'):
                        raise ValueError('baseline action id')
                    pending[key] = (d['decisionId'], channel, actor, action['method'], action['target'])
            elif (any(type(d['target'][k]) is not int for k in ('x','y'))
                  or pending.pop(d['actionId'], None) != (d['decisionId'], channel, actor, d['method'], d['target'])
                  or build in SPILLOVER_BUILDS and d['returnCode'] is None
                  or d['returnCode'] is not None and (type(d['returnCode']) is not int or abs(d['returnCode']) >= 2**53)):
                raise ValueError('baseline attempt')
        elif kind == 'runtime-cpu':
            elapsed, limit = d['elapsedNs'], d['limitNs']
            if (i != len(records)-2 or d['phase'] != 'after-actions' or d['unit'] != 'nanoseconds'
                    or d['limitKind'] != ('first-tick' if tick == 1 else 'ordinary-tick')
                    or type(limit) is not int or type(elapsed) is not int or not 0 < elapsed < limit <= 2**53-1
                    or build in SPILLOVER_BUILDS and limit != (1000000000 if tick == 1 else 100000000)
                    or tick != 1 and elapsed >= min(80000000, 0.8*limit)):
                raise ValueError('baseline CPU')
        elif kind == 'evidence-coverage':
            if (i != len(records)-1 or d['phase'] != 'after-actions' or d['formatVersion'] != 2 or d['closed'] is not True
                    or any(type(d[k]) is not int for k in ('firstSequence','lastSequence','recordCount'))
                    or any(type(v) is not int for v in d['counts'].values())
                    or (d['firstSequence'], d['lastSequence'], d['recordCount']) != (0, i-1, i)
                    or d['coveredTypes'] != kinds or d['counts'] != {**{k:counts.get(k,0) for k in kinds},
                    **{k+'-decisions':len(owned) for k in ('movement','healing','combat')}}):
                raise ValueError('baseline closure')
        elif d['phase'] != 'before-actions' or decisions or d['epoch'] != 1:
            raise ValueError('baseline membership phase')
    if build in SPILLOVER_BUILDS and (counts.get('membership-baseline',0) != int(tick==1)
            or counts.get('membership-change',0) > int(tick!=1)):
        raise ValueError('baseline membership continuity')
    if (pending or not records or records[-1]['type'] != 'evidence-coverage' or counts.get('runtime-cpu') != 1
            or decisions != {(k,i) for i in owned for k in ('movement','healing','combat')}):
        raise ValueError('incomplete baseline decisions')
    return records[-2]['elapsedNs']


def baseline_movement(d, actors, flags, terrain):
    # A moveTo goal does not identify a resolved step or an arrival.
    reason, actions = d['reason'], d['actions']
    actor = actors[d['actorId']]
    parts = actor['activeBodyParts']
    reach = 1 if parts.get('attack') else 3 if parts.get('ranged_attack') else 0
    if reason == 'combat-in-range' and not any(
            not e['my'] and e['hits'] > 0 and gap(actor,e) <= reach for e in actors.values()):
        raise ValueError('baseline combat hold')
    if reason == 'injured-ally-in-range' and (not parts.get('heal') or not any(
            c is not actor and c['my'] and 0 < c['hits'] < c['hitsMax'] and gap(actor,c)<=3 for c in actors.values())):
        raise ValueError('baseline healing hold')
    if reason in ('escort-in-range','escort-approach','escort-fatigue-pause') and not actors[d['actorId']]['activeBodyParts'].get('heal'):
        raise ValueError('baseline escort actor')
    if not actions:
        holds = {'combat-in-range','injured-ally-in-range','escort-in-range','await-local-healer',
                 'await-close-combat-support','healer-retreat-support-hold','occupied-friendly-flag-support-hold'}
        if actions != [] or not (reason in holds and d['outcome'] == 'hold'
                or reason == 'escort-fatigue-pause' and d['outcome'] == 'no-action'):
            raise ValueError('baseline movement hold')
        return
    direct = reason in ('healer-neutral-flag-stall-step','healer-retreat-support-step')
    if len(actions) != 1 or d['outcome'] != 'selected' or actions[0]['method'] != ('move' if direct else 'moveTo'):
        raise ValueError('baseline movement method')
    target = actions[0]['target']
    if any(type(target[k]) is not int or not 0 <= target[k] < 100 for k in ('x','y')):
        raise ValueError('baseline movement coordinates')
    if direct or reason in ('healer-pressure-retreat','ranged-melee-retreat'):
        if (target['kind'] != 'position' or target['id'] is not None or terrain[target['y']][target['x']] == 1
                or not parts.get('ranged_attack' if reason == 'ranged-melee-retreat' else 'heal')
                or max(abs(actor[k]-target[k]) for k in ('x','y')) != 1
                or direct and (actor['fatigue'] or not actor['activeBodyParts'].get('heal')
                               or not actor['activeBodyParts'].get('move'))):
            raise ValueError('baseline movement position')
        return
    if reason in ('flag-fallback','abandoned-ranged-pursuit','rejoin-arrived','rejoin-support-lost','rejoin-timeout'):
        if target['id'] != next(iter(flags)):
            raise ValueError('baseline first flag')
        ref, kind = flags[target['id']], 'score-flag'
    else:
        ref, kind = actors[target['id']], 'creep'
        if reason not in ('combat-approach','injured-ally-approach','escort-approach','melee-rejoin-support') or (
                ref['my'] != (reason != 'combat-approach') or ref['hits'] <= 0 or target['id'] == d['actorId']):
            raise ValueError('baseline movement actor')
        distance = gap(actor,ref)
        if (reason == 'combat-approach' and (not reach or not reach < distance <= 6)
                or reason == 'injured-ally-approach' and (not parts.get('heal') or not 3 < distance <= 5
                                                         or ref['hits'] >= ref['hitsMax'])
                or reason == 'melee-rejoin-support' and (reach != 1 or not ref['activeBodyParts'].get('heal'))):
            raise ValueError('baseline movement range')
    if target['kind'] != kind or (target['x'],target['y']) != (ref['x'],ref['y']):
        raise ValueError('baseline movement target')


def escort_role(parts, role):
    other = 'attack' if role == 'heal' else 'heal'
    return parts.get(role) and parts.get('move') and not parts.get(other) and not parts.get('ranged_attack')


def escort_distance(c, enemies):
    return min((gap(c,e) for e in enemies),default=float('inf'))


def escort_id_ranks(ids, node=None):
    """Rank distinct identities using the planner's default JS comparison."""
    import hashlib, shutil
    if (not 1 <= len(ids) <= 14 or any(not isinstance(i,str) or not 1 <= len(i) <= 128 for i in ids)
            or len(set(ids)) != len(ids)):
        raise ValueError('escort collation roster')
    if node is None:
        # Direct offline policy checks use the test runtime on PATH.
        node = shutil.which('node')
        if not node:
            raise ValueError('missing escort collation runtime')
    else:
        # The foreground runner supplies the executable from its bound plan.
        if not node.is_absolute() or node.is_symlink() or not node.is_file():
            raise ValueError('escort collation executable')
        with node.open('rb') as binary:
            digest = hashlib.file_digest(binary,'sha256').hexdigest()
        if digest != '6f32069480ec14d52b6d7b1f3c7124cfbbc46203abf5ddf5c65b127435f3f329':
            raise ValueError('escort collation runtime pin')
    return _js_escort_ranks(ids,node)


@lru_cache(maxsize=16)
def _js_escort_ranks(ids, node):
    import json, subprocess
    from types import MappingProxyType
    # Equal comparisons must receive the same rank, even for different IDs.
    script = """
const options = new Intl.Collator().resolvedOptions();
if (process.versions.node !== '24.22.1' || process.versions.icu !== '78.3' ||
    options.locale !== 'en-US' || options.collation !== 'default' ||
    options.sensitivity !== 'variant' || options.ignorePunctuation ||
    options.numeric || options.caseFirst !== 'false') throw Error('unsupported escort collation');
const ids = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
const ranks = ids.map(id => ids.filter(other => other.localeCompare(id) < 0).length);
process.stdout.write(JSON.stringify(ranks));
"""
    raw = subprocess.check_output([node,'--no-addons','--input-type=commonjs','-e',script],
                                  input=json.dumps(ids).encode('ascii'),timeout=5,
                                  env={'LC_ALL':'en_US.UTF-8'})
    ranks = json.loads(raw)
    if (not isinstance(ranks,list) or len(ranks) != len(ids)
            or any(type(r) is not int or not 0 <= r < len(ids) for r in ranks)):
        raise ValueError('escort collation result')
    return MappingProxyType(dict(zip(ids,ranks)))


def escort_assignment(friends, enemies, owned, ranks=None):
    if not owned or any(0 < c['hits'] < c['hitsMax'] for c in friends.values()):
        return None
    ready = [c for c in friends.values() if c['hits'] == c['hitsMax'] and not c['fatigue']]
    pairs = []
    for ally in ready:
        threat = escort_distance(ally,enemies)
        if not escort_role(ally['activeBodyParts'],'attack') or threat > 5:
            continue
        for healer in ready:
            distance = gap(healer,ally)
            if escort_role(healer['activeBodyParts'],'heal') and distance <= 5 and escort_distance(healer,enemies) > 3:
                pairs.append((threat,ally['id'],distance,healer['id']))
    if pairs:
        if ranks is None:
            ranks = escort_id_ranks(tuple(friends))
        # min keeps the first pair on full equality, like the stable JS sort.
        def rank(pair):
            threat,ally,distance,healer = pair
            return threat,ranks[ally],distance,ranks[healer]
        _,ally,_,healer = min(pairs,key=rank)
        return healer,ally


def escort_release(pair, friends, enemies, owned, timed_out):
    healer, ally = (friends.get(i) for i in pair)
    if any(0 < c['hits'] < c['hitsMax'] and (c['id'] in pair or healer and gap(c,healer) <= 5)
           for c in friends.values()):
        return 'friendly-injured'
    if not healer or not ally or healer['hits'] <= 0 or ally['hits'] <= 0:
        return 'partner-lost'
    if not escort_role(healer['activeBodyParts'],'heal') or not escort_role(ally['activeBodyParts'],'attack'):
        return 'role-lost'
    if not owned:
        return 'first-flag-lost'
    if timed_out:
        return 'timeout'
    if escort_distance(ally,enemies) > 5:
        return 'engagement-ended'
    if gap(healer,ally) > 5:
        return 'separated'
    if escort_distance(healer,enemies) <= 3:
        return 'healer-exposed'


def escort_history(windows, birth, node=None):
    """Replay the union once in tick order, including any clipped left edges."""
    import json
    seen = {}
    for window in windows:
        previous = 0
        for row in window:
            if type(row['tick']) is not int or row['tick'] <= previous:
                raise ValueError('duplicate or unordered escort tick')
            previous = row['tick']
            snapshot, = row['snapshots']
            value = snapshot['raw'], [r['raw'] for r in row['diagnostics']]
            if seen.setdefault(row['tick'],value) != value:
                raise ValueError('conflicting escort observations')
    ranks = escort_id_ranks(tuple(i for i,own in birth['owners'].items() if own),node)
    history = {}
    for tick,(raw,records) in sorted(seen.items()):
        z = json.loads(raw)
        if z['tick'] != tick:
            raise ValueError('escort observation tick')
        baseline_escort(z,[json.loads(r) for r in records],birth,history,ranks)


ESCORT_LIMIT = 12


def escort_predecessors(history, birth, tick):
    """Possible states immediately before this tick, without reading skipped ticks."""
    previous = history.get('last',0)
    skipped = tick - previous - 1
    if skipped < 0:
        raise ValueError('escort chronology')
    idle = history.get('idle',{'unused'}).copy()
    active = history.get('active',{}).copy()  # pair -> possible assignment ticks
    if not skipped:
        return idle,active

    # A known pair can release in one unseen tick. It can never switch or restart.
    if active:
        idle.add('released')
    if 'unused' in idle:
        owners, roster = birth['owners'], birth['roster']
        alive = history.get('alive',owners.keys())
        if any(not owners[i] for i in alive):
            # Acquisition requires full health, so both original roles must fit.
            # A partner missing now may still have been alive before the gap.
            def candidates(role):
                return [i for i in alive if owners[i] and escort_role(roster[i],role)]
            healers, allies = candidates('heal'), candidates('attack')
            starts = range(max(previous+1,tick-ESCORT_LIMIT),tick)
            for healer in healers:
                for ally in allies:
                    active[healer,ally] = starts
            # Assign and release are separate planner invocations.
            if skipped >= 2 and healers and allies:
                idle.add('released')
    return idle,active


def baseline_escort(z, diagnostics, birth, history, ranks=None):
    """Escort events accompany, but never occupy, numbered closure slots."""
    events = [d for d in diagnostics if d['type'] == 'healer-escort']
    records = [d for d in diagnostics if d['type'] != 'healer-escort']
    decisions = [d for d in records if d['type'] == 'action-decision' and d['reason'].startswith('escort-')]
    friends = {c['id']:c for c in z['creeps'] if c['my']}
    enemies = [c for c in z['creeps'] if not c['my'] and c['hits'] > 0]
    owned = z['flags'][0]['owner'] == 'me'
    tick = z['tick']
    idle,active = escort_predecessors(history,birth,tick)
    living = {c['id'] for c in z['creeps'] if c['hits'] > 0}
    if not living <= history.get('alive',birth['owners'].keys()):
        raise ValueError('baseline actor reappeared')
    if not events:
        # Every active state emits movement or release. Only an idle state
        # without a mandatory assignment can explain silence.
        if 'unused' in idle and escort_assignment(friends,enemies,owned,ranks):
            idle.remove('unused')
        if decisions or not idle:
            raise ValueError('missing escort event')
        history.update(last=tick,alive=living,idle=idle,active={})
        return records
    pair = events[0]['healerId'], events[0]['allyId']
    if pair[0] == pair[1] or any(birth['owners'].get(i) is not True or not escort_role(birth['roster'][i],role)
                                 for i,role in zip(pair,('heal','attack'))):
        raise ValueError('escort birth')
    for event in events:
        if (set(event) != {'type','tick','buildId','phase','event','reason','healerId','allyId','range','targetId','returnCode'}
                or (event['healerId'],event['allyId']) != pair or event['buildId'] != z['buildId']
                or type(event['tick']) is not int or event['tick'] != z['tick']):
            raise ValueError('escort binding')
    first = events[0]
    if first['event'] == 'assign':
        if ('unused' not in idle or pair != escort_assignment(friends,enemies,owned,ranks)
                or len(events) != 2 or first['reason'] != 'local-engagement' or type(first['range']) is not int
                or first['phase'] != 'before-actions' or first['range'] != events[1]['range']
                or first['targetId'] is not None or first['returnCode'] is not None):
            raise ValueError('escort assignment')
        starts = {tick}
    else:
        if pair not in active:
            raise ValueError('escort lifecycle')
        starts = active[pair]
    # Only the observed pair can survive. Evaluate precedence for each possible
    # age, including the final tick when timeout can itself be preempted.
    releases = {start:escort_release(pair,friends,enemies,owned,tick-start == ESCORT_LIMIT)
                for start in starts if tick-start <= ESCORT_LIMIT}
    if first['event'] == 'release':
        if (len(events) != 1 or decisions or first['phase'] != 'before-actions'
                or not first['reason'] or first['reason'] not in releases.values()
                or any(first[k] is not None for k in ('range','targetId','returnCode'))):
            raise ValueError('escort release')
        history.update(last=tick,alive=living,idle={'released'},active={})
        return records
    continuing = {start for start,reason in releases.items() if reason is None}
    if not continuing:
        raise ValueError('missing escort release')
    event = events[-1]
    healer, ally = (friends[i] for i in pair)
    distance = gap(healer,ally)
    mode = 'fatigue-pause' if healer['fatigue'] or ally['fatigue'] else 'hold' if distance <= 2 else 'move-attempt'
    decision, = decisions
    reason = {'move-attempt':'escort-approach','hold':'escort-in-range','fatigue-pause':'escort-fatigue-pause'}[mode]
    attempt = [d for d in records if d['type'] == 'action-attempt' and d['decisionId'] == decision['decisionId']]
    if (len(events) != 1 + (first['event'] == 'assign') or event['event'] != mode or event['phase'] != 'movement'
            or event['reason'] is not None or type(event['range']) is not int or event['range'] != distance
            or decision['actorId'] != pair[0] or decision['channel'] != 'movement' or decision['reason'] != reason
            or len(attempt) != int(mode == 'move-attempt')
            or event['targetId'] != (pair[1] if attempt else None)
            or event['returnCode'] is not None and type(event['returnCode']) is not int
            or event['returnCode'] != (attempt[0]['returnCode'] if attempt else None)
            or attempt and attempt[0]['target']['id'] != pair[1]):
        raise ValueError('escort movement')
    history.update(last=tick,alive=living,idle=set(),active={pair:continuing})
    return records
