const cities = [
    {
        name: 'Beijing', region: 'Beijing', zh: '北京', lon: 116.41, lat: 39.90,
        outing: 'Explore the Temple of Heaven, then look for a nearby noodle shop. Compare the names of the gates when you plan your walk.',
        landmark: 'Temple of Heaven', address: '天坛公园',
        walk: ['北京 天坛 半日游', 'Half a day at the Temple of Heaven'],
        eat: ['北京 炸酱面 本地人推荐', 'Beijing noodle shops locals recommend for fried bean sauce noodles'],
        budget: ['北京 免费景点 攻略', 'Free attractions in Beijing']
    },
    {
        name: 'Xi’an', region: 'Shaanxi', zh: '西安', lon: 108.94, lat: 34.34,
        outing: 'Start near the South Gate of the city wall and walk toward the Bell Tower. Look for a bowl of wide noodles with hot chili oil.',
        landmark: 'South Gate', address: '西安城墙永宁门',
        walk: ['西安 城墙 钟楼 步行路线', 'A walk from the city wall to the Bell Tower'],
        eat: ['西安 油泼面 老店', 'Longstanding shops serving noodles with sizzling chili oil'],
        budget: ['西安 穷游 交通攻略', 'Getting around Xi’an on a budget']
    },
    {
        name: 'Shanghai', region: 'Shanghai', zh: '上海', lon: 121.47, lat: 31.23,
        outing: 'Walk along the Bund just before sunset. Compare the old waterfront buildings with the towers across the river in Pudong.',
        landmark: 'The Bund', address: '外滩',
        walk: ['上海 外滩 夜景 散步路线', 'An evening walk along the Bund'],
        eat: ['上海 生煎 本地人推荐', 'Where locals eat pan-fried buns'],
        budget: ['上海 免费博物馆 预约', 'Booking free museum visits in Shanghai']
    },
    {
        name: 'Chengdu', region: 'Sichuan', zh: '成都', lon: 104.07, lat: 30.57,
        outing: 'Spend an afternoon at a teahouse in People’s Park. Look at nearby restaurants before choosing a dinner spot for hot pot.',
        landmark: 'People’s Park', address: '人民公园',
        walk: ['成都 人民公园 喝茶 攻略', 'Tea at People’s Park'],
        eat: ['成都 社区火锅 推荐', 'Neighborhood hot pot restaurants in Chengdu'],
        budget: ['成都 平价小吃 路线', 'An affordable snack tour in Chengdu']
    },
    {
        name: 'Guilin', region: 'Guangxi', zh: '桂林', lon: 110.29, lat: 25.27,
        outing: 'Start with rice noodles in Guilin. Compare a river trip toward Yangshuo with a day exploring the paths beside the Yulong River.',
        landmark: 'Li River', address: '漓江',
        walk: ['桂林 阳朔 漓江 一日游', 'A day trip from Guilin to Yangshuo on the Li River'],
        eat: ['桂林 米粉 老店', 'Longstanding Guilin rice noodle shops'],
        budget: ['桂林 阳朔 公共交通 省钱', 'Saving money on public transit from Guilin to Yangshuo']
    }
];

const interest = document.querySelector('#interest');
const keywords = document.querySelector('#keywords');
const copyButton = document.querySelector('#copy');
let selected = cities[0];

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
    const place = document.querySelector('#landmark');
    const params = new URLSearchParams({ keyword: selected.address || selected.zh, view: 'map', src: 'RootsAndRoutes' });
    if (city) params.set('city', city.zh);
    place.textContent = (selected.landmark || selected.name) + ' · ' + params.get('keyword') + ' ↗';
    place.href = 'https://uri.amap.com/search?' + params;
    updateSearch();
}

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
