from pathlib import Path
import runpy,json,copy
import sys
p=Path(__file__).resolve().parents[2]
f=json.loads(Path(sys.argv[1]).read_text());build=f['snapshot']['buildId'];audit=runpy.run_path(str(p/'tools/arena-evaluation-audit.py'))['audit_travel'];derive=runpy.run_path('/Users/zoltanka/.local/share/pain-and-gain-evidence/healing-redistribution-runtime-20261028-e87al_nn/live-preparation/birth-roster.py')['derive'];birth=derive(f['snapshot'],build);passed=[]
assert not audit(f['snapshot'],f['records'],build,birth);passed.append('actual real-loop four-pair frame')
def actor(z,n):return z['creeps'][z['flagRaid']['meleeTravel']['pairs'][0][n]]
def decision(z,r,n):return next(x for x in r if x.get('type')=='action-decision' and x.get('channel')=='movement' and x['actorId']==actor(z,n)['id'])
def negative(name,change,required=None):
 z=copy.deepcopy(f['snapshot']);r=copy.deepcopy(f['records']);b=copy.deepcopy(birth);change(z,r,b);issues=audit(z,r,build,b);assert issues,name
 if required:assert required in issues,(name,issues)
 passed.append(name)
negative('build mismatch',lambda z,r,b:z.update(buildId='bad'))
negative('inactive certificate',lambda z,r,b:z['flagRaid'].update(phase='finished'))
negative('extra field',lambda z,r,b:z['flagRaid']['meleeTravel'].update(extra=True))
negative('slot bounds',lambda z,r,b:z['flagRaid']['meleeTravel']['pairs'].append([0,99]))
negative('duplicate follower',lambda z,r,b:z['flagRaid']['meleeTravel']['pairs'].append(z['flagRaid']['meleeTravel']['pairs'][0]))
negative('enemy member',lambda z,r,b:actor(z,1).update(my=False))
negative('dead member',lambda z,r,b:actor(z,0).update(hits=0))
negative('weak healer',lambda z,r,b:actor(z,0).update(hits=1))
negative('missing birth',lambda z,r,b:b['roster'].pop(actor(z,0)['id']))
negative('nominal hybrid',lambda z,r,b:b['roster'][actor(z,0)['id']].update(attack=1))
negative('ranged follower',lambda z,r,b:b['roster'][actor(z,1)['id']].update(ranged_attack=1))
negative('damaged heal parts',lambda z,r,b:actor(z,0)['activeBodyParts'].update(heal=0))
negative('owned mask',lambda z,r,b:z['flagRaid'].update(ownedMask=0))
negative('evading member',lambda z,r,b:z['flagRaid'].update(evadingMask=1<<z['flagRaid']['meleeTravel']['pairs'][0][0]))
negative('contest overlap',lambda z,r,b:z['flagRaid'].update(contest={'members':z['flagRaid']['meleeTravel']['pairs'][0]}))
negative('missing action decision',lambda z,r,b:r.remove(decision(z,r,1)))
negative('duplicate action decision',lambda z,r,b:r.append(copy.deepcopy(decision(z,r,1))))
negative('opaque route',lambda z,r,b:decision(z,r,1)['actions'][0].update(method='moveTo'))
negative('partial support failure',lambda z,r,b:decision(z,r,1)['actions'][0].update(target={'x':44,'y':50}),'travel-independent-support')
negative('incapable movement',lambda z,r,b:actor(z,1).update(fatigue=1))
negative('boolean coordinate',lambda z,r,b:decision(z,r,1)['actions'][0].update(target={'x':True,'y':50}))
negative('malformed pair',lambda z,r,b:z['flagRaid']['meleeTravel'].update(pairs=[None]))
for key,cap in {'links':196,'supportChecks':336}.items():
 for val in [-1,True,cap+1]:negative('work '+key+' '+str(val),lambda z,r,b,k=key,v=val:z['flagRaid']['meleeTravel']['work'].update({k:v}))
# Public hold substitution is safe for all four independent outcomes.
for mask in range(4):
 z=copy.deepcopy(f['snapshot']);r=copy.deepcopy(f['records'])
 for n in [0,1]:
  if not mask&(1<<n):decision(z,r,n).update(actions=[],reason='flag-raid-route-hold')
 assert not audit(z,r,build,birth);passed.append('independent hold outcome '+str(mask))

for key,cap in {'cells':2304,'nodes':1600,'edges':12800,'goalNeighbours':8,'routeNeighbours':16,'neighbours':32,'supportPairs':256}.items():
 for val in [-1,True,cap+1]:negative('passage work '+key+' '+str(val),lambda z,r,b,k=key,v=val:z['flagRaid']['meleeTravel']['passage']['work'].update({k:v}))
negative('passage unknown field',lambda z,r,b:z['flagRaid']['meleeTravel']['passage'].update(extra=True))
negative('passage status',lambda z,r,b:z['flagRaid']['meleeTravel']['passage'].update(status='accepted'))
negative('passage reason',lambda z,r,b:z['flagRaid']['meleeTravel']['passage'].update(reason='unknown'))
negative('passage goal owned',lambda z,r,b:z['flags'][z['flagRaid']['meleeTravel']['passage']['goal']].update(owner='me'))
negative('passage invalid goal',lambda z,r,b:z['flagRaid']['meleeTravel']['passage'].update(goal=True))
negative('passage duplicate member',lambda z,r,b:z['flagRaid']['meleeTravel']['passage'].update(members=[0,3,3]))
negative('passage pair binding',lambda z,r,b:z['flagRaid']['meleeTravel']['passage'].update(members=[0,3,7]))
negative('passage missing target',lambda z,r,b:z['flagRaid'].update(armyTargets=[]))
negative('passage zero nodes',lambda z,r,b:z['flagRaid']['meleeTravel']['passage']['work'].update(nodes=0,edges=0))
negative('passage work relation',lambda z,r,b:z['flagRaid']['meleeTravel']['passage']['work'].update(edges=1))
print(json.dumps({'passed':len(passed),'cases':passed,'scope':'synthetic, intact real-loop birth and configured passage frame'},indent=2))
