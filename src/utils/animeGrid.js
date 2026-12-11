import { animeBrowseFilters, animeCoverUrl as getCoverURLById, animeDisplayCoverUrl, animePreviewUrl, fetchAnimeTitle, searchBangumiAnime } from './animeApi.js';
import { readBrowserData, saveBrowserData, storageAllowed } from './browserStorage.js';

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
    { id: 464376, title: '败犬女主太多了！' },
    { id: 389156, title: '地。-关于地球的运动-' },
    { id: 431767, title: 'GIRLS BAND CRY' },
    { id: 395378, title: '迷宫饭' },
    { id: 372010, title: '狼与香辛料 行商邂逅贤狼' },
    { id: 404809, title: '末日列车去哪里？' },
    { id: 429644, title: '名侦探柯南：百万美元的五棱星' },
    { id: 448478, title: '失忆投捕' },
];
const gridTitles = new Map(gridSuggestions.map(({ id, title }) => [id, title]));

export default class AnimeGrid {
    constructor({ el, title, key, types, col, row, aninum, copyRight = '我的动画喜好表', initialBangumis, edited = false }) {
        this.el = el;

        this.key = key;
        this.types = types;
        this.bangumis = initialBangumis ? [...initialBangumis] : [];
        this.edited = edited;
        this.storageInitialized = storageAllowed.value;

        this.title = title;

        this.row = row;
        this.col = col;

        this.aninum = aninum;
        

        if (!initialBangumis) this.restoreBangumis();
        this.deleteExBangumis()

        el.innerHTML = this.generatorHTML({ title });

        this.currentBangumiIndex = null;
        this.searchBoxEl = el.querySelector('.search-bangumis-box');
        this.formEl = el.querySelector('form');
        this.searchInputEl = this.formEl.querySelector('input');
        this.animeListEl = el.querySelector('.anime-list');
        this.browseButtons = el.querySelectorAll('[data-anime-browse]');
        this.searchStatusEl = el.querySelector('.grid-search-status');
        this.searchRetryEl = el.querySelector('.grid-search-retry');
        this.posterTitleEl = el.querySelector('.grid-poster-title');


        this.animeListEl.onclick = e=>{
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

        const canvas = el.querySelector('canvas');
        const ctx = canvas.getContext('2d');

        this.canvas = canvas;
        this.ctx = ctx;

        const bodyMargin = 20;



        const contentWidth = col * 120;
        const contentHeight = row * 187;

        const colWidth = Math.ceil(contentWidth / col);
        const rowHeight = Math.ceil(contentHeight / row);
        const titleHeight = 40;
        const fontHeight = 24;

        this.fontHeight = fontHeight;

        const width = contentWidth + bodyMargin * 2;
        const height = contentHeight + bodyMargin * 2 + titleHeight;
        const scale = Math.max(width, height) * 3 <= 4096 ? 3 : 2;


        canvas.width = width * scale;
        canvas.height = height * scale;

        ctx.fillStyle = '#FFF';
        ctx.fillRect(
            0,0, 
            width * scale,height * scale
        );

        const copyRightText = [
            //'@atoposyz',
            copyRight,
            '动画信息来自番组计划',
            '禁止商业、盈利用途'
        ].join(' · ');


        ctx.textAlign = 'left';
        ctx.font = `${9 * scale}px sans-serif`;
        ctx.fillStyle = '#AAA';
        ctx.textBaseline = 'middle';
        ctx.lineCap  = 'round';
        ctx.lineJoin = 'round';
        ctx.fillText(
            copyRightText,
            19 * scale,
            (height - 10) * scale
        );

        ctx.scale(scale,scale);
        ctx.translate(
            bodyMargin,
            bodyMargin + titleHeight
        );

        ctx.font = '16px sans-serif';
        ctx.fillStyle = '#222';
        ctx.textAlign = 'center';


        ctx.save();


        ctx.font = 'bold 32px sans-serif';
        ctx.fillText(title,contentWidth / 2, -26 );




        ctx.lineWidth = 2;
        ctx.strokeStyle = '#222';

        for(let y = 0;y <= row;y++){

            ctx.beginPath();
            ctx.moveTo(0,y * rowHeight);
            ctx.lineTo(contentWidth,y * rowHeight);
            ctx.globalAlpha = 1;
            ctx.stroke();

            if( y === row) break;
            ctx.beginPath();
            ctx.moveTo(0,y * rowHeight + rowHeight - fontHeight);
            ctx.lineTo(contentWidth,y * rowHeight + rowHeight - fontHeight);
            ctx.globalAlpha = .2;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        for(let x = 0;x <= col;x++){
            ctx.beginPath();
            ctx.moveTo(x * colWidth,0);
            ctx.lineTo(x * colWidth,contentHeight);
            ctx.stroke();
        }
        ctx.restore();


        for(let y = 0;y < row;y++){

            for(let x = 0;x < col;x++){
                const top = y * rowHeight;
                const left = x * colWidth;
                const type = types[y * col + x];
                ctx.fillText(
                    type,
                    left + colWidth / 2,
                    top + rowHeight - fontHeight / 2,
                );
            }
        }


        const imageWidth = colWidth - 2;
        const imageHeight = rowHeight - fontHeight;
        const canvasRatio = imageWidth / imageHeight;


        this.imageWidth = imageWidth;
        this.imageHeight = imageHeight;
        this.colWidth = colWidth;
        this.rowHeight = rowHeight;
        this.canvasRatio = canvasRatio;
        
        ctx.font = 'bold 32px sans-serif';
        
        this.outputEl = el.querySelector('.output-box');
        this.outputImageEl = this.outputEl.querySelector('img');


        
        const cellAt = e => {
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width * width - bodyMargin;
            const y = (e.clientY - rect.top) / rect.height * height - bodyMargin - titleHeight;
            if (x < 0 || x >= contentWidth || y < 0 || y >= contentHeight) return;
            const index = Math.floor(y / rowHeight) * col + Math.floor(x / colWidth);
            return { index, isPosterArea: y % rowHeight < imageHeight };
        };
        canvas.onclick = e => {
            const cell = cellAt(e);
            if (cell) this.openSearchBox(cell.index);
        };
        canvas.onpointermove = e => {
            if (e.pointerType === 'touch') return;
            const cell = cellAt(e);
            const id = cell?.isPosterArea ? Number(this.bangumis[cell.index]) : 0;
            if (Number.isSafeInteger(id) && id > 0) this.trackPosterTitle(id, e);
            else this.hidePosterTitle();
        };
        canvas.onpointerleave = () => this.hidePosterTitle();
        
        el.onclick = e=>{
            const { target } = e;
            const browseButton = target.closest('[data-anime-browse]');
            if (browseButton) return this.showBrowse(browseButton.dataset.animeBrowse);
            const action = target.getAttribute('action');
            if(!action) return;
            
            const actionFunc = this[action];
            if(!actionFunc) return;

            actionFunc.call(this);
        }
        
        this.drawBangumis();

    }
    generatorHTML({title}){
        return `<canvas></canvas>
<span class="grid-poster-title" hidden></span>
<div class="ctrl-box">
    <a class="generator-btn ui-btn" action="downloadImage">生成${title}</a>
</div>
<div class="search-bangumis-box ui-shadow" data-show="false">
    <div class="content-box">
        <form role="search">
            <input type="search" aria-label="动画名称" placeholder="输入动画名称" enterkeyhint="search" autocomplete="off">
            <button class="ui-btn" type="submit">搜索</button>
        </form>
        <div class="grid-browse-filters" role="group" aria-label="浏览动画">
            ${animeBrowseFilters.map(filter => `<button class="ui-btn" type="button" data-anime-browse="${filter.id}" aria-pressed="false">${filter.label}</button>`).join('')}
        </div>
        <p class="grid-search-status" role="status" hidden></p>
        <button class="ui-btn grid-search-retry" type="button" hidden>重试</button>
        <div class="anime-list"></div>
        <div class="foot">
            <a class="close ui-btn" action="setInputText">没找到，就用搜索框里的文字了</a>
            <a class="close ui-btn" action="setNull">重设为空</a>
            <a class="close ui-btn current" action="closeSearchBox">关闭选框</a>
        </div>
    </div>
</div>
<div class="output-box ui-shadow" data-show="false">
    <div class="content-box">
        <h3>生成好啦~</h3>
        <img>
        <div class="body">
            <p>在 微博、微信、企鹅 应用中，请长按图片进行保存</p>
        </div>
        <div class="foot">
            <a class="close ui-btn current" action="closeOutput">关闭</a>
        </div>
    </div>
</div>`;
    }
    generatorDefaultBangumis(){
        this.bangumis = new Array(this.types.length).fill(null);
    }
    getBangumiIdsText(){
        return this.bangumis.map(i=>String( i || 0 )).join(',')
    }

    restoreBangumis(){
        const bangumisText = readBrowserData(this.key);

        if(!bangumisText) return this.generatorDefaultBangumis();

        this.bangumis = bangumisText.split(/,/g).map(i=>/^\d+$/.test(i) ? +i : i);
    }
    saveBangumisToLocalStorage(){
        saveBrowserData(this.key, this.getBangumiIdsText());
    }

    resumeStorage(){
        if (!this.storageInitialized && !this.edited) {
            this.restoreBangumis();
            this.deleteExBangumis();
            this.drawBangumis();
        } else {
            this.saveBangumisToLocalStorage();
        }
        this.storageInitialized = true;
    }



    openSearchBox(index){
        this.hidePosterTitle();
        this.currentBangumiIndex = index;
        htmlEl.setAttribute('data-no-scroll',true);
        this.searchBoxEl.setAttribute('data-show',true);
        
        this.searchInputEl.focus();

        const value = this.bangumis[index] || '';

        if(!/^\d+$/.test(value)){
            this.searchInputEl.value = value;
        }
        this.showSuggestions();
    }
    closeSearchBox(){
        this.searchRequest = undefined;
        this.searchRetryEl.onclick = null;
        this.currentBangumiIndex = null;
        htmlEl.removeAttribute('data-no-scroll');
        this.searchBoxEl.setAttribute('data-show',false);
        this.searchInputEl.value = '';
    }
    
    setInputText(){
        const text = this.searchInputEl.value.trim().replace(/,/g,'');
        if(!text) return this.searchInputEl.focus();
        this.setCurrentBangumi(text);
    }
    setNull(){
        this.setCurrentBangumi(null);
    }

    setCurrentBangumi(value){
        if(this.currentBangumiIndex === null) return;

        this.bangumis[this.currentBangumiIndex] = value;
        this.edited = true;
        this.saveBangumisToLocalStorage();
        this.drawBangumis();

        this.closeSearchBox();
    }


    searchByTitle(){
        const keyword = this.searchInputEl.value.trim();
        if (!keyword) return this.showSuggestions();
        this.submittedKeyword = keyword;
        return this.loadSearchResults(() => searchBangumiAnime(keyword));
    }

    showSuggestions(){
        this.searchRequest = undefined;
        this.submittedKeyword = '';
        this.setBrowseFilter(null);
        this.searchRetryEl.hidden = true;
        this.searchRetryEl.onclick = null;
        this.setSearchStatus('');
        this.resetAnimeList(gridSuggestions);
    }

    showBrowse(id){
        if (this.browseFilter?.id === id) {
            return this.showSuggestions();
        }
        const filter = animeBrowseFilters.find(item => item.id === id);
        if (!filter) return;
        this.submittedKeyword = '';
        return this.loadSearchResults(filter.load, filter);
    }

    setBrowseFilter(filter){
        this.browseFilter = filter;
        for (const button of this.browseButtons) {
            button.setAttribute('aria-pressed', String(button.dataset.animeBrowse === filter?.id));
        }
    }

    setSearchStatus(message){
        this.searchStatusEl.textContent = message;
        this.searchStatusEl.hidden = !message;
    }

    async loadSearchResults(load, filter){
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
            const emptyMessage = filter ? '这个分类暂时没有动画。' : '没有找到动画，试试其他片名。';
            const count = `${animes.length} 部`;
            this.setSearchStatus(animes.length ? [filter?.title, filter?.sortLabel, count].filter(Boolean).join(' · ') : emptyMessage);
        } catch {
            if (this.searchRequest !== request) return;
            this.setSearchStatus('加载失败，请重试。');
            this.searchRetryEl.hidden = false;
            this.searchRetryEl.onclick = () => this.loadSearchResults(load, filter);
        } finally {
            if (this.searchRequest === request) this.searchRequest = undefined;
        }
    }

    resetAnimeList(animes){
        const items = animes.map(anime => {
            const item = document.createElement('div');
            item.className = 'anime-item';
            item.dataset.id = anime.id;
            item.title = anime.title;
            const cover = document.createElement('img');
            cover.src = animePreviewUrl(anime);
            cover.addEventListener('error', () => { cover.src = getCoverURLById(anime.id); }, { once: true });
            cover.alt = '';
            cover.loading = 'lazy';
            const title = document.createElement('h3');
            title.textContent = anime.title;
            item.append(cover, title);
            return item;
        });
        this.animeListEl.replaceChildren(...items);
        this.animeListEl.scrollTop = 0;
    }

    drawBangumis(){
        const { 
            col,row, 
            colWidth,rowHeight, 
            imageWidth,imageHeight,
            bangumis,
            canvasRatio,
            ctx,
        } = this;

        for(let index in bangumis){
            const id = bangumis[index];
            const x = index % col;
            const y = Math.floor(index / col);

            if(!id){
                ctx.save();
                ctx.fillStyle = '#FFF';
                ctx.fillRect(
                    x * colWidth + 1,
                    y * rowHeight + 1, 
                    imageWidth,
                    imageHeight,
                )
                ctx.fillStyle = '#d3d3d3';
                ctx.fillRect(
                    x * colWidth + 1,
                    y * rowHeight + imageHeight - 1, 
                    imageWidth,
                    2,
                )
                ctx.restore();
                continue;
            }
    
            if(!/^\d+$/.test(id)){ // 非数字
    
                ctx.save();
                ctx.fillStyle = '#FFF';
                ctx.fillRect(
                    x * colWidth + 1,
                    y * rowHeight + 1, 
                    imageWidth,
                    imageHeight,
                )
                ctx.restore();
                ctx.fillText(
                    id,
                    (x + 0.5) * colWidth,
                    (y + 0.5) * rowHeight - 4, 
                    imageWidth - 10,
                );
                continue;
            }
            
            loadImage(id, el => {
                if (bangumis[index] !== id) return;
                const { naturalWidth, naturalHeight } = el;
                const originRatio = el.naturalWidth / el.naturalHeight;
    
                let sw, sh, sx, sy;
                if(originRatio < canvasRatio){
                    sw = naturalWidth
                    sh = naturalWidth / imageWidth * imageHeight;
                    sx = 0
                    sy = (naturalHeight - sh)
                }else{
                    sh = naturalHeight
                    sw = naturalHeight / imageHeight * imageWidth;
                    sx = (naturalWidth - sw)
                    sy = 0
                }
    
                ctx.drawImage(
                    el,
                    
                    sx, sy,
                    sw, sh, 
    
                    x * colWidth + 1,
                    y * rowHeight + 1, 
                    imageWidth,
                    imageHeight,
                );
            })
        }
    }
    
    
    showOutput(imgURL){
        this.outputImageEl.src = imgURL;
        this.outputEl.setAttribute('data-show',true);
        htmlEl.setAttribute('data-no-scroll',true);
    }
    closeOutput(){
        this.outputEl.setAttribute('data-show',false);
        htmlEl.removeAttribute('data-no-scroll');
    }
    
    closeOverlays(){
        this.hidePosterTitle();
        if (this.searchBoxEl.dataset.show === 'true') this.closeSearchBox();
        if (this.outputEl.dataset.show === 'true') this.closeOutput();
    }

    trackPosterTitle(id, { clientX, clientY }) {
        const samePoster = this.hoveredPoster?.id === id;
        this.hoveredPoster = { id, clientX, clientY };
        const knownTitle = gridTitles.get(id);
        if (knownTitle) {
            this.showPosterTitle(knownTitle);
        } else if (!samePoster) {
            this.posterTitleEl.hidden = true;
            fetchAnimeTitle(id).then(title => {
                if (!title) return;
                gridTitles.set(id, title);
                if (this.hoveredPoster?.id === id) this.showPosterTitle(title);
            }).catch(() => {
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
        const top = below + tooltip.offsetHeight + 8 <= window.innerHeight
            ? below
            : Math.max(8, clientY - tooltip.offsetHeight - 8);
        tooltip.style.left = `${left}px`;
        tooltip.style.top = `${top}px`;
    }

    hidePosterTitle() {
        this.hoveredPoster = null;
        this.posterTitleEl.hidden = true;
    }

    downloadImage(){
        const fileName = `[动画盘点][${this.title}].jpg`;
        const mime = 'image/jpeg';
        const imgURL = this.canvas.toDataURL(mime, 0.92);
        const linkEl = document.createElement('a');
        linkEl.download = fileName;
        linkEl.href = imgURL;
        linkEl.dataset.downloadurl = [ mime, fileName, imgURL ].join(':');
        document.body.appendChild(linkEl);
        linkEl.click();
        document.body.removeChild(linkEl);
        new Image().src = `${APIURL}grid?ids=${this.getBangumiIdsText()}`;
    
       this.showOutput(imgURL);
    }
    deleteExBangumis() {
        while(this.bangumis.length > this.aninum) {
            this.bangumis.pop()
        }
    }
}
