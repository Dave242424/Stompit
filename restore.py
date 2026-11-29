# Gjenoppretter kildekoden fra en publisert Stomp It-side (index.html fra artifact-en), hvis arbeidsmappa er borte.
#   python3 restore.py <publisert.html>
# Deler den sammensatte koden tilbake i de 72 filene: hver fil starter med en «/* ===== … ===== */»-overskrift,
# og de 12 overskriftene i SUB er underavsnitt inne i en fil (core, build, mountain, ui). Kontrollerer at build.py gir samme side.
import re, sys, subprocess
F = sys.argv[1]
L = open(F, encoding='utf-8').read().split('\n')
a = L.index('<style>'); b = L.index('</style>'); app = next(i for i, l in enumerate(L) if l.startswith('<div id="app">'))
d0 = next(i for i, l in enumerate(L) if l.startswith('<script id="dem-')); sc = L.index('<script>', d0); se = len(L) - 1 - L[::-1].index('</script>')
order = open('game/order.txt').read().split()
js = L[sc + 1:se]
H = [i + 1 for i, l in enumerate(js) if re.match(r'^/\* =+ .* =+ \*/\s*$', l)]
SUB = ['Kartene', 'Støy og tilfeldighet', 'Skog, bebyggelse', 'Bygninger og veier', 'Stedsnavn', 'Formatering', 'Sola over Tromsø', 'Verktøy', 'Kartet: hovedskjermen', 'Liv på fjellet', 'Løypeforming', 'Hovedløkka']
starts = [1] + [h for h in H[1:] if not any(js[h - 1].startswith('/* ================= ' + t) for t in SUB)]
assert len(starts) == len(order), (len(starts), len(order), 'nye filer? oppdater game/order.txt og SUB')
starts.append(len(js) + 2)
for k, f in enumerate(order): open(f'game/js/{f}.js', 'w', encoding='utf-8').write('\n'.join(js[starts[k] - 1:starts[k + 1] - 2]) + '\n')
first = next(i for i, l in enumerate(L) if l.startswith('<title>'))
open('game/head.html', 'w', encoding='utf-8').write('\n'.join(L[first:a]) + '\n')
open('game/style.css', 'w', encoding='utf-8').write('\n'.join(L[a + 1:b]) + '\n')
open('game/body.html', 'w', encoding='utf-8').write('\n'.join(L[app:d0]) + '\n')
open('data/embedded.html', 'w', encoding='utf-8').write('\n'.join(L[d0:sc - 2]) + '\n')
subprocess.run(['python3', 'build.py'], check=True)
print('lik' if open('stomp-it.html', encoding='utf-8').read() == '\n'.join(L[first:se + 2]) else 'ULIK: sjekk delingen')
