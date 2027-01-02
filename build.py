"""Build the Pages runtime, a standalone HTML file or local WKWebView resources."""
import argparse
import base64
import json
from pathlib import Path
import re
import shutil
import subprocess

ROOT = Path(__file__).resolve().parent
WEB = ROOT / "web"
ASSETS = ROOT / "assets"
SCRIPTS = ("sound", "world", "art", "terrain", "draw", "armor", "instruments",
           "route", "kronox", "k-paint", "k-ui", "ui")
VERSION = json.loads((ROOT / "package.json").read_text())["version"]


def art_paths():
    for src in sorted(ASSETS.glob("*.png")):
        yield src, WEB / (src.stem + ".webp")


def minify(text, loader):
    # Classic scripts share top-level names, including the WebKit test API.
    # No bundling, module format or property mangling.
    engine = ROOT / "node_modules/.bin/esbuild"
    if not engine.exists():
        raise SystemExit("Run npm ci before rebuilding the web files.")
    return subprocess.run([engine, "--minify", "--loader=" + loader,
                           "--charset=utf8", "--target=safari16,chrome110",
                           "--legal-comments=none"], input=text, encoding="utf-8",
                          stdout=subprocess.PIPE, check=True).stdout


def web(check):
    js = ";\n".join((ROOT / (s + ".js")).read_text() for s in SCRIPTS)
    css = (ROOT / "style.css").read_text().replace("assets/title.png", "title.webp")
    files = {"game.min.css": minify(css, "css"), "game.min.js": minify(js, "js"),
             "telemetry.min.js": minify((ROOT / "telemetry.js").read_text(), "js")}
    for name, code in files.items():
        path = WEB / name
        if check:
            if not path.is_file() or path.read_text() != code:
                raise SystemExit(f"Stale runtime file {path}. Run npm run build.")
        else:
            path.write_text(code)
        print(f"{name} / {len(code.encode()):,} bytes")


def data(path, mime):
    return "data:" + mime + ";base64," + base64.b64encode(path.read_bytes()).decode()


def shell():
    html = (ROOT / "index.html").read_text()
    # Fail closed if a new script is added. Only the game belongs offline.
    tags = re.findall(r'<script\b[^>]*>.*?</script>', html, re.I | re.S)
    scripts = [f'<script src="web/{name}.min.js?v={VERSION}"></script>'
               for name in ("telemetry", "game")]
    style = f'<link rel="stylesheet" href="web/game.min.css?v={VERSION}">'
    if tags != scripts or html.count(style) != 1:
        raise SystemExit("Review the entry point and version before packaging.")
    for _, image in art_paths():
        if not image.is_file():
            raise SystemExit(f"Missing {image}. Run python3 build.py --art.")
    html = re.sub(r'<meta property="og:[^>]+>\n?', '', html)
    return html.replace(scripts[0], ""), style, scripts[1]


def build(output, resources):
    html, style, script = shell()
    css = (WEB / "game.min.css").read_text()
    game = (WEB / "game.min.js").read_text()
    song = ASSETS / "afterlight.mp3"
    if css.count("title.webp") != 1 or game.count("assets/" + song.name) != 1:
        raise SystemExit("Unexpected cover or music references.")
    # WebKit disallows fetch(file:). Embed the score in both offline formats.
    game = game.replace("assets/" + song.name, data(song, "audio/mpeg"))
    manifest = ""
    if resources:
        output = resources / "index.html"
        (resources / "web").mkdir(parents=True, exist_ok=True)
        for _, path in art_paths():
            shutil.copyfile(path, resources / "web" / path.name)
        cover = "web/title.webp"
    else:
        cover = data(WEB / "title.webp", "image/webp")
        art = {path.stem: data(path, "image/webp") for _, path in art_paths()
               if path.stem != "title"}
        manifest = "<script>globalThis.VesperEmbedded=" + json.dumps(art) + ";</script>"
    css = css.replace("title.webp", cover)
    html = html.replace(style, "<style>" + css + "</style>")
    game = game.replace("</script", r"<\/script")
    html = html.replace(script, manifest + "<script>" + game + "</script>")
    if any(s in html for s in ("workers.dev/collect", "vr.stats.", "<script src=")):
        raise SystemExit("Unexpected network code in offline build.")
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html)
    print(f"{output} / {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--art", action="store_true", help="rebuild lossless WebP from PNG")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--web", action="store_true")
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--resources", type=Path)
    mode.add_argument("--out", type=Path, default=ROOT / "dist" / "Vesper Relay.html")
    args = parser.parse_args()
    WEB.mkdir(exist_ok=True)
    if args.art:
        for src, dst in art_paths():
            subprocess.run(["cwebp", "-quiet", "-lossless", "-exact", "-m", "5",
                            src, "-o", dst], check=True)
    if args.web or args.check:
        web(args.check)
        shell()
    else:
        build(args.out, args.resources)
