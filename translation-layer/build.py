import json,re
D={}
for f in ['tr/a.tsv','/tmp/b.tsv','tr/c.tsv']:
    for ln in open(f,encoding='utf8'):
        ln=ln.rstrip('\n')
        if not ln.strip(): continue
        p=ln.split('|')
        if len(p)!=3: print('BAD',ln[:80]); continue
        D[p[0].strip()]=[p[1].strip(),p[2].strip()]
# keep order stable
json.dump(D,open('dict.json','w',encoding='utf8'),ensure_ascii=False)
print(len(D))
tpl=open('xl.tpl.js',encoding='utf8').read()
open('xl.js','w',encoding='utf8').write(tpl.replace('/*DICT*/{}',json.dumps(D,ensure_ascii=False,separators=(',',':'))))
