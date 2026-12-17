# Roots & Routes

A cultural discovery and trip planning website for Chinese Americans, families exploring their heritage and first-time visitors to China. Start with a dish or a family story, find the city on the map, then save a day of places to visit.

[Travel](html/travel.html) · [Apps and phrasebook](html/apps.html) · [Food](html/food.html) · [Culture](html/culture.html) · [History](html/history.html) · [Gallery](html/gallery.html)

![China travel map with a searchable list of provinces and city pins](docs/map-overview.jpg)

## Plan a day

1. Open **Travel → City guides**. Choose from 15 cities and 45 stops with Chinese addresses, local tips and links to the address listings.
2. Save a few stops to a day. In **My trip**, reorder stops, move them to another day, or choose **Map this day**. The numbered lines show visit order. Use the Amap links for directions.
3. Tap **Show driver** for the Chinese destination and address, pinyin and English. The card also works from the saved itinerary.
4. Use **Apps** to check off preparations and listen to 12 Mandarin phrases for transit, meals and emergencies.

<img src="docs/map-mobile-preview.jpg" width="31%" alt="Sichuan with local boundaries and Chengdu selected"> <img src="docs/day-route.jpg" width="31%" alt="A day in Suzhou with three numbered stops"> <img src="docs/driver-card.jpg" width="31%" alt="Full-screen address card for People’s Park in Chengdu">

## Take the guide offline

On HTTPS or localhost, choose **Save offline** in the footer, checklist or trip planner. Wait for **Saved offline ✓** before disconnecting. The download is about 3.6 MB and includes all eight pages, the map, illustrations, app icons and audio. The browser can install the site from its menu or add it to the Home Screen. External searches, app stores and linked sources still need a connection.

Trips and checklist progress stay in the current browser’s local storage. Offline files live in Cache Storage. Clearing site data removes both. There is no account, analytics service, API key or server database.

## Run locally

The checked-in site uses plain HTML, CSS and JavaScript. From the repository root run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit [localhost](http://127.0.0.1:8000/). Opening `index.html` directly also supports reading guides and exploring the map. Service workers need HTTPS or localhost. Without JavaScript, all 15 guides are available as expandable sections.

![City guide showing Beijing travel tips and place cards](docs/city-guides.jpg)

## Edit and publish

Edit [data/cities.json](data/cities.json) to change outings, costs, search phrases, addresses or coordinates. Keep each ID stable so saved trips survive updates. See [the guide data notes](docs/travel-data.md) for fields, sources and editorial checks.

After editing site files, run the standard-library Python build and checks from the project root.

```sh
python3 scripts/build.py
python3 scripts/check.py
```

The build refreshes the embedded data and no-JavaScript sections in `html/travel.html`, compresses the two local map datasets into `data/map.json.gz` and versions the service worker’s file list in `offline-assets.js`. Keep the generated files with the website when publishing. Pages load the boundaries only when someone opens the map or saves the site offline. Older browsers and file previews use the original scripts.

Serve the repository root as a static site. Page links, the manifest and service worker use relative paths. Canonical and social preview URLs assume [the project’s GitHub Pages address](https://oche-lake.github.io/tour_china/). Change those URLs in the eight HTML files if hosting elsewhere.

To check a release, open Travel in a fresh browser profile, select a region by name, plan two days and reload. Save offline, turn off networking and reopen a city link such as `html/travel.html?city=chengdu#map`. Confirm the route, driver card, checklist and audio still work.

## Credits and limits

The [About page](html/about.html) lists the cultural references and app publishers. See [map sources and licenses](docs/map-data.txt) and [illustration notes](docs/desktop-images.md). Mandarin audio was synthesized locally with [MeloTTS](https://github.com/myshell-ai/MeloTTS) through [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx).

Boundaries and stop locations are approximate. Daily budgets are planning estimates per traveler for food, local transport and admissions. Confirm the exact gate, opening hours and booking rules directly with the venue.
