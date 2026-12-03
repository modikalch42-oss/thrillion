# Builds the single-file version (used for the Claude artifact) from index.html + engine.js + game.js
import pathlib
d=pathlib.Path(__file__).parent
h=(d/'index.html').read_text()
h=h.replace('<script src="engine.js"></script>','<script>\n'+(d/'engine.js').read_text()+'\n</script>')
h=h.replace('<script src="game.js"></script>','<script>\n'+(d/'game.js').read_text()+'\n</script>')
(d/'thrillion-single.html').write_text(h)
print('wrote thrillion-single.html')
