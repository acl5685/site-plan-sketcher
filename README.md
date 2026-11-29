# Site Plan Sketcher

A single-file, browser-based tool for sketching development site plans on top of real parcel data: parcels, roads, buildings, parking lots, setback checks, parking requirements, and exports (GeoJSON, CSV, DXF, project JSON).

No build step and no backend. Open `index.html` in a browser, or use the hosted version. It needs internet access for map tiles, CDN libraries and ArcGIS services. Work autosaves in your browser's localStorage.

Parking requirements follow Brecksville, OH Codified Ordinances Ch. 1183. Always confirm with the local planning and zoning office.

## Hand-off from another program

Another program (for example Site Genie) can hand a site to the sketcher and get the finished plan back. Nothing is sent anywhere unless the person presses a button.

**Sending a site in.** Either save the hand-off as a `.json` file and open it (Export tab, or drop it on the page), or open the sketcher in a new window or a frame and post the hand-off to it:

1. The sketcher posts `{kind:"site-handoff-ready", version:1}` to the window that opened it.
2. That window posts the hand-off (below) to the sketcher.
3. The sketcher answers `{kind:"site-handoff-opened", version:1, ref}` or `{kind:"site-handoff-error", version:1, message}`.

Only the window that opened the sketcher is listened to. A page at an address the sketcher does not know (see `HO_TRUST` in `index.html`; `localhost` is always allowed) has to be allowed by the person first. The site opens as a new project; the project that was open stays saved.

```json
{ "kind": "site-handoff", "version": 1,
  "from": "Site Genie",              // shown to the person
  "name": "Elm Street study A",      // becomes the project and sheet title
  "ref":  "any text",                // comes back unchanged with the plan
  "site": { },                       // GeoJSON Polygon, MultiPolygon, Feature or FeatureCollection, WGS84; each polygon is a parcel
  "roads": [ { "id": "rd_1", "kind": "public|private", "widthFt": 30, "name": "", "points": [[lng,lat]] } ],
  "rules": { "setbackFt": 15, "roadSetbackFt": 25, "buildingSeparationFt": 10, "frontYardFt": 35, "rearYardFt": 40,
             "minLotSf": 9000, "minLotWidthFt": 75, "minGreenPct": 20, "streetRowFt": 50, "streetPavementFt": 24,
             "stallsPerHome": 2, "stallsPerApartment": 1.5, "stallsPer1000SfBusiness": 5, "stallsPer1000SfFood": 20 } }
```

Only `kind`, `version` and `site` are required. Points may be `[lng, lat]` or `{lat, lng}`. A rule left out (or `null`) leaves that setting as the person has it; a rule that is present must be a usable number. A hand-off that cannot be read is refused with the reason, and the plan on screen is left alone.

**Getting the plan back.** While a handed-over site is open, the Export tab shows "Back to …" with **Send the plan back** (posts to the address the site came from, and to no other) and **Save a file to take back** (`site-plan-return.json`). Both carry:

```json
{ "kind": "site-plan-return", "version": 1, "ref": "any text", "name": "", "generated": "ISO-8601",
  "summary": { "siteSf": 0, "siteAc": 0, "buildings": 0, "footprintSf": 0, "floorAreaSf": 0, "units": 0, "commercialSf": 0,
               "stallsRequired": 0, "stallsProvided": 0, "imperviousSf": 0, "greenSf": 0, "greenPct": 0, "issues": 0 },
               // greenSf and greenPct: the part of the site not built on or paved; issues: how many problems the checks found
  "checks": [ { "building": "APT-1", "issues": ["…"] } ],
  "roads":  [ { "id": "rd_1", "name": "", "kind": "public|private", "widthFt": 30, "points": [[lng,lat]] } ],
  "plan":   { } }                    // the same GeoJSON the Export tab saves
```

## Tests

```
cd tests
npm i jsdom leaflet @turf/turf@6.5.0 proj4
node audit.js
```