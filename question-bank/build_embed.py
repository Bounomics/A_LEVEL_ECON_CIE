"""Refresh both browser entry points and the Google Sheets marking file."""
from collections import defaultdict
from hashlib import sha256
import json
from pathlib import Path
import re

root = Path(__file__).resolve().parent
for source,target in [('index.html','practice.html'),('competition.template.html','competition.html')]:
    html = (root/source).read_text()
    assert "<header" not in html and 'id="score"' not in html
    def version(m):
        asset = m[1]
        digest = sha256((root/asset).read_bytes()).hexdigest()[:12]
        return f'"{asset}?v={digest}"'
    html = re.sub(r'"([\w.-]+\.(?:css|js))(?:\?v=\w+)?"',version,html)
    (root/target).write_text(f"<!-- Generated from {source} by build_embed.py -->\n"+html)

pools = defaultdict(list)
for q in json.loads((root/'data.js').read_text().removeprefix('const bank=').strip().removesuffix(';')):
    if q['answer'] and re.fullmatch(r'\d+\.\d+',q['unit']):
        pools[q['unit']].append(q['id']+q['answer'])
assert set(pools)=={f'{i}.{j}' for i,n in enumerate([6,5,3,6,4,5,8,3,4,3,6],1) for j in range(1,n+1)}
folder=root/'leaderboard'
(folder/'Code.gs').write_text((folder/'server.gs').read_text()+'\nconst pools = '+json.dumps(pools,indent=2)+';\n')
