"""Generated middle-window checks. Optional arguments enable exact-loop fixture IO.

python3.12 FILE [explicit-generated-bundle.json explicit-helper-plan.json]
No real capture, cache discovery, network, or gameplay strength claim.
"""
from pathlib import Path
import copy, hashlib, json, runpy, subprocess, sys, tempfile, unittest

ROOT = Path(__file__).resolve().parents[2]
AUDIT = runpy.run_path(str(ROOT / 'tools/arena-evaluation-audit.py'))
middle = AUDIT['audit_middle_window']
OPTIONAL = sys.argv[1:]
sys.argv[1:] = []
BUILD = 'a' * 64
MATCH = '1' * 24


def checksum(value):
    return hashlib.sha256((json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=False) + '\n').encode()).hexdigest()


def observed(z, records):
    return {'tick': z['tick'], 'snapshots': [{'raw': json.dumps(z)}],
            'diagnostics': [{'raw': json.dumps(r)} for r in records]}


def observations(ticks):
    return {'ticks': ticks, 'gaps': [], 'conflicts': [],
            'diagnosticCoverage': {'completeTicks': [t['tick'] for t in ticks],
                                   'missingClosures': [], 'gaps': [], 'conflicts': [], 'correlationIssues': []}}


def fixture():
    def frame(tick):
        z = {'buildId': BUILD, 'tick': tick, 'phase': 'before-actions', 'creeps': [],
             'flags': [{'id': 'flag', 'owner': 'me', 'scorePerTick': 5, 'x': 20, 'y': 30}],
             'flagRaid': {'phase': 'active', 'reason': 'generated'}}
        return observed(z, [{'buildId': BUILD, 'tick': tick, 'type': 'runtime-cpu',
                             'limitKind': 'ordinary-tick', 'elapsedNs': 1000000, 'limitNs': 100000000}])
    terrain = {'terrain': {'rows': [[0] * 100 for _ in range(100)]}}
    check = {'matchId': MATCH, 'map': terrain, 'checksum': checksum(terrain), 'rows': [], 'ordinaryConsole': []}
    return {'observation': observations([frame(151), frame(152)]), 'opening': observations([frame(150)]),
            'report': {'status': 'extracted'}, 'map_check': check, 'opening_map': copy.deepcopy(check),
            'duration': 153, 'expected_build': BUILD, 'match_id': MATCH,
            'frame_audit': lambda *args: [], 'lifecycle_audit': lambda *args: []}


def state_change(tick, change):
    z = json.loads(tick['snapshots'][0]['raw']); change(z)
    tick['snapshots'][0]['raw'] = json.dumps(z)


def record_change(tick, change):
    r = json.loads(tick['diagnostics'][0]['raw']); change(r)
    tick['diagnostics'][0]['raw'] = json.dumps(r)


