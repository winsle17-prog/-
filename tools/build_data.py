#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""도담록 v2.4 데이터 번들 — `python3 tools/build_data.py`
data/*.json 원본 → data.bundle.js (window.DODAM_DATA = {...}) 인라인 (file://·GitHub Pages fetch 대비)."""
import json, os, hashlib
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
FILES = ['rules', 'statuses', 'shikigami', 'skills', 'passives', 'souls', 'dungeons', 'enemies', 'vfx', 'gacha_pools', 'manifest']
bundle = {}
for f in FILES:
    bundle[f] = json.load(open(os.path.join(D, f + '.json')))
manifest = bundle['manifest']
raw = json.dumps(bundle, ensure_ascii=False, sort_keys=True)
h = hashlib.sha256(raw.encode('utf-8')).hexdigest()[:16]
js = "'use strict';\n/* 도담록 v2.4 M1 데이터 번들 (자동 생성: tools/build_data.py — 원본 data/*.json) */\nwindow.DODAM_DATA_VERSION = %s;\nwindow.DODAM_DATA_HASH = %s;\nwindow.DODAM_DATA = %s;\n" % (json.dumps(manifest.get('dataVersion')), json.dumps(h), json.dumps(bundle, ensure_ascii=False))
open(os.path.join(ROOT, 'data.bundle.js'), 'w').write(js)
print(json.dumps({'ok': True, 'bundle': 'data.bundle.js', 'bytes': len(js), 'hash': h, 'dataVersion': manifest.get('dataVersion'), 'counts': manifest.get('counts')}, ensure_ascii=False))
