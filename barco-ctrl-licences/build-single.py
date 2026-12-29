#!/usr/bin/env python3
"""Assemble index.html, css/, js/ et fonts/ en un seul fichier HTML autonome.
Usage : python3 build-single.py  ->  calculateur-licences-ctrl.html"""
import base64, pathlib, re

d = pathlib.Path(__file__).resolve().parent
html = (d / 'index.html').read_text(encoding='utf-8')
css = (d / 'css/style.css').read_text(encoding='utf-8')

def font(m):
    data = base64.b64encode((d / 'css' / m.group(1)).resolve().read_bytes()).decode()
    return "url('data:font/woff2;base64," + data + "')"
css = re.sub(r"url\('(\.\./fonts/[^']+\.woff2)'\)", font, css)

js = lambda p: (d / p).read_text(encoding='utf-8').replace('</script', '<\\/script')
html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '\n</style>')
html = html.replace('<script src="js/calc.js"></script>', '<script>\n' + js('js/calc.js') + '\n</script>')
html = html.replace('<script src="js/app.js"></script>', '<script>\n' + js('js/app.js') + '\n</script>')
assert 'href="css/' not in html and 'src="js/' not in html and '../fonts/' not in html
out = d / 'calculateur-licences-ctrl.html'
out.write_text(html, encoding='utf-8')
print(out.name, round(out.stat().st_size / 1024), 'Ko')
