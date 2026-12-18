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
            "modern.source": "Based on the mainstream Chinese textbook narrative."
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
            "modern.source": "内容依据中国主流教材叙事。"
        }
    };

    const listeners = new Set();
    const uiLanguage = () => lang === 'zh' ? 'zh' : 'en';

    function t(key, values = {}) {
        const label = STRINGS[uiLanguage()][key];
        if (typeof label !== 'string') return key;
        return label.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token);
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
    }

    function onChange(callback) {
        listeners.add(callback);
        return () => listeners.delete(callback);
    }

    window.RR = { get lang() { return lang; }, t, onChange, apply };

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
