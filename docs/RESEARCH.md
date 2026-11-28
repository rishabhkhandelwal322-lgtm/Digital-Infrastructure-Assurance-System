# Research Notes: Real Infrastructure Incidents (Member 3)

DIA's network is **illustrative**, but the failure types, recovery times and lessons it uses are grounded in **real, documented incidents**. This file is generated from `backend/incidents.json`, which the app serves at `/api/incidents` and shows on the **Incidents** page.

## Key facts for slides
- Subsea cables carry nearly all intercontinental data, and two to four break somewhere in the world every week ([TeleGeography](https://resources.telegeography.com/what-to-know-about-submarine-cable-breaks)). About 150 faults a year is the figure ISOC Pulse cites.
- Most faults come from external causes such as fishing gear, anchors and undersea earthquakes, rather than equipment failure (TeleGeography).
- **Re-routing restores service in hours; physical repair takes weeks.** In 2008, VSNL restored most of its connectivity within 24 h by re-routing, while the cables themselves took far longer to fix.
- **Convergence kills redundancy:** four West African cables failed together in one canyon in 2024, and several East Asian cables failed together in one 2006 earthquake.
- **Diversity saves countries:** Google's Equiano, on a separate route, carried a fourfold traffic increase in Togo in 2024; dense Baltic routes absorbed the 2024 cuts with only slightly higher latency.
- **Logical failures are global and fast:** Fastly 2021 (85% of the network returning errors, 95% recovered in 49 min), Meta 2021 (~6 h), AWS us-east-1 2025 (~14.5 h).
- **Power is a dependency:** in the Iberian blackout of 2025, traffic fell 80-90% within five hours.

## Incident index
| Date | Incident | Type | Days to restore | Replay in DIA |
|---|---|---|---|---|
| 2006-12-26 | Hengchun earthquake cuts East Asian cables | natural disaster | 35 | yes |
| 2008-01-30 | 2008 Mediterranean / Middle East cable cuts | cable cut | 12 | yes |
| 2021-06-08 | Fastly CDN global outage | software failure | 0.04 | no |
| 2021-10-04 | Facebook / Meta BGP withdrawal | routing failure | 0.25 | no |
| 2022-01-15 | Hunga Tonga eruption isolates Tonga | natural disaster | 38 | yes |
| 2024-02-24 | Red Sea cable cuts (AAE-1, Seacom, EIG, TGN) | cable cut | 140 | yes |
| 2024-03-14 | West Africa cable cuts off Cote d'Ivoire | cable cut | 60 | yes |
| 2024-11-17 | Baltic Sea cable damage (BCS East-West, C-Lion1) | sabotage suspected | n/r | yes |
| 2025-04-28 | Iberian Peninsula power blackout | power outage | 1 | yes |
| 2025-09-06 | Red Sea cable cuts near Jeddah (SMW4, IMEWE) | cable cut | 45 | yes |
| 2025-10-20 | AWS us-east-1 outage (DynamoDB DNS) | cloud outage | 0.6 | yes |

`n/r` = not reported in our sources. Day counts are approximate, read from the recovery description (for example, West Africa 2024 = time until the last cable was repaired; Red Sea 2025 = midpoint of the "weeks to months" estimate). Fractions of a day are for logical outages (for example, 0.6 days is about 14.5 h).

## How the research feeds the model
| Model feature | Research basis |
|---|---|
| Recovery timeline repair windows (`insights.REPAIR_DAYS`) | Subsea repair times from West Africa 2024, Tonga 2022 and Hengchun 2006; power from Iberia 2025; logical outages from Meta 2021 and AWS 2025 |
| "Automatic re-routing within 24 h" phase | Mediterranean 2008 (VSNL) |
| Satellite backup recommendation for isolated nodes | Tonga 2022 (Starlink stop-gap) |
| "Build diverse path" recommendations | West Africa 2024 (Equiano), Baltic 2024 |
| Historical analogs on every simulation | Overlap between the simulated failure and each incident's replay mapping |

## Verification method
1. Every fact on the Incidents page comes from at least one linked source; we prefer primary sources (AWS, Fastly and Meta post-mortems, Internet Society and Cloudflare measurements).
2. Where sources disagree, both figures are given (Red Sea 2024: 25% vs about 70% of Europe-Asia traffic).
3. Unconfirmed causes are labelled as unconfirmed (Red Sea 2024 and 2025, Baltic 2024).
4. Replays are labelled as **analogies**; the UI states that the numbers come from the illustrative network.
5. `test_incident_dataset_is_sourced_and_valid` checks that every incident has HTTPS sources and that every replay uses valid node and link ids.

## Case studies

### Hengchun earthquake cuts East Asian cables (2006-12-26)
**Where:** Off southern Taiwan (Luzon Strait)  
**Cause:** Earthquake-triggered submarine landslides / turbidity currents.

Two earthquakes (Mw 7.0 and 6.9) off southern Taiwan triggered undersea slides that damaged several submarine cables at once, disrupting phone and internet service across East and Southeast Asia.

**Impact**
- Damaged systems included CUCN, SEA-ME-WE 3, APCN 2 (two segments), FLAG Europe-Asia (Hong Kong-Shanghai) and the FLAG North Asia Loop (Hong Kong-Pusan).
- Service affected in Taiwan, China, Hong Kong, Malaysia, Singapore, Thailand, Indonesia, the Philippines, South Korea and more.

**Recovery:** Five cable ships were deployed. Repairs were expected to finish in mid-to-late January 2007; bad weather in the Bashi Channel caused delays.

**Lessons**
- Many cables share one narrow corridor, so a single natural event can cut several at once.
- The limited number of repair ships, plus bad weather, sets how fast service comes back.

**DIA replay:** Analogy: the three modelled subsea links landing at the Hong Kong hub fail together.

**Sources:** [Wikipedia - 2006 Hengchun earthquakes](https://en.wikipedia.org/wiki/2006_Hengchun_earthquakes) · [Al Jazeera - Taiwan quake cuts communications](https://www.aljazeera.com/news/2006/12/27/taiwan-quake-cuts-communications) · [RIPE 54 - Quaking (analysis presentation)](https://ripe54.ripe.net/presentations/Quaking.pdf)

### 2008 Mediterranean / Middle East cable cuts (2008-01-30)
**Where:** Off Alexandria, Egypt  
**Cause:** Ships anchoring in a restricted area during a storm (according to later findings).

SEA-ME-WE 4 and FLAG were damaged near Alexandria, followed within days by FALCON (Oman-UAE) and other faults. Egypt and India lost a large share of their international connectivity.

**Impact**
- Disruption reported at about 70% in Egypt and about 60% in India.
- Pakistan, Saudi Arabia, the UAE, Kuwait, Qatar, Bangladesh and others also affected.
- A second set of cuts on 19 Dec 2008 (FLAG FEA, GO-1, SEA-ME-WE 3, SEA-ME-WE 4) cut about 80% of Egypt's capacity.

**Recovery:** VSNL restored most of its IP connectivity to the Middle East and North Africa within 24 hours by re-routing over other cables. The December 2008 repairs were planned to take about 12 days.

**Lessons**
- Re-routing over other cables restored most connectivity within a day; physical repair took far longer.
- Routes through Egypt and Suez are a known chokepoint between Europe and Asia.

**DIA replay:** Analogy: the modelled Mediterranean links through Egypt (Marseille-Cairo, Marseille-Mumbai, Cairo-Jeddah) are cut.

**Sources:** [Wikipedia - 2008 submarine cable disruption](https://en.wikipedia.org/wiki/2008_submarine_cable_disruption) · [RIPE NCC - Mediterranean fibre cable cut analysis](https://www.ripe.net/analyse/archived-projects/mediterranean-fibre-cable-cut/) · [MIT Technology Review - Analyzing the Internet collapse](https://www.technologyreview.com/2008/02/05/222155/analyzing-the-internet-collapse/)

### Fastly CDN global outage (2021-06-08)
**Where:** Global CDN (no single location)  
**Cause:** Software bug introduced on 12 May 2021, triggered by a specific customer configuration.

A latent software bug, set off by one customer's valid configuration change, caused about 85% of Fastly's network to return errors, which took many major websites offline.

**Impact**
- About 85% of the network returned errors.
- Disruption began 09:47 UTC; detected within 1 minute.

**Recovery:** 95% of the network was running normally within 49 minutes. Most services had recovered by 11:00 UTC, and a permanent fix began rolling out at 17:25 UTC.

**Lessons**
- Logical failures can spread worldwide in seconds, with no physical damage at all.
- Fast detection and rollback matter more than physical repair capacity.

**DIA replay:** Not replayable: a software failure in a CDN has no physical location in a cable/hub graph. This is a known limitation of DIA's physical model.

**Sources:** [Fastly - Summary of June 8 outage](https://fastly.com/blog/summary-of-june-8-outage) · [ThousandEyes - Inside the Fastly outage](https://www.thousandeyes.com/blog/inside-the-fastly-outage-analysis-and-lessons-learned)

### Facebook / Meta BGP withdrawal (2021-10-04)
**Where:** Meta global backbone  
**Cause:** Faulty maintenance command plus an audit-tool bug, followed by automatic BGP route withdrawal.

A command issued during routine backbone maintenance disconnected Meta's data centres. Its DNS servers then withdrew their BGP routes, so Facebook, Instagram and WhatsApp disappeared from the internet for about six hours.

**Impact**
- Facebook, Instagram, WhatsApp and Messenger were unreachable worldwide.
- Internal tools went down too, which slowed the response.

**Recovery:** Service came back after roughly six hours. Engineers had to reach the data centres physically.

**Lessons**
- Control-plane failures (BGP and DNS) can take down a healthy physical network.
- Recovery tools must not depend on the system they are meant to repair.

**DIA replay:** Not replayable: a routing/DNS failure, not physical damage. DIA models physical links and hubs only.

**Sources:** [Meta Engineering - More details about the Oct. 4 outage](https://engineering.fb.com/2021/10/05/networking-traffic/outage-details/) · [ThousandEyes - Facebook outage analysis](https://www.thousandeyes.com/blog/facebook-outage-analysis)

### Hunga Tonga eruption isolates Tonga (2022-01-15)
**Where:** Tonga, South Pacific  
**Cause:** Volcanic eruption and tsunami.

The Hunga Tonga-Hunga Ha'apai eruption and the tsunami that followed severed Tonga's only international submarine cable, cutting the country off almost completely.

**Impact**
- Near-total loss of international connectivity for Tonga.
- About 90 km of cable had to be replaced.

**Recovery:** The cable was reconnected after more than five weeks (about 38 days). Satellite links, including Starlink support set up through Fiji, carried limited traffic in the meantime.

**Lessons**
- A single-cable country has no fallback route; satellite is the only stop-gap.
- Repair ships and spare cable must travel long distances to remote islands.

**DIA replay:** Analogy: Tonga is not in the model, so the Auckland node loses all of its cables instead and is isolated, which triggers the satellite-backup recommendation.

**Sources:** [NPR - Tonga's internet restored 5 weeks after big eruption](https://www.npr.org/2022/02/22/1082483555/tongas-internet-restored-5-weeks-after-big-eruption) · [SBS - Tonga back online after 38 days](https://www.sbs.com.au/news/article/tonga-back-online-after-38-days-of-no-internet-due-to-volcanic-eruption/abx9r4rre)

### Red Sea cable cuts (AAE-1, Seacom, EIG, TGN) (2024-02-24)
**Where:** Southern Red Sea / Bab el-Mandeb  
**Cause:** Not officially confirmed in our sources. It happened during the Houthi attacks on shipping, and damage from a stricken ship's anchor was widely suggested.

Several subsea cables in the southern Red Sea were cut during a period of attacks on shipping, disrupting traffic between Europe, the Middle East, East Africa and Asia.

**Impact**
- HGC reported four of the 15+ Red Sea cables cut: Seacom, TGN, AAE-1 and EIG.
- HGC estimated about 25% of Europe-Asia traffic was affected; RETN said the real disruption was closer to 70%.

**Recovery:** Repairs were slowed by the security situation. AAE-1 came back online in mid-July 2024 (repair ship Niwa), roughly 4-5 months later; Seacom and EIG repairs were still ongoing at that point.

**Lessons**
- Security conditions can stretch the usual weeks-long repair into months.
- Estimates of the impact varied widely, so independent measurement matters.

**DIA replay:** Analogy: both modelled Red Sea links and the Europe-India express route through the Red Sea are cut.

**Sources:** [Telecoms.com - Red Sea cable cuts' impact was 'severely underestimated'](https://telecoms.com/telecoms-infrastructure/red-sea-cable-cuts-impact-was-severely-underestimated-) · [Bloomberg - Damaged internet cables repaired in Red Sea](https://www.bloomberg.com/news/articles/2024-07-17/damaged-internet-cables-repaired-in-red-sea-as-houthis-attack-ships) · [Capacity - How is subsea traffic being rerouted after Red Sea cable cuts](https://capacityglobal.com/news/how-is-subsea-traffic-being-rerouted-after-red-sea-cable-cuts/)

### West Africa cable cuts off Cote d'Ivoire (2024-03-14)
**Where:** Off Abidjan, Cote d'Ivoire (Trou sans Fond canyon)  
**Cause:** Suspected undersea rock slide in a canyon where the cables converge.

A suspected undersea rock slide where four cables converge cut ACE, SAT-3, WACS and MainOne, degrading service in 13 countries.

**Impact**
- 13 countries affected, including Cote d'Ivoire (near-total outage), Ghana, Nigeria, Benin, Togo, Cameroon, Liberia and South Africa.
- Google's Equiano cable, which does not land in Cote d'Ivoire, saw a fourfold traffic increase in Togo as traffic moved onto it.

**Recovery:** Staggered repairs: SAT-3 restored by 6 April, ACE by mid-April, WACS by early May and MainOne by mid-May (about 3-9 weeks).

**Lessons**
- Cables that converge in one spot can all fail together.
- Cables on different routes, cross-border land fibre and local IXPs kept countries online.

**DIA replay:** Analogy: Lagos loses its West African coastal cables; the separate South Atlantic link stays up, playing the role Equiano played.

**Sources:** [Internet Society - 2024 West Africa Submarine Cable Outage Report](https://www.internetsociety.org/resources/doc/2024/2024-west-africa-submarine-cable-outage-report/) · [Cloudflare - Undersea cable failures cause Internet disruptions across Africa](https://blog.cloudflare.com/undersea-cable-failures-cause-internet-disruptions-across-africa-march-14-2024) · [TeleGeography - West Africa faces fresh cable faults](https://resources.telegeography.com/march-2024-west-africa-cable-faults)

### Baltic Sea cable damage (BCS East-West, C-Lion1) (2024-11-17)
**Where:** Baltic Sea  
**Cause:** External damage under investigation (suspected anchor drag).

Faults were reported on 17-18 November 2024 on BCS East-West Interlink (Gotland-Lithuania) and C-Lion1 (Germany-Finland). Investigators pointed to outside activity.

**Impact**
- Traffic was re-routed with a little extra latency and no meaningful packet loss (RIPE Labs, as cited by ISOC Pulse).
- Little impact on users, thanks to the region's dense, redundant network.

**Recovery:** Traffic re-routed automatically. Our sources give no repair completion date.

**Lessons**
- Dense, redundant networks absorb individual cable cuts.
- About 150 cable faults happen worldwide each year, and the industry keeps ships and spares ready for them.

**DIA replay:** Analogy: there is no Baltic link in the model, so one core European link is cut instead to show how a dense mesh absorbs a single cut.

**Sources:** [Internet Society Pulse - Baltic subsea cables: a story of resilience](https://pulse.internetsociety.org/blog/baltic-subsea-cables-a-story-of-resilience-than-fear) · [Wilson Center - Mapping undersea infrastructure attacks in the Baltic Sea](https://www.wilsoncenter.org/article/mapping-undersea-infrastructure-attacks-baltic-sea)

### Iberian Peninsula power blackout (2025-04-28)
**Where:** Spain and Portugal  
**Cause:** Electrical grid failure.

A grid failure at 10:34 UTC blacked out most of Spain and Portugal. Internet traffic collapsed as backup power at networks and homes ran out.

**Impact**
- Portugal's traffic fell about 50% immediately and about 90% within five hours (versus the previous week).
- Spain's traffic fell about 60% immediately and about 80% within five hours.

**Recovery:** Traffic recovered as power came back, over hours to about a day.

**Lessons**
- Digital infrastructure depends on the power grid; backup batteries and generators only last hours.
- Power outages hurt the user access side even when cables and IXPs are undamaged.

**DIA replay:** Analogy: the modelled Iberian node (Lisbon) loses power.

**Sources:** [Cloudflare - How the power outage in Portugal and Spain impacted Internet traffic](https://blog.cloudflare.com/how-power-outage-in-portugal-spain-impacted-internet) · [Internet Society Pulse - What the Iberian blackout taught us](https://pulse.internetsociety.org/en/blog/when-the-lights-went-out-what-the-iberian-blackout-taught-us-about-internet-resilience/)

### Red Sea cable cuts near Jeddah (SMW4, IMEWE) (2025-09-06)
**Where:** Red Sea, near Jeddah  
**Cause:** Unconfirmed at the time of reporting; ship-anchor damage was the leading theory.

Cuts to SEA-ME-WE 4 and IMEWE in the Red Sea disrupted connectivity in the Gulf and South Asia. Microsoft warned of higher Azure latency on routes through the Middle East.

**Impact**
- SMW4 and IMEWE were reported cut (EIG and FALCON reportedly affected too); SMW5, AAE-1 and PEACE were not affected.
- Measurements showed higher latency on Europe-India cloud routes such as Dublin-Mumbai; impact was felt in the UAE, India and elsewhere.

**Recovery:** Traffic was re-routed within hours, at higher latency. Physical repairs were expected to take weeks to months.

**Lessons**
- Cloud regions inherit the risk of the subsea routes they depend on.
- Having several cables on parallel routes kept Europe-Asia traffic flowing.

**DIA replay:** Analogy: the modelled Europe-Jeddah and Europe-India routes through the Red Sea are cut.

**Sources:** [Kentik - Subsea cables parted in Red Sea again](https://www.kentik.com/blog/subsea-cables-parted-in-red-sea-again) · [Al Jazeera - Internet disruptions after Red Sea cable cuts](https://www.aljazeera.com/news/2025/9/7/internet-disruptions-in-middle-east-and-south-asia-after-red-sea-cable-cuts) · [Network World - Red Sea cable cuts trigger latency for Azure](https://www.networkworld.com/article/4052813/red-sea-cable-cuts-trigger-latency-for-azure-cloud-services-across-asia-and-the-middle-east.html)

### AWS us-east-1 outage (DynamoDB DNS) (2025-10-20)
**Where:** Northern Virginia, USA  
**Cause:** Race condition between DNS automation components, which left an empty DNS record.

A latent race condition in DynamoDB's automated DNS management removed every IP address for the regional endpoint. The failure cascaded into EC2, load balancers, Lambda and many dependent services.

**Impact**
- Elevated errors in DynamoDB, EC2 launches, Network Load Balancer, Lambda, ECS/EKS/Fargate, STS/IAM sign-in, Redshift, Amazon Connect and others.
- Large numbers of consumer and business apps that depend on us-east-1 were disrupted.

**Recovery:** From 23:48 PDT on 19 October to 14:20 PDT on 20 October 2025, about 14.5 hours in total.

**Lessons**
- When one region concentrates many dependencies, a single failure cascades widely.
- Multi-region failover has to be designed and tested, not assumed.

**DIA replay:** Analogy: the modelled US East hub (New York, the closest node to Northern Virginia) goes offline.

**Sources:** [AWS - Summary of the Amazon DynamoDB service disruption (us-east-1)](https://aws.amazon.com/message/101925) · [ThousandEyes - AWS outage analysis, October 20 2025](https://www.thousandeyes.com/blog/aws-outage-analysis-october-20-2025)
