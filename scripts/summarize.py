import json, sys, glob
for f in sorted(sys.argv[1:]):
    ev=[json.loads(l) for l in open(f) if l.strip()]
    res=[e for e in ev if e['type']=='result']; err=[e for e in ev if e['type']=='error']
    if err: print(f, 'ERROR', err[0]['message']); continue
    r=res[0]['result']
    print(f"{f.split('/')[-1]}: {r['status']} | calls {r['llmCalls']} | {r['durationMs']/1000:.1f}s | rounds {len(r['rounds'])} | spend {r['totals']['total']:.0f}/{r['input']['budget']} | issues raised {len(r['issues'])}, resolved {sum(i['status']=='resolved' for i in r['issues'])}, unresolved {sum(i['status']=='unresolved' for i in r['issues'])}")
    for i in r['issues']: print(f"   [{i['status']}] {i['source']} {i['severity']} {i['taskId']}: {i['description'][:110]}")
