"""Pack an offline copy. The public edition has no external game data."""
import argparse
import base64
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent

def encode(path):
    return base64.b64encode(path.read_bytes()).decode("ascii")

def build(output):
    html=re.sub(r'\?v=[0-9.]+(?=")', '', (ROOT/"index.html").read_text())
    html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+(ROOT/'style.css').read_text()+'</style>')
    html=re.sub(r'<meta property="og:[^>]+>\n?', '', html)
    # Keep the optional network collector out of the Mac and offline bundles.
    html=html.replace('<script src="telemetry.js"></script>','')
    def script(m):
        source=(ROOT/m[1]).read_text()
        return "<script>"+source.replace("</script",r"<\/script")+"</script>"
    html=re.sub(r'<script src="([^"]+)"></script>',script,html)
    # Resolve the artwork referenced by the scripts as well as the static images.
    for p in (ROOT/'assets').glob('*.png'):
        html=html.replace("assets/"+p.name,"data:image/png;base64,"+encode(p))
    # The app and standalone HTML run without a network connection.
    song=ROOT/'assets'/'afterlight.mp3'
    html=html.replace("assets/"+song.name,"data:audio/mpeg;base64,"+encode(song))
    output.parent.mkdir(parents=True,exist_ok=True)
    output.write_text(html)
    print(f"{output} / {len(html):,} characters")

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--out",type=Path,default=ROOT/"dist"/"Vesper Relay.html")
    args=parser.parse_args()
    build(args.out)
