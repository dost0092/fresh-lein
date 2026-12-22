"""Builds src/lib/businesses.json: real businesses with a public website, by type and country.
Source: OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).
Run by hand, rarely: one query per city. The app never calls Overpass itself.
  python3 scripts/build-businesses.py [CC ...]      (only those countries; the rest is kept)
"""
import json, os, re, sys, socket, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor, wait
OUT = "src/lib/businesses.json"
HOSTS = ["https://overpass.openstreetmap.fr/api/interpreter"]  # overpass-api.de also works when it is up
CITIES = {  # country: [(city, south, west, north, east)]
 "US": [("New York",40.70,-74.02,40.79,-73.93),("Chicago",41.86,-87.69,41.95,-87.60),("Austin",30.22,-97.80,30.36,-97.68),("San Francisco",37.74,-122.45,37.81,-122.38)],
 "GB": [("London",51.49,-0.18,51.54,-0.05),("Manchester",53.45,-2.29,53.50,-2.20)],
 "CA": [("Toronto",43.63,-79.43,43.70,-79.34),("Vancouver",49.24,-123.16,49.30,-123.06)],
 "AU": [("Sydney",-33.92,151.17,-33.83,151.26),("Melbourne",-37.85,144.93,-37.78,145.02)],
 "DE": [("Berlin",52.48,13.34,52.55,13.45)], "FR": [("Paris",48.84,2.29,48.89,2.38)], "NL": [("Amsterdam",52.34,4.85,52.39,4.94)],
 "AE": [("Dubai",25.05,55.12,25.29,55.40),("Abu Dhabi",24.42,54.32,24.52,54.44)], "SA": [("Riyadh",24.60,46.60,24.85,46.82),("Jeddah",21.45,39.10,21.65,39.25)],
 "IN": [("Bengaluru",12.92,77.55,13.02,77.67),("Mumbai",19.00,72.81,19.14,72.91)], "SG": [("Singapore",1.26,103.77,1.36,103.90)],
 "ES": [("Madrid",40.40,-3.72,40.46,-3.66)], "IT": [("Milan",45.44,9.14,45.50,9.23)], "IE": [("Dublin",53.32,-6.32,53.37,-6.21)],
 "PK": [("Karachi",24.78,66.98,24.95,67.13),("Lahore",31.45,74.25,31.60,74.40)], "ZA": [("Cape Town",-33.96,18.39,-33.88,18.50)], "BR": [("São Paulo",-23.60,-46.70,-23.53,-46.62)],
 "MX": [("Mexico City",19.38,-99.20,19.45,-99.13)], "TR": [("Istanbul",41.00,28.94,41.08,29.05)], "PL": [("Warsaw",52.20,20.96,52.26,21.05)], "SE": [("Stockholm",59.31,18.03,59.35,18.10)], "CH": [("Zurich",47.35,8.50,47.40,8.56)],
}
KINDS = {  # kind: {(key, values)}
 "dental":[("amenity","dentist"),("healthcare","dentist")], "clinic":[("amenity","clinic|doctors"),("healthcare","clinic|doctor|physiotherapist")],
 "restaurant":[("amenity","restaurant")], "cafe":[("amenity","cafe")], "hotel":[("tourism","hotel")], "estate":[("office","estate_agent")],
 "property":[("office","property_management")], "law":[("office","lawyer")], "accounting":[("office","accountant|tax_advisor")], "recruiting":[("office","employment_agency")],
 "software":[("office","it|software")], "agency":[("office","advertising_agency|marketing|graphic_design")], "architect":[("office","architect|engineer")],
 "insurance":[("office","insurance")], "consulting":[("office","consulting")], "logistics":[("office","logistics|courier|moving_company"),("shop","storage_rental")],
 "finance":[("office","financial|financial_advisor|financial_services")], "gym":[("leisure","fitness_centre|sports_centre")], "school":[("amenity","school|college|university|language_school")],
 "childcare":[("amenity","kindergarten|childcare")], "coworking":[("amenity","coworking_space"),("office","coworking")], "venue":[("amenity","events_venue|conference_centre|theatre")],
 "garage":[("shop","car_repair")], "dealer":[("shop","car")], "beauty":[("shop","beauty|hairdresser|cosmetics")], "fashion":[("shop","clothes|shoes|jewelry|boutique")],
 "home":[("shop","furniture|interior_decoration|houseware|kitchen")], "grocery":[("shop","supermarket|deli|greengrocer|health_food|farm")], "bakery":[("shop","bakery|pastry|confectionery")],
 "pet":[("amenity","veterinary"),("shop","pet")], "pharmacy":[("amenity","pharmacy")], "nonprofit":[("office","ngo|charity|foundation|association")],
 "builder":[("office","construction_company"),("craft","builder|carpenter|roofer"),("shop","trade|doityourself")], "trades":[("craft","plumber|electrician|hvac|painter"),("shop","electrical")],
 "travel":[("shop","travel_agency")], "museum":[("tourism","museum|gallery")], "maker":[("man_made","works"),("craft","brewery|metal_construction|printer|sawmill"),("industrial","factory|brewery")],
 "gift":[("shop","gift|books|stationery|toys|florist|art")], "electronics":[("shop","electronics|computer|mobile_phone")], "company":[("office","company")],
}
BLOCK = re.compile(r"(facebook|instagram|google|yelp|linktr|wixsite|business\.site|twitter|tripadvisor|booking|opentable|wa\.me|litehaus\.co|zoneomics)|\.gov(\.|$)|\.mil$|^nhs\.|\.nhs\.uk$", re.I)
def host(u):
    if not re.match(r"https?://", u, re.I): u = "https://" + u
    try: h = (urllib.parse.urlsplit(u.split(";")[0].strip()).hostname or "").lower()
    except ValueError: return ""
    h = h[4:] if h.startswith("www.") else h
    return h if re.fullmatch(r"(?:[a-z0-9-]+\.)+[a-z]{2,}", h) and not BLOCK.search(h) else ""
