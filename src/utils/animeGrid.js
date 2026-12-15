import {
    BROWSE_YEARS,
    animeBrowseFilters,
    animeCoverSubjectId,
    animeCoverUrl as getCoverURLById,
    animeDisplayCoverUrl,
    animePreviewUrl,
    fetchAnimeSubject,
    fetchAnimeTitle,
    getAnimeBrowseFilters,
    parseBangumiSubjectId,
    prefetchBrowseData,
    searchBangumiAnime,
} from './animeApi.js';
import { readBrowserData, saveBrowserData, storageAllowed } from './browserStorage.js';
import { store } from './store.js';
import { showToast } from './toast.js';

const htmlEl = document.documentElement;
const Images = {};

const loadImage = (id, onLoad) => {
    if (Images[id]) return onLoad(Images[id]);
    const el = new Image();
    el.crossOrigin = 'Anonymous';
    el.onload = () => {
        Images[id] = el;
        onLoad(el);
    };
    el.onerror = () => {
        el.onerror = null;
        el.src = getCoverURLById(id);
    };
    el.src = animeDisplayCoverUrl(id);
};

const APIURL = `https://lab.magiconch.com/api/bangumi/`;

const gridSuggestions = [
    { id: 604826, title: '超辉夜姬！' },
    { id: 515759, title: '葬送的芙莉莲 第二季' },
    { id: 622206, title: '尼古喵喵' },
    { id: 501963, title: '无职转生 第三季 ～到了异世界就拿出真本事～' },
    { id: 443831, title: 'Fate/strange Fake' },
    { id: 554779, title: '学生会也有洞！' },
    { id: 525565, title: '相反的你和我' },
    { id: 472741, title: '咒术回战 死灭回游 前篇' },
];
const gridTitles = new Map(gridSuggestions.map(({ id, title }) => [id, title]));

export const GRID_THEMES = {
    light: {
        id: 'light',
        label: '简约白',
        bg: '#ffffff',
        emptyBg: '#f6f8fb',
        emptyPlus: '#cbd5e1',
        labelBg: '#f8fafc',
        border: '#243041',
        innerBorder: '#dce4eb',
        title: '#192638',
        labelText: '#1f2937',
        textCell: '#1e293b',
        watermark: '#8a99ad',
        accent: '#236f86',
    },
    warm: {
        id: 'warm',
        label: '暖纸感',
        bg: '#fbf7ef',
        emptyBg: '#f4eee2',
        emptyPlus: '#cbbba3',
        labelBg: '#f1e9da',
        border: '#3f3427',
        innerBorder: '#dfd3c0',
        title: '#2c2319',
        labelText: '#3a2f22',
        textCell: '#33281d',
        watermark: '#968773',
        accent: '#a45d36',
    },
    dark: {
        id: 'dark',
        label: '暗夜画廊',
        bg: '#0c0d10',
        swatch: '#111216',
        swatchBorder: '#3f414a',
        emptyBg: '#16171b',
        emptyPlus: '#3f414a',
        labelBg: '#1b1c22',
        border: '#444650',
        innerBorder: '#282a32',
        title: '#f5f5f4',
        labelText: '#e4e4e7',
        textCell: '#f4f4f5',
        watermark: '#71717a',
        accent: '#e4e4e7',
    },
    twilight: {
        id: 'twilight',
        label: '星空画报',
        starfield: true,
        bg: '#0b1030',
        bgGradient: ['#070b24', '#181345', '#0e1b40'],
        swatch: 'linear-gradient(135deg, #38bdf8 0%, #7c3aed 52%, #f472b6 100%)',
        swatchBorder: '#a78bfa',
        emptyBg: 'rgba(18, 16, 52, 0.72)',
        emptyPlus: '#7c6bc4',
        labelBg: 'rgba(28, 22, 68, 0.86)',
        border: '#8b7ce8',
        innerBorder: 'rgba(167, 139, 250, 0.36)',
        title: '#fefce8',
        labelText: '#ede9fe',
        textCell: '#fefce8',
        watermark: '#a5b4fc',
        accent: '#fde047',
    },
};

