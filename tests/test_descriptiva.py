import json
import re
import subprocess
import tempfile
import unittest
from pathlib import Path
from scripts.build import assemble,sha256
from scripts.build_descriptiva import build,script_data,BASELINE_SHA

class DescriptiveEdition(unittest.TestCase):
    def test_canonical_data_literal_identity(self):
        baseline=assemble().decode('utf8')
        candidate,manifest=build()
        html=candidate.decode('utf8')
        for block in ['dataset','ox-analysis-data','ux10-demand-brief']:
            self.assertEqual(script_data(baseline,block),script_data(html,block))
        db=json.loads(script_data(html,'dataset'))
        self.assertEqual(sum(len(v['rows']) for v in db.values()),1131)
        self.assertEqual([r[0] for r in db['Oferta']['rows']],[f'O{i:03}' for i in range(1,393)])
        self.assertEqual(manifest['baseline_sha256'],BASELINE_SHA)

    def test_repeatable_and_baseline_preserved(self):
        first,meta=build();second,other=build()
        self.assertEqual(first,second)
        self.assertEqual(meta,other)
        self.assertEqual(sha256(assemble()),BASELINE_SHA)

    def test_four_navigation_entries_and_self_contained_assets(self):
        html=build()[0].decode('utf8')
        nav=re.search(r'<nav class="nav" id="nav".*?</nav>',html,re.S).group(0)
        self.assertEqual(re.findall(r'data-view="([^"]+)"',nav),['oferta','demanda','precios','metodo'])
        self.assertNotIn('<script src=',html)
        self.assertNotIn('<link rel="stylesheet"',html)
        self.assertEqual(html.count('data:image/png;base64,'),3)

    def test_complete_generated_javascript_parses(self):
        html=build()[0].decode('utf8')
        js=re.findall(r'<script>(.*?)</script>',html,re.S)
        self.assertEqual(len(js),1)
        with tempfile.TemporaryDirectory() as folder:
            target=Path(folder)/'candidate.js'
            target.write_text(js[0],encoding='utf8')
            subprocess.run(['node','--check',str(target)],check=True,capture_output=True)
