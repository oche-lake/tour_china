# Adding local recommendations to Roots & Routes

Start with one outing that a visitor can follow using only English and a few Chinese names. A good first test is afternoon tea at People’s Park in Chengdu. A reader can learn about [tea traditions](../html/culture.html#tea), use the [city map](../html/travel.html#map) to find the park, and follow the [app guide](../html/apps.html#reviews) to compare nearby restaurants.

## Edit the city directory

The source of truth is [data/cities.json](../data/cities.json). Run `python3 scripts/build.py` after changing it. The generated copy in Travel supports file previews and contains a readable fallback for visitors with JavaScript disabled.

| Field | Meaning |
| --- | --- |
| `id` | Stable, unique lowercase slug for each city and stop. Trip storage refers to place IDs. A link like `travel.html?city=xian#map` uses the city ID. |
| `region`, `name`, `zh`, `lon`, `lat` | Exact region name from the map, display names and approximate geographic coordinates in decimal degrees. |
| `costCny`, `season`, `transit`, `outing` | Estimated daily minimum and maximum in yuan, suggested season, local travel advice and an original overview. Exclude hotels and intercity fares. |
| `walk`, `eat`, `budget` | Each pair contains a Chinese search phrase and its English meaning. |
| `places` | Stops with IDs, names, coordinates, `address`, `addressEn`, address `pinyin`, a practical `tip` and a `source` URL. Verify pronunciation and the exact branch or entrance. |

The map displays stop order using straight lines between approximate coordinates. Amap receives names and cities for search. The site does not send saved itineraries to a server.

## Free · Use the current site

The map uses [local region outlines](../js/regions.js), a [coastal backdrop](../img/city-map.svg) and 15 city guides in [cities.json](../data/cities.json). [Map controls](../js/map.js) work offline. Each pin opens a city guide with three Chinese searches and English explanations. Selecting a region without a featured city gives travelers broader searches for that area. Each place opens an [Amap search](https://lbs.amap.com/api/uri-api/guide/search/search). External links need a connection. No API key or paid data feed is required.

The map uses simplified Natural Earth 1:10m [administrative subdivisions](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-1-states-provinces/) and [outlines](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-countries/). The index includes 31 mainland divisions, Hong Kong, Macau and Taiwan. Treat these as travel destinations. The artwork uses an Albers equal-area projection with standard parallels at 25° and 47° N. Enter city coordinates in longitude and latitude and match the English region name in the index to position a pin.

The [local boundary layer](../js/subdivisions.js) stores shared border paths and label positions in the same projection. The map clips each path to the selected region, then places as many names as will fit around the city pins. See the [data credits](map-data.txt) before updating the geometry.

1. Select Chengdu and **A day out**. Try 成都 人民公园 喝茶 攻略 in RedNote and Douyin. If a search link redirects, paste the phrase into the app.
2. Compare recent posts from different people. Watch for sponsorship and check the month of the visit. A short clip can help a visitor recognize an entrance.
3. Confirm the Chinese name, exact branch, prices, hours and booking requirements with the venue. Check recent reviews on Dianping. Keep the source link and date checked for each factual claim.
4. Write an original route in English. Include a Chinese place name visitors can show a driver, an approximate time commitment, a cost range in RMB when verified, and a backup stop. Link to the original posts. Get permission before reusing photos, videos or translated text.

Keep editorial recommendations and venue ratings separate. Likes and saves show interest in a post. A venue rating should identify the provider and branch. Leave it out when the match is uncertain.

## Budget · Test ratings in one city

First check whether the planned use qualifies under [Amap’s terms](https://lbs.amap.com/pages/terms). Commercial licensing is separate from request charges. [Amap’s pricing table](https://lbs.amap.com/pages/base_service_price) lists 5,000 monthly basic searches for verified individual developers, zero for unverified accounts and a rate of CNY 30 per 10,000 billable basic searches. Confirm the current quota and permission to display results before budgeting.

For an approved pilot, keep the web service key on a server. Let visitors request a lookup for a specific listing. Send its Chinese name and city to [Amap place search](https://lbs.amap.com/api/webservice/guide/api-advanced/newpoisearch) with `show_fields=business`. Check the address and display `business.rating` with attribution only for a confirmed match. The field may be absent. Keep the existing outbound link available if the API fails. Follow the provider’s limits on storage, caching and display.

## Best for a larger guide · Work directly with creators

Commission a bilingual local contributor to walk each route and supply original notes and images. Agree on payment, attribution, translation rights, publication duration and updates. Ask for a quote per verified outing. Give readers the date of the last visit and disclose sponsored stops.

For automated discovery, [Douyin offers a search application](https://developer.open-douyin.com/product/search). Its [developer rules](https://developer.open-douyin.com/docs/resource/zh-CN/dop/ability/search-management/item-search) restrict scraping, downloading and caching. [RedNote’s platform overview](https://miniapp.xiaohongshu.com/doc/DC214380) describes mini programs. I could not verify a public feed for republishing travel posts on a standalone website. Keep outbound search links unless the platform approves the intended integration.

## What to test with readers

- **First 24 hours** — Can a visitor go from the airport to a hotel, order dinner and get back using the app guide?
- **Family hometown finder** — Can a relative enter a place name in Chinese and share a bilingual card that distinguishes the city, district and village?
- **Offline day plan** — Can a visitor save a route with Chinese addresses, transit exits and a backup stop before losing Wi-Fi?
