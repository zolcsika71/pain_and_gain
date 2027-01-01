"""Offline diagnostic policy and stream regressions. Run with Python 3 and Node."""
from copy import deepcopy
import hashlib
import json
import tempfile
from pathlib import Path
import runpy
import subprocess
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
audit = runpy.run_path(str(ROOT / 'tools/arena-evaluation-audit.py'))
features = audit['diagnostic_features']
raid = audit['diagnostic_raid']
build = audit['BASELINE_BUILD']
published = '451ae1694e49a0344ac59ab0e1fdb616fe0e90cae9f1c5feba147dbff4722ffb'
current = '5e806d0945af2310d19007f33b35bf36008a19ec5edf1f43a8adcbde395c2e8e'
review = runpy.run_path(str(ROOT / 'tools/arena-evaluation-review.py'))


class Activation(unittest.TestCase):
    def test_unknown_profile_is_not_a_disabled_profile(self):
        for config in (b'', b'export const flagRaidExperiment = false;',
                       b'export const flagRaidExperiment = true;',
                       b'export const flagRaidExperiment = null;'):
            with self.subTest(config=config), self.assertRaises(ValueError):
                features(config, build)

    def test_runtime_cannot_be_substituted(self):
        with self.assertRaises(ValueError):
            features((ROOT/'src/config.js').read_bytes(), '0'*64)

    def test_disabled_means_absent(self):
        raid({}, False, False)
        for field in ('flagRaid', 'detour'):
            for value in (None, {}, {'phase':'active'}):
                with self.subTest(field=field,value=value), self.assertRaises(ValueError):
                    raid({field:value}, False, False)

    def test_enabled_raid_requires_active_record(self):
        for z in ({}, {'flagRaid':None}, {'flagRaid':{}}, {'flagRaid':{'phase':'disabled'}}):
            for detour in (True,False):
                with self.subTest(z=z,detour=detour), self.assertRaises(ValueError):
                    raid(z, True, detour)

    def test_raid_without_detour(self):
        z = {'flagRaid':{'phase':'active','contest':{'phase':'travel'}}}
        raid(z, True, False)
        for value in (None, {}, {'status':'planned'}):
            z['flagRaid']['contest']['detour'] = value
            with self.subTest(value=value), self.assertRaises(ValueError):
                raid(z, True, False)

    def test_contradictory_or_missing_switch(self):
        for switches in ((False,True),(None,False),(True,None),(0,0)):
            with self.subTest(switches=switches), self.assertRaises(ValueError):
                raid({}, *switches)


class EscortOrdering(unittest.TestCase):
    def choose(self, allies, healers):
        friends = {}
        for role, positions in [('attack', allies), ('heal', healers)]:
            for name,x,y in positions:
                friends[name] = dict(id=name,x=x,y=y,hits=200,hitsMax=200,fatigue=0,
                                     activeBodyParts={'move':1,role:1})
        return audit['escort_assignment'](friends,[dict(x=15,y=10)],True)

    def test_both_id_ties_in_both_input_orders(self):
        for first,second in [('healer_a','healer_b'),('healer_1','healer2'),('healer_a','Healer_b'),
                             ('10','2'),('a-b','ab'),('é','z')]:
            for left,right in [(first,second),(second,first)]:
                with self.subTest(role='healer',ids=(left,right)):
                    self.assertEqual(self.choose([('m',12,10)],[(left,9,10),(right,9,11)]),(first,'m'))
                with self.subTest(role='ally',ids=(left,right)):
                    self.assertEqual(self.choose([(left,12,10),(right,12,11)],[('h',9,10)]),('h',first))

    def test_equivalent_ids_keep_planner_iteration_order(self):
        for first,second in [('é','e\u0301'),('e\u0301','é')]:
            with self.subTest(first=first):
                self.assertEqual(self.choose([('m',12,10)],[(first,9,10),(second,9,11)]),(first,'m'))
                self.assertEqual(self.choose([(first,12,10),(second,12,11)],[('h',9,10)]),('h',first))

    def test_equivalent_allies_fall_through_to_distance_and_healer(self):
        self.assertEqual(self.choose([('é',12,10),('e\u0301',12,11)],[('h',10,13)]),('h','e\u0301'))
        self.assertEqual(self.choose([('é',12,10),('e\u0301',12,11)],
                                     [('z',11,9),('a',11,12)]),('a','e\u0301'))

    def test_distance_precedence_with_competing_pairs(self):
        self.assertEqual(self.choose([('a',11,10),('z',12,11)],[('x',8,9),('y',10,12)]),('y','z'))
        self.assertEqual(self.choose([('a',12,10),('z',12,11)],[('h',10,13)]),('h','a'))
        self.assertEqual(self.choose([('m',12,10)],[('a',8,10),('z',10,11)]),('z','m'))

    def test_roster_bound_and_equivalence_preserve_identity(self):
        rank = audit['escort_id_ranks']
        for ids in [(),('x','x'),('',),(None,),('x'*129,),tuple(map(str,range(15)))]:
            with self.subTest(ids=ids), self.assertRaises(ValueError):
                rank(ids)
        ids = ('é','e\u0301','x'*128,"'\n\\") + tuple(map(str,range(10)))
        ranks = rank(ids)
        self.assertEqual(set(ranks),set(ids))
        self.assertEqual(ranks['é'],ranks['e\u0301'])
        with self.assertRaises(TypeError):
            ranks['é'] = 1

    def test_foreground_runtime_pin_before_execution(self):
        with patch.object(subprocess,'check_output') as execute:
            for path in [Path('node'),ROOT/'src/main.mjs']:
                with self.subTest(path=path), self.assertRaisesRegex(ValueError,'escort collation'):
                    audit['escort_id_ranks'](('a','b'),path)
            execute.assert_not_called()

    def test_collation_errors_never_fall_back_to_python_order(self):
        for raw in [b'[]',b'{}',b'[0,2]',b'[0,true]',b'[1,0,1]',b'bad']:
            with self.subTest(raw=raw), patch.object(subprocess,'check_output',return_value=raw):
                with self.assertRaises(ValueError):
                    audit['escort_id_ranks'](('left','right'))
        with patch.object(subprocess,'check_output',side_effect=subprocess.TimeoutExpired('node',5)):
            with self.assertRaises(subprocess.TimeoutExpired):
                audit['escort_id_ranks'](('left','right'))


