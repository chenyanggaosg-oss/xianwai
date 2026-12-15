#!/usr/bin/env python3
"""Subset the two OFL fonts to exactly the characters the game uses and embed them
as base64 @font-face rules in css/fonts.css (works from file://, Electron and the web).

usage: python3 tools/build_fonts.py <MaShanZheng-Regular.ttf> <lxgwwenkaigbscreen dir>
"""
import base64, glob, io, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
brush_src, wk_dir = sys.argv[1], sys.argv[2]

text = ''
for f in glob.glob(os.path.join(ROOT, 'js', '*.js')) + [os.path.join(ROOT, 'index.html')]:
    text += open(f, encoding='utf-8').read()
chars = set(text) | set(chr(c) for c in range(0x20, 0x7f)) | set('，。、：；！？“”‘’《》（）—…·◀▶▮▯？')
chars = {c for c in chars if ord(c) >= 0x20}
print('characters:', len(chars))

def sub(src_bytes, flavor='woff2'):
    f = TTFont(io.BytesIO(src_bytes))
    opts = subset.Options(); opts.flavor = flavor; opts.layout_features = ['*']; opts.name_IDs = ['*']
    s = subset.Subsetter(opts); s.populate(unicodes=[ord(c) for c in chars]); s.subset(f)
    out = io.BytesIO(); f.flavor = flavor; f.save(out); return out.getvalue()

css = []
b = sub(open(brush_src, 'rb').read())
css.append("@font-face{font-family:XWBrush;src:url(data:font/woff2;base64,%s) format('woff2');font-display:block}" % base64.b64encode(b).decode())
print('brush', len(b))

# LXGW WenKai GB Screen ships as many unicode-range chunks: subset each chunk we need.
need = {ord(c) for c in chars}
total = 0
for path in sorted(glob.glob(os.path.join(wk_dir, '*.woff2'))):
    f = TTFont(path)
    cmap = set(f.getBestCmap().keys())
    if not (cmap & need):
        continue
    data = sub(open(path, 'rb').read())
    total += len(data)
    rng = ','.join('U+%X' % c for c in sorted(cmap & need))
    css.append("@font-face{font-family:XWBody;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s;font-display:block}" % (base64.b64encode(data).decode(), rng))
print('body', total)
os.makedirs(os.path.join(ROOT, 'css'), exist_ok=True)
open(os.path.join(ROOT, 'css', 'fonts.css'), 'w').write('\n'.join(css))
print('wrote css/fonts.css')
