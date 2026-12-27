# /// script
# requires-python = ">=3.11"
# dependencies = ["pyshp==3.2.0", "shapely==2.2.0"]
# ///
"""Rebuild a reviewed snapshot, never silently accept new government data."""
import argparse
import csv
import hashlib
import io
import json
import pathlib
import re
import urllib.request
import zipfile
from collections import defaultdict

import shapefile
from shapely.geometry import shape

ROOT = pathlib.Path(__file__).resolve().parents[1]
CHECKED = '2026-12-21'
FILES = {
    "basic.csv": {
        "url": "https://cancilleria.gob.ar/userfiles/datos/lista-sedes.csv",
        "sha256": "85225a9db1c8bfa54d39e15f465e53d6e33e32002a730756dbce358ed0609972"
    },
    "full.csv": {
        "url": "https://cancilleria.gob.ar/userfiles/datos/lista-sedes-datos.csv",
        "sha256": "815ee561a2fc921c09d2bff1284e6d1fe0721ab8925c812dc04eba632996b557"
    },
    "census": {
        "url": "https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_place_national.zip",
        "sha256": "49644173a453469d9bd77fb7a493b027f87567e209edaf2078aac7543ac2ee29"
    },
    "states": {
        "url": "https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_state_500k.zip",
        "sha256": "3e81cbb6cf5f60d9b01ef3e730afa14d61ce5f784252a0b33a696135e71447bc"
    }
}


def source(name, cache):
    pin = FILES[name]
    if cache:
        blob = (cache / name).read_bytes()
    else:
        with urllib.request.urlopen(pin['url'], timeout=45) as response:
            blob = response.read()
    if hashlib.sha256(blob).hexdigest() != pin['sha256']:
        raise ValueError(f'{name}: cambió la fuente. Revisar antes de regenerar.')
    return blob


def clean(value):
    return ' '.join(value.split())


def table(blob):
    rows = list(csv.DictReader(io.StringIO(blob.decode('utf-8-sig'))))
    by_id = {r['sede_id']: r for r in rows}
    if len(rows) != len(by_id) or any(None in r or None in r.values() for r in rows):
        raise ValueError('Filas duplicadas o incompletas')
    return by_id


def directory(basic, full):
    if basic.keys() != full.keys():
        raise ValueError('Las dos nóminas no coinciden')
    result = []
    for code, b in sorted(basic.items()):
        f = full[code]
        if not re.fullmatch('[A-Z]{5}', code) or any(clean(b[k]) != clean(f[k]) for k in ('pais_iso_2','estado','sede_desc_castellano')):
            raise ValueError(code)
        kind = clean(b['sede_tipo'])
        if b['estado'] != 'Activo' or not kind.startswith(('Consulado', 'Embajada')):
            continue
        # Some cells contain contact details, not usable geographic boundaries.
        district = clean(f['circunscripcion']) if code not in {'EAUST','REPAL'} else ''
        cc = b['pais_iso_2']
        result.append(dict(id=code, name=clean(b['sede_desc_castellano']), type=kind,
                           city=clean(b['ciudad_castellano']), cityEn=clean(b['ciudad_ingles']),
                           country=clean(b['pais_castellano']), countryCode='GB' if cc=='UK' else cc,
                           region=clean(f['region_geografica']).capitalize(), jurisdiction=district or None,
                           website='https://www.cancilleria.gob.ar/es/representaciones/'+code.lower()))
    if len(result) != 154 or 'California' not in full['CLANG']['circunscripcion']:
        raise ValueError('Revisar cobertura')
    return result


def places(blob):
    cities = defaultdict(set)
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        lines = z.read('2025_Gaz_place_national.txt').decode('utf-8-sig').splitlines()
    for row in csv.DictReader(lines, delimiter='|'):
        name = re.sub(r' (?:CDP|city|town|village|borough|municipality|zona urbana|comunidad)$', '', row['NAME'])
        cities[name].add(row['USPS'])
    return {k: sorted(v) for k,v in sorted(cities.items())}


def boundaries(blob):
    with zipfile.ZipFile(io.BytesIO(blob)) as z:
        reader = shapefile.Reader(**{k: io.BytesIO(z.read('cb_2024_us_state_500k.'+k)) for k in ('shp','shx','dbf')})
    states = {}
    for row in reader.iterShapeRecords():
        area = shape(row.shape.__geo_interface__).simplify(0.008, preserve_topology=True)
        polygons = area.geoms if area.geom_type == 'MultiPolygon' else [area]
        # Packed rings; ignore small islands rather than infer their jurisdiction.
        rings = [[[round(x,4),round(y,4)] for x,y in r.coords]
                 for p in polygons if p.area > .0001 for r in [p.exterior,*p.interiors]]
        states[row.record.STUSPS] = {'name':row.record.NAME,'rings':rings}
    if len(states) != 56:
        raise ValueError('Cobertura geográfica incompleta')
    return dict(sorted(states.items()))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', type=pathlib.Path)
    parser.add_argument('--write', action='store_true', help='Por defecto solo compara')
    args = parser.parse_args()
    blobs = {k:source(k,args.cache) for k in FILES}
    offices = directory(table(blobs['basic.csv']),table(blobs['full.csv']))
    cities = places(blobs['census'])
    states = boundaries(blobs['states'])
    counts = dict(offices=len(offices), countries=len({o['countryCode'] for o in offices}),
                  usPlaceNames=len(cities), usAreas=len(states))
    output = dict(consulates=offices, cities=cities, states=states,
                  sources=dict(checked=CHECKED,counts=counts,files=FILES))
    for key,value in output.items():
        path = ROOT/'data'/(key+'.json')
        payload = json.dumps(value, ensure_ascii=False, separators=(',',':'))+'\n'
        if args.write:
            path.write_text(payload, encoding='utf-8')
        elif not path.exists() or path.read_text(encoding='utf-8') != payload:
            raise SystemExit(f'No coincide: {path}')
    print(counts)


if __name__ == '__main__':
    main()
