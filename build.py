# Bygger Stomp It: game/head.html + game/style.css + game/body.html + data/embedded.html + game/js/*.js (i rekkefølgen i game/order.txt)
#   python3 build.py          → stomp-it.html (til publisering, three.js fra cdnjs)
#   python3 build.py test     → test.html (three.js lokalt fra vendor/, uten Google Fonts, for testene)
import sys
CDN = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'
def page(three, fonts=True):
    head = open('game/head.html', encoding='utf-8').read()
    if not fonts: head = '\n'.join(l for l in head.split('\n') if 'fonts.g' not in l)
    css = open('game/style.css', encoding='utf-8').read()
    body = open('game/body.html', encoding='utf-8').read()
    data = open('data/embedded.html', encoding='utf-8').read()
    order = open('game/order.txt').read().split()
    js = '\n'.join(open(f'game/js/{f}.js', encoding='utf-8').read() for f in order)
    return head + '<style>\n' + css + '</style>\n' + body + data + '\n' + f'<script src="{three}"></script>\n<script>\n' + js + '</script>\n'
if 'test' in sys.argv[1:] or 'dev' in sys.argv[1:]:
    # dev: samme testside under et annet navn, så en regresjon som kjører (test.html) ikke blir forstyrret
    open('test-dev.html' if 'dev' in sys.argv[1:] else 'test.html', 'w', encoding='utf-8').write("<!doctype html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1,viewport-fit=cover'></head><body>" + page('vendor/package/build/three.min.js', False) + "</body></html>")
else:
    open('stomp-it.html', 'w', encoding='utf-8').write(page(CDN))
