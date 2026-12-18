// The build embeds data/cities.json so file previews and offline visits use the same guides.
const cities = JSON.parse(document.getElementById('city-data').textContent);
const get = id => document.getElementById(id);
const cityPicker = get('choose-city');
const interest = get('interest');
const keywords = get('keywords');
const copyButton = get('copy');
let selected;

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
    card.querySelector('h3').textContent = place.name;
    card.querySelector('b').textContent = place.zh;
    card.querySelector('.stop-meta').textContent = [place.locality, place.category, 'About ' + place.visitMinutes + ' min'].join(' · ');
    card.querySelector('.stop-tip').textContent = place.tip;
    if (place.selection === 'editorPick') {
        const reason = card.querySelector('.pick-reason');
        reason.querySelector('a').href = place.selectionSource;
        reason.append(place.whyVisit);
        reason.hidden = false;
    }
    card.querySelector('address').textContent = place.address;
    card.querySelector('.amap').href = amapLink(place);
    card.querySelector('.source').href = place.source;
    card.querySelector('.driver').onclick = () => showDriver(place);
    const save = card.querySelector('.save');
    save.dataset.place = place.id;
    save.onclick = () => trip.save(place.id);
    return card;
}
function updateSearch() {
    const [phrase, meaning] = selected[interest.value];
    document.querySelector('#meaning').textContent = meaning;
    keywords.textContent = phrase;
    copyButton.textContent = 'Copy';
    document.querySelector('#rednote').href = 'https://www.xiaohongshu.com/search_result?keyword=' + encodeURIComponent(phrase);
    document.querySelector('#douyin').href = 'https://www.douyin.com/search/' + encodeURIComponent(phrase);
}

const currencies = { CNY: '¥', HKD: 'HK$', MOP: 'MOP$', TWD: 'NT$' };

function showGuide(city, match) {
    selected = city;
    const name = document.createElement('span');
    name.lang = 'zh';
    name.textContent = city.zh;
    get('city').replaceChildren(city.name + ' · ', name);
    get('open-stops').textContent = match ? 'See ' + match.name + ' ↓' :
        'See ' + city.places.length + ' stops in ' + city.region + ' ↓';
    get('guide-view').scrollTop = 0;
    get('outing').textContent = city.outing;
    cityPicker.value = city.id;
    const { currency, min, max } = city.dailyBudget;
    get('cost').textContent = currencies[currency] + min + '–' + max;
    get('season').textContent = city.season;
    get('transit').textContent = city.transit;
    // Keep the matching stop first without changing the source or saved itinerary order.
    const places = match ? [match, ...city.places.filter(place => place !== match)] : city.places;
    get('stops').replaceChildren(...places.map(stopCard));
    trip.updateButtons();
    updateSearch();
}

cityPicker.add(new Option('Choose a city', ''));
cityPicker.options[0].disabled = true;
for (const city of [...cities].sort((a, b) => a.name.localeCompare(b.name))) {
    const region = city.name === city.region ? '' : ' · ' + city.region;
    cityPicker.add(new Option(city.name + ' · ' + city.zh + region, city.id));
}
get('guide-view').hidden = false;
interest.addEventListener('change', updateSearch);
copyButton.addEventListener('click', async () => {
    const phrase = keywords.textContent;
    try {
        await navigator.clipboard.writeText(phrase);
        if (keywords.textContent === phrase) copyButton.textContent = 'Copied';
    } catch {
        // File previews and some browsers restrict the clipboard.
        const range = document.createRange();
        range.selectNodeContents(keywords);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copyButton.textContent = 'Copy manually';
    }
});