class MiddleAudit(unittest.TestCase):
    def test_context_is_passed_but_does_not_count_as_middle_sample(self):
        f = fixture(); frames = []; lifecycle = []
        f['frame_audit'] = lambda z, r, previous, rows: frames.append((z['tick'], previous['tick'])) or []
        f['lifecycle_audit'] = lambda states, records: lifecycle.append((list(states), list(records))) or []
        record_change(f['opening']['ticks'][0], lambda r: r.update(elapsedNs=90000000))
        result = middle(**f)
        self.assertTrue(result['observableAcceptance']); self.assertEqual(result['diagnosticTicks'], 2)
        self.assertEqual(result['selectedTicks'], [151, 152]); self.assertEqual(result['contextTick'], 150)
        self.assertEqual(result['ordinaryCpuMaxMs'], 1)
        self.assertEqual(frames, [(151, 150), (152, 151)])
        self.assertEqual(lifecycle, [([150, 151, 152], [150, 151, 152])])
        self.assertFalse(any(k.endswith('ExerciseTicks') or k == 'armyFieldTicks' for k in result))

    def test_observed_ownership_change_uses_consecutive_context(self):
        f = fixture(); state_change(f['observation']['ticks'][0], lambda z: z['flags'][0].update(owner='enemy'))
        state_change(f['observation']['ticks'][1], lambda z: z['flags'][0].update(owner='enemy'))
        result = middle(**f)
        self.assertEqual(result['flagChanges'], [{'tick': 151, 'flag': 'flag', 'scorePerTick': 5, 'from': 'me', 'to': 'enemy'}])
        self.assertEqual(result['rows'][0]['enemyIncomeRate'], 5)

    def test_full_frame_and_lifecycle_failures_remain_invalid(self):
        for callback in ['frame_audit', 'lifecycle_audit']:
            with self.subTest(callback=callback):
                f = fixture(); f[callback] = lambda *args: ['retained-full-audit-failure']
                result = middle(**f); self.assertFalse(result['observableAcceptance']); self.assertTrue(result['issues'])

    def test_flag_identity_and_immutable_properties_cannot_change(self):
        changes = {
            'removed flag': lambda z: z['flags'].clear(),
            'missing flag ID': lambda z: z['flags'][0].pop('id'),
            'new flag ID': lambda z: z['flags'][0].update(id='new'),
            'extra flag': lambda z: z['flags'].append({**z['flags'][0], 'id': 'extra'}),
            'duplicate flag ID': lambda z: z['flags'].append(copy.deepcopy(z['flags'][0])),
            'changed score': lambda z: z['flags'][0].update(scorePerTick=4),
            'changed x': lambda z: z['flags'][0].update(x=21),
            'changed y': lambda z: z['flags'][0].update(y=31),
            'missing x': lambda z: z['flags'][0].pop('x'),
            'missing y': lambda z: z['flags'][0].pop('y'),
        }
        for name, change in changes.items():
            for index in [0, 1]:
                with self.subTest(change=name, tick=151+index):
                    f = fixture(); state_change(f['observation']['ticks'][index], change)
                    with self.assertRaises((ValueError, KeyError)): middle(**f)
        f = fixture()
        state_change(f['opening']['ticks'][0], lambda z: z['flags'].append(copy.deepcopy(z['flags'][0])))
        with self.assertRaisesRegex(ValueError, 'duplicate flag identity'): middle(**f)

    def test_cpu_stop_and_malformed_samples_are_invalid(self):
        for value in [80000000, 80000001, 0, -1, True, '1000000', float('inf')]:
            with self.subTest(elapsed=value):
                f = fixture(); record_change(f['observation']['ticks'][0], lambda r: r.update(elapsedNs=value))
                self.assertFalse(middle(**f)['observableAcceptance'])
        for change in [lambda t: t.update(diagnostics=[]),
                       lambda t: t['diagnostics'].append(copy.deepcopy(t['diagnostics'][0])),
                       lambda t: record_change(t, lambda r: r.update(limitKind='first-tick')),
                       lambda t: record_change(t, lambda r: r.update(limitNs=100000001))]:
            with self.subTest(change=change):
                f = fixture(); change(f['observation']['ticks'][0]); self.assertFalse(middle(**f)['observableAcceptance'])

    def test_missing_or_unbound_coverage_rejects(self):
        changes = [lambda f: f['observation']['ticks'].pop(),
                   lambda f: f['observation']['ticks'].reverse(),
                   lambda f: f['observation']['ticks'].append(copy.deepcopy(f['observation']['ticks'][0])),
                   lambda f: f['observation']['diagnosticCoverage']['completeTicks'].pop(),
                   lambda f: f['observation']['diagnosticCoverage']['gaps'].append(151),
                   lambda f: f['observation']['diagnosticCoverage']['correlationIssues'].append('missing'),
                   lambda f: f['observation']['gaps'].append(151),
                   lambda f: f['observation']['conflicts'].append(151),
                   lambda f: f['opening']['ticks'].clear(),
                   lambda f: f['opening']['ticks'].append(copy.deepcopy(f['opening']['ticks'][0])),
                   lambda f: f['report'].update(status='incomplete'),
                   lambda f: state_change(f['observation']['ticks'][0], lambda z: z.update(buildId='b' * 64)),
                   lambda f: state_change(f['opening']['ticks'][0], lambda z: z.update(buildId='b' * 64)),
                   lambda f: record_change(f['observation']['ticks'][0], lambda r: r.update(buildId='b' * 64)),
                   lambda f: state_change(f['observation']['ticks'][0], lambda z: z.update(tick=149)),
                   lambda f: state_change(f['observation']['ticks'][0], lambda z: z.update(phase='after-actions')),
                   lambda f: f['observation']['ticks'][0]['snapshots'].append(copy.deepcopy(f['observation']['ticks'][0]['snapshots'][0]))]
        for change in changes:
            with self.subTest(change=change):
                f = fixture(); change(f)
                with self.assertRaises((ValueError, KeyError, TypeError)): middle(**f)

    def test_map_and_duration_bindings_reject(self):
        changes = [lambda f: f['map_check'].update(matchId='2' * 24),
                   lambda f: f['map_check'].update(checksum='f' * 64),
                   lambda f: f['opening_map'].update(checksum='f' * 64),
                   lambda f: f['map_check']['map']['terrain']['rows'][0].pop(),
                   lambda f: f.update(duration=151), lambda f: f.update(duration=2001),
                   lambda f: f.update(duration=True)]
        for change in changes:
            with self.subTest(change=change):
                f = fixture(); change(f)
                with self.assertRaises((ValueError, KeyError, TypeError)): middle(**f)

    def test_unreviewed_console_is_invalid(self):
        f = fixture(); f['map_check']['ordinaryConsole'] = [{'raw': 'engine error'}]
        self.assertFalse(middle(**f)['observableAcceptance'])


