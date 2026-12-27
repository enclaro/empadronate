"""Rebuild the offline GeoNames gazetteer from a reviewed snapshot (CC BY 4.0)."""
import collections, gzip, hashlib, json, sys, unicodedata, zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
cache=Path(sys.argv[1])
pinned={'cities500.zip': '1c249916bb3d42258bf80d03ac6812a7727e0666e58f1260403fa36c5df6d0b7', 'admin1CodesASCII.txt': 'f8f097f17c62ce2d751a235be3cae5ca5d099c5794d8eab3afb0385f08f05813', 'countryInfo.txt': '79f8f59ea01cbb40438bf1856dd6c2ff201f03f8fc72d0530b2646aaf603ef04'}
# GeoNames settlement IDs for the city of each office, NOT street coordinates.
pins={
  "CALEG": 3452925,
  "CANTO": 3899539,
  "CAREN": 3874787,
  "CASUN": 3439389,
  "CATLA": 4180439,
  "CBARC": 3128760,
  "CBEIJ": 1816670,
  "CBELO": 3470127,
  "CBONN": 2946447,
  "CCADI": 2520600,
  "CCEST": 3439101,
  "CCHIC": 4887398,
  "CCOCH": 3919968,
  "CCOLO": 3443013,
  "CCONC": 3893894,
  "CCURI": 3464975,
  "CENCA": 3438735,
  "CFBEN": 3442568,
  "CFDIG": 3463030,
  "CFLOR": 3463237,
  "CFRAN": 2925533,
  "CGEST": 745044,
  "CGMUM": 1275339,
  "CGPAZ": 3911925,
  "CGTEL": 294778,
  "CGUAN": 1809858,
  "CGUAY": 3657509,
  "CGVAN": 6173331,
  "CHAMB": 2911298,
  "CHONG": 1819729,
  "CHOUS": 4699066,
  "CJOHA": 993800,
  "CLANG": 5368361,
  "CLIMA": 3936456,
  "CLOND": 2643743,
  "CMADR": 3117735,
  "CMALD": 3441894,
  "CMALL": 2512989,
  "CMDEO": 3441575,
  "CMEXI": 3530597,
  "CMIAM": 4164138,
  "CMILA": 3173435,
  "CMREA": 6077243,
  "CNYOR": 5128581,
  "CPABL": 3448439,
  "CPAYS": 3441243,
  "CPCAR": 3521342,
  "CPMON": 3874960,
  "CRECI": 3390760,
  "CRIOJ": 3451190,
  "CROMA": 3169070,
  "CSBAH": 3450554,
  "CSCRS": 3904906,
  "CSHAN": 1796236,
  "CSIDN": 2147714,
  "CSIGO": 3871336,
  "CSLTO": 3440714,
  "CTARI": 3903320,
  "CTENE": 2511174,
  "CTORO": 6167865,
  "CURUG": 3445679,
  "CVALP": 3868626,
  "CVIGO": 3105976,
  "CVILL": 3901501,
  "CYACU": 3901178,
  "EALEM": 2950159,
  "EANGO": 2240449,
  "EARAB": 108410,
  "EARGE": 2507480,
  "EARME": 616052,
  "EASIR": 170654,
  "EAZER": 587084,
  "EBARB": 3374036,
  "EBELG": 2800866,
  "EBRAS": 3469058,
  "EBULG": 727011,
  "ECHES": 3067696,
  "ECOLO": 3688689,
  "ECORE": 1835848,
  "ECUBA": 3553478,
  "EDINA": 2618425,
  "EDOMI": 3492908,
  "EEARB": 292968,
  "EECUA": 3652462,
  "EEEUU": 4140963,
  "EEGIP": 360630,
  "EETIO": 344979,
  "EFILI": 1701668,
  "EFINL": 658225,
  "EFRAN": 2988507,
  "EFRUS": 524901,
  "EGREC": 264371,
  "EGUAT": 3598132,
  "EGUYA": 3378644,
  "EHAIT": 3718426,
  "EHOND": 3600949,
  "EINDI": 1261481,
  "EIRAN": 112931,
  "EIRLA": 2964574,
  "EISIA": 1642911,
  "EJAMA": 3489854,
  "EJAPO": 1850147,
  "EKENY": 184745,
  "EKUWA": 285787,
  "ELBIA": 2210247,
  "ELBNO": 276781,
  "EMARR": 2538475,
  "EMOZA": 1040652,
  "EMSIA": 1735161,
  "ENICA": 3617763,
  "ENIGE": 2352778,
  "ENORU": 3143244,
  "ENZEL": 2179537,
  "EPAKI": 1176615,
  "EPBAJ": 2747373,
  "EPNMA": 3703443,
  "EPOLO": 756135,
  "EPORT": 2267057,
  "EQATR": 290030,
  "ERICA": 3621849,
  "ERUMA": 683506,
  "ESALV": 3583361,
  "ESERB": 792680,
  "ESING": 1880252,
  "ESUEC": 2673730,
  "ESUIZ": 2661552,
  "ESURI": 3383330,
  "ETAIL": 1609350,
  "ETRIA": 2761369,
  "ETRIN": 3573890,
  "ETUNE": 2464470,
  "ETURQ": 323786,
  "EUCRA": 703448,
  "EUNGR": 3054643,
  "EVENE": 3646738,
  "EVIET": 1581130
}
spanish={2960316:'Luxemburgo',2800866:'Bruselas',2643743:'Londres',5128581:'Nueva York',3530597:'Ciudad de México',2267057:'Lisboa',2761369:'Viena',2867714:'Múnich',2660646:'Ginebra',3169070:'Roma',3173435:'Milán',3172394:'Nápoles',3176959:'Florencia',2747373:'La Haya',2618425:'Copenhague',756135:'Varsovia',2147714:'Sídney',2950159:'Berlín',2988507:'París',2964574:'Dublín',5368361:'Los Ángeles',4140963:'Washington, D.C.',3448439:'São Paulo',3451190:'Río de Janeiro',1850147:'Tokio'}
for file,digest in pinned.items():
    if hashlib.sha256((cache/file).read_bytes()).hexdigest()!=digest:raise ValueError('Review changed source before repinning: '+file)
