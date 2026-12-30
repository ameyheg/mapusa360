# Mapusa Alive · Mapsa, Bardez, Goa

An interactive 3D reconstruction and living-town simulation of central **Mapusa (Mapsa), North Goa**, inspired by and reusing open/shared festival sculptures, CC0 character heads, Three.js r161, and audio loops from [`ameyheg/Margao360`](https://github.com/ameyheg/Margao360).

## Landmarks included
- **Gandhi Chowk (Gandhi Circle)** with Mahatma Gandhi bronze statue, marigold ring, benches & radiating avenues
- **Mapusa Municipal Market (est. 1960)** twin-arch clock gateway + **5 covered blocks** (*Spices & Chillies*, *Flower Market*, *Chorizo & Provisions*, *Pottery & Textiles*, *Bakery / Fish*)
- **Market Road storefronts**: *Cafe S. F. Xavier (Shop 141)*, *Cafe Sai Sadanand*, *Monalisa Stores (est. 1975)*, *The Golden Oven*, *Pascoal Bakery*, *Simonia Stores*
- **Heritage corners**: *Mapusa Residency*, *SBI & Sirsat Building*, *Hotel Vilena / Cremeux*, *Hotel Satyaheera / Tulsi Cafe*, *Comunidade Ghor*
- **St. Jerome's / Our Lady of Milagres Church (est. 1594)** with Baroque gable, swinging belfry bells, churchyard cross & shared oil-lamp votive shrine
- **Maruti (Hanuman) Temple Hill (1840s)** & **Chhatrapati Shivaji Maharaj Statue**
- **KTC Bus Stand**, **Taxi & Motorcycle Pilot Stand**, and **Bodgeshwar Fairground Maidan**

## Run locally
Because ES modules and binary assets are fetched over HTTP, serve the folder locally:

```bash
cd MapusaAlive
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Controls & features
- **7 Tours / Modes**: *A Day in Mapusa*, *Drone tour*, *Scooter tour*, *Walking tour*, *Free walk* (`WASD` + drag to look), *Ride a scooter* (`W/A/S/D` or arrows + `H` for horn), *Free flight*
- **9 Market & Festival Modes**: *Everyday*, *Friday Market*, *Milagres Feast*, *Bodgeshwar Zatra* (animated giant Ferris wheel), *Carnival* (6 floats incl. King Momo), *Shigmo* (9 sculpted deity/epic floats + Romtamel troupe), *Narkasur* (7 animated demon effigies), *Akash Kandeel (Diwali)*, *Christmas*
- **24 Mapusa Residents**: Walking on a real pathfinding graph, opening umbrellas in monsoon rain, clickable via the **Live Map** atlas or in Free Walk / Scooter mode, with memories saved in `localStorage`.
- **Atmosphere**: 0–24h sun/sky slider, Monsoon rain toggle, Road closure toggle, Market arch paint themes (*Laterite terracotta*, *Vintage Bardez ochre*, *Lime ivory & teal*), Quality tiers, Music & Ambience mixer, PNG Snapshot export, and Shareable URL hash links.

## Asset attribution
- **Three.js r161 & OrbitControls** (MIT License) vendored from `ameyheg/Margao360`.
- **SDF festival sculptures** (`carnival.bin`, `gods.bin`, `shigmo.bin`, `narkasur.bin`, `sea.bin`, `sets.bin`), **CC0 MakeHuman HM08 head mesh** (`head-asset.txt`), and **audio loops** (`assets/audio/*.mp3`) reused from `ameyheg/Margao360`.
- **Synthesized SFX**: Web Audio *poder* brass horn and church bells (`audio.js`).