def generated_runner_checks(bundle_path, plan_path):
    """Exact actual-loop frames through the production middle thin runner.

    Synthesizes IO envelopes/maps from named generated frames. It does not claim
    real HTTP transport, parser extraction, engine actions or Arena CPU.
    """
    bundle = json.loads(bundle_path.read_text()); plan = json.loads(plan_path.read_text())
    assert bundle['kind'] == 'Generated actual configured-loop transport qualification, not real gameplay'
    assert bundle['actualConsecutiveLoopCalls'] == 152 and bundle['selectedTicks'] == [1, 150, 151, 152]
    frames = {f['gameState']['tick']: f for f in bundle['frames']}
    assert set(frames) == {1, 150, 151, 152}
    assert all(f['actualLoopStepsExecuted'] == t for t, f in frames.items())
    helpers = plan['adapter']['reviewHelpers']
    for name in ['audit-focus.py', 'audit-healing.py', 'birth-roster.py', 'review-raid.py']:
        matches = [Path(p) for p in helpers if Path(p).name == name]; assert len(matches) == 1
        assert hashlib.sha256(matches[0].read_bytes()).hexdigest() == helpers[str(matches[0])]
    with tempfile.TemporaryDirectory(prefix='pag-middle-generated-') as tmp:
        base = Path(tmp).resolve(); execution = base / 'execution'; slot = execution / 'slot01'; slot.mkdir(parents=True)
        runner = execution / 'review-slot.py'; runner.write_bytes((ROOT / 'tools/arena-evaluation-review.py').read_bytes())
        manifest = {'legacyReviewSlot': plan['adapter']['legacyReviewSlot'], 'reviewHelpers': copy.deepcopy(helpers),
                    'evaluationMode': 'diagnostic', 'diagnosticMiddle': True}
        for name in ['audit-detour.py', 'audit-paired-retreat.py']:
            source = Path(plan['adapter']['auditRoot']) / name; raw = source.read_bytes()
            assert hashlib.sha256(raw).hexdigest() == plan['adapter']['auditPins'][name]
            target = base / name; target.write_bytes(raw); manifest['reviewHelpers'][str(target)] = hashlib.sha256(raw).hexdigest()
        travel = base / 'audit-melee-travel.py'; travel.write_bytes((ROOT / 'tools/arena-evaluation-audit.py').read_bytes())
        manifest['reviewHelpers'][str(travel)] = hashlib.sha256(travel.read_bytes()).hexdigest()
        manifest_raw = json.dumps(manifest).encode(); (base / 'manifest.json').write_bytes(manifest_raw)
        record = {'manifestSha256': hashlib.sha256(manifest_raw).hexdigest(), 'slots': [{'slot': 1,
                  'phase': 'inactive-awaiting-independent-review', 'replayId': MATCH,
                  'terminalUI': {'ticks': 153}, 'expectedBuild': bundle['build']}]}
        (base / 'execution-record.json').write_text(json.dumps(record))
        (slot / 'transport.json').write_text(json.dumps({'matchId': MATCH, 'requests': [],
            'shutdown': 'ticket-release-acknowledged-and-child-exit-confirmed',
            'terminalMetadata': {'identity': {'duration': 153}}, 'reviewWindows': {'middle': [151, 152]}}))
        opening = observations([observed(frames[t]['gameState'], frames[t]['logs']) for t in [1, 150]])
        selected = observations([observed(frames[t]['gameState'], frames[t]['logs']) for t in [151, 152]])
        for kind, data in [('review', opening), ('review-middle', selected)]:
            (slot / kind).mkdir(); (slot / kind / 'observations.json').write_text(json.dumps(data))
            (slot / kind / 'report.json').write_text(json.dumps({'status': 'extracted'}))
        terrain = {'terrain': {'rows': frames[1]['terrainRows']}}
        def mapcheck(ticks):
            rows = []
            for tick in ticks:
                for r in frames[tick]['logs']:
                    if r.get('type') == 'action-decision' and r.get('channel') == 'movement' and r.get('reason') == 'flag-raid-route-step':
                        for a in r['actions']:
                            p = a['target']; rows.append({'tick': tick, 'actorId': r['actorId'], 'x': p['x'], 'y': p['y'], 'tile': terrain['terrain']['rows'][p['y']][p['x']]})
            return {'matchId': MATCH, 'map': terrain, 'checksum': checksum(terrain), 'rows': rows, 'ordinaryConsole': []}
        (slot / 'map-check.json').write_text(json.dumps(mapcheck([1, 150])))
        (slot / 'map-check-middle.json').write_text(json.dumps(mapcheck([151, 152])))
        out = subprocess.run([sys.executable, str(runner), '1', 'middle'], capture_output=True, text=True)
        assert out.returncode == 0, (out.stdout, out.stderr)
        result = json.loads((slot / 'middle-metrics.json').read_text())
        assert result['observableAcceptance'] is True, result['issues']
        assert result['build'] == bundle['build'] and result['selectedTicks'] == [151, 152] and result['diagnosticTicks'] == 2
        # Real thin-runner repeats only synthetic IO after a deliberate CPU fault.
        changed = copy.deepcopy(selected)
        cpu = next(d for d in changed['ticks'][0]['diagnostics'] if json.loads(d['raw']).get('type') == 'runtime-cpu')
        bad = json.loads(cpu['raw']); bad['elapsedNs'] = 80000000; cpu['raw'] = json.dumps(bad)
        (slot / 'review-middle/observations.json').write_text(json.dumps(changed))
        out = subprocess.run([sys.executable, str(runner), '1', 'middle'], capture_output=True, text=True)
        assert out.returncode == 0, (out.stdout, out.stderr)
        result = json.loads((slot / 'middle-metrics.json').read_text())
        assert result['observableAcceptance'] is False and [151, 'ordinary-CPU-threshold'] in result['issues']
    print('2 generated actual-loop middle thin-runner checks passed; not live qualification')


if __name__ == '__main__':
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(MiddleAudit)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    if not result.wasSuccessful(): raise SystemExit(1)
    if OPTIONAL:
        assert len(OPTIONAL) == 2, 'Pass explicit generated bundle and helper plan paths, or no arguments'
        generated_runner_checks(*map(Path, OPTIONAL))