def key(s):return ' '.join(''.join(c if c.isalnum() else ' ' for c in unicodedata.normalize('NFD',s).lower() if not unicodedata.category(c).startswith('M')).split())
def lines(f):return [s.split('\t') for s in (cache/f).read_text().splitlines() if s and not s.startswith('#')]
regions={r[0]:r[1].removesuffix(' Department') for r in lines('admin1CodesASCII.txt')}
countries={r[0]:r[4] for r in lines('countryInfo.txt')}
by_id={v:k for k,v in pins.items()}; centers={}; items=[]; counts=collections.Counter()
with zipfile.ZipFile(cache/'cities500.zip').open('cities500.txt') as f:
    for line in f:
        row=line.decode().split('\t'); gid=int(row[0]); country=row[8]; admin=row[10]; pos=[round(float(row[i])*100) for i in (4,5)]
        if gid in by_id:centers[by_id[gid]]=pos
        name=spanish.get(gid,row[1]); labels={key(name):name}
        for alias in (row[1],row[2]):
            if key(alias):labels.setdefault(key(alias),alias)
        if gid==2028462:labels['ulaanbaatar']='Ulaanbaatar'
        if gid==1283240:labels['katmandu']='Katmandú'
        if country=='LU' and gid==2960316:labels.update({'luxemburg':'Luxemburg','letzebuerg':'Lëtzebuerg'})
        if country=='US' and gid==5391959:labels['sf']='SF'
        if country=='ES' and admin=='55':admin+='-'+row[11]
        if country=='CA' and admin=='08' and row[11]=='3506':admin='08-OTT'
        # A tabular shard per initial pair keeps first-key latency independent of dataset size.
        counts[country]+=1
        items.append((-int(row[14]),gid,labels,[name,country,admin,*pos]))
assert len(centers)==len(pins)
shards=collections.defaultdict(list)
for _,gid,labels,fields in sorted(items):
    groups=collections.defaultdict(list)
    for k,label in labels.items():groups[k[:2]].append(label)
    for bucket,terms in groups.items():
        extra=[v for v in terms if v!=fields[0]]
        shards[bucket].append('\t'.join(map(str,fields+extra)))
obj={'regions':regions,'countries':countries,'centers':centers,'shards':{k:'\n'.join(v) for k,v in shards.items()}}
blob=json.dumps(obj,ensure_ascii=False,separators=(',',':')).encode()
with open(root/'data/world.gz','wb') as f:
    with gzip.GzipFile(filename='',mode='wb',fileobj=f,mtime=0,compresslevel=6) as gz:gz.write(blob)
print(len(items),len(counts),len(shards),len(blob),len(centers))
