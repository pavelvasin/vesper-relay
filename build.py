"""Pack an offline copy. Optional user files are read locally, never served or committed."""
import argparse
import base64
import json
from pathlib import Path
import re
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent

def encode(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")

def build(game, manual, output):
    files = {}
    pages = []
    if game:
        for p in sorted(game.iterdir()):
            if p.is_file() and re.fullmatch(r"[A-Za-z0-9_]+\.(IO|FIC)",p.name,re.I):
                files[p.name.upper()] = encode(p)
        if not all(k in files for k in ("MAIN.IO", "TEXTE.IO", "SOS.FIC", "CAC40.FIC")):
            raise ValueError("Select the English Metal Mutant directory")
    if manual:
        with tempfile.TemporaryDirectory() as tmp:
            subprocess.run(["pdfimages","-j",str(manual),str(Path(tmp)/"page")],check=True)
            pages = ["data:image/jpeg;base64,"+encode(p) for p in sorted(Path(tmp).glob("page-*.jpg"))]
            if len(pages)!=6:
                raise ValueError("Expected the 6-page EN/IT scan.")
    html=(ROOT/"index.html").read_text()
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(ROOT/'style.css').read_text()+'</style>')
    html=re.sub(r'<meta property="og:[^>]+>\n?', '', html)
    for p in (ROOT/'assets').glob('*.png'):
        html=html.replace("assets/"+p.name,"data:image/png;base64,"+encode(p))
    data=json.dumps({"files":files,"pages":pages},separators=(',',':'))
    html=html.replace('<!--personal-->','<script>window.personal='+data+'</script>')
    def script(m):
        source=(ROOT/m[1]).read_text()
        return "<script>"+source.replace("</script",r"<\/script")+"</script>"
    html=re.sub(r'<script src="([^"]+)"></script>',script,html)
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(html)
    print(f"{output} / {len(files)} game files / {len(pages)} pages / {len(html):,} characters")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--game", type=Path)
    parser.add_argument("--manual", type=Path)
    parser.add_argument("--out",type=Path,default=ROOT/"dist"/"Vesper Relay.html")
    args=parser.parse_args()
    build(args.game,args.manual,args.out)
