"""Versioned entry point over the unchanged, byte-pinned installed slot runner."""
from pathlib import Path
import hashlib,json,sys,runpy

def review_middle(b,m):
 """Reuse pinned public auditors; no private-policy or alternate transport."""
 h=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
 execution=json.loads((b.parent/'execution-record.json').read_text())
 assert h(b.parent/'manifest.json')==execution['manifestSha256']
 assert m.get('evaluationMode')=='diagnostic' and m.get('diagnosticMiddle') is True
 assert sys.argv[1:]==['1','middle']
 slot=execution['slots'][0];assert slot['slot']==1 and slot['phase']=='inactive-awaiting-independent-review'
 s=b/'slot01';transport=json.loads((s/'transport.json').read_text())
 assert transport['matchId']==slot['replayId'] and transport['shutdown']=='ticket-release-acknowledged-and-child-exit-confirmed'
 duration=transport['terminalMetadata']['identity']['duration'];assert duration==slot['terminalUI']['ticks']
 assert transport['reviewWindows']['middle']==[151,min(400,duration-1)] and 152<=duration<=2000
 for row in transport['requests']:assert h(s/'source'/row['file'])==row['sha256']
 def helper(name):
  paths=[Path(p) for p in m['reviewHelpers'] if Path(p).name==name]
  assert len(paths)==1 and h(paths[0])==m['reviewHelpers'][str(paths[0])]
  return paths[0]
 for name in ['audit-focus.py','audit-healing.py','birth-roster.py']:helper(name)
 raid=helper('review-raid.py');shared={}
 exec(compile(raid.read_text().split("if sys.argv[1:]==['--self-test']:")[0],str(raid),'exec'),shared)
 detour=b.parent/'audit-detour.py';pairfile=b.parent/'audit-paired-retreat.py';travel=b.parent/'audit-melee-travel.py'
 for p in [detour,pairfile,travel]:assert h(p)==m['reviewHelpers'][str(p)]
 module=runpy.run_path(str(travel))
 opening=json.loads((s/'review/observations.json').read_text());observations=json.loads((s/'review-middle/observations.json').read_text())
 report=json.loads((s/'review-middle/report.json').read_text());mapcheck=json.loads((s/'map-check-middle.json').read_text());opening_map=json.loads((s/'map-check.json').read_text())
 initial=[t for t in opening['ticks'] if t['tick']==1];assert len(initial)==1 and len(initial[0]['snapshots'])==1
 birthstate=json.loads(initial[0]['snapshots'][0]['raw']);assert birthstate['tick']==1
 birth=runpy.run_path(str(helper('birth-roster.py')))['derive'](birthstate,slot['expectedBuild'])
 scouts={c['id'] for c in birthstate['creeps'] if c['my'] is True and not any(c['activeBodyParts'].get(k) for k in ['attack','ranged_attack','heal'])};assert len(scouts)==2
 full=runpy.run_path(str(detour))['augment_audit'](shared['audit_frame'],slot['expectedBuild'])
 pair=module['versioned_pair_audit'](runpy.run_path(str(pairfile))['audit_pair'],slot['expectedBuild'],mapcheck,slot['replayId'])
 travel_audit=module['versioned_travel_audit'](module['audit_travel'],slot['expectedBuild'],mapcheck,slot['replayId'])
 tactics=runpy.run_path(str(helper('audit-healing.py')))['check_tactics']
 def audit_frame(z,records,previous,maprows):
  ownership=[] if all(c['id'] in birth['owners'] and c['my']==birth['owners'][c['id']] for c in z['creeps']) else ['middle-birth-owner']
  healing,_=tactics(z,records,birth['roster'],True,True,slot['expectedBuild'])
  return ownership+full(z,records,scouts,maprows)+pair(z,records,slot['expectedBuild'],birth,previous)+travel_audit(z,records,slot['expectedBuild'],birth)+healing
 result=module['audit_middle_window'](observations,opening,report,mapcheck,opening_map,duration,slot['expectedBuild'],slot['replayId'],audit_frame,shared['audit_lifecycle'])
 (s/'middle-metrics.json').write_text(json.dumps(result,indent=2)+'\n')
 print(json.dumps({k:result[k] for k in ['matchId','build','selectedTicks','contextTick','diagnosticTicks','issues','observableAcceptance','ordinaryCpuMaxMs']},indent=2))
 # Completed negative evidence is returned to the guarded collector as invalid;
 # unexpected/malformed verifier failures raise and remain an unknown stage.

