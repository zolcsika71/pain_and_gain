"""Versioned entry point over the unchanged, byte-pinned installed slot runner."""
from pathlib import Path
import hashlib,json,sys,runpy


def strict_json(data):
    def unique(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError('duplicate evidence key')
        return result
    def invalid(value):
        raise ValueError('nonfinite evidence number')
    return json.loads(data,object_pairs_hook=unique,parse_constant=invalid)


def same_json(left, right):
    # Python otherwise equates booleans with integer versions and winner values.
    return json.dumps(left,sort_keys=True) == json.dumps(right,sort_keys=True)


def ordinary_metadata(metadata, validation, transport, slot, plan):
    """Derive physical slots from the retained response, independently of the fetch receipt."""
    match, ui, account = slot['replayId'], slot['terminalUI'], plan['account']
    envelope = metadata['game']
    game = envelope['game']
    refs, first = game['usersCode'], game['firstPlayerIndex']
    users, codes = envelope['users'], envelope['codes']
    if (type(metadata['ok']) is not int or metadata['ok'] != 1
            or envelope['_id'] != match or game['_id'] != match or game['status'] != 'finished'
            or envelope['user'] != account['id'] or envelope['arena'] != plan['arenaId']
            or type(game['meta']['ticks']) is not int or game['meta']['ticks'] != ui['ticks']
            or not same_json(envelope.get('meta',{}).get('ticks',ui['ticks']),ui['ticks'])
            or type(first) is not int or first not in (0,1)
            or any(type(rows) is not list or len(rows) != 2 for rows in (refs,users,codes))
            or refs[0] == refs[1]):
        raise ValueError('ordinary metadata binding')

    players = []
    for ref in refs:
        code, = [c for c in codes if c['_id'] == ref]
        user, = [u for u in users if u['_id'] == code['user']]
        player = dict(userId=user['_id'],username=user['username'],codeId=ref)
        if any(type(value) is not str or not value.strip() for value in player.values()):
            raise ValueError('ordinary player identity')
        if 'version' in code:
            player['version'] = code['version']
        players.append(player)
    if first == 1:
        players.reverse()
    own, = [p for p in players if p['userId'] == account['id']]
    other = players[1-players.index(own)]
    verified = slot['opponentVerified']
    for player in players:
        version = player.get('version')
        if player is other and verified['username'] == 'System' and verified['version'] is None and version is None:
            continue
        if type(version) is not int or not (0 if player is own else 1) <= version < 2**53:
            raise ValueError('ordinary code version')
    if (own['username'] == other['username']
            or any(account.get(k) is not None and not same_json(account[k],own[field])
                   for k,field in [('username','username'),('name','username'),('codeId','codeId'),('codeVersion','version')])
            or other['username'] != verified['username'] or not same_json(other.get('version'),verified['version'])
            or not same_json(transport['opponentBinding'],other)):
        raise ValueError('ordinary account or opponent')

    identity = dict(matchId=match,status='finished',duration=ui['ticks'],players=players,
                    ownSlot='player'+str(players.index(own)+1))
    if 'hasReplay' in game:
        identity['hasReplay'] = game['hasReplay']
    terminal = dict(identity=identity,result=game['result'],meta=game['meta'],endedAt=game.get('endedAt'))
    if 'createdAt' in game:
        terminal['createdAt'] = game['createdAt']
    if not same_json(validation['identity'],identity) or not same_json(transport['terminalMetadata'],terminal):
        raise ValueError('ordinary terminal metadata')
    # Winner indexes the original usersCode order, even when physical slots are reversed.
    winner = game['result']['winner']
    if type(winner) not in (int,float) or winner not in (0,0.5,1):
        raise ValueError('ordinary winner')
    outcome = 'Draw' if winner == 0.5 else 'Victory' if refs[0 if winner else 1] == own['codeId'] else 'Defeat'
    if outcome != ui['result']:
        raise ValueError('ordinary terminal outcome')


def ordinary_checkpoint(request, bound, path, expected, pin):
    """Resolve the pinned producer request without adopting the reader's checkpoint."""
    checkpoint = request['checkpoint']
    if ('checkpointSource' in request or 'checkpointSha256' in request
            or not isinstance(expected['completedAt'],str) or not expected['completedAt'].strip()
            or request['completionRecordedAt'] != expected['completedAt']):
        raise ValueError('ordinary checkpoint evidence')
    if isinstance(checkpoint,str):
        if checkpoint != str(path) or not path.is_file() or path.stat().st_size > 1048576:
            raise ValueError('ordinary checkpoint source')
        raw = pin(path,bound['checkpointSha256'])
        checkpoint = strict_json(raw.decode('utf-8'))
        request = dict(request,checkpoint=checkpoint,checkpointSource=str(path),
                       checkpointSha256=hashlib.sha256(raw).hexdigest())
    if not same_json(checkpoint,expected) or not same_json(bound,request):
        raise ValueError('ordinary checkpoint binding')


def ordinary_sources(transport, windows, slot, plan, source, pin):
    """Match the adapter's exact bounded descriptors, including clipped final chunks."""
    match, duration = slot['replayId'], slot['terminalUI']['ticks']
    requests = transport['requests']
    ends = sorted({min(duration,100*((tick+99)//100)) for first,last in windows.values()
                   for tick in range(first,last+1)})
    if (transport['result'] != 'metadata-and-selected-opening-logs-retained'
            or transport['credentialsRetained'] is not False
            or transport['retries'] != 0 or len(requests) != 1+len(ends) or len(requests)>7
            or len({r['file'] for r in requests}) != len(requests) or source.is_symlink()):
        raise ValueError('ordinary transport identity')
    logs = {}
    for request,end in zip(requests,[None]+ends):
        suffix = '' if end is None else '/log/'+str(end)
        name = request['file']
        if (Path(name).name != name or name in ('','.','..')
                or request['url'] != 'https://arena.screeps.com/api/game/'+match+suffix
                or request['suffix'] != suffix or request['end'] != end or request['status'] != 200
                or request['validation']['status'] != 'valid' or type(request['bytes']) is not int
                or not 0 < request['bytes'] <= (8 if end else 1)*1048576
                or (source/name).stat().st_size != request['bytes']):
            raise ValueError('ordinary transport descriptor')
        raw = pin(source/name,request['sha256'])
        if end is None:
            ordinary_metadata(strict_json(raw),request['validation'],transport,slot,plan)
        else:
            if request['validation']['buildIds'] != [slot['expectedBuild']]:
                raise ValueError('ordinary transport build')
            logs['1/0/'+request['url']] = request
    return logs


def ordinary_window(observation, report, digest, window, logs, source, pin, match, build):
    """Bind the extraction to the retained console, including duplicates lost to deduplication."""
    first,last = window
    expected = list(range(first,last+1))
    coverage = observation['diagnosticCoverage']
    extraction = report['extraction']
    selected = {k:r for k,r in logs.items() if r['end']>=first and (r['end']-1)//100*100<last}
    hashes = {k:r['sha256'] for k,r in selected.items()}
    inputs = {r['key']:r['inputProvenance'] for r in report['responses']}
    if (report['status'] != 'extracted' or report['identification']['replayId'] != match
            or report['buildVerification']['status'] != 'matching'
            or report['buildVerification']['observed'] != [dict(key=k,buildId=build) for k in selected]
            or len(report['responses']) != len(selected) or len(observation['sources']) != len(selected)
            or {r['key']:r['sha256'] for r in report['responses']} != hashes
            or {r['key']:r['inputSha256'] for r in observation['sources']} != hashes
            or any(r != dict(key=r['key'],**inputs[r['key']]) or r['decodedInputSha256'] != r['inputSha256']
                   or r['representation'] != 'decoded-console-json' or r['presentIntegrity'] != 'input-byte-pin-matched'
                   for r in observation['sources'])
            or extraction != dict(status='complete',artifact='observations.json',sha256=digest,
                                  firstTick=first,lastTick=last,gaps=[],conflicts=[],coverage=coverage)
            or observation['gaps'] != [] or observation['conflicts'] != []
            or any(type(t['tick']) is not int for t in observation['ticks'])
            or [t['tick'] for t in observation['ticks']] != expected
            or any(type(t) is not int for t in [coverage['firstTick'],coverage['lastTick'],*coverage['completeTicks']])
            or [coverage['firstTick'],coverage['lastTick']] != window or coverage['completeTicks'] != expected
            or any(coverage[k] != [] for k in ('missingClosures','gaps','duplicateRecordIds','conflicts','correlationIssues'))):
        raise ValueError('baseline diagnostic coverage or provenance')
    rows = {row['tick']:row for row in observation['ticks']}
    for key,r in selected.items():
        console = strict_json(pin(source/r['file'],r['sha256']))
        for tick in range(max(first,(r['end']-1)//100*100+1),min(last,r['end'])+1):
            row = rows[tick]
            snapshots, diagnostics, maps = [], [], []
            for line in console[str(tick)].split('\n'):
                if not line.strip():
                    continue
                entry = strict_json(line)
                if type(entry['tick']) is not int or entry['tick'] != tick or entry['buildId'] != build:
                    raise ValueError('ordinary source tick or build')
                if entry['type'] == 'game-state':
                    snapshots.append(line)
                elif entry['type'] == 'map-state':
                    if snapshots or tick != 1 or entry['phase'] != 'before-actions' or entry['formatVersion'] != 1:
                        raise ValueError('ordinary map order')
                    payload = json.dumps(entry['map'],sort_keys=True,separators=(',',':'),ensure_ascii=False)
                    maps.append(hashlib.sha256((payload+'\n').encode()).hexdigest())
                else:
                    if bool(snapshots) == (entry['type'] in ('membership-baseline','membership-change')):
                        raise ValueError('ordinary snapshot order')
                    diagnostics.append((entry['type'],line))
            if tick == 1 and (len(maps)!=1 or maps != r['validation']['mapChecksums']):
                raise ValueError('ordinary map source')
            if (len(snapshots)!=1 or row['snapshots'] != [dict(source=key,raw=snapshots[0])]
                    or any(d['source']!=key for d in row['diagnostics'])
                    or [(d['type'],d['raw']) for d in row['diagnostics']] != diagnostics):
                raise ValueError('ordinary source record mismatch')
    return observation['ticks']


def bind_ordinary_healing(body, namespace, check):
    """Keep the installed transport, birth, reporting, deduplication and exit logic."""
    binding = "check=runpy.run_path(str(p/'audit-healing.py'))['check_tactics']"
    if body.count(binding) != 1:
        raise ValueError('installed healing import')
    namespace['ordinary_check'] = check
    return body.replace(binding,'check=ordinary_check')


def diagnostic_review(b, m, kind):
    """Select the audit from the independently pinned foreground reservation."""
    if not __debug__:
        raise RuntimeError('review requires Python assertions')
    if kind not in ('opening','tail','middle','healing') or sys.argv[1] != '1':
        raise ValueError('diagnostic slot')
    job, session = b.parent, b.parents[2]
    s = b/'slot01'
    def read(path):
        return strict_json(path.read_bytes())
    def pin(path, expected):
        if path.resolve() != path or not path.is_file():
            raise ValueError('diagnostic path: '+path.name)
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != expected:
            raise ValueError('diagnostic pin mismatch: '+path.name)
        return raw
    execution = read(job/'execution-record.json')
    if not same_json(strict_json(pin(job/'manifest.json', execution['manifestSha256'])),m):
        raise ValueError('diagnostic manifest mismatch')
    slot, = execution['slots']
    state = read(session/'state.json')
    plan = strict_json(pin(session/'plan.json', state['planHash']))
    current, = [j for j in state['jobs'] if j['id'] == job.name]
    scheduled, = [j for j in plan['jobs'] if j['id'] == job.name]
    adapter = plan['adapter']
    if (plan['mode'] != 'diagnostic' or m['diagnosticMiddle'] is not True
            or scheduled['variant'] != 'baseline'
            or adapter['diagnosticMiddle'] is not True
            or current['variant'] != 'baseline' or state['current'] != job.name
            or current['phase'] != 'collecting' or state['sourceRestored'] is not True
            or current['source'] != str(Path(m['workspace'])/'src')
            or execution['starts'] != 1 or execution['sourceChanged'] is not False
            or slot['slot'] != 1 or slot['phase'] != 'inactive-awaiting-independent-review'
            or slot['sourceRestored'] != plan['originalSource'] or current['terminalUI'] != slot['terminalUI']
            or current['matchId'] != slot['replayId']
            or any(not same_json(row['opponent'],slot['opponentVerified']) for row in (scheduled,current,m))):
        raise ValueError('diagnostic reservation')
    if adapter['legacyReviewSlot'] != m['legacyReviewSlot']:
        raise ValueError('diagnostic legacy runner')
    pin(Path(m['legacyReviewSlot']),adapter['reviewHelpers'][m['legacyReviewSlot']])
    pin(b/'review-slot.py', adapter['executionHelpers']['review-slot.py'])
    audit = job/'audit-melee-travel.py'
    pin(audit, plan['workflowPins']['tools/arena-evaluation-audit.py'])
    pin(audit, m['reviewHelpers'][str(audit)])
    module = runpy.run_path(str(audit))
    build = slot['expectedBuild']
    raid, detour = module['diagnostic_activation'](plan['variants']['baseline'],m,build)
    stages = read(job/'stages.json')
    def output(stage, name):
        info = stages[stage]
        if not info['completed']:
            raise ValueError('incomplete diagnostic stage')
        return strict_json(pin(s/name, info['outputs']['execution/slot01/'+name]))
    def helper(name):
        path, = [Path(p) for p in adapter['reviewHelpers'] if Path(p).name == name]
        pin(path, adapter['reviewHelpers'][str(path)])
        pin(path, m['reviewHelpers'][str(path)])
        return path
    if kind == 'healing' and raid:
        return detour, None
    if not raid:
        healing = helper('audit-healing.py')
        if helper('audit-focus.py') != healing.with_name('audit-focus.py'):
            raise ValueError('focus helper location')
        tactics = module['baseline_tactics'](healing)
    suffix = '' if kind == 'opening' else '-'+kind
    name = 'review'+suffix
    if raid:
        observation = output(name, name+'/observations.json')
        for tick in observation['ticks']:
            snapshot, = tick['snapshots']
            module['diagnostic_raid'](json.loads(snapshot['raw']), True, detour)
        return detour, None  # Run all installed raid, pair, travel and lifecycle checks.

    transport = output('fetch','transport.json')
    match = slot['replayId']
    duration = slot['terminalUI']['ticks']
    if (transport['matchId'] != match or transport['terminalMetadata']['identity']['duration'] != duration
            or transport['shutdown'] != 'ticket-release-acknowledged-and-child-exit-confirmed'
            or type(duration) is not int or not 2 <= duration <= 2000):
        raise ValueError('diagnostic transport')
    windows = {'opening':[1,min(150,duration-1)],'tail':[max(1,duration-50),duration-1]}
    if duration > 151:
        windows['middle'] = [151,min(400,duration-1)]
    if windows != transport['reviewWindows']:
        raise ValueError('diagnostic window binding')
    logs = ordinary_sources(transport,windows,slot,plan,s/'source',pin)
    checkpoint = dict(enabledBuild=build,replayId=match,manifest=str(job/'manifest.json'),
                      manifestSha256=execution['manifestSha256'],completedAt=transport['completedAt'])
    def window(label):
        stage = 'review' if label == 'opening' else 'review-'+label
        file = stage+'/observations.json'
        report = output(stage,stage+'/report.json')
        request = output('requests',stage+'-request.json')
        bound = strict_json(pin(s/stage/'request.json',report['requestHash']))['request']
        ordinary_checkpoint(request,bound,s/'checkpoint.json',checkpoint,pin)
        if (bound['replayId'] != match
                or bound['source']['root'] != str(s/'source')
                or [bound['limits'][k] for k in ('firstTick','lastTick')] != windows[label]
                or [(r['key'],r['file'],r['sha256']) for r in bound['logs']] !=
                   [(r['key'],logs[r['key']]['file'],r['sha256']) for r in report['responses']]
                or any(r['provenance'] != bound['source']['provenance'] for r in report['responses'])):
            raise ValueError('ordinary reader request')
        return ordinary_window(output(stage,file),report,
                               stages[stage]['outputs']['execution/slot01/'+file],
                               windows[label],logs,s/'source',pin,match,build)
    opening = window('opening')
    if kind == 'healing':
        window('tail')
        # The installed healing stage must follow both successful per-frame audits.
        for stage,file in [('audit-opening','metrics.json'),('audit-tail','tail-metrics.json')]:
            result = output(stage,file)
            if (result['expectedBuild'] != build or result['matchId'] != match
                    or result['observableAcceptance'] is not True or result['issues'] != []):
                raise ValueError('ordinary prerequisite audit')
        return detour, tactics
    first, last = windows[kind]
    ticks = opening if kind=='opening' else window(kind)
    check = output('map' if not suffix else kind+'-map','map-check'+suffix+'.json')
    terrain = module['public_pair_map'](check,match)
    maps = [v for r in transport['requests'] if r['suffix'].startswith('/log/') for v in r['validation']['mapChecksums']]
    if (set(maps) != {check['checksum']} or check['checksum'] != output('map','map-check.json')['checksum']
            or check['nonWall'] is not True or check['ordinaryConsole'] != [] or check['rows'] != []):
        raise ValueError('baseline map or ordinary console')
    derive = runpy.run_path(str(helper('birth-roster.py')))['derive']
    def snapshot(row):
        item, = row['snapshots']
        z = json.loads(item['raw'])
        if type(z['tick']) is not int or z['tick'] != row['tick']:
            raise ValueError('baseline snapshot tick')
        return z
    initial = snapshot(opening[0])
    birth = derive(initial,build)
    scouts = {i for i,parts in birth['roster'].items() if birth['owners'][i]
              and not any(parts.get(k) for k in ('attack','ranged_attack','heal'))}
    if len(scouts) != 2:
        raise ValueError('baseline scouts')
    def flags(objects):
        return {f['id']:(f['x'],f['y'],f['effectType'],f['scorePerTick']) for f in objects}
    registered_flags = [obj for obj in check['map']['objects'] if 'scorePerTick' in obj]
    registered = flags(registered_flags)
    if len(registered_flags) != 7 or len(registered) != 7 or len({(f[0],f[1]) for f in registered.values()}) != 7:
        raise ValueError('baseline flag registration')
    context = snapshot(opening[min(first-2,len(opening)-1)]) if first > 1 else initial
    if kind == 'middle' and context['tick'] != 150:
        raise ValueError('missing middle context')
    survivors = {c['id'] for c in context['creeps'] if c['hits'] > 0}
    rows, ordinary = [], []
    # All reader stages finish before the audits. Tail can overlap both other
    # windows, and runs before middle. Never reset one-use state at a boundary.
    selected = [opening]
    if kind == 'tail' and 'middle' in windows:
        selected.append(window('middle'))
    if kind != 'opening':
        selected.append(ticks)
    module['escort_history'](selected,birth,Path(plan['node']))
    for row in ticks:
        z = snapshot(row)
        ds = [json.loads(d['raw']) for d in row['diagnostics']]
        ds = [d for d in ds if d['type'] != 'healer-escort']
        elapsed = module['baseline_actions'](z,ds,build,terrain)
        if kind == 'middle' and ds[-2]['limitNs'] != 100000000:
            raise ValueError('middle ordinary CPU limit')
        living = {c['id'] for c in z['creeps'] if c['hits'] > 0}
        if not living <= survivors:
            raise ValueError('baseline actor reappeared')
        survivors = living
        if z['tick'] > 1:
            ordinary.append(elapsed)
        if flags(z['flags']) != registered or any(
                birth['owners'].get(c['id']) is not c['my'] or terrain[c['y']][c['x']] == 1
                or c['hitsMax'] != 100*sum(birth['roster'][c['id']].values()) for c in z['creeps']):
            raise ValueError('baseline map or birth binding')
        issues, _ = tactics(z,ds,birth['roster'],False,False,build)
        if issues:
            raise ValueError(('baseline tactics',z['tick'],issues))
        rows.append({'tick':z['tick'],'friendsAlive':sum(c['my'] and c['hits']>0 for c in z['creeps']),
                     'enemiesAlive':sum(not c['my'] and c['hits']>0 for c in z['creeps']),
                     'ourIncomeRate':sum(f['scorePerTick'] for f in z['flags'] if f['owner']=='me'),
                     'enemyIncomeRate':sum(f['scorePerTick'] for f in z['flags'] if f['owner']=='enemy')})
    if not ordinary:
        raise ValueError('no ordinary CPU evidence')
    result = {'matchId':match,'build':build if kind == 'middle' else 'matching','expectedBuild':build,
              'auditCompleted':True,'selectedTicks':windows[kind],'diagnosticTicks':len(rows),
              'mapChecksum':check['checksum'],'ordinaryCpuMaxMs':max(ordinary)/1e6,
              'issues':[],'observableAcceptance':True,'flagRaidEnabled':False,'detourEnabled':False,
              'terminalTickEvidence':'boundary-unknown'}
    if kind == 'middle':
        result['contextTick'] = 150
    (s/('metrics.json' if not suffix else kind+'-metrics.json')).write_text(json.dumps({**result,'rows':rows},indent=2)+'\n')
    print(json.dumps(result))
    raise SystemExit(0)


def review_middle(b,m,detour_enabled):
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
 full=runpy.run_path(str(detour))['augment_audit'](shared['audit_frame'],slot['expectedBuild'],enabled=detour_enabled)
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

if __name__ == '__main__':
    b=Path(__file__).resolve().parent
    m=strict_json((b.parent/'manifest.json').read_bytes())
    source=Path(m['legacyReviewSlot'])
    assert source.is_absolute()
    raw=source.read_bytes()
    assert hashlib.sha256(raw).hexdigest()==m['reviewHelpers'][str(source)]
    detour_enabled, ordinary_check = diagnostic_review(b,m,sys.argv[2]) if m.get('evaluationMode') == 'diagnostic' else (True,None)
    if len(sys.argv)>2 and sys.argv[2]=='middle':
     review_middle(b,m,detour_enabled)
     raise SystemExit(0)
    text=raw.decode('utf8')
    if ordinary_check:
     # Supply the individual windows' checker at the legacy stage's import site.
     hook=" for name in ['audit-healing.py','birth-roster.py']:body="
     if text.count(hook)!=1:raise ValueError('installed healing runner binding')
     text=text.replace(hook," body=bind_ordinary_healing(body,ns,ordinary_check)\n"+hook)
    if not detour_enabled:
     detour_call="['augment_audit'](shared['audit_frame'],slot['expectedBuild'])"
     if text.count(detour_call)!=1:raise ValueError('installed detour audit binding')
     text=text.replace(detour_call,detour_call[:-1]+',enabled=False)')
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