def fits(name, h):
    """The name and the domain agree, so the site is the business's own and not a parent's or a landlord's."""
    flat = re.sub(r"[^a-z0-9]", "", h)
    words = [w for w in re.findall(r"[a-z0-9]+", name.lower().replace("'", "")) if len(w) > 3]
    return any(w in flat for w in words)
def query(box):
    keys = {}
    for tags in KINDS.values():
        for k, v in tags: keys.setdefault(k, []).append(v)
    b = ",".join(map(str, box))
    parts = "".join(f'nwr["{k}"~"^({"|".join(v)})$"]["name"][~"^(contact:)?website$"~"."]({b});' for k, v in keys.items())
    q = f"[out:json][timeout:60][maxsize:134217728];({parts});out tags 9000;"
    for host_ in HOSTS * 2:
        try:
            r = urllib.request.Request(host_, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": "FreshLienDataset/1.0 (+https://freshlien.com)"})
            d = json.load(urllib.request.urlopen(r, timeout=75))
            if d.get("elements"): return d["elements"]
        except Exception as e: print("  retry", host_.split("/")[2], str(e)[:70], flush=True)
        time.sleep(3)
    return []
def resolves(h):
    try: socket.getaddrinfo(h, 443); return True
    except Exception: return False
try: data = json.load(open(OUT))
except Exception: data = {}
want = sys.argv[1:] or list(CITIES)
for cc in want:
    rows, seen = {}, {}
    for city, *box in CITIES[cc]:
        els = query(box); print(cc, city, len(els), flush=True); time.sleep(2)
        for e in els:
            t = e["tags"]; h = host(t.get("website") or t.get("contact:website") or ""); n = (t.get("name:en") or t["name"]).strip()
            if not h or not 2 < len(n) < 60: continue
            for kind, tags in KINDS.items():
                if any(t.get(k) and re.fullmatch(v, t[k]) for k, v in tags):
                    seen.setdefault((kind, h), 0); seen[(kind, h)] += 1
                    # Prefer independents: a brand tag means a chain.
                    rows.setdefault(kind, {}).setdefault(h, (("brand" in t) + 2 * (not fits(n, h)) + bool(urllib.parse.urlsplit(t.get("website") or "").path.strip("/")), n, h, city)); break
    picks = {}
    for kind, m in rows.items():
        c = sorted(m.values(), key=lambda r: (r[0], seen[(kind, r[2])] > 1, len(r[2])))
        # Spread across cities, then keep those whose domain still exists.
        by = {}
        for r in c: by.setdefault(r[3], []).append(r)
        picks[kind] = [r for i in range(12) for l in by.values() for r in l[i:i+1]][:12]
    hosts = sorted({r[2] for m in picks.values() for r in m})
    ex = ThreadPoolExecutor(48)
    jobs = {h: ex.submit(resolves, h) for h in hosts}
    wait(jobs.values(), timeout=40)
    live = {h for h, f in jobs.items() if f.done() and f.result()}
    ex.shutdown(wait=False, cancel_futures=True)
    out = {k: [[r[1], r[2], r[3]] for r in m if r[2] in live][:8] for k, m in picks.items()}
    if out: data[cc] = {k: v for k, v in sorted(out.items()) if v}
    json.dump(data, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    print(cc, {k: len(v) for k, v in out.items()}, flush=True)
os._exit(0)
