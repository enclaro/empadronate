# /// script
# requires-python = ">=3.11"
# dependencies = ["pillow"]
# ///
"""Build the public static site without reading any local configuration."""
import base64
import hashlib
import json
import re
import shutil
import sys
from pathlib import Path

import sol_icons

ROOT = Path(__file__).resolve().parents[1]


def text(path):
    return (ROOT / path).read_text(encoding="utf-8")


def data(name):
    return json.loads(text(f"data/{name}.json"))


def inline(value, **options):
    return json.dumps(value, **options).replace("<", r"\u003c")


def modules():
    parts = []
    for name in ("config", "routes", "booking", "geo", "world"):
        source = text(f"js/{name}.js")
        if name == "routes":
            source += "\nObject.assign(routes," + inline(data("rutas"), ensure_ascii=False) + ");\n"
        parts.append(re.sub(r"^import .*$", "", source, flags=re.M).replace("export ", "") + "\n")
    for name, key in (("offices", "consulates"), ("cities", "cities")):
        payload = inline(data(key), ensure_ascii=False, separators=(",", ":"))
        parts.append(f"const {name}={payload};\n")
    return "".join(parts)


def contacts():
    appointments = data("correos")
    questions = data("consultas")
    if appointments.keys() & questions.keys():
        raise ValueError("A contact cannot be both inquiry-only and a booking channel")
    verified = {}
    for office, entry in {**appointments, **questions}.items():
        if not re.fullmatch("[A-Z]{5}", office) or not re.fullmatch(
            r"[a-z0-9._-]+@(?:mrecic|cancilleria)\.go[bv]\.ar", entry["email"]
        ):
            raise ValueError(f"Check consular contact: {office}")
        if office in appointments and entry["confidence"] == "alta":
            if not entry["source"].startswith(f"https://{office.lower()}.cancilleria.gob.ar/"):
                raise ValueError(f"Check booking source: {office}")
            verified[office] = entry["email"]
    return (text("js/flow.js")
            .replace("/*NOTES*/{}", inline(data("instructions.en"), ensure_ascii=False))
            .replace("/*CONTACTS*/{}", inline(verified))
            .replace("/*INQUIRIES*/{}", inline({k: e["email"] for k, e in questions.items()}))
            .replace("/*REQS*/{}", inline({k: appointments[k]["note"] for k in verified}, ensure_ascii=False)))


def render():
    html = text("src/index.html.in")
    inputs = {"modules": modules(), "js/flow.js": contacts()}
    for path in ("assets/fonts/instrument-sans-latin.woff2", "assets/sun.png", "assets/globe.jpg", "data/world.gz"):
        inputs[path] = base64.b64encode((ROOT / path).read_bytes()).decode("ascii")
    for path in ("js/i18n.js", "js/languages.js", "src/languages.html", "css/languages.css",
                 "js/city-viewport.js", "js/dni.js", "css/dni.css", "js/vote.js", "analytics/traffic.js"):
        inputs[path] = text(path)
    inputs["analytics/client.js"] = text("analytics/client.js").replace(
        "__COUNT_URL__", "https://counts.empadronate.com/v1/count")
    for key, value in inputs.items():
        marker = "{{" + key + "}}"
        if html.count(marker) != 1:
            raise ValueError(f"Expected one template marker for {key}")
        html = html.replace(marker, value)
    if html.lower().count("<script") != 1 or html.lower().count("</script>") != 1:
        raise ValueError("Unexpected script boundary")
    if re.search(r"\{\{[a-zA-Z][\w./-]*\}\}|file://|/(Users|home)/|@icloud\.com|localhost|__COUNT_URL__", html):
        raise ValueError("Unexpected local reference or unfilled marker")
    return html


def privacy():
    html = text("analytics/privacidad.html")
    for path in ("js/languages.js", "src/languages.html", "css/languages.css"):
        html = html.replace("{{" + path + "}}", text(path))
    font = base64.b64encode((ROOT / "assets/fonts/instrument-sans-latin.woff2").read_bytes()).decode("ascii")
    html = html.replace("{{font}}", font)
    # Permit only the local language switch on this otherwise static page.
    script = html.split("<script>")[1].split("</script>")[0]
    digest = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode("ascii")
    return html.replace("{{digest}}", digest)


def build(target, *, web=False):
    if target.exists() and (not target.is_dir() or any(target.iterdir())):
        raise SystemExit("Use an empty output directory")
    html = render()
    target.mkdir(parents=True, exist_ok=True)
    if web:
        # Leave the offline export standalone. Serve the identical script separately
        # on the web so Messages can read the page within its HTML budget.
        start, rest = html.split("<script>", 1)
        script, end = rest.split("</script>", 1)
        digest = hashlib.sha256(script.encode()).digest()
        filename = "guide-" + digest.hex()[:16] + ".js"
        integrity = "sha256-" + base64.b64encode(digest).decode()
        (target / filename).write_bytes(script.encode())
        assert start.count("script-src 'unsafe-inline'") == 1
        start = start.replace("script-src 'unsafe-inline' https://empadronate.com/_vercel/insights/script.js", "script-src 'self'")
        html = start + f'<script src="/{filename}" integrity="{integrity}"></script>' + end
        assert len(html.encode()) < 1_000_000 and "script-src 'self'" in html
    sol_icons.build(target)
    for path in ("assets/sol-2027.jpg", "assets/empadronate-2027.jpg", "assets/empadronate.mp4", "vercel.json"):
        shutil.copyfile(ROOT / path, target / Path(path).name)
    (target / "privacidad.html").write_text(privacy(), encoding="utf-8")
    (target / "index.html").write_bytes(html.encode("utf-8"))
    print(f"Built {target}")


if __name__ == "__main__":
    import argparse
    cli = argparse.ArgumentParser()
    cli.add_argument("destination", nargs="?", default="dist")
    cli.add_argument("--web", action="store_true")
    options = cli.parse_args()
    build(Path(options.destination).resolve(), web=options.web)