class Escort(unittest.TestCase):
    def setUp(self):
        self.z = dict(tick=40,buildId=build,flags=[dict(owner='me')],creeps=[
            dict(id='h',x=1,y=1,fatigue=0,my=True,hits=200,hitsMax=200,activeBodyParts={'heal':1,'move':1}),
            dict(id='a',x=2,y=2,fatigue=0,my=True,hits=200,hitsMax=200,activeBodyParts={'attack':1,'move':1}),
            dict(id='e',x=5,y=5,my=False,hits=100)])
        self.birth = dict(owners={'h':True,'a':True,'e':False},
                          roster={'h':{'heal':1,'move':1},'a':{'attack':1,'move':1},'e':{'move':1}})
        self.history = {}
        self.assign = dict(type='healer-escort',tick=40,buildId=build,event='assign',phase='before-actions',
                           healerId='h',allyId='a',reason='local-engagement',range=1,targetId=None,returnCode=None)
        self.hold = dict(self.assign,event='hold',phase='movement',reason=None)
        self.decision = dict(type='action-decision',channel='movement',actorId='h',reason='escort-in-range')

    def check(self, *rows):
        return audit['baseline_escort'](self.z,rows,self.birth,self.history)

    def test_typed_events_do_not_consume_closure_slots(self):
        self.assertEqual(self.check(self.assign,self.decision,self.hold),[self.decision])
        self.z['tick'] += 1
        self.z['flags'][0]['owner'] = 'neutral'
        self.assertEqual(self.check(dict(self.assign,tick=41,event='release',reason='first-flag-lost',range=None)),[])

    def test_no_invented_start_at_tail_boundary(self):
        self.assertEqual(self.check(self.decision,self.hold),[self.decision])
        self.assertNotIn('start',self.history)
        self.z['tick'] += 1
        with self.assertRaises(ValueError):
            self.check()

    def test_reject_missing_event_id_substitution_and_sequence(self):
        for rows in ([self.decision], [self.assign,self.decision],
                     [self.decision,dict(self.hold,allyId='foreign')],
                     [self.decision,dict(self.hold,sequence=0)]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                self.history = {}
                self.check(*rows)

    def assign_at(self,tick):
        self.z['tick'] = tick
        self.check(dict(self.assign,tick=tick),self.decision,dict(self.hold,tick=tick))

    def release_at(self,tick,reason):
        self.z['tick'] = tick
        self.check(dict(self.assign,tick=tick,event='release',reason=reason,range=None))

    def test_assignment_requires_owned_flag_and_safe_healthy_roles(self):
        for edit in (lambda z:z['flags'][0].update(owner='neutral'),
                     lambda z:z['creeps'][1].update(hits=199),
                     lambda z:z['creeps'][0].update(fatigue=1),
                     lambda z:z['creeps'][1]['activeBodyParts'].update(heal=1),
                     lambda z:z['creeps'][0]['activeBodyParts'].update(move=0),
                     lambda z:z['creeps'][2].update(x=4,y=4),
                     lambda z:z['creeps'][2].update(x=8)):
            self.setUp()
            edit(self.z)
            with self.subTest(edit=edit), self.assertRaises(ValueError):
                self.assign_at(4)

    def test_required_assignment_and_ranking(self):
        self.z['tick'] = 1
        with self.assertRaisesRegex(ValueError,'missing escort'):
            self.check()
        self.z['creeps'].append(dict(self.z['creeps'][1],id='b',x=3,y=3))
        self.birth['owners']['b'] = True
        self.birth['roster']['b'] = dict(self.birth['roster']['a'])
        with self.assertRaisesRegex(ValueError,'assignment'):
            self.assign_at(4)

    def test_false_releases_and_exact_timeout(self):
        for reason in ('friendly-injured','partner-lost','first-flag-lost','engagement-ended'):
            self.setUp()
            self.assign_at(4)
            with self.subTest(reason=reason), self.assertRaisesRegex(ValueError,'escort release'):
                self.release_at(16,reason)
        self.setUp()
        self.assign_at(4)
        with self.assertRaises(ValueError):
            self.release_at(15,'timeout')
        self.release_at(16,'timeout')
        with self.assertRaisesRegex(ValueError,'assignment'):
            self.assign_at(151)

    def test_release_precedence(self):
        for reason in ('friendly-injured','partner-lost','role-lost','first-flag-lost'):
            self.setUp()
            self.assign_at(4)
            self.z['flags'][0]['owner'] = 'enemy'
            healer,ally,_ = self.z['creeps']
            if reason != 'first-flag-lost':
                healer['activeBodyParts']['move'] = 0
            if reason in ('friendly-injured','partner-lost'):
                ally['hits'] = 0
            if reason == 'friendly-injured':
                healer['hits'] -= 1
            with self.subTest(reason=reason):
                self.release_at(16,reason)

    def test_first_or_continuing_at_middle(self):
        self.assign_at(151)
        self.setUp()
        self.assign_at(145)
        for tick in range(146,152):
            self.z['tick'] = tick
            self.check(self.decision,dict(self.hold,tick=tick))
        self.release_at(157,'timeout')

    def test_gap_cannot_restore_availability_or_extend_timeout(self):
        self.assign_at(399)
        self.z['tick'] = 510
        self.check()  # A release could have occurred in the gap.
        with self.assertRaises(ValueError):
            self.assign_at(511)
        self.setUp()
        self.assign_at(399)
        self.z['tick'] = 510
        with self.assertRaises(ValueError):
            self.check(self.decision,dict(self.hold,tick=510))

    def test_overlap_coalesces_only_matching_observations(self):
        def row(tick,*events):
            return dict(tick=tick,snapshots=[dict(raw=json.dumps(dict(self.z,tick=tick)))],
                        diagnostics=[dict(raw=json.dumps(dict(d,tick=tick))) for d in events])
        start = row(4,self.assign,self.decision,self.hold)
        end = row(16,dict(self.assign,event='release',range=None,reason='timeout'))
        audit['escort_history']([[end],[start,end],[start]],self.birth)
        with self.assertRaisesRegex(ValueError,'conflicting'):
            audit['escort_history']([[start,end],[row(16)]],self.birth)
        with self.assertRaisesRegex(ValueError,'assignment'):
            audit['escort_history']([[row(151,self.assign,self.decision,self.hold)],[start,end]],self.birth)

    def unused_through(self,tick):
        self.z['flags'][0]['owner'] = 'neutral'
        for t in range(1,tick+1):
            self.z['tick'] = t
            self.check()
        self.z['flags'][0]['owner'] = 'me'

    def test_one_missing_tick_cannot_hide_both_assignment_and_release(self):
        self.unused_through(400)
        self.z['tick'] = 402
        with self.assertRaisesRegex(ValueError,'missing escort event'):
            self.check()

    def test_one_missing_tick_allows_first_assignment_or_continuation(self):
        self.unused_through(400)
        self.assign_at(402)
        self.release_at(414,'timeout')
        self.setUp()
        self.unused_through(400)
        self.z['tick'] = 402
        self.check(self.decision,dict(self.hold,tick=402))
        self.release_at(413,'timeout')

    def test_clipped_release_must_be_due(self):
        self.unused_through(400)
        with self.assertRaisesRegex(ValueError,'escort release'):
            self.release_at(402,'timeout')
        self.setUp()
        self.unused_through(400)
        self.z['flags'][0]['owner'] = 'enemy'
        self.release_at(402,'first-flag-lost')
        self.z['flags'][0]['owner'] = 'me'
        with self.assertRaisesRegex(ValueError,'assignment'):
            self.assign_at(500)

    def test_clipped_release_requires_both_birth_roles(self):
        for i,parts in [('h',{'move':1}),('h',{'heal':1}),('a',{'move':1}),
                        ('a',{'attack':1,'move':1,'ranged_attack':1}),
                        ('h',{'heal':1,'move':1,'attack':1})]:
            self.setUp()
            self.birth['roster'][i] = parts
            self.z['creeps'][int(i=='a')]['activeBodyParts'] = parts
            self.unused_through(400)
            with self.subTest(actor=i,parts=parts), self.assertRaisesRegex(ValueError,'escort birth'):
                self.release_at(402,'role-lost')

    def test_clipped_release_can_lose_function_or_partner_after_assignment(self):
        for reason in ('friendly-injured','partner-lost','role-lost'):
            self.setUp()
            self.unused_through(400)
            self.z['flags'][0]['owner'] = 'neutral'
            if reason == 'partner-lost':
                self.z['creeps'].pop(1)
            else:
                self.z['creeps'][0]['activeBodyParts'].pop('heal')
                if reason == 'friendly-injured':
                    self.z['creeps'][0]['hits'] = 100
            with self.subTest(reason=reason):
                self.release_at(402,reason)

    def test_two_missing_ticks_can_hide_final_release_but_never_reuse(self):
        self.unused_through(400)
        self.z['tick'] = 403
        self.check()
        with self.assertRaisesRegex(ValueError,'assignment'):
            self.assign_at(404)

    def test_unobserved_usage_is_optional_until_constrained(self):
        self.unused_through(400)
        self.z.update(tick=403)
        self.z['flags'][0]['owner'] = 'neutral'
        self.check()
        self.z['flags'][0]['owner'] = 'me'
        self.assign_at(404)

    def test_single_skips_do_not_accumulate_into_a_hidden_lifecycle(self):
        self.unused_through(400)
        self.z['flags'][0]['owner'] = 'neutral'
        self.z['tick'] = 402
        self.check()
        self.z['flags'][0]['owner'] = 'me'
        self.z['tick'] = 404
        with self.assertRaisesRegex(ValueError,'missing escort event'):
            self.check()

    def test_clipped_timeout_respects_previous_movement_and_latest_start(self):
        self.unused_through(400)
        self.z['tick'] = 413
        self.check(self.decision,dict(self.hold,tick=413))
        self.release_at(414,'timeout')
        self.setUp()
        self.unused_through(400)
        self.z['tick'] = 403
        self.check(self.decision,dict(self.hold,tick=403))
        self.z['tick'] = 414
        with self.assertRaises(ValueError):
            self.check(self.decision,dict(self.hold,tick=414))

    def test_previous_loss_excludes_hidden_assignment(self):
        self.z['creeps'].pop(1)
        self.unused_through(400)
        with self.assertRaises(ValueError):
            self.release_at(402,'partner-lost')

    def test_known_pair_can_release_in_one_gap_but_cannot_restart(self):
        self.assign_at(400)
        self.z['tick'] = 402
        self.check()
        with self.assertRaisesRegex(ValueError,'assignment'):
            self.assign_at(403)

    def test_long_gap_is_bounded_and_timeout_does_not_override_injury(self):
        self.unused_through(400)
        self.z['tick'] = 1950
        self.check(self.decision,dict(self.hold,tick=1950))
        self.assertEqual(self.history['active'][('h','a')],set(range(1939,1950)))
        self.z['creeps'][1]['hits'] -= 1
        with self.assertRaisesRegex(ValueError,'escort release'):
            self.release_at(1951,'timeout')
        self.release_at(1951,'friendly-injured')


class OrdinaryHealing(unittest.TestCase):
    """Observable tick-40 layouts. Only the pinned single-actor choices are inputs."""
    def setUp(self):
        def actor(i,x,y,loss=0):
            return dict(id=i,x=x,y=y,my=True,hits=1200-loss,hitsMax=1200,
                        activeBodyParts={'heal':6} if i.startswith('h') else {'ranged_attack':6})
        self.z = dict(flags=[],creeps=[actor('a',82,52,80),actor('b',80,52,67),actor('h1',83,52),
                      actor('h2',81,51),actor('h3',83,51),dict(actor('enemy',78,55),my=False,
                      activeBodyParts={'move':6,'ranged_attack':6})])
        self.ordinary = dict(a=None,b=None,h1=('heal','a'),h2=('heal','a'),h3=('heal','a'))
        self.calls = [('h1','a',0),('h3','a',0),('h2','b',0)]
        self.modifier = 1

    def stream(self):
        rows = []
        for i,j,rc in [('a',None,None),('b',None,None),*self.calls]:
            action = dict(actionId=i+'#0',method='heal',target=dict(id=j))
            rows.append(dict(type='action-decision',channel='healing',actorId=i,decisionId=i,actions=[action] if j else []))
            if j:
                rows.append(dict(type='action-attempt',channel='healing',actorId=i,decisionId=i,returnCode=rc,**action))
            rows.append(dict(type='action-decision',channel='combat',actorId=i,actions=[]))
        return rows

    def check(self,rows=None):
        roster = {c['id']:c['activeBodyParts'] for c in self.z['creeps']}
        return audit['ordinary_healing'](self.z,self.stream() if rows is None else rows,roster,self.ordinary,
                {'h1','h2','h3'},lambda i,a:(72 if a[0]=='heal' else 24)*self.modifier,self.modifier,str)

    def test_stationary_donor_floor_and_order(self):
        order,actions,reasons = self.check()
        self.assertEqual(order[-1],'h2')
        self.assertEqual(actions['h2'],('heal','b'))
        self.assertEqual(reasons['h2'],'healing-redistribution')
        self.calls[1:] = reversed(self.calls[1:])
        with self.assertRaisesRegex(ValueError,'order'):
            self.check()

    def test_donor_requires_accepted_cover_even_when_deferred(self):
        for rc in (-9,None,False):
            self.calls[0] = ('h1','a',rc)
            self.calls[2] = ('h2','b',0)
            with self.subTest(rc=rc), self.assertRaisesRegex(ValueError,'choice'):
                self.check()
            self.calls[2] = ('h2','a',0)
            self.assertEqual(self.check()[2]['h2'],'injured-ally-in-range')

    def test_donor_threat_modifier_and_motion(self):
        # 144 support covers 80 deficit + 60 ranged, but not another 10.
        self.z['creeps'][-1]['activeBodyParts']['ranged_attack'] += 1
        with self.assertRaises(ValueError):
            self.check()
        self.setUp()
        self.modifier = .75
        with self.assertRaises(ValueError):
            self.check()
        self.setUp()
        for i in ('a','b','h1','h2'):
            with self.subTest(mover=i), self.assertRaises(ValueError):
                self.check([dict(channel='movement',type='action-attempt',actorId=i,returnCode=-9),*self.stream()])

    def test_attempt_binding(self):
        rows = self.stream()
        rows[5]['actionId'] = 'h2#0'
        with self.assertRaisesRegex(ValueError,'attempt order'):
            self.check(rows)
        with self.assertRaisesRegex(ValueError,'after movement'):
            self.check([*self.stream(),dict(channel='movement',type='action-decision')])
        rows = self.stream()
        rows[5],rows[6] = rows[6],rows[5]
        with self.assertRaisesRegex(ValueError,'attempt order'):
            self.check(rows)

    def covered(self):
        a,b,h1,h2,h3,_ = self.z['creeps']
        a.update(hits=1136)
        b.update(hits=1200)
        h1.update(x=80)
        h2.update(y=52,hits=1128)
        h3.update(x=30)
        self.ordinary.update(h1=('heal','h2'),h2=('heal','h2'),h3=None)
        self.calls = [('h1','h2',0),('h2','a',0),('h3',None,None)]

    def test_covered_self_requires_accepted_direct_call(self):
        self.covered()
        self.assertEqual(self.check()[2]['h2'],'injured-ally-in-range')
        self.calls[0] = ('h1','h2',-9)
        with self.assertRaisesRegex(ValueError,'choice'):
            self.check()
        self.calls[1] = ('h2','h2',0)
        self.assertEqual(self.check()[2]['h2'],'self-heal')

    def test_covered_self_remaining_deficit_and_modifier(self):
        self.covered()
        self.z['creeps'][3]['hits'] = 1116
        self.check()  # 84 missing, 72 scheduled, 12 remaining.
        self.z['creeps'][3]['hits'] -= 1
        with self.assertRaises(ValueError):
            self.check()
        self.covered()
        self.modifier = .75
        with self.assertRaises(ValueError):
            self.check()

    def test_covered_self_requires_strictly_more_useful_weapon_target(self):
        self.covered()
        self.z['creeps'][3]['hits'] = 1116
        self.z['creeps'][0]['hits'] = 1188
        with self.assertRaises(ValueError):
            self.check()
        self.covered()
        self.z['creeps'][0]['activeBodyParts'] = {'move':6}
        with self.assertRaises(ValueError):
            self.check()


class BaselineStream(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        # Exercise the actual logger's action IDs, CPU measurement and closure.
        source = """
          import {createReplayEvidenceLogger} from './src/debug/replay-evidence.js';
          const logger=createReplayEvidenceLogger({runtimeBuildId:process.argv[1]});
          logger.beginTick(40);
          const move={method:'moveTo',targetKind:'score-flag',target:{id:'f',x:10,y:15}};
          const d=logger.recordActionDecision({actorId:'a',phase:'movement',channel:'movement',
              outcome:'selected',reason:'flag-fallback',actions:[move]});
          logger.recordActionAttempt(d,0,move,0);
          for(const [channel,reason] of [['healing','no-functioning-heal'],['combat','no-functioning-weapon']])
              logger.recordActionDecision({actorId:'a',phase:'tactics',channel,outcome:'no-action',reason,actions:[]});
          logger.recordCpuSample({limitKind:'ordinary-tick',elapsedNs:1234,limitNs:20000000});
          logger.closeTick();
        """
        cls.output = subprocess.check_output(['node','--input-type=module','-e',source,build],cwd=ROOT,text=True)
        cls.terrain = [[0]*100 for _ in range(100)]

    def setUp(self):
        self.z = dict(tick=40,type='game-state',phase='before-actions',buildId=build,selectedFlagId='f',
                      creeps=[dict(id='a',my=True,x=1,y=1,activeBodyParts={'move':1})],
                      flags=[dict(id='f',x=10,y=15)])
        self.ds = [json.loads(row) for row in self.output.splitlines()]

    def check(self):
        return audit['baseline_actions'](self.z,self.ds,build,self.terrain)

    def reject(self, edits):
        for edit in edits:
            self.setUp()
            edit(self.z,self.ds)
            with self.subTest(edit=edit), self.assertRaises((ValueError, KeyError, TypeError)):
                self.check()

    def test_ordinary_goal_and_no_raid(self):
        self.assertEqual(self.check(),1234)

    def test_conflicting_movement_and_tactics(self):
        self.reject([lambda z,d: d[0].update(reason='flag-raid-route-step'),
                     lambda z,d: d[0].update(reason='escort-approach'),
                     lambda z,d: d[2].update(reason='healing-redistribution'),
                     lambda z,d: d[3].update(reason='ranged-focus'),
                     lambda z,d: d[0].update(detour={}),
                     lambda z,d: d[0]['actions'][0].update(method='move'),
                     lambda z,d: d[0]['actions'][0]['target'].update(x=11),
                     lambda z,d: d[1].update(returnCode=True)])

    def test_identity(self):
        self.reject([lambda z,d: z.update(buildId='0'*64),
                     lambda z,d: d[0].update(buildId='0'*64),
                     lambda z,d: z['creeps'][0].update(my=False),
                     lambda z,d: z['creeps'].append(dict(z['creeps'][0])),
                     lambda z,d: d[1].update(actorId='other'),
                     lambda z,d: d[1].update(actionId='40:1#0')])

    def test_cpu_limits(self):
        self.reject([lambda z,d: d[-2].update(elapsedNs=16000000),
                     lambda z,d: d[-2].update(limitNs=1000000000,elapsedNs=80000000),
                     lambda z,d: d[-2].update(elapsedNs=True),
                     lambda z,d: d[-2].update(limitKind='first-tick'),
                     lambda z,d: d[-2].update(unit='milliseconds'),
                     lambda z,d: d.pop(-2)])

    def test_required_coverage(self):
        self.reject([lambda z,d: d.pop(), lambda z,d: d.pop(1), lambda z,d: d.pop(2),
                     lambda z,d: d[-1].update(closed=False),
                     lambda z,d: d[-1]['counts'].update({'action-attempt':0}),
                     lambda z,d: d[1].update(sequence=0),
                     lambda z,d: d[-1].update(lastSequence=99)])


class ProfileBindings(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.profile = self.root/'trial'
        self.pins = {}
        for src in (ROOT/'src').rglob('*'):
            if src.suffix not in ('.js','.mjs') or 'typings' in src.parts:
                continue
            name = src.relative_to(ROOT).as_posix()
            path = self.root/name
            path.parent.mkdir(parents=True,exist_ok=True)
            data = src.read_bytes()
            path.write_bytes(data)
            self.pins[name] = hashlib.sha256(data).hexdigest()
        pair = ('src/config.js','src/debug/build-id.js')
        for name in pair:
            target = self.profile/name
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes((self.root/name).read_bytes())
        self.variant = dict(build=current,workspace=str(self.root),profiles=str(self.profile),
                            pins=self.pins,inactivePins=self.pins.copy(),profilePins={k:self.pins[k] for k in pair})
        self.manifest = dict(variants={'meleeTravel':{'build':current}},workspace=str(self.root),
                             trialBindings=self.pins,runtimeBindings=self.variant['inactivePins'])

    def check(self):
        return audit['diagnostic_activation'](self.variant,self.manifest,current)

    def test_exact_profiles_and_runtime(self):
        self.assertEqual(len(self.pins),44)
        self.assertEqual(self.check(),(False,False))
        config = (self.root/'src/config.js').read_bytes()
        for identity in (build,published,current):
            self.assertEqual(features(config,identity),(False,False))
            for change in (config+b' ',config.replace(b'Experiment = true',b'Experiment = false'),
                           config.replace(b'adaptiveCombatPositioningExperiment = false',
                                          b'adaptiveCombatPositioningExperiment = true')):
                with self.assertRaises(ValueError):
                    features(change,identity)
        for unknown in (None,current[:12],current.upper(),'0'*64):
            with self.assertRaises(ValueError):
                features(config,unknown)

    def test_changed_source_even_with_updated_pins(self):
        name = 'src/loop.js'
        path = self.root/name
        path.write_bytes(path.read_bytes()+b' ')
        with self.assertRaisesRegex(ValueError,'restoration'):
            self.check()
        self.pins[name] = self.variant['inactivePins'][name] = hashlib.sha256(path.read_bytes()).hexdigest()
        with self.assertRaisesRegex(ValueError,'build mismatch'):
            self.check()

    def test_generated_module_must_match_even_when_repinned(self):
        name = 'src/debug/build-id.js'
        path = self.profile/name
        path.write_text(path.read_text().replace(current,build))
        self.pins[name] = self.variant['profilePins'][name] = hashlib.sha256(path.read_bytes()).hexdigest()
        with self.assertRaisesRegex(ValueError,'build mismatch'):
            self.check()

    def test_no_missing_extra_or_linked_source(self):
        p = self.root/'src/main.mjs'
        data = p.read_bytes()
        p.unlink()
        with self.assertRaises(ValueError):
            self.check()
        p.symlink_to(ROOT/'src/main.mjs')
        with self.assertRaises(ValueError):
            self.check()
        p.unlink()
        p.write_bytes(data)
        self.variant['inactivePins']['src/stale.js'] = '0'*64
        with self.assertRaises(ValueError):
            self.check()

    def test_reservation_and_trial_must_agree(self):
        self.manifest['variants']['meleeTravel']['build'] = build
        with self.assertRaises(ValueError):
            self.check()


class CurrentStream(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        raw = subprocess.check_output(['node','tests/fixtures/ordinary-diagnostics.mjs'],
                                      cwd=ROOT,input='{"count":5}',text=True)
        cls.frames = {}
        for d in map(json.loads,raw.splitlines()):
            cls.frames.setdefault(d['tick'],[]).append(d)

    def setUp(self):
        self.frames = deepcopy(type(self).frames)
        self.z = {n:next(d for d in ds if d['type']=='game-state') for n,ds in self.frames.items()}
        self.birth = dict(owners={c['id']:c['my'] for c in self.z[1]['creeps']},
                          roster={c['id']:c['activeBodyParts'] for c in self.z[1]['creeps']})
        self.terrain = [[0]*100 for _ in range(100)]

    def check(self,tick):
        z = self.z[tick]
        ds = [d for d in self.frames[tick] if 'sequence' in d]
        self.assertEqual(audit['baseline_actions'](z,ds,current,self.terrain),1234567)
        heals = {c['id']:None for c in z['creeps'] if c['my']}
        if tick == 5:
            heals['c9'] = ('rangedHeal','c0')
        return audit['ordinary_combat'](z,ds,heals)

    def window(self):
        return [dict(tick=n,snapshots=[dict(raw=json.dumps(self.z[n]))],
                     diagnostics=[dict(raw=json.dumps(d)) for d in self.frames[n]
                                  if 'sequence' in d or d['type']=='healer-escort']) for n in self.frames]

    def test_current_loop_spillover_and_escort_lifecycle(self):
        self.assertEqual([self.check(n)['spilloverShots'] for n in self.frames],[0,1,1,1,1])
        self.assertEqual([d['event'] for ds in self.frames.values() for d in ds if d['type']=='healer-escort'],
                         ['assign','move-attempt','fatigue-pause','hold','release'])
        audit['escort_history']([self.window()],self.birth)
        actions = [d for d in self.frames[5] if d.get('channel')=='healing' and d.get('actions')]
        self.assertEqual([(a['method'],a['target']['id']) for d in actions for a in d['actions']],[('rangedHeal','c0')])

    def test_accepted_damage_required_for_redirect(self):
        first = next(d for d in self.frames[2] if d['type']=='action-attempt' and d['channel']=='combat')
        first['returnCode'] = -9
        with self.assertRaisesRegex(ValueError,'combat choice'):
            self.check(2)

    def test_partial_finisher_requires_accepted_damage_and_no_pending_weapon(self):
        z = self.z[2]
        actors = z['creeps']
        actors[0].update(x=19,y=20)
        actors[4].update(x=20,y=23)
        actors[15].update(x=20,y=22,hits=90,activeBodyParts={'move':1})
        for actor in actors[6:9]:
            actor.update(hits=100,activeBodyParts={'move':1})
        def replay():
            lines = subprocess.check_output(['node','tests/fixtures/ordinary-diagnostics.mjs'],
                cwd=ROOT,input=json.dumps(dict(frames=[self.z[1],z])),text=True)
            self.frames[2] = [d for d in map(json.loads,lines.splitlines()) if d['tick']==2]
            self.z[2] = next(d for d in self.frames[2] if d['type']=='game-state')
            return self.check(2)['spilloverShots']
        self.assertEqual(replay(),1)
        actors[6].update(hits=1200,activeBodyParts={'move':6,'ranged_attack':6})
        self.assertEqual(replay(),0)
        actors[6].update(hits=100,activeBodyParts={'move':1})
        z['returns'] = {'c4':{'rangedAttack':-9}}
        # A failed first shot leaves a whole shot available.
        self.assertEqual(replay(),1)
        actors[15]['hits'] = 50
        self.assertEqual(replay(),0)

    def test_healing_must_match_reconstructed_choice_and_attempt(self):
        z = self.z[5]
        records = [d for d in self.frames[5] if 'sequence' in d]
        baseline = {c['id']:None for c in z['creeps'] if c['my']}
        baseline['c9'] = ('rangedHeal','c0')
        def verify():
            return audit['ordinary_healing'](z,records,self.birth['roster'],baseline,{'c9','c10','c11'},
                                             lambda i,a:24,1,str)
        self.assertEqual(verify()[1],baseline)
        d = next(d for d in records if d.get('channel')=='healing' and d.get('actions'))
        attempt = records[records.index(d)+1]
        attempt['target']['id'] = 'c1'
        with self.assertRaisesRegex(ValueError,'attempt order'):
            verify()
        d['actions'][0]['target']['id'] = 'c1'
        with self.assertRaisesRegex(ValueError,'healing choice'):
            verify()

    def test_contradictory_target_even_with_matching_attempt(self):
        ds = self.frames[2]
        d = next(d for d in ds if d.get('reason')=='ranged-spillover')
        target = dict(id='c14',kind='creep',x=20,y=20)
        d['actions'][0]['target'] = ds[ds.index(d)+1]['target'] = target
        with self.assertRaisesRegex(ValueError,'combat target'):
            self.check(2)

    def test_invalid_cpu_closure_and_movement(self):
        for kind,change in [('runtime-cpu',dict(elapsedNs=80000000)),('runtime-cpu',dict(limitNs=20000000)),
                            ('evidence-coverage',dict(firstSequence=False)),('action-attempt',dict(returnCode=None)),
                            ('action-decision',dict(reason='injured-ally-approach'))]:
            self.setUp()
            next(d for d in self.frames[2] if d['type']==kind).update(change)
            with self.subTest(change=change), self.assertRaises(ValueError):
                self.check(2)
        self.setUp()
        next(d for d in self.frames[1] if d['type']=='runtime-cpu')['limitNs']=100000000
        with self.assertRaises(ValueError):
            self.check(1)

    def test_unordered_duplicate_or_contradictory_escort(self):
        rows = self.window()
        for invalid in [rows[::-1],rows+[rows[-1]]]:
            with self.assertRaises(ValueError):
                audit['escort_history']([invalid],self.birth)
        next(d for d in self.frames[5] if d['type']=='healer-escort')['reason']='timeout'
        with self.assertRaises(ValueError):
            audit['escort_history']([self.window()],self.birth)


class EvidenceBinding(unittest.TestCase):
    def setUp(self):
        self.match = 'a'*24
        self.key = '1/0/https://arena.screeps.com/api/game/'+self.match+'/log/2'
        checksum = hashlib.sha256(b'{}\n').hexdigest()
        self.logs = {self.key:dict(end=2,file='log',sha256='b'*64,validation=dict(mapChecksums=[checksum]))}
        self.map = json.dumps(dict(type='map-state',formatVersion=1,tick=1,buildId=current,
                                   phase='before-actions',map={}))
        self.raw = json.dumps(dict(type='game-state',tick=1,buildId=current))
        self.line = json.dumps(dict(type='runtime-cpu',tick=1,buildId=current))
        self.data = json.dumps({'1':'\n'.join([self.map,self.raw,self.line])})
        row = dict(tick=1,snapshots=[dict(source=self.key,raw=self.raw)],
                   diagnostics=[dict(source=self.key,type='runtime-cpu',raw=self.line)])
        coverage = dict(completeTicks=[1],firstTick=1,lastTick=1,missingClosures=[],gaps=[],
                        duplicateRecordIds=[],conflicts=[],correlationIssues=[])
        provenance = dict(inputSha256='b'*64,decodedInputSha256='b'*64,
                          representation='decoded-console-json',presentIntegrity='input-byte-pin-matched')
        self.obs = dict(sources=[dict(key=self.key,**provenance)],ticks=[row],
                        gaps=[],conflicts=[],diagnosticCoverage=coverage)
        self.report = dict(status='extracted',identification=dict(replayId=self.match),
                           buildVerification=dict(status='matching',observed=[dict(key=self.key,buildId=current)]),
                           extraction=dict(status='complete',artifact='observations.json',sha256='c'*64,
                                           firstTick=1,lastTick=1,gaps=[],conflicts=[],coverage=coverage),
                           responses=[dict(key=self.key,sha256='b'*64,inputProvenance=provenance)])

    def verify(self):
        # This isolates extraction provenance. Full channel checks run on CurrentStream.
        return review['ordinary_window'](self.obs,self.report,'c'*64,[1,1],self.logs,
                                        Path('.'),lambda path,pin:self.data,self.match,current)

    def test_exact_rows_and_repeated_wire_record(self):
        self.assertEqual(self.verify(),self.obs['ticks'])
        for duplicate in (self.line,self.raw,self.map):
            self.data=json.dumps({'1':'\n'.join([self.map,self.raw,self.line,duplicate])})
            with self.assertRaises(ValueError):
                self.verify()

    def test_map_binding_and_snapshot_order(self):
        for lines in ([self.raw,self.line],[self.map,self.line,self.raw],
                      [self.map.replace('{}','{"other":1}'),self.raw,self.line]):
            self.data=json.dumps({'1':'\n'.join(lines)})
            with self.assertRaises(ValueError):
                self.verify()

    def test_incomplete_duplicated_or_substituted_observation(self):
        for change in (lambda o:o['ticks'].clear(),lambda o:o['ticks'].extend(o['ticks']),
                       lambda o:o['ticks'][0]['diagnostics'].clear(),
                       lambda o:o['ticks'][0]['snapshots'][0].update(source='other'),
                       lambda o:o['sources'][0].update(inputSha256='e'*64),
                       lambda o:o['sources'][0].update(decodedInputSha256='d'*64),
                       lambda o:o['sources'][0].update(presentIntegrity='unknown'),
                       lambda o:o['diagnosticCoverage'].update(completeTicks=[])):
            self.setUp()
            change(self.obs)
            with self.assertRaises(ValueError):
                self.verify()

    def test_wrong_report_match_build_or_extraction(self):
        for key,change in [('identification',dict(replayId='b'*24)),('extraction',dict(sha256='a'*64)),
                           ('buildVerification',dict(observed=[dict(key=self.key,buildId=build)]))]:
            self.setUp()
            self.report[key].update(change)
            with self.assertRaises(ValueError):
                self.verify()

    def test_duplicate_keys_and_invalid_numbers(self):
        for wire in ('{"tick":1,"tick":1}','{"v":NaN}','{"v":Infinity}'):
            with self.assertRaises(ValueError):
                review['strict_json'](wire)


class OrdinaryMetadata(unittest.TestCase):
    def setUp(self):
        own = dict(userId='a',username='own',codeId='first',version=0)
        other = dict(userId='b',username='other',codeId='second',version=2)
        self.plan = dict(account=dict(id='a',username='own',codeId='first',codeVersion=0),arenaId='arena')
        self.slot = dict(replayId='game',terminalUI=dict(ticks=12,result='Victory'),
                         opponentVerified=dict(username='other',version=2))
        self.game = dict(_id='game',status='finished',meta=dict(ticks=12),usersCode=['first','second'],
                         firstPlayerIndex=0,hasReplay=True,result=dict(winner=1))
        self.envelope = dict(_id='game',arena='arena',user='a',game=self.game,
                             users=[dict(_id='b',username='other'),dict(_id='a',username='own')],
                             codes=[dict(_id='second',user='b',version=2),dict(_id='first',user='a',version=0)])
        self.identity = dict(matchId='game',status='finished',duration=12,hasReplay=True,
                             players=[own,other],ownSlot='player1')
        self.transport = dict(terminalMetadata=dict(identity=self.identity,meta=dict(ticks=12),
                              result=self.game['result'],endedAt=None),opponentBinding=deepcopy(other))

    def check(self, validation=None):
        review['ordinary_metadata'](dict(ok=1,game=self.envelope),dict(identity=validation or self.identity),
                                    self.transport,self.slot,self.plan)

    def test_winner_uses_code_order_for_both_physical_slots(self):
        for first in (0,1):
            if first:
                self.identity['players'].reverse()
                self.identity['ownSlot'] = 'player2'
            self.game['firstPlayerIndex'] = first
            for winner,result in [(1,'Victory'),(0,'Defeat'),(0.5,'Draw')]:
                self.game['result']['winner'] = winner
                self.slot['terminalUI']['result'] = result
                self.check()
                self.slot['terminalUI']['result'] = 'Defeat' if result == 'Victory' else 'Victory'
                with self.assertRaisesRegex(ValueError,'outcome'):
                    self.check()

    def test_raw_player_and_code_conflicts(self):
        for target,change in [
                (self.envelope['users'][0],dict(_id='a')), (self.envelope['users'][1],dict(username='wrong')),
                (self.envelope['codes'][0],dict(_id='first')), (self.envelope['codes'][0],dict(user='a')),
                (self.envelope['codes'][0],dict(version=3)), (self.envelope['codes'][1],dict(version=False)),
                (self.envelope,dict(user='b')), (self.envelope,dict(meta=dict(ticks=13))),
                (self.game,dict(usersCode=['first','first'])), (self.game,dict(firstPlayerIndex=True)),
                (self.game,dict(firstPlayerIndex=1)), (self.game['result'],dict(winner=True)),
                (self.plan['account'],dict(username='other')), (self.plan['account'],dict(codeVersion=2)),
                (self.identity,dict(ownSlot='player2')), (self.identity['players'][0],dict(version=False)),
                (self.transport['opponentBinding'],dict(codeId='first')),
                (self.slot['opponentVerified'],dict(version=1))]:
            with self.subTest(change=change), patch.dict(target,change), self.assertRaises(ValueError):
                self.check()
        with self.assertRaises(ValueError):
            self.check(dict(self.identity,ownSlot='player2'))

    def test_planned_boolean_version_cannot_match_numeric_reservation(self):
        opponent = dict(username='other',version=1)
        with tempfile.TemporaryDirectory() as tmp, patch('sys.argv',['review-slot.py','1','opening']):
            root = Path(tmp).resolve()
            job = root/'jobs/game01'
            job.mkdir(parents=True)
            def put(path, data):
                raw = json.dumps(data).encode()
                path.write_bytes(raw)
                return hashlib.sha256(raw).hexdigest()
            manifest = dict(workspace=str(root),diagnosticMiddle=True,opponent=opponent)
            slot = dict(self.slot,slot=1,phase='inactive-awaiting-independent-review',
                        opponentVerified=opponent,sourceRestored='original')
            put(job/'execution-record.json',dict(starts=1,sourceChanged=False,slots=[slot],
                manifestSha256=put(job/'manifest.json',manifest)))
            current_job = dict(id=job.name,variant='baseline',opponent=opponent,phase='collecting',
                               source=str(root/'src'),terminalUI=slot['terminalUI'],matchId=slot['replayId'])
            plan = dict(mode='diagnostic',originalSource='original',adapter=dict(diagnosticMiddle=True),
                        jobs=[dict(current_job,opponent=dict(opponent,version=True))])
            put(root/'state.json',dict(jobs=[current_job],current=job.name,sourceRestored=True,
                                        planHash=put(root/'plan.json',plan)))
            with self.assertRaisesRegex(ValueError,'diagnostic reservation'):
                review['diagnostic_review'](job/'execution',manifest,'opening')

    def test_invalid_version_even_if_all_copies_agree(self):
        for version in (None,False,0,-1,'2',2**53):
            self.envelope['codes'][0]['version'] = version
            self.identity['players'][1]['version'] = version
            self.transport['opponentBinding']['version'] = version
            self.slot['opponentVerified']['version'] = version
            with self.assertRaises(ValueError):
                self.check()

    def test_system_opponent_without_version(self):
        self.envelope['users'][0]['username'] = 'System'
        self.envelope['codes'][0]['version'] = None
        for binding in (self.identity['players'][1],self.transport['opponentBinding'],self.slot['opponentVerified']):
            binding.update(username='System',version=None)
        self.check()
        for binding in (self.envelope['codes'][0],self.identity['players'][1],self.transport['opponentBinding']):
            del binding['version']
        self.check()


class OrdinaryCheckpoint(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name).resolve()/'checkpoint.json'
        self.expected = dict(enabledBuild=current,manifest='manifest.json',manifestSha256='a'*64,
                             replayId='game',completedAt='2026-01-01T00:01:00.000Z')
        self.raw = (json.dumps(self.expected,indent=2)+'\n').encode()
        self.path.write_bytes(self.raw)
        self.request = dict(checkpoint=str(self.path),completionRecordedAt=self.expected['completedAt'])
        self.bound = dict(self.request,checkpointSource=str(self.path),checkpoint=deepcopy(self.expected),
                          checkpointSha256=hashlib.sha256(self.raw).hexdigest())

    def check(self):
        def pin(path,digest):
            data = path.read_bytes()
            if path.resolve() != path or hashlib.sha256(data).hexdigest() != digest:
                raise ValueError('pin')
            return data
        review['ordinary_checkpoint'](self.request,self.bound,self.path,self.expected,pin)

    def test_file_binds_exact_bytes_source_and_contents(self):
        self.check()
        for change in (dict(checkpointSha256='0'*64),dict(checkpointSource='elsewhere'),
                       dict(checkpoint=dict(self.expected,manifestSha256='b'*64))):
            with patch.dict(self.bound,change), self.assertRaises(ValueError):
                self.check()
        self.path.write_bytes(self.raw+b' ')
        with self.assertRaises(ValueError):
            self.check()
        self.path.unlink()
        with self.assertRaises(ValueError):
            self.check()

    def test_rebound_file_must_match_reservation(self):
        for field in self.expected:
            checkpoint = dict(self.expected,**{field:'wrong'})
            data = json.dumps(checkpoint).encode()
            self.path.write_bytes(data)
            self.bound.update(checkpoint=checkpoint,checkpointSha256=hashlib.sha256(data).hexdigest())
            with self.subTest(field=field), self.assertRaises(ValueError):
                self.check()

    def test_another_file_cannot_replace_the_slot_checkpoint(self):
        other = self.path.with_name('other.json')
        other.write_bytes(self.raw)
        self.request.update(checkpoint=str(other))
        self.bound.update(checkpointSource=str(other))
        with self.assertRaises(ValueError):
            self.check()

    def test_inline_uses_pinned_request_and_transport_time(self):
        self.path.unlink()
        self.request['checkpoint'] = deepcopy(self.expected)
        self.bound = deepcopy(self.request)
        self.check()
        self.bound['checkpoint']['completedAt'] = 'later'
        with self.assertRaises(ValueError):
            self.check()
        self.request['checkpoint']['completedAt'] = 'later'
        with self.assertRaises(ValueError):
            self.check()
        self.request.update(checkpoint=self.expected,completionRecordedAt='later')
        self.bound = deepcopy(self.request)
        with self.assertRaises(ValueError):
            self.check()


if __name__ == '__main__':
    unittest.main()