b=Path(__file__).resolve().parent
m=json.loads((b.parent/'manifest.json').read_text())
source=Path(m['legacyReviewSlot'])
assert source.is_absolute()
raw=source.read_bytes()
assert hashlib.sha256(raw).hexdigest()==m['reviewHelpers'][str(source)]
if len(sys.argv)>2 and sys.argv[2]=='middle':
 review_middle(b,m)
 raise SystemExit(0)
text=raw.decode('utf8')
anchor=" travelaudit=runpy.run_path(str(travelfile))['audit_travel']"
assert text.count(anchor)==1
replacement=anchor+"\n pairaudit=runpy.run_path(str(travelfile))['versioned_pair_audit'](pairaudit,slot['expectedBuild'],json.loads((s/'map-check.json').read_text()),slot['replayId'])"
replacement+="\n travelaudit=runpy.run_path(str(travelfile))['versioned_travel_audit'](travelaudit,slot['expectedBuild'],json.loads((s/'map-check.json').read_text()),slot['replayId'])"
try:
 exec(compile(text.replace(anchor,replacement),str(source),'exec'),globals())
except SystemExit as done:
 # Preserve the pinned runner's exit decision; only successful audited metrics
 # receive the independently validated exercise count. Never count failed proof.
 if done.code in [None,0] and kind in ['opening','tail']:
  metrics_file=s/('metrics.json' if kind=='opening' else 'tail-metrics.json')
  metrics=json.loads(metrics_file.read_text())
  assert metrics['matchId']==slot['replayId'] and not metrics['issues'] and metrics['observableAcceptance']
  rejoin_module=runpy.run_path(str(travelfile))
  if slot['expectedBuild']==rejoin_module['UNSUPPORTED_REJOIN_BUILD']:
   # Bind spent healer identities across the two already selected windows. The
   # unobserved middle is not fetched or presented as a complete lifecycle.
   selected={}
   for row in opening['ticks']:
    if 1<=row['tick']<=min(150,slot['terminalUI']['ticks']-1) and len(row['snapshots'])==1:
     selected[row['tick']]=json.loads(row['snapshots'][0]['raw'])
   for tick,state in states.items():
    assert tick not in selected or selected[tick]==state,'rejoin-window-state-mismatch'
    selected[tick]=state
   rejoin_issues=rejoin_module['unsupported_rejoin_lifecycle'](selected,birth,slot['expectedBuild'])
   assert not rejoin_issues,('unsupported-rejoin-lifecycle',rejoin_issues)
  metrics['urgentPairHandoffTicks']=len(pairaudit.urgent_ticks)
  metrics['quietRangedConstraintTicks']=len(travelaudit.changed_ticks)
  metrics['occupiedFlagApproachTickIds']=sorted(travelaudit.occupied_ticks)
  metrics['occupiedFlagApproachTicks']=len(travelaudit.occupied_ticks)
  metrics['scoutTwoStepRetentionTickIds']=sorted(travelaudit.scout_retention2_ticks)
  metrics['scoutTwoStepRetentionTicks']=len(travelaudit.scout_retention2_ticks)
  metrics['armyFieldTickIds']=sorted(travelaudit.army_field_ticks)
  metrics['armyFieldTicks']=len(travelaudit.army_field_ticks)
  metrics['quietHealerEscapeHoldTickIds']=sorted(travelaudit.quiet_healer_hold_ticks)
  metrics['quietHealerEscapeHoldTicks']=len(travelaudit.quiet_healer_hold_ticks)
  metrics['unsupportedEscapeRejoinTickIds']=sorted(travelaudit.unsupported_rejoin_ticks)
  metrics['unsupportedEscapeRejoinTicks']=len(travelaudit.unsupported_rejoin_ticks)
  metrics['unarmedContestApproachTickIds']=sorted(travelaudit.unarmed_approach_ticks)
  metrics['unarmedContestApproachTicks']=len(travelaudit.unarmed_approach_ticks)
  metrics_file.write_text(json.dumps(metrics,indent=2)+'\n')
 raise
