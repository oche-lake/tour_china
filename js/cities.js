// The build embeds data/cities.json so file previews and offline visits use the same guides.
const cities = JSON.parse(document.getElementById('city-data').textContent);
const get = id => document.getElementById(id);
const cityPicker = get('choose-city');
const interest = get('interest');
const keywords = get('keywords');
const copyButton = get('copy');
let selected, selectedStop;

// A Chinese search query, address for the driver and map lookup always use
// their original keys, even when the visible guide is in English.
function travelName(item) {
    return RR.pick(item.name, item.zh);
}

function setLabel(node, text) {
    node.classList.add('localized');
    node.lang = RR.lang === 'zh' ? 'zh' : 'en';
    node.textContent = text;
}

function showDriver(place) {
    get('driver-name').textContent = place.zh;
    get('driver-address').textContent = place.address;
    get('driver-reading').textContent = place.pinyin;
    get('driver-english').textContent = place.name + ' · ' + place.addressEn;
    get('driver').showModal();
}

function amapLink(place) {
    const query = new URLSearchParams({ keyword: place.zh, city: place.localityZh, view: 'map', src: 'RootsAndRoutes' });
    return 'https://uri.amap.com/search?' + query;
}

function stopCard(place) {
    const card = get('stop-card').content.firstElementChild.cloneNode(true);
    const heading = card.querySelector('h3');
    heading.id = 'stop-' + place.id;
    heading.append(RR.pair(place.name, place.zh));
    for (const control of card.querySelectorAll('button, a')) {
        control.setAttribute('aria-describedby', heading.id);
    }
    const category = 'category.' + place.category;
    function info(locality, lang) {
        const duration = RR.t('travel.minutes', {count: place.visitMinutes}, lang);
        return [locality, RR.t(category, {}, lang), duration].join(' · ');
    }
    card.querySelector('.stop-meta').append(RR.pair(info(place.locality, 'en'), info(place.localityZh, 'zh')));
    card.querySelector('.stop-tip').append(RR.pair(place.tip, place.tipZh));
    if (place.selection === 'editorPick') {
        const reason = card.querySelector('.pick-reason');
        reason.querySelector('a').href = place.selectionSource;
        reason.append(RR.pair(place.whyVisit, place.whyVisitZh));
        reason.hidden = false;
    }
    card.querySelector('address').append(RR.pair(place.addressEn, place.address));
    card.querySelector('.amap').href = amapLink(place);
    card.querySelector('.source').href = place.source;
    const driver = card.querySelector('.driver');
    driver.setAttribute('aria-haspopup', 'dialog');
    driver.onclick = () => showDriver(place);
    const save = card.querySelector('.save');
    save.dataset.place = place.id;
    save.onclick = () => trip.save(place.id);
    RR.apply(card);
    return card;
}

function updateSearch() {
    const [phrase, meaning] = selected[interest.value];
    get('meaning').textContent = meaning;
    keywords.textContent = phrase;
    setLabel(copyButton, RR.t('travel.copy'));
    document.querySelector('#rednote').href = 'https://www.xiaohongshu.com/search_result?keyword=' + encodeURIComponent(phrase);
    document.querySelector('#douyin').href = 'https://www.douyin.com/search/' + encodeURIComponent(phrase);
}

const currencies = { CNY: '¥', HKD: 'HK$', MOP: 'MOP$', TWD: 'NT$' };

function showGuide(city, match) {
    selected = city;
    selectedStop = match;
    get('city').replaceChildren(RR.pair(city.name, city.zh));
    updateGuideLabels();
    get('guide-view').scrollTop = 0;
    get('outing').replaceChildren(RR.pair(city.outing, city.outingZh));
    cityPicker.value = city.id;
    const { currency, min, max } = city.dailyBudget;
    get('cost').textContent = currencies[currency] + min + '–' + max;
    get('season').replaceChildren(RR.pair(city.season, city.seasonZh));
    get('transit').replaceChildren(RR.pair(city.transit, city.transitZh));
    // Keep the matching stop first without changing the source or saved itinerary order.
    const places = match ? [match, ...city.places.filter(place => place !== match)] : city.places;
    get('stops').replaceChildren(...places.map(stopCard));
    trip.updateButtons();
    updateSearch();
}

const sortedCities = [...cities].sort((a, b) => a.name.localeCompare(b.name));
cityPicker.add(new Option('', ''));
cityPicker.options[0].disabled = true;
for (const city of sortedCities) cityPicker.add(new Option('', city.id));

function updateGuideLabels() {
    if (!selected) return;
    const link = selectedStop
        ? RR.t('travel.see', {name: travelName(selectedStop)})
        : RR.t('travel.stops', {count: selected.places.length, region: RR.pick(selected.region, selected.regionZh)});
    setLabel(get('open-stops'), link);
}

function updateCityLanguage() {
    interest.setAttribute('aria-describedby', RR.lang === 'zh' ? 'keywords' : 'meaning');
    setLabel(cityPicker.options[0], RR.t('travel.choose'));
    sortedCities.forEach((city, i) => {
        const region = city.name === city.region ? '' : ' · ' + (RR.lang === 'zh' ? city.regionZh : city.region);
        setLabel(cityPicker.options[i + 1], travelName(city) + region);
    });
    updateGuideLabels();
    setLabel(copyButton, RR.t('travel.copy'));
}
updateCityLanguage();
RR.onChange(updateCityLanguage);
get('guide-view').hidden = false;
interest.addEventListener('change', updateSearch);
copyButton.addEventListener('click', async () => {
    const phrase = keywords.textContent;
    try {
        await navigator.clipboard.writeText(phrase);
        if (keywords.textContent === phrase) setLabel(copyButton, RR.t('travel.copied'));
    } catch {
        // File previews and some browsers restrict the clipboard.
        const range = document.createRange();
        range.selectNodeContents(keywords);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        setLabel(copyButton, RR.t('travel.manual'));
    }
});
