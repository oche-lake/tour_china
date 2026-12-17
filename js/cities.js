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

function amapLink(city, place) {
    const query = new URLSearchParams({ keyword: place.zh, city: city.zh, view: 'map', src: 'RootsAndRoutes' });
    return 'https://uri.amap.com/search?' + query;
}

function stopCard(city, place) {
    const card = get('stop-card').content.firstElementChild.cloneNode(true);
    card.querySelector('h3').textContent = place.name;
    card.querySelector('b').textContent = place.zh;
    card.querySelector('p').textContent = place.tip;
    card.querySelector('address').textContent = place.address;
    card.querySelector('.amap').href = amapLink(city, place);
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

// A region without a featured city still has useful bilingual search terms.
function showGuide(region, city) {
    selected = city || {
        name: region.name, zh: region.zh,
        outing: 'Choose a topic to find travel ideas for ' + region.name + '. Copy the Chinese phrase into a travel app or open one of the searches below.',
        walk: [region.zh + ' 一日游 攻略', 'Day trips in ' + region.name],
        eat: [region.zh + ' 特色美食 推荐', 'Regional dishes to try in ' + region.name],
        budget: [region.zh + ' 旅游 省钱攻略', 'Budget travel tips for ' + region.name]
    };
    document.querySelector('#city').textContent = selected.name + ' · ' + selected.zh;
    document.querySelector('#outing').textContent = selected.outing;
    // Regions without a city guide still offer local searches.
    cityPicker.value = city?.id || '';
    get('locate-city').disabled = !city;
    get('facts').hidden = get('estimate-note').hidden = !city;
    if (city) {
        get('cost').textContent = '¥' + city.costCny.join('–');
        get('season').textContent = city.season;
        get('transit').textContent = city.transit;
    }
    get('stops').replaceChildren(...(city?.places || []).map(place => stopCard(city, place)));
    trip.updateButtons();
    updateSearch();
}

cityPicker.add(new Option('Choose a city', ''));
cityPicker.options[0].disabled = true;
for (const city of [...cities].sort((a, b) => a.name.localeCompare(b.name))) {
    cityPicker.add(new Option(city.name + ' · ' + city.zh, city.id));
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
