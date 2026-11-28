"""Builds infrastructure.json (ILLUSTRATIVE data - not live/real infrastructure).
Member 3 can edit the tables below and re-run:  python build_dataset.py
"""
import json, re
from pathlib import Path

# id, name, type, region, lat, lon, criticality(1-5), users_served_millions, satellite_backup
NODES = [
 ("nyc","New York Hub","hybrid","North America",40.71,-74.00,5,150,False),
 ("lax","Los Angeles Hub","hybrid","North America",34.05,-118.24,5,120,False),
 ("mia","Miami Landing Station","landing_station","North America",25.76,-80.19,4,60,False),
 ("sjc","San Jose Data Center","data_center","North America",37.34,-121.89,5,90,False),
 ("sao","Sao Paulo Hub","hybrid","South America",-23.55,-46.63,4,110,False),
 ("scl","Santiago Landing Station","landing_station","South America",-33.45,-70.67,2,25,True),
 ("lon","London IXP","ixp","Europe",51.51,-0.13,5,140,False),
 ("mrs","Marseille Landing Station","landing_station","Europe",43.30,5.37,4,60,False),
 ("fra","Frankfurt IXP","ixp","Europe",50.11,8.68,5,130,False),
 ("lis","Lisbon Landing Station","landing_station","Europe",38.72,-9.14,3,30,False),
 ("ams","Amsterdam IXP","ixp","Europe",52.37,4.90,4,90,False),
 ("lag","Lagos Landing Station","landing_station","Africa",6.52,3.38,3,90,True),
 ("cpt","Cape Town Landing Station","landing_station","Africa",-33.92,18.42,3,40,True),
 ("mba","Mombasa Landing Station","landing_station","Africa",-4.04,39.67,3,45,True),
 ("cai","Cairo-Alexandria Gateway","landing_station","Africa",31.20,29.92,4,80,False),
 ("fjr","Fujairah Landing Station","landing_station","Middle East",25.12,56.33,4,70,False),
 ("jed","Jeddah Landing Station","landing_station","Middle East",21.49,39.19,3,50,True),
 ("bom","Mumbai Hub","hybrid","South Asia",19.08,72.88,5,300,False),
 ("maa","Chennai Landing Station","landing_station","South Asia",13.08,80.27,4,150,False),
 ("khi","Karachi Landing Station","landing_station","South Asia",24.86,67.00,3,90,False),
 ("tyo","Tokyo IXP","ixp","East Asia",35.68,139.69,5,140,False),
 ("hkg","Hong Kong Hub","hybrid","East Asia",22.32,114.17,5,100,False),
 ("sel","Seoul IXP","ixp","East Asia",37.57,126.98,3,70,False),
 ("sha","Shanghai Hub","hybrid","East Asia",31.23,121.47,5,250,False),
 ("sin","Singapore Hub","hybrid","Southeast Asia",1.35,103.82,5,120,False),
 ("jkt","Jakarta Landing Station","landing_station","Southeast Asia",-6.21,106.85,3,150,False),
 ("syd","Sydney Hub","hybrid","Oceania",-33.87,151.21,4,40,False),
 ("per","Perth Landing Station","landing_station","Oceania",-31.95,115.86,2,15,True),
 ("akl","Auckland Landing Station","landing_station","Oceania",-36.85,174.76,2,12,True),
]
# name, a, b, kind, capacity_tbps
EDGES = [
 ("TransAtlantic-North","nyc","lon","submarine",100),("TransAtlantic-Iberia","nyc","lis","submarine",80),
 ("Americas-South","mia","sao","submarine",60),("Brazil-Europe","sao","lis","submarine",60),
 ("SouthAtlantic-Express","sao","lag","submarine",40),("SouthAtlantic-2","sao","cpt","submarine",40),
 ("WestAfrica-Europe","lag","lis","submarine",50),("WestAfrica-Coast","lag","cpt","submarine",40),
 ("US-East-Corridor","mia","nyc","terrestrial",60),("US-Backbone","nyc","lax","terrestrial",80),
 ("California-Link","lax","sjc","terrestrial",100),("Andes-Link","scl","sao","terrestrial",30),
 ("Pacific-Andes","scl","lax","submarine",30),
 ("TransPacific-North","lax","tyo","submarine",90),("TransPacific-Express","sjc","tyo","submarine",90),
 ("TransPacific-South","sjc","syd","submarine",60),("TransPacific-HK","sjc","hkg","submarine",70),
 ("Tasman","akl","syd","submarine",40),("Pacific-NZ","akl","lax","submarine",30),
 ("EU-Core-1","lon","fra","terrestrial",100),("EU-Core-2","lon","ams","terrestrial",100),
 ("EU-Core-3","ams","fra","terrestrial",100),("EU-South","fra","mrs","terrestrial",80),
 ("Iberia-UK","lis","lon","submarine",60),("Iberia-Med","lis","mrs","submarine",50),
 ("Med-East","mrs","cai","submarine",60),("Med-India-Express","mrs","bom","submarine",80),
 ("RedSea-North","cai","jed","submarine",60),("RedSea-South","jed","mba","submarine",40),
 ("Levant-Gulf-Terrestrial","cai","fjr","terrestrial",50),("Arabia-Link","jed","fjr","terrestrial",40),
 ("EastAfrica-Gulf","mba","fjr","submarine",40),("EastAfrica-South","mba","cpt","submarine",40),
 ("EastAfrica-India","mba","bom","submarine",40),
 ("Gulf-India","fjr","bom","submarine",70),("Gulf-Karachi","fjr","khi","submarine",40),
 ("India-Pakistan-Terrestrial","khi","bom","terrestrial",30),("India-Coast","bom","maa","terrestrial",60),
 ("India-SEA","maa","sin","submarine",80),("India-SEA-2","bom","sin","submarine",70),
 ("SEA-Local","sin","jkt","submarine",60),("SEA-EastAsia","sin","hkg","submarine",90),
 ("Indonesia-Australia","jkt","per","submarine",40),("SEA-Perth","sin","per","submarine",50),
 ("Australia-West-East","per","syd","terrestrial",40),("Indian-Southern","cpt","per","submarine",30),
 ("EastAsia-Ring-1","hkg","tyo","submarine",90),("China-Corridor","hkg","sha","terrestrial",80),
 ("EastAsia-Ring-2","sha","tyo","submarine",80),("Yellow-Sea","sha","sel","submarine",70),
 ("Japan-Korea","sel","tyo","submarine",70),("Eurasia-Terrestrial","fra","sha","terrestrial",40),
]
slug = lambda s: re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
SCENARIOS = [
 dict(id="red-sea-cut", name="Red Sea Corridor Cut", type="cable_cut",
  description="Every Suez / Red Sea / Levant link between Europe and the Gulf is severed.",
  failed_edges=["redsea-north", "redsea-south", "med-india-express", "med-east", "levant-gulf-terrestrial"]),
 dict(id="pacific-earthquake", name="Pacific Earthquake (Japan/Korea)", type="natural_disaster",
  description="A major earthquake takes out hubs and cables within 1,300 km of Tokyo.",
  center=dict(lat=35.68, lon=139.69), radius_km=1300),
 dict(id="atlantic-severance", name="Atlantic Cable Severance", type="cable_cut",
  description="Three North/Central Atlantic submarine cables fail simultaneously.",
  failed_edges=["transatlantic-north", "transatlantic-iberia", "brazil-europe"]),
 dict(id="euro-ixp-cyberattack", name="European IXP Cyberattack", type="cyberattack",
  description="Coordinated attack knocks out the London, Frankfurt and Amsterdam exchanges.",
  failed_nodes=["lon", "fra", "ams"]),
 dict(id="south-asia-blackout", name="South Asia Grid Blackout", type="power_outage",
  description="Regional power grid failure disables Mumbai, Chennai and Karachi facilities.",
  failed_nodes=["bom", "maa", "khi"]),
 dict(id="singapore-hub-failure", name="Singapore Hub Failure", type="node_outage",
  description="The Singapore hub goes offline (fire / flooding / equipment failure).",
  failed_nodes=["sin"]),
]
out = dict(
 disclaimer="ILLUSTRATIVE DATA ONLY. Locations are real cities, but capacities, cable names, users served and criticality are invented for a hackathon prototype. Not live infrastructure.",
 nodes=[dict(id=i, name=n, type=t, region=r, lat=la, lon=lo, criticality=c, users_millions=u, satellite_backup=s)
        for i, n, t, r, la, lo, c, u, s in NODES],
 edges=[dict(id=slug(n), name=n, source=a, target=b, kind=k, capacity_tbps=c) for n, a, b, k, c in EDGES],
 scenarios=SCENARIOS)
ids = {n["id"] for n in out["nodes"]}; eids = {e["id"] for e in out["edges"]}
assert all(e["source"] in ids and e["target"] in ids for e in out["edges"])
for s in SCENARIOS:
    assert all(x in eids for x in s.get("failed_edges", [])) and all(x in ids for x in s.get("failed_nodes", [])), s["id"]
Path(__file__).with_name("infrastructure.json").write_text(json.dumps(out, indent=2))
print(len(out["nodes"]), "nodes", len(out["edges"]), "edges", len(SCENARIOS), "scenarios")
