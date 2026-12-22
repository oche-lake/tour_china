// Classic, synchronous script. Set the preference before the page's styles load.
(() => {
    'use strict';
    const root = document.documentElement;
    const storageKey = 'roots.lang';
    const modes = ['en', 'zh', 'both'];
    function preference(fallback) {
        try {
            const saved = localStorage.getItem(storageKey);
            return modes.includes(saved) ? saved : 'en';
        } catch {
            return fallback; // Private windows and file previews can block storage.
        }
    }
    let lang = preference('en');
    root.dataset.lang = lang;

    // Keep this object JSON-compatible so scripts/check.py can validate keys.
    const STRINGS = {
        "en": {
            "language": "Language",
            "nav.main": "Main",
            "nav.home": "Home",
            "nav.culture": "Culture",
            "nav.travel": "Travel",
            "nav.food": "Food",
            "nav.history": "History",
            "nav.ancient": "Ancient History",
            "nav.modern": "Modern History",
            "nav.apps": "Apps",
            "nav.gallery": "Gallery",
            "footer.home": "Roots and Routes home",
            "footer.about": "About",
            "footer.sources": "Sources",
            "footer.credits": "Credits",
            "theme.dark": "Dark mode",
            "theme.toLight": "Switch to light mode",
            "theme.toDark": "Switch to dark mode",
            "offline.save": "Save offline",
            "offline.saving": "Saving…",
            "offline.saved": "Saved offline ✓",
            "offline.retry": "Retry offline download",
            "history.timeline": "Timeline",
            "history.browse": "Browse the timeline ↓",
            "history.modern": "Modern History →",
            "history.handoff": "The modern timeline begins with the Opium War.",
            "history.takeaway": "In one sentence",
            "history.seeMap": "See it on the map →",
            "history.periods": "Periods",
            "history.find": "Find a dynasty, ruler, region or event",
            "history.result": "{count} result",
            "history.results": "{count} results",
            "history.none": "No matches.",
            "history.territory": "Territory",
            "history.regions": "Key regions",
            "history.rulers": "Rulers",
            "history.events": "Key events",
            "history.noRulers": "No rulers listed.",
            "history.noEvents": "No events listed.",
            "history.earlier": "← Previous",
            "history.later": "Next →",
            "history.missing": "This period has no separate entry in the current timeline. Choose a period below.",
            "history.fallback": "Couldn’t load the history file. Showing the copy saved with this page.",
            "map.enlarge": "Enlarge ↗",
            "map.sites": "Sites and regional centers",
            "map.outline": "Present-day China, including Taiwan",
            "map.stripes": "Stripes distinguish outlying jurisdictions from the core territory.",
            "map.approx": "Approximate boundaries",
            "map.early": "Early sites and regional centers are approximate.",
            "map.atlas": "Jiangshan Atlas",
            "map.area": "Estimated peak area",
            "map.reading": "Reading the maps",
            "map.credits": "History data and map credits",
            "map.data": "History JSON",
            "map.estimates": "Map data and estimates",
            "map.download": "Map sources ↓",
            "map.license": "Map license (GPL-3.0)",
            "map.zoomOut": "Zoom out",
            "map.zoomIn": "Zoom in",
            "map.fit": "Fit",
            "map.close": "Close map",
            "map.viewport": "Map. Zoom in to scroll or drag.",
            "modern.loading": "Loading modern history…",
            "modern.error": "Modern history couldn’t load",
            "modern.check": "Check that the local server can serve",
            "modern.again": ", then try again.",
            "modern.retry": "Try again",
            "modern.ancient": "← Ancient History",
            "modern.handoff": "Revisit the Qing before the Opium War.",
            "modern.position": "Period {current} of {total}",
            "modern.themes": "Themes",
            "modern.allThemes": "All themes",
            "modern.figures": "Figures",
            "modern.scientists": "Scientists",
            "modern.periods": "Historical periods",
            "modern.about": "About the timeline",
            "modern.topics": "Topics",
            "modern.wars": "Wars",
            "modern.treaties": "Treaties",
            "modern.uprisings": "Uprisings",
            "modern.leaders": "Leaders",
            "modern.events": "Key Events",
            "modern.search": "Search figures and scientists by English or Chinese name",
            "modern.placeholder": "English or Chinese name",
            "modern.categories": "Categories",
            "modern.figureCategories": "Figure categories",
            "modern.all": "All",
            "modern.field": "Field",
            "modern.allFields": "All fields",
            "modern.noFigures": "No figures match these filters.",
            "modern.noScientists": "No scientists match these filters.",
            "modern.counts": "Figures {figures}, scientists {scientists}",
            "modern.notes": "Data and image notes",
            "modern.date": "Reference date",
            "modern.download": "Download JSON ↓",
            "modern.back": "← Back",
            "modern.close": "Close ×",
            "modern.closeProfile": "Close profile",
            "modern.relationships": "Relationships",
            "modern.living": "Living",
            "modern.source": "Based on the mainstream Chinese textbook narrative.",
            "home.start": "Start exploring →",
            "culture.unesco": "Read the UNESCO entry ↗",
            "gallery.openGuilin": "Enlarge Guilin",
            "gallery.openSoupDumplings": "Enlarge Soup dumplings",
            "gallery.openPalaceRooftops": "Enlarge Palace rooftops",
            "gallery.openBronzeVessel": "Enlarge Bronze vessel",
            "gallery.openShanghai": "Enlarge Shanghai",
            "gallery.openLanzhouNoodles": "Enlarge Lanzhou noodles",
            "gallery.openWaterTown": "Enlarge Water town",
            "gallery.openTerracottaArmy": "Enlarge Terracotta Army",
            "gallery.openTempleOfHeaven": "Enlarge Temple of Heaven",
            "gallery.close": "Close ×",
            "apps.toc": "On this page",
            "apps.progress": "Departure progress",
            "apps.complete": "{count} of {total} complete",
            "apps.storage": "Progress stays in this browser.",
            "apps.temporary": "Storage is unavailable. Checks only last on this page.",
            "travel.showBeijing": "Show Beijing on the map →",
            "travel.showGuilin": "Show Guilin on the map →",
            "travel.showShanghai": "Show Shanghai on the map →",
            "travel.showChengdu": "Show Chengdu on the map →",
            "travel.showXian": "Show Xi’an on the map →",
            "travel.more": "Read more",
            "travel.less": "Show less",
            "travel.guides": "City guides ↓",
            "travel.map": "Explore the map",
            "travel.mapShort": "Map",
            "travel.trip": "My trip",
            "travel.open": "Open interactive map",
            "travel.none": "No matches. Try another name.",
            "travel.browse": "Browse city guides ↓",
            "travel.editDay": "Edit day →",
            "travel.explore": "Explore",
            "travel.locate": "Show on map",
            "travel.best": "Best time",
            "travel.price": "Daily estimate",
            "travel.transit": "Getting around",
            "travel.walk": "A day out",
            "travel.eat": "Local food",
            "travel.budget": "Budget tips",
            "travel.rednote": "Search RedNote ↗",
            "travel.douyin": "Search Douyin ↗",
            "travel.planning": "Planning",
            "travel.newDay": "Add day",
            "travel.showRoute": "Map this day",
            "travel.findMore": "Find more stops ↑",
            "travel.removeDay": "Remove empty day",
            "travel.close": "Close ×",
            "travel.pick": "Editor’s pick ↗",
            "travel.amap": "Amap ↗",
            "travel.source": "Place source ↗",
            "travel.driver": "Show driver",
            "travel.ideas": "Find local ideas",
            "travel.provinces": "Provinces",
            "travel.reset": "Reset",
            "travel.resetAria": "Reset map to all regions",
            "travel.regions": "Provinces and regions",
            "travel.search": "Find a province, city or attraction in English or Chinese",
            "travel.interactive": "Interactive travel map",
            "travel.pins": "City pins",
            "travel.zoomIn": "Zoom in",
            "travel.zoomOut": "Zoom out",
            "travel.driverAria": "Address to show a driver",
            "travel.placeholder": "Region, city or place",
            "travel.keys": "Use arrow keys to pan, plus and minus to zoom, and Home to reset. Use the Provinces button to choose any region.",
            "home.show": "Show {name}",
            "home.pause": "Pause slideshow",
            "home.play": "Play slideshow",
            "travel.choose": "Choose a city",
            "travel.see": "See {name} ↓",
            "travel.cityGuide": "{name} city guide",
            "travel.exploreCity": "Explore {name} ↓",
            "travel.stops": "See {count} stops in {region} ↓",
            "travel.all": "All regions",
            "travel.loading": "Loading map…",
            "travel.error": "Couldn’t load the map. Try again with a connection or use the city guides below.",
            "travel.order": "Stop order",
            "travel.overview": "Trip overview",
            "travel.minutes": "About {count} min",
            "travel.copy": "Copy",
            "travel.copied": "Copied",
            "travel.manual": "Copy manually",
            "travel.day": "Day {day}",
            "travel.saved": "Saved to day {day}",
            "travel.save": "Save to day {day}",
            "travel.notice": "Saved in this browser. Clearing site data removes your trip.",
            "travel.warning": "Storage is unavailable. Your plan only lasts on this page.",
            "travel.savedStatus": "{name} saved to day {day}.",
            "travel.earlier": "Earlier",
            "travel.later": "Later",
            "travel.reorder": "{name} moved to stop {index}.",
            "travel.move": "Move {name} to day",
            "travel.moved": "{name} moved to day {day}.",
            "travel.remove": "Remove",
            "travel.removed": "{name} removed.",
            "travel.dayRemoved": "Empty day removed.",
            "travel.dayAdded": "Day {day} added. Save stops from the city guides.",
            "category.Art": "Art",
            "category.Gardens": "Gardens",
            "category.Heritage": "Heritage",
            "category.Museums": "Museums",
            "category.Nature": "Nature",
            "category.Neighborhoods": "Neighborhoods",
            "category.Sacred sites": "Sacred sites",
            "category.Views": "Views",
            "category.Wildlife": "Wildlife"
        },
        "zh": {
            "language": "语言",
            "nav.main": "主导航",
            "nav.home": "首页",
            "nav.culture": "文化",
            "nav.travel": "旅行",
            "nav.food": "美食",
            "nav.history": "历史",
            "nav.ancient": "古代史",
            "nav.modern": "近现代史",
            "nav.apps": "应用",
            "nav.gallery": "图集",
            "footer.home": "Roots & Routes 首页",
            "footer.about": "关于我们",
            "footer.sources": "资料来源",
            "footer.credits": "致谢",
            "theme.dark": "深色模式",
            "theme.toLight": "切换到浅色模式",
            "theme.toDark": "切换到深色模式",
            "offline.save": "离线保存",
            "offline.saving": "正在保存…",
            "offline.saved": "已离线保存 ✓",
            "offline.retry": "重试离线下载",
            "history.timeline": "时间轴",
            "history.browse": "浏览时间轴 ↓",
            "history.modern": "近现代史 →",
            "history.handoff": "近现代史时间轴从鸦片战争开始。",
            "history.takeaway": "一句话概括",
            "history.seeMap": "在地图上查看 →",
            "history.periods": "历史时期",
            "history.find": "搜索朝代、统治者、地区或事件",
            "history.result": "找到 {count} 条结果",
            "history.results": "找到 {count} 条结果",
            "history.none": "未找到匹配项。",
            "history.territory": "疆域",
            "history.regions": "主要地区",
            "history.rulers": "统治者",
            "history.events": "重要事件",
            "history.noRulers": "暂无统治者记录。",
            "history.noEvents": "暂无事件记录。",
            "history.earlier": "← 上一时期",
            "history.later": "下一时期 →",
            "history.missing": "当前时间轴中没有这个时期的独立条目。请从下方选择其他时期。",
            "history.fallback": "历史数据加载失败，正在显示本页保存的内容。",
            "map.enlarge": "放大 ↗",
            "map.sites": "遗址与区域中心",
            "map.outline": "现代中国轮廓，含台湾",
            "map.stripes": "斜线区表示外围辖区，与核心疆域相区别。",
            "map.approx": "疆界为示意",
            "map.early": "早期遗址和区域中心的位置为示意。",
            "map.atlas": "江山时序",
            "map.area": "极盛时期面积估算",
            "map.reading": "地图说明",
            "map.credits": "历史数据与地图来源",
            "map.data": "历史数据 JSON",
            "map.estimates": "地图数据与面积估算",
            "map.download": "地图源文件 ↓",
            "map.license": "地图许可协议 (GPL-3.0)",
            "map.zoomOut": "缩小",
            "map.zoomIn": "放大",
            "map.fit": "适应窗口",
            "map.close": "关闭地图",
            "map.viewport": "地图。放大后可滚动或拖动。",
            "modern.loading": "正在加载近现代史…",
            "modern.error": "近现代史加载失败",
            "modern.check": "请确认本地服务器可以提供",
            "modern.again": "，然后重试。",
            "modern.retry": "重试",
            "modern.ancient": "← 古代史",
            "modern.handoff": "回顾鸦片战争前的清朝。",
            "modern.position": "第 {current} 期，共 {total} 期",
            "modern.themes": "主题",
            "modern.allThemes": "全部主题",
            "modern.figures": "历史人物",
            "modern.scientists": "科学家",
            "modern.periods": "历史时期",
            "modern.about": "时间轴说明",
            "modern.topics": "主题",
            "modern.wars": "战争",
            "modern.treaties": "条约",
            "modern.uprisings": "起义",
            "modern.leaders": "领导人物",
            "modern.events": "重要事件",
            "modern.search": "按中文名或英文名搜索历史人物和科学家",
            "modern.placeholder": "输入中文名或英文名",
            "modern.categories": "类别",
            "modern.figureCategories": "人物类别",
            "modern.all": "全部",
            "modern.field": "领域",
            "modern.allFields": "全部领域",
            "modern.noFigures": "没有符合筛选条件的历史人物。",
            "modern.noScientists": "没有符合筛选条件的科学家。",
            "modern.counts": "历史人物 {figures} 位，科学家 {scientists} 位",
            "modern.notes": "数据与图片说明",
            "modern.date": "参考日期",
            "modern.download": "下载 JSON ↓",
            "modern.back": "← 返回",
            "modern.close": "关闭 ×",
            "modern.closeProfile": "关闭人物详情",
            "modern.relationships": "人物关系",
            "modern.living": "健在",
            "modern.source": "内容依据中国主流教材叙事。",
            "home.start": "开始探索 →",
            "culture.unesco": "阅读联合国教科文组织的介绍 ↗",
            "gallery.openGuilin": "放大查看桂林",
            "gallery.openSoupDumplings": "放大查看小笼包",
            "gallery.openPalaceRooftops": "放大查看宫殿",
            "gallery.openBronzeVessel": "放大查看青铜器",
            "gallery.openShanghai": "放大查看上海",
            "gallery.openLanzhouNoodles": "放大查看兰州牛肉面",
            "gallery.openWaterTown": "放大查看水乡",
            "gallery.openTerracottaArmy": "放大查看兵马俑",
            "gallery.openTempleOfHeaven": "放大查看天坛",
            "gallery.close": "关闭 ×",
            "apps.toc": "本页目录",
            "apps.progress": "出发清单完成进度",
            "apps.complete": "已完成 {count} 项，共 {total} 项",
            "apps.storage": "进度保存在此浏览器中。",
            "apps.temporary": "无法保存进度，勾选记录仅在本页有效。",
            "travel.showBeijing": "在地图上查看北京 →",
            "travel.showGuilin": "在地图上查看桂林 →",
            "travel.showShanghai": "在地图上查看上海 →",
            "travel.showChengdu": "在地图上查看成都 →",
            "travel.showXian": "在地图上查看西安 →",
            "travel.more": "展开",
            "travel.less": "收起",
            "travel.guides": "城市指南 ↓",
            "travel.map": "探索地图",
            "travel.mapShort": "地图",
            "travel.trip": "我的行程",
            "travel.open": "打开互动地图",
            "travel.none": "没有找到匹配的结果，请换个名称试试。",
            "travel.browse": "浏览城市指南 ↓",
            "travel.editDay": "编辑当天行程 →",
            "travel.explore": "选择城市",
            "travel.locate": "在地图上查看",
            "travel.best": "最佳时节",
            "travel.price": "每日预算",
            "travel.transit": "交通建议",
            "travel.walk": "一日游",
            "travel.eat": "当地美食",
            "travel.budget": "省钱攻略",
            "travel.rednote": "搜索小红书 ↗",
            "travel.douyin": "搜索抖音 ↗",
            "travel.planning": "安排行程",
            "travel.newDay": "增加一天",
            "travel.showRoute": "查看当天路线",
            "travel.findMore": "查找更多景点 ↑",
            "travel.removeDay": "删除空白行程日",
            "travel.close": "关闭 ×",
            "travel.pick": "编辑推荐 ↗",
            "travel.amap": "高德地图 ↗",
            "travel.source": "景点来源 ↗",
            "travel.driver": "出示给司机",
            "travel.ideas": "寻找本地灵感",
            "travel.provinces": "省份",
            "travel.reset": "重置",
            "travel.resetAria": "重置地图，显示所有地区",
            "travel.regions": "省份和地区",
            "travel.search": "用中文或英文搜索省份、城市或景点",
            "travel.interactive": "互动旅行地图",
            "travel.pins": "城市标记",
            "travel.zoomIn": "放大",
            "travel.zoomOut": "缩小",
            "travel.driverAria": "出示给司机的地址",
            "travel.placeholder": "地区、城市或景点",
            "travel.keys": "用方向键移动，加减键缩放，按 Home 键重置。选择“省份”按钮即可查找各个地区。",
            "home.show": "查看{name}",
            "home.pause": "暂停轮播",
            "home.play": "播放轮播",
            "travel.choose": "选择城市",
            "travel.see": "查看{name} ↓",
            "travel.cityGuide": "{name}城市指南",
            "travel.exploreCity": "探索{name} ↓",
            "travel.stops": "查看{region}的{count}处景点 ↓",
            "travel.all": "全部地区",
            "travel.loading": "正在加载地图…",
            "travel.error": "地图加载失败。请联网后重试，或查看下方的城市指南。",
            "travel.order": "游览顺序",
            "travel.overview": "行程概览",
            "travel.minutes": "约{count}分钟",
            "travel.copy": "复制",
            "travel.copied": "已复制",
            "travel.manual": "请手动复制",
            "travel.day": "第{day}天",
            "travel.saved": "已收藏至第{day}天",
            "travel.save": "收藏至第{day}天",
            "travel.notice": "行程保存在当前浏览器中。清除网站数据会删除行程。",
            "travel.warning": "无法使用浏览器存储，行程仅在当前页面有效。",
            "travel.savedStatus": "已将{name}收藏至第{day}天。",
            "travel.earlier": "上移",
            "travel.later": "下移",
            "travel.reorder": "已将{name}移至第{index}站。",
            "travel.move": "将{name}移到其他日期",
            "travel.moved": "已将{name}移至第{day}天。",
            "travel.remove": "移除",
            "travel.removed": "已移除{name}。",
            "travel.dayRemoved": "已删除空白行程日。",
            "travel.dayAdded": "已添加第{day}天。可从城市指南收藏景点。",
            "category.Art": "艺术",
            "category.Gardens": "园林",
            "category.Heritage": "历史遗迹",
            "category.Museums": "博物馆",
            "category.Nature": "自然风光",
            "category.Neighborhoods": "街区",
            "category.Sacred sites": "宗教场所",
            "category.Views": "观景",
            "category.Wildlife": "野生动物"
        }
    };

    const listeners = new Set();
    const uiLanguage = () => lang === 'zh' ? 'zh' : 'en';

    function t(key, values = {}, language = uiLanguage()) {
        const label = STRINGS[language][key];
        if (typeof label !== 'string') return key;
        return label.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
    }

    // Options, SVG titles and other plain-text controls cannot contain spans.
    function pick(en, zh) {
        return lang === 'both' ? en + ' · ' + zh : lang === 'zh' ? zh : en;
    }

    function pair(en, zh) {
        const fragment = document.createDocumentFragment();
        for (const [language, value] of [['en', en], ['zh', zh]]) {
            const span = document.createElement('span');
            span.className = 'tr';
            span.lang = language;
            span.textContent = value;
            fragment.append(span);
        }
        return fragment;
    }

    // Only replace the label. Counts, links and form controls can follow it.
    function apply(scope) {
        for (const node of scope.querySelectorAll('[data-i18n]')) {
            const label = t(node.dataset.i18n);
            if (node.firstChild?.nodeType === Node.TEXT_NODE) {
                node.firstChild.data = label + (node.childElementCount ? ' ' : '');
            } else {
                node.prepend(label);
            }
            node.lang = uiLanguage();
        }
        for (const node of scope.querySelectorAll('[data-i18n-aria]')) {
            node.setAttribute('aria-label', t(node.dataset.i18nAria));
            node.lang = uiLanguage();
        }
        for (const node of scope.querySelectorAll('[data-i18n-placeholder]')) {
            node.placeholder = t(node.dataset.i18nPlaceholder);
            node.lang = uiLanguage();
        }
        for (const img of scope.querySelectorAll('img[data-alt-zh]')) {
            img.dataset.altEn ??= img.alt;
            img.alt = lang === 'zh' ? img.dataset.altZh : img.dataset.altEn;
            img.lang = uiLanguage();
        }
    }

    function onChange(callback) {
        listeners.add(callback);
        return () => listeners.delete(callback);
    }

    window.RR = { get lang() { return lang; }, t, onChange, apply, pick, pair };

    function setLanguage(next) {
        if (next === lang) return;
        lang = next;
        root.dataset.lang = lang;
        apply(document);
        for (const notify of listeners) notify(lang);
    }

    function choose(next) {
        if (!modes.includes(next)) return;
        try { localStorage.setItem(storageKey, next); } catch { /* Keep this page usable. */ }
        setLanguage(next);
    }

    // Going back to a cached page skips the initial script execution.
    window.addEventListener('pageshow', event => {
        if (event.persisted) setLanguage(preference(lang));
    });

    document.addEventListener('DOMContentLoaded', () => {
        const group = document.createElement('div');
        group.className = 'lang-switch';
        group.setAttribute('role', 'group');
        group.dataset.i18nAria = 'language';
        group.innerHTML = `
            <button type="button" data-lang="en" lang="en">EN</button>
            <button type="button" data-lang="zh" lang="zh">中文</button>
            <button type="button" data-lang="both" lang="en">EN+<span lang="zh">中</span></button>`;
        const buttons = [...group.querySelectorAll('button')];
        function update() {
            for (const button of buttons) {
                button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
            }
        }
        for (const button of buttons) {
            button.addEventListener('click', () => choose(button.dataset.lang));
        }
        group.addEventListener('keydown', event => {
            const index = buttons.indexOf(event.target);
            const last = buttons.length - 1;
            const next = {
                ArrowLeft: index === 0 ? last : index - 1,
                ArrowRight: index === last ? 0 : index + 1,
                Home: 0, End: last
            }[event.key];
            if (typeof next !== 'number') return;
            event.preventDefault();
            buttons[next].focus();
            choose(buttons[next].dataset.lang);
        });
        document.querySelector('.site-header').append(group);
        update();
        onChange(update);
        apply(document);
    });
})();
