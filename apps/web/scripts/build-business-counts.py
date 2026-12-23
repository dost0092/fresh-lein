"""Official counts of businesses, for the website scan ("132,419 dental practices in the United States").

Sources, all free and public:
  US  Census Bureau, County Business Patterns 2023 (places of business with paid staff)
  GB  ONS UK Business Counts via Nomis (enterprises)
  EU  Eurostat sbs_ovw_act (enterprises)
A group without a clean match in the official classification is left out, never estimated.
Nurseries and museums are US only: European business statistics leave out public bodies.

Run from this folder: python3 build-business-counts.py > ../src/lib/businessCounts.json
"""
import csv, io, json, subprocess, sys, zipfile

# kind: (US NAICS 2017, European NACE Rev. 2 = UK SIC 2007)
MAP = {
    "dental": (["621210"], ["Q8623"]),
    "clinic": (["6211//", "6214//"], ["Q8621", "Q8622"]),
    "restaurant": (["722511"], ["I5610"]),
    "cafe": (["722515"], []),
    "hotel": (["721110"], ["I5510"]),
    "estate": (["531210"], ["L6831"]),
    "property": (["53131/"], ["L6832"]),
    "law": (["541110"], ["M6910"]),
    "accounting": (["5412//"], ["M6920"]),
    "recruiting": (["5613//"], ["N7810", "N7820", "N7830"]),
    "software": (["5415//"], ["J6201", "J6202", "J6203", "J6209"]),
    "agency": (["5418//"], ["M7311"]),
    "architect": (["5413//"], ["M7111", "M7112"]),
    "insurance": (["524210"], []),
    "consulting": (["5416//"], ["M7022"]),
    "logistics": (["484///", "492///", "493///"], ["H4941", "H4942", "H5210", "H5229", "H5320"]),
    "finance": (["522///", "523///"], []),
    "gym": (["713940"], ["R9313"]),
    "school": (["611///"], []),
    "childcare": (["624410"], []),
    "garage": (["8111//"], ["G4520"]),
    "dealer": (["4411//"], ["G4511"]),
    "beauty": (["8121//"], ["S9602"]),
    "fashion": (["448///"], ["G4771", "G4772", "G4777"]),
    "home": (["442///"], ["G4759"]),
    "grocery": (["445///"], ["G4711", "G4721", "G4722", "G4723", "G4724", "G4725", "G4729"]),
    "pet": (["541940", "453910"], []),
    "pharmacy": (["446110"], ["G4773"]),
    "nonprofit": (["813///"], []),
    "builder": (["236///"], ["F4120"]),
    "trades": (["2382//"], ["F4321", "F4322"]),
    "travel": (["5615//"], ["N7911", "N7912"]),
    "museum": (["7121//"], []),
    "maker": (["31----"], ["C"]),
    "electronics": (["443///"], ["G4741", "G4742", "G4743", "G4754"]),
}
EU = ["DE", "FR", "ES", "IT", "NL", "IE", "PL", "SE", "AT", "BE", "PT", "DK", "FI"]
# curl, because Python on macOS may lack the certificate chain some statistics offices use.
get = lambda u: subprocess.run(["curl", "-sSf", "-m", "60", "-A", "FreshLien-data/1.0", u], capture_output=True, check=True).stdout
out = {}

z = zipfile.ZipFile(io.BytesIO(get("https://www2.census.gov/programs-surveys/cbp/datasets/2023/cbp23us.zip")))
rows = {}
for r in csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]), "latin-1")):
    r = {k.lower(): v for k, v in r.items()}
    if r.get("lfo", "-") == "-":
        rows[r["naics"]] = int(r["est"])
for kind, (naics, _) in MAP.items():
    miss = [n for n in naics if n not in rows]
    if miss: print("US missing", kind, miss, file=sys.stderr); continue
    out.setdefault("US", {})[kind] = sum(rows[n] for n in naics)

codes = {}
for c in json.loads(get("https://www.nomisweb.co.uk/api/v01/dataset/NM_142_1/industry.def.sdmx.json"))["structure"]["codelists"]["codelist"][0]["code"]:
    codes.setdefault(c["description"]["value"].split(" : ")[0].strip(), c["value"])
want = {n: codes.get("C" if n == "C" else n[1:]) for _, ns in MAP.values() for n in ns}
print("UK missing", [n for n, c in want.items() if not c], file=sys.stderr)
ids = ",".join(str(c) for c in want.values() if c)
raw = get(f"https://www.nomisweb.co.uk/api/v01/dataset/NM_142_1.data.csv?geography=2092957697&date=latest&industry={ids}&employment_sizeband=0&legal_status=0&measures=20100&select=date_name,industry_code,industry_name,obs_value").decode("utf-8-sig")
uk = {}
for r in csv.DictReader(io.StringIO(raw)):
    uk[r["INDUSTRY_CODE"]] = int(float(r["OBS_VALUE"] or 0)); year = r["DATE_NAME"]
print("UK", year, len(uk), file=sys.stderr)
for kind, (_, nace) in MAP.items():
    v = [uk.get("C" if n == "C" else n[1:]) for n in nace]
    if nace and all(v): out.setdefault("GB", {})[kind] = sum(v)

q = "&".join(f"nace_r2={n}" for n in want) + "&" + "&".join(f"geo={g}" for g in EU)
d = json.loads(get(f"https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/sbs_ovw_act?format=JSON&indic_sbs=ENT_NR&time=2023&{q}"))
dim = lambda k: d["dimension"][k]["category"]["index"]
G, N = dim("geo"), dim("nace_r2"); size = dict(zip(d["id"], d["size"]))
for g in EU:
    for kind, (_, nace) in MAP.items():
        v = [d["value"].get(str(N[n] * size["geo"] + G[g])) if n in N and g in G else None for n in nace]
        if nace and all(v): out.setdefault(g, {})[kind] = int(sum(v))
json.dump(out, sys.stdout, separators=(",", ":"), sort_keys=True)