function createStarPrng(seed) {
    let state = (seed >>> 0) || 1;
    return () => {
        state = (Math.imul(1664525, state) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

function drawFourPointSparkle(ctx, cx, cy, size, color) {
    const inner = size * 0.24;

    ctx.beginPath();
    ctx.arc(cx, cy, size * 1.45, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.16;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy - size);
    ctx.lineTo(cx + inner, cy - inner);
    ctx.lineTo(cx + size, cy);
    ctx.lineTo(cx + inner, cy + inner);
    ctx.lineTo(cx, cy + size);
    ctx.lineTo(cx - inner, cy + inner);
    ctx.lineTo(cx - size, cy);
    ctx.lineTo(cx - inner, cy - inner);
    ctx.closePath();
    ctx.globalAlpha = 0.92;
    ctx.fill();
}

function drawStarfieldBackground(ctx, width, height) {
    ctx.save();

    const glows = [
        { x: width * 0.14, y: height * 0.09, r: width * 0.44, inner: 'rgba(56, 189, 248, 0.24)' },
        { x: width * 0.88, y: height * 0.16, r: width * 0.46, inner: 'rgba(192, 132, 252, 0.26)' },
        { x: width * 0.72, y: height * 0.88, r: width * 0.48, inner: 'rgba(244, 114, 182, 0.16)' },
    ];
    for (const g of glows) {
        const rg = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r);
        rg.addColorStop(0, g.inner);
        rg.addColorStop(1, 'rgba(7, 11, 36, 0)');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, width, height);
    }

    const rand = createStarPrng(Math.round(width * 31 + height * 17));
    const starColors = ['#ffffff', '#e0f2fe', '#ddd6fe', '#fef08a'];
    for (let i = 0; i < 110; i++) {
        const x = rand() * width;
        const y = rand() * height;
        const r = 0.5 + rand() * 1.1;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = starColors[i % starColors.length];
        ctx.globalAlpha = 0.35 + rand() * 0.6;
        ctx.fill();
    }

    const sparkles = [
        [width * 0.08, 30, 7.5],
        [width * 0.91, 36, 9],
        [width * 0.24, 52, 5.5],
        [width * 0.78, 54, 6],
        [width * 0.95, height * 0.42, 7],
        [width * 0.04, height * 0.56, 6.5],
        [width * 0.92, height * 0.78, 8],
        [width * 0.16, height - 22, 6.5],
        [width * 0.52, height - 18, 5.5],
        [width * 0.82, height - 22, 7],
    ];
    sparkles.forEach(([cx, cy, size], idx) => {
        const color = idx % 3 === 0 ? '#fde68a' : idx % 2 === 0 ? '#bae6fd' : '#ffffff';
        drawFourPointSparkle(ctx, cx, cy, size, color);
    });

    const streaks = [
        { x1: width * 0.87, y1: 14, x2: width * 0.75, y2: 58 },
        { x1: width * 0.22, y1: height - 66, x2: width * 0.11, y2: height - 26 },
    ];
    for (const s of streaks) {
        const lg = ctx.createLinearGradient(s.x1, s.y1, s.x2, s.y2);
        lg.addColorStop(0, 'rgba(224, 242, 254, 0)');
        lg.addColorStop(1, 'rgba(255, 255, 255, 0.9)');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.globalAlpha = 0.95;
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(s.x2, s.y2, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
    }

    ctx.restore();
}

export default class AnimeGrid {
    constructor({
        el,
        title,
        key,
        types,
        col,
        row,
        aninum,
        copyRight = '我的动画喜好表',
        theme = 'light',
        initialBangumis,
        edited = false,
        onStateChange,
    }) {
        this.el = el;
        this.key = key;
        this.types = types;
        this.bangumis = initialBangumis ? [...initialBangumis] : [];
        this.edited = edited;
        this.storageInitialized = storageAllowed.value;
        this.title = title;
        this.copyRight = copyRight;
        this.themeId = GRID_THEMES[theme] ? theme : 'light';
        this.row = row;
        this.col = col;
        this.aninum = aninum;
        this.onStateChange = onStateChange;
        this.swapMode = false;
        this.swapSource = null;
        this.hoveredCellIndex = null;
        this.history = [];
        this.browseYear = BROWSE_YEARS[0];

        if (!initialBangumis) this.restoreBangumis();
        this.deleteExBangumis();

        el.innerHTML = this.generatorHTML({ title });

        this.currentBangumiIndex = null;
        this.searchBoxEl = el.querySelector('.search-bangumis-box');
        this.searchHeadingEl = el.querySelector('.grid-modal-title');
        this.formEl = el.querySelector('form');
        this.searchInputEl = this.formEl.querySelector('input');
        this.animeListScrollEl = el.querySelector('.anime-list-scroll');
        this.animeListEl = el.querySelector('.anime-list');
        this.browseFiltersEl = el.querySelector('.grid-browse-filters');
        this.browseYearEl = el.querySelector('.grid-year-select');
        this.browseButtons = el.querySelectorAll('[data-anime-browse]');
        this.searchStatusEl = el.querySelector('.grid-search-status');
        this.searchRetryEl = el.querySelector('.grid-search-retry');
        this.posterTitleEl = el.querySelector('.grid-poster-title');
        this.allAnimes = [];
        this.renderedCount = 0;

        if (this.browseYearEl) {
            this.browseYearEl.onchange = () => {
                this.browseYear = Number(this.browseYearEl.value) || BROWSE_YEARS[0];
                const activeId = this.browseFilter?.id && this.browseFilter.id !== 'my-tier' ? this.browseFilter.id : 'popular';
                this.renderBrowseFilters();
                this.showBrowse(activeId);
            };
        }

        this.animeListEl.onclick = e => {
            const item = e.target.closest('.anime-item');
            if (!item) return;
            const id = Number(item.dataset.id);
            gridTitles.set(id, item.title);
            this.setCurrentBangumi(id);
        };
        this.formEl.onsubmit = event => {
            event.preventDefault();
            this.searchByTitle();
        };
        this.searchInputEl.oninput = () => {
            if (!this.searchInputEl.value.trim() && this.submittedKeyword) this.showSuggestions();
        };

        this.searchBoxEl.addEventListener('click', e => {
            if (e.target === this.searchBoxEl) this.closeSearchBox();
        });

        const canvas = el.querySelector('canvas');
        const ctx = canvas.getContext('2d');

        this.canvas = canvas;
        this.ctx = ctx;

        this.bodyMargin = 24;
        this.contentWidth = col * 124;
        this.contentHeight = row * 194;
        this.colWidth = Math.ceil(this.contentWidth / col);
        this.rowHeight = Math.ceil(this.contentHeight / row);
        this.titleHeight = 46;
        this.footerHeight = 22;
        this.fontHeight = 28;

        this.width = this.contentWidth + this.bodyMargin * 2;
        this.height = this.contentHeight + this.bodyMargin * 2 + this.titleHeight + this.footerHeight;
        this.scale = Math.max(this.width, this.height) * 3 <= 4096 ? 3 : 2;

        canvas.width = this.width * this.scale;
        canvas.height = this.height * this.scale;

        this.imageWidth = this.colWidth - 2;
        this.imageHeight = this.rowHeight - this.fontHeight - 2;
        this.canvasRatio = this.imageWidth / this.imageHeight;

        this.outputEl = el.querySelector('.output-box');
        this.outputImageEl = this.outputEl.querySelector('img');
        this.outputEl.addEventListener('click', e => {
            if (e.target === this.outputEl) this.closeOutput();
        });

        const cellAt = e => {
            const rect = canvas.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * this.width - this.bodyMargin;
            const y = ((e.clientY - rect.top) / rect.height) * this.height - this.bodyMargin - this.titleHeight;
            if (x < 0 || x >= this.contentWidth || y < 0 || y >= this.contentHeight) return;
            const index = Math.floor(y / this.rowHeight) * this.col + Math.floor(x / this.colWidth);
            if (index < 0 || index >= this.types.length) return;
            return { index, isPosterArea: y % this.rowHeight < this.imageHeight };
        };

        canvas.onclick = e => {
            const cell = cellAt(e);
            if (!cell) return;
            if (this.swapMode) {
                this.handleSwapClick(cell.index);
            } else {
                this.openSearchBox(cell.index);
            }
        };

        canvas.onpointermove = e => {
            if (e.pointerType === 'touch') return;
            const cell = cellAt(e);
            const nextHover = cell ? cell.index : null;
            if (nextHover !== this.hoveredCellIndex) {
                this.hoveredCellIndex = nextHover;
                this.renderCanvas();
            }
            const id = cell?.isPosterArea ? Number(this.bangumis[cell.index]) : 0;
            if (Number.isSafeInteger(id) && id > 0) this.trackPosterTitle(id, e);
            else this.hidePosterTitle();
        };

        canvas.onpointerleave = () => {
            this.hidePosterTitle();
            if (this.hoveredCellIndex !== null) {
                this.hoveredCellIndex = null;
                this.renderCanvas();
            }
        };

        el.onclick = e => {
            const { target } = e;
            const browseButton = target.closest('[data-anime-browse]');
            if (browseButton) return this.showBrowse(browseButton.dataset.animeBrowse);
            const actionEl = target.closest('[action]');
            const action = actionEl?.getAttribute('action');
            if (!action) return;
            const actionFunc = this[action];
            if (!actionFunc) return;
            actionFunc.call(this);
        };

        this.keydownHandler = e => {
            if (e.key !== 'Escape') return;
            if (this.searchBoxEl.dataset.show === 'true') this.closeSearchBox();
            else if (this.outputEl.dataset.show === 'true') this.closeOutput();
        };
        window.addEventListener('keydown', this.keydownHandler);

        this.renderCanvas();
        this.notifyState();
    }

    get theme() {
        return GRID_THEMES[this.themeId] || GRID_THEMES.light;
    }

    notifyState() {
        if (typeof this.onStateChange !== 'function') return;
        const filled = this.bangumis.slice(0, this.aninum).filter(Boolean).length;
        this.onStateChange({
            filled,
            total: this.aninum,
            swapMode: this.swapMode,
            swapSource: this.swapSource,
            swapSourceLabel: this.swapSource !== null ? this.types[this.swapSource] : '',
            canUndo: this.history.length > 0,
        });
    }

    pushHistory() {
        this.history.push([...this.bangumis]);
        if (this.history.length > 30) this.history.shift();
    }

    undo() {
        if (!this.history.length) return false;
        this.bangumis = this.history.pop();
        this.edited = true;
        this.swapSource = null;
        this.saveBangumisToLocalStorage();
        this.renderCanvas();
        this.notifyState();
        return true;
    }

    applyBangumis(items) {
        this.pushHistory();
        this.bangumis = Array.from({ length: this.types.length }, (_, idx) => {
            const val = items?.[idx];
            return val === undefined || val === '' || val === 0 ? null : val;
        });
        this.edited = true;
        this.swapSource = null;
        this.saveBangumisToLocalStorage();
        this.renderCanvas();
        this.notifyState();
    }

    setTitle(newTitle) {
        const cleaned = (newTitle || '').trim();
        this.title = cleaned || '动画个人喜好表';
        this.renderCanvas();
    }

    setTheme(themeId) {
        if (!GRID_THEMES[themeId] || this.themeId === themeId) return;
        this.themeId = themeId;
        this.renderCanvas();
    }

    setSwapMode(enabled) {
        this.swapMode = Boolean(enabled);
        this.swapSource = null;
        this.renderCanvas();
        this.notifyState();
    }

    handleSwapClick(index) {
        if (this.swapSource === null) {
            this.swapSource = index;
            this.renderCanvas();
            this.notifyState();
            return;
        }
        if (this.swapSource === index) {
            this.swapSource = null;
            this.renderCanvas();
            this.notifyState();
            return;
        }
        const a = this.swapSource;
        const b = index;
        this.pushHistory();
        ;[this.bangumis[a], this.bangumis[b]] = [this.bangumis[b], this.bangumis[a]];
        this.swapSource = null;
        this.edited = true;
        this.saveBangumisToLocalStorage();
        this.renderCanvas();
        this.notifyState();
        showToast(`已交换「${this.types[a]}」与「${this.types[b]}」`, 'success');
    }

    clearAll() {
        this.pushHistory();
        this.generatorDefaultBangumis();
        this.edited = true;
        this.swapSource = null;
        this.saveBangumisToLocalStorage();
        this.renderCanvas();
        this.notifyState();
    }

    renderBrowseFiltersHTML() {
        const filters = getAnimeBrowseFilters(this.browseYear || BROWSE_YEARS[0]);
        return `<button class="ui-btn filter-chip" type="button" data-anime-browse="my-tier" aria-pressed="false">我的分组</button>
            ${filters.map(filter => `<button class="ui-btn filter-chip" type="button" data-anime-browse="${filter.id}" aria-pressed="false">${filter.label}</button>`).join('')}`;
    }

    renderBrowseFilters() {
        if (!this.browseFiltersEl) return;
        this.browseFiltersEl.innerHTML = this.renderBrowseFiltersHTML();
        this.browseButtons = this.el.querySelectorAll('[data-anime-browse]');
    }

    generatorHTML() {
        return `<canvas></canvas>
<span class="grid-poster-title" hidden></span>
<div class="search-bangumis-box ui-shadow" data-show="false">
    <div class="content-box">
        <div class="grid-modal-header">
            <h3 class="grid-modal-title">选择动画</h3>
            <button type="button" class="grid-modal-close" action="closeSearchBox" aria-label="关闭">×</button>
        </div>
        <form role="search">
            <input type="search" aria-label="动画名称或 Bangumi 链接" placeholder="输入片名，或粘贴 Bangumi 链接 / ID…" enterkeyhint="search" autocomplete="off">
            <button class="ui-btn current" type="submit">搜索</button>
        </form>
        <div class="grid-browse-row">
            <select class="grid-year-select" aria-label="选择浏览年份">
                ${BROWSE_YEARS.map(y => `<option value="${y}"${y === this.browseYear ? ' selected' : ''}>${y}年</option>`).join('')}
            </select>
            <div class="grid-browse-filters" role="group" aria-label="浏览动画">
                ${this.renderBrowseFiltersHTML()}
            </div>
        </div>
        <p class="grid-search-status" role="status" hidden></p>
        <button class="ui-btn grid-search-retry" type="button" hidden>重试</button>
        <div class="anime-list-scroll">
            <div class="anime-list"></div>
        </div>
        <div class="foot grid-modal-foot">
            <button type="button" class="ui-btn" action="setInputText">填入搜索框文字</button>
            <button type="button" class="ui-btn danger-soft" action="setNull">清空此格</button>
            <button type="button" class="ui-btn current" action="closeSearchBox">关闭</button>
        </div>
    </div>
</div>
<div class="output-box ui-shadow" data-show="false">
    <div class="content-box output-modal-box">
        <div class="grid-modal-header">
            <h3>图片已生成</h3>
            <button type="button" class="grid-modal-close" action="closeOutput" aria-label="关闭">×</button>
        </div>
        <div class="output-img-wrap">
            <img alt="生成的动画格子图">
        </div>
        <div class="foot output-foot">
            <button type="button" class="ui-btn" action="copyOutputImage">复制图片</button>
            <button type="button" class="ui-btn current" action="triggerDownloadOutput">重新下载</button>
        </div>
    </div>
</div>`;
    }

    generatorDefaultBangumis() {
        this.bangumis = new Array(this.types.length).fill(null);
    }

    getBangumiIdsText() {
        return this.bangumis.map(i => String(i || 0)).join(',');
    }

    restoreBangumis() {
        const bangumisText = readBrowserData(this.key);
        if (!bangumisText) return this.generatorDefaultBangumis();
        this.bangumis = bangumisText.split(/,/g).map(i => (/^\d+$/.test(i) ? +i : i));
        while (this.bangumis.length < this.types.length) this.bangumis.push(null);
    }

    saveBangumisToLocalStorage() {
        saveBrowserData(this.key, this.getBangumiIdsText());
    }

    resumeStorage() {
        if (!this.storageInitialized && !this.edited) {
            this.restoreBangumis();
            this.deleteExBangumis();
            this.renderCanvas();
            this.notifyState();
        } else {
            this.saveBangumisToLocalStorage();
        }
        this.storageInitialized = true;
    }

    openSearchBox(index) {
        this.hidePosterTitle();
        this.currentBangumiIndex = index;
        const label = this.types[index];
        if (this.searchHeadingEl) {
            this.searchHeadingEl.textContent = label ? `为「${label}」选择动画` : '选择动画';
        }
        htmlEl.setAttribute('data-no-scroll', true);
        this.searchBoxEl.setAttribute('data-show', true);

        const value = this.bangumis[index] || '';
        this.searchInputEl.value = !/^\d+$/.test(value) ? value : '';
        prefetchBrowseData();
        this.showSuggestions();
        if (!window.matchMedia('(pointer: coarse)').matches) {
            this.searchInputEl.focus();
        }
    }

    closeSearchBox() {
        this.searchRequest = undefined;
        this.searchRetryEl.onclick = null;
        this.currentBangumiIndex = null;
        htmlEl.removeAttribute('data-no-scroll');
        this.searchBoxEl.setAttribute('data-show', false);
        this.searchInputEl.value = '';
    }

    setInputText() {
        const text = this.searchInputEl.value.trim().replace(/,/g, '');
        if (!text) return this.searchInputEl.focus();
        this.setCurrentBangumi(text);
    }

    setNull() {
        this.setCurrentBangumi(null);
    }

    setCurrentBangumi(value) {
        if (this.currentBangumiIndex === null) return;
        this.pushHistory();
        this.bangumis[this.currentBangumiIndex] = value;
        this.edited = true;
        this.saveBangumisToLocalStorage();
        this.renderCanvas();
        this.notifyState();
        this.closeSearchBox();
    }

    searchByTitle() {
        const keyword = this.searchInputEl.value.trim();
        if (!keyword) return this.showSuggestions();
        this.submittedKeyword = keyword;
        const subjectId = parseBangumiSubjectId(keyword);
        if (subjectId) {
            return this.loadSearchResults(() => fetchAnimeSubject(subjectId));
        }
        return this.loadSearchResults(() => searchBangumiAnime(keyword));
    }

    showSuggestions() {
        this.searchRequest = undefined;
        this.submittedKeyword = '';
        this.setBrowseFilter(null);
        this.searchRetryEl.hidden = true;
        this.searchRetryEl.onclick = null;
        this.setSearchStatus('2026 热门推荐');
        this.resetAnimeList(gridSuggestions);
    }

    getTierAnimeItems() {
        const rows = [...store.ranklist.slice(1), store.ranklist[0]].filter(Boolean);
        const items = [];
        const seen = new Set();
        for (const row of rows) {
            for (const poster of row.urls || []) {
                const id = animeCoverSubjectId(poster?.src);
                if (!id || seen.has(id)) continue;
                seen.add(id);
                items.push({ id, title: poster.title || '未命名动画' });
            }
        }
        return items;
    }

    showBrowse(id) {
        if (this.browseFilter?.id === id) {
            return this.showSuggestions();
        }
        if (id === 'my-tier') {
            this.submittedKeyword = '';
            return this.loadSearchResults(() => Promise.resolve(this.getTierAnimeItems()), {
                id: 'my-tier',
                title: store.boardTitle || '当前动画分组',
                sortLabel: '按档位顺序',
                emptyText: '当前动画分组里还没有番组计划动画。',
            });
        }
        const filters = getAnimeBrowseFilters(this.browseYear || BROWSE_YEARS[0]);
        const filter = filters.find(item => item.id === id) || animeBrowseFilters.find(item => item.id === id);
        if (!filter) return;
        this.submittedKeyword = '';
        return this.loadSearchResults(filter.load, filter);
    }

    setBrowseFilter(filter) {
        this.browseFilter = filter;
        for (const button of this.browseButtons) {
            button.setAttribute('aria-pressed', String(button.dataset.animeBrowse === filter?.id));
        }
    }

    setSearchStatus(message) {
        this.searchStatusEl.textContent = message;
        this.searchStatusEl.hidden = !message;
    }

    async loadSearchResults(load, filter) {
        const request = {};
        this.searchRequest = request;
        this.setBrowseFilter(filter);
        this.resetAnimeList([]);
        this.searchRetryEl.hidden = true;
        this.searchRetryEl.onclick = null;
        this.setSearchStatus(filter ? `正在加载${filter.title}…` : '正在搜索动画…');
        try {
            const animes = await load();
            if (this.searchRequest !== request) return;
            this.resetAnimeList(animes);
            const emptyMessage = filter?.emptyText || (filter ? '这个分类暂时没有动画。' : '没有找到动画，试试其他片名。');
            const count = `共 ${animes.length} 部`;
            this.setSearchStatus(
                animes.length ? [filter?.title, filter?.sortLabel, count].filter(Boolean).join(' · ') : emptyMessage,
            );
        } catch {
            if (this.searchRequest !== request) return;
            this.setSearchStatus('加载失败，请重试。');
            this.searchRetryEl.hidden = false;
            this.searchRetryEl.onclick = () => this.loadSearchResults(load, filter);
        } finally {
            if (this.searchRequest === request) this.searchRequest = undefined;
        }
    }

    resetAnimeList(animes) {
        this.allAnimes = animes;
        this.renderedCount = 0;
        this.animeListEl.replaceChildren();
        this.appendAnimeBatch(24);
        if (this.animeListScrollEl) this.animeListScrollEl.scrollTop = 0;
    }

    appendAnimeBatch(batchSize = 24) {
        const existingMore = this.animeListEl.querySelector('.grid-load-more-wrap');
        if (existingMore) existingMore.remove();

        const start = this.renderedCount;
        const slice = this.allAnimes.slice(start, start + batchSize);
        if (!slice.length) return;

        const items = slice.map((anime, idx) => {
            const globalIndex = start + idx;
            const item = document.createElement('button');
            item.type = 'button';
            item.className = 'anime-item';
            item.dataset.id = anime.id;
            item.title = anime.title;

            const art = document.createElement('span');
            art.className = 'anime-item-art';

            const cover = document.createElement('img');
            cover.src = animePreviewUrl(anime);
            cover.addEventListener(
                'error',
                () => {
                    cover.src = getCoverURLById(anime.id);
                },
                { once: true },
            );
            cover.alt = '';
            cover.loading = globalIndex < 8 ? 'eager' : 'lazy';
            if (globalIndex < 8) cover.setAttribute('fetchpriority', 'high');
            cover.decoding = 'async';
            art.append(cover);

            const title = document.createElement('span');
            title.className = 'anime-item-title';
            title.textContent = anime.title;

            item.append(art, title);
            return item;
        });

        this.animeListEl.append(...items);
        this.renderedCount += slice.length;

        const remaining = this.allAnimes.length - this.renderedCount;
        if (remaining > 0) {
            const wrap = document.createElement('div');
            wrap.className = 'grid-load-more-wrap';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'ui-btn grid-load-more-btn';
            btn.textContent = `加载更多（还有 ${remaining} 部）`;
            btn.onclick = () => this.appendAnimeBatch(24);
            wrap.append(btn);
            this.animeListEl.append(wrap);
        }
    }

    renderCanvas({ exportMode = false } = {}) {
        const {
            ctx,
            scale,
            width,
            height,
            bodyMargin,
            titleHeight,
            contentWidth,
            contentHeight,
            col,
            row,
            colWidth,
            rowHeight,
            fontHeight,
            imageWidth,
            imageHeight,
            types,
            theme,
        } = this;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);

        // Background
        if (Array.isArray(theme.bgGradient) && theme.bgGradient.length >= 2) {
            const grad = ctx.createLinearGradient(0, 0, width * scale, height * scale);
            theme.bgGradient.forEach((color, idx) => {
                grad.addColorStop(idx / (theme.bgGradient.length - 1), color);
            });
            ctx.fillStyle = grad;
        } else {
            ctx.fillStyle = theme.bg;
        }
        ctx.fillRect(0, 0, width * scale, height * scale);

        ctx.scale(scale, scale);

        if (theme.starfield) {
            drawStarfieldBackground(ctx, width, height);
        }

        // Watermark footer
        const copyRightText = [this.copyRight, '动画信息来自番组计划', '禁止商业、盈利用途'].join(' · ');
        ctx.textAlign = 'left';
        ctx.font = '500 10px Inter, "Noto Sans SC", sans-serif';
        ctx.fillStyle = theme.watermark;
        ctx.textBaseline = 'middle';
        ctx.fillText(copyRightText, bodyMargin, height - bodyMargin * 0.55);

        ctx.translate(bodyMargin, bodyMargin + titleHeight);

        // Title
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 28px Inter, "Noto Sans SC", sans-serif';
        ctx.fillStyle = theme.title;
        if (theme.starfield) {
            ctx.shadowColor = 'rgba(196, 181, 253, 0.55)';
            ctx.shadowBlur = 12;
        }
        ctx.fillText(this.title, contentWidth / 2, -titleHeight / 2 - 2, contentWidth);
        if (theme.starfield) {
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
        }

        // Cell backgrounds & labels
        for (let y = 0; y < row; y++) {
            for (let x = 0; x < col; x++) {
                const index = y * col + x;
                const left = x * colWidth;
                const top = y * rowHeight;

                // Poster area background
                ctx.fillStyle = theme.emptyBg;
                ctx.fillRect(left + 1, top + 1, imageWidth, imageHeight);

                // Label area background
                ctx.fillStyle = theme.labelBg;
                ctx.fillRect(left + 1, top + rowHeight - fontHeight - 1, imageWidth, fontHeight);

                // Label text
                const type = types[index] ?? '';
                ctx.font = '700 14px Inter, "Noto Sans SC", sans-serif';
                ctx.fillStyle = theme.labelText;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(type, left + colWidth / 2, top + rowHeight - fontHeight / 2 - 1, colWidth - 10);
            }
        }

        // Draw cell contents (posters or text or empty +)
        this.drawBangumiCells({ exportMode });

        // Crisp grid lines
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = theme.border;

        // Horizontal lines
        for (let y = 0; y <= row; y++) {
            ctx.beginPath();
            ctx.moveTo(0, y * rowHeight);
            ctx.lineTo(contentWidth, y * rowHeight);
            ctx.stroke();

            if (y < row) {
                ctx.save();
                ctx.lineWidth = 1;
                ctx.strokeStyle = theme.innerBorder;
                ctx.beginPath();
                ctx.moveTo(0, y * rowHeight + rowHeight - fontHeight - 1);
                ctx.lineTo(contentWidth, y * rowHeight + rowHeight - fontHeight - 1);
                ctx.stroke();
                ctx.restore();
            }
        }

        // Vertical lines
        for (let x = 0; x <= col; x++) {
            ctx.beginPath();
            ctx.moveTo(x * colWidth, 0);
            ctx.lineTo(x * colWidth, contentHeight);
            ctx.stroke();
        }

        // Interactive overlays (hover & swap highlight — omitted in exported image)
        if (!exportMode) {
            if (this.hoveredCellIndex !== null && this.hoveredCellIndex !== this.swapSource) {
                this.drawCellOutline(this.hoveredCellIndex, theme.accent, 2.5, 0.72);
            }
            if (this.swapSource !== null) {
                this.drawCellOutline(this.swapSource, '#f59e0b', 3.5, 1);
            }
        }

        ctx.restore();
    }

    drawCellOutline(index, color, lineWidth, alpha) {
        const { ctx, col, colWidth, rowHeight } = this;
        const x = (index % col) * colWidth;
        const y = Math.floor(index / col) * rowHeight;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.strokeRect(x + lineWidth / 2, y + lineWidth / 2, colWidth - lineWidth, rowHeight - lineWidth);
        ctx.restore();
    }

    drawBangumiCells({ exportMode = false } = {}) {
        const { col, colWidth, rowHeight, imageWidth, imageHeight, bangumis, canvasRatio, ctx, theme } = this;

        for (let i = 0; i < this.types.length; i++) {
            const id = bangumis[i];
            const x = i % col;
            const y = Math.floor(i / col);
            const left = x * colWidth + 1;
            const top = y * rowHeight + 1;

            if (!id) {
                if (!exportMode) {
                    const cx = left + imageWidth / 2;
                    const cy = top + imageHeight / 2;
                    ctx.save();
                    ctx.strokeStyle = theme.emptyPlus;
                    ctx.lineWidth = 2;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(cx - 8, cy);
                    ctx.lineTo(cx + 8, cy);
                    ctx.moveTo(cx, cy - 8);
                    ctx.lineTo(cx, cy + 8);
                    ctx.stroke();
                    ctx.restore();
                }
                continue;
            }

            if (!/^\d+$/.test(String(id))) {
                ctx.save();
                ctx.fillStyle = theme.emptyBg;
                ctx.fillRect(left, top, imageWidth, imageHeight);
                ctx.fillStyle = theme.textCell;
                ctx.font = '700 18px Inter, "Noto Sans SC", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(id), left + imageWidth / 2, top + imageHeight / 2, imageWidth - 14);
                ctx.restore();
                continue;
            }

            const cached = Images[id];
            if (cached) {
                this.drawCoverImage(cached, left, top, imageWidth, imageHeight, canvasRatio);
            } else {
                loadImage(id, () => {
                    if (this.bangumis[i] === id) {
                        this.renderCanvas();
                    }
                });
            }
        }
    }

    drawCoverImage(el, left, top, imageWidth, imageHeight, canvasRatio) {
        const { naturalWidth, naturalHeight } = el;
        const originRatio = naturalWidth / naturalHeight;
        let sw, sh, sx, sy;
        if (originRatio < canvasRatio) {
            sw = naturalWidth;
            sh = (naturalWidth / imageWidth) * imageHeight;
            sx = 0;
            sy = (naturalHeight - sh) / 2;
        } else {
            sh = naturalHeight;
            sw = (naturalHeight / imageHeight) * imageWidth;
            sx = (naturalWidth - sw) / 2;
            sy = 0;
        }
        this.ctx.drawImage(el, sx, sy, sw, sh, left, top, imageWidth, imageHeight);
    }

    showOutput(imgURL) {
        this.lastOutputUrl = imgURL;
        this.outputImageEl.src = imgURL;
        this.outputEl.setAttribute('data-show', true);
        htmlEl.setAttribute('data-no-scroll', true);
    }

    closeOutput() {
        this.outputEl.setAttribute('data-show', false);
        htmlEl.removeAttribute('data-no-scroll');
    }

    closeOverlays() {
        this.hidePosterTitle();
        if (this.searchBoxEl?.dataset.show === 'true') this.closeSearchBox();
        if (this.outputEl?.dataset.show === 'true') this.closeOutput();
    }

    destroy() {
        this.closeOverlays();
        window.removeEventListener('keydown', this.keydownHandler);
    }

    trackPosterTitle(id, { clientX, clientY }) {
        const samePoster = this.hoveredPoster?.id === id;
        this.hoveredPoster = { id, clientX, clientY };
        const knownTitle = gridTitles.get(id);
        if (knownTitle) {
            this.showPosterTitle(knownTitle);
        } else if (!samePoster) {
            this.posterTitleEl.hidden = true;
            fetchAnimeTitle(id)
                .then(title => {
                    if (!title) return;
                    gridTitles.set(id, title);
                    if (this.hoveredPoster?.id === id) this.showPosterTitle(title);
                })
                .catch(() => {
                    // Leave the cover usable if the title is temporarily unavailable.
                });
        }
    }

    showPosterTitle(title) {
        const tooltip = this.posterTitleEl;
        const { clientX, clientY } = this.hoveredPoster;
        if (tooltip.textContent !== title) tooltip.textContent = title;
        tooltip.hidden = false;
        const left = Math.max(8, Math.min(clientX + 12, window.innerWidth - tooltip.offsetWidth - 8));
        const below = clientY + 14;
        const top =
            below + tooltip.offsetHeight + 8 <= window.innerHeight
                ? below
                : Math.max(8, clientY - tooltip.offsetHeight - 8);
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    hidePosterTitle() {
        this.hoveredPoster = null;
        if (this.posterTitleEl) this.posterTitleEl.hidden = true;
    }

    triggerDownloadOutput() {
        if (!this.lastOutputUrl) return;
        const safeTitle = (this.title || '动画格子').replace(/[\\/:*?"<>|]/g, '_');
        const fileName = `[动画盘点][${safeTitle}].png`;
        const linkEl = document.createElement('a');
        linkEl.download = fileName;
        linkEl.href = this.lastOutputUrl;
        document.body.appendChild(linkEl);
        linkEl.click();
        document.body.removeChild(linkEl);
        showToast('已开始下载 PNG 图片', 'success');
    }

    async copyOutputImage() {
        if (!this.lastOutputUrl) return;
        try {
            const response = await fetch(this.lastOutputUrl);
            const blob = await response.blob();
            await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
            showToast('图片已复制到剪贴板', 'success');
        } catch {
            showToast('当前浏览器不支持复制图片，请点击下载', 'warning');
        }
    }

    downloadImage() {
        // Render clean export version (without hover outlines or empty '+' icons)
        this.renderCanvas({ exportMode: true });
        const imgURL = this.canvas.toDataURL('image/png');
        this.renderCanvas({ exportMode: false });

        this.lastOutputUrl = imgURL;
        this.triggerDownloadOutput();
        new Image().src = `${APIURL}grid?ids=${this.getBangumiIdsText()}`;
        this.showOutput(imgURL);
    }

    deleteExBangumis() {
        while (this.bangumis.length > this.aninum) {
            this.bangumis.pop();
        }
    }
}
