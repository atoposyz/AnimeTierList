import { fetchYearPopularAnime } from './popularAnime.js';

const htmlEl = document.documentElement;

const Caches = {};
const get = async (url, signal) => {
    if (Caches[url]) return Caches[url];
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Search failed: ${response.status}`);
    const data = await response.json();
    Caches[url] = data;
    return data;
};

const Images = {};

const loadImage = (src,onOver)=>{
    if(Images[src]) return onOver(Images[src]);
    const el = new Image();
    el.crossOrigin = 'Anonymous';
    el.src = src;
    el.onload = ()=>{
        onOver(el)
        Images[src] = el;
    }
};


const APIURL = `https://lab.magiconch.com/api/bangumi/`;
const CORSurl = `https://proxyz-tau.vercel.app/api/proxy-image?url=`
const NewImageURL = `https://api.bgm.tv/v0/subjects/`

const getCoverURLById = id => `${CORSurl}${NewImageURL}${id}/image?type=common`;

export default class AnimeGrid {
    constructor({ el, title, key, types, col, row, aninum, copyRight = '我的动画喜好表' }) {
        this.el = el;

        this.key = key;
        this.types = types;
        this.bangumis = [];

        this.title = title;

        this.row = row;
        this.col = col;

        this.aninum = aninum;
        

        this.getBangumisFormLocalStorage();
        this.deleteExBangumis()

        el.innerHTML = this.generatorHTML({ title });

        this.currentBangumiIndex = null;
        this.searchBoxEl = el.querySelector('.search-bangumis-box');
        this.formEl = el.querySelector('form');
        this.searchInputEl = this.formEl[0];
        this.animeListEl = el.querySelector('.anime-list');
        this.popularButtonEl = el.querySelector('[action="showYearPopular"]');
        this.searchStatusEl = el.querySelector('.grid-search-status');


        this.animeListEl.onclick = e=>{
            const item = e.target.closest('.anime-item');
            if (item) this.setCurrentBangumi(Number(item.dataset.id));
        };
        this.formEl.onsubmit = async e=>{
            if(e) e.preventDefault();
        
            const keyword = this.searchInputEl.value.trim();
        
            this.searchFromAPI(keyword);
        }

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
        const scale = 2;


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


        
        canvas.onclick = e=>{
            const rect = canvas.getBoundingClientRect();
            const { clientX, clientY } = e;
            const x = Math.floor(((clientX - rect.left) / rect.width * width - bodyMargin) / colWidth);
            const y = Math.floor(((clientY - rect.top) / rect.height * height  - bodyMargin - titleHeight) / rowHeight);
        
            if(x < 0) return;
            if(x >= col) return;
            if(y < 0) return;
            if(y > row) return;
        
            const index = y * col + x;
        
            if(index >= col * row) return;
        
            this.openSearchBox(index);
        }
        
        el.onclick = e=>{
            const { target } = e;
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
<div class="ctrl-box">
    <a class="generator-btn ui-btn" action="downloadImage">生成${title}</a>
</div>
<div class="search-bangumis-box ui-shadow" data-show="false">
    <div class="content-box">
        <form>
            <input type="text" placeholder="输入关键词、回车查找动画">
        </form>
        <button class="grid-popular-button ui-btn" type="button" action="showYearPopular" aria-pressed="false">本年热门</button>
        <p class="grid-search-status" role="status" hidden></p>
        <div class="anime-list"></div>
        <div class="foot">
            <a class="close ui-btn" action="searchFromBangumi">在番组计划搜索</a>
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

    getBangumisFormLocalStorage(){
        
        if(!window.localStorage) return this.generatorDefaultBangumis();

        const bangumisText = localStorage.getItem(this.key);

        if(!bangumisText) return this.generatorDefaultBangumis();

        this.bangumis = bangumisText.split(/,/g).map(i=>/^\d+$/.test(i) ? +i : i);
    }
    saveBangumisToLocalStorage(){
        localStorage.setItem(this.key,this.getBangumiIdsText());
    }



    openSearchBox(index){
        this.currentBangumiIndex = index;
        htmlEl.setAttribute('data-no-scroll',true);
        this.searchBoxEl.setAttribute('data-show',true);
        
        this.searchInputEl.focus();

        const value = this.bangumis[index] || '';

        if(!/^\d+$/.test(value)){
            this.searchInputEl.value = value;
        }
        this.searchFromAPI();
    }
    closeSearchBox(){
        this.searchRequest?.abort();
        this.searchRequest = undefined;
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
        this.saveBangumisToLocalStorage();
        this.drawBangumis();

        this.closeSearchBox();
    }


    searchFromBangumi(){
        const keyword = this.searchInputEl.value.trim();
        if (!keyword) return this.searchInputEl.focus();
        return this.search('anime/onlines', keyword);
    }

    searchFromAPI(keyword){
        return this.search('animes', keyword);
    }

    search(endpoint, keyword){
        const query = keyword ? `?keyword=${encodeURIComponent(keyword)}` : '';
        return this.loadSearchResults(signal => get(`${APIURL}${endpoint}${query}`, signal), false);
    }

    showYearPopular(){
        if (this.popularButtonEl.getAttribute('aria-pressed') === 'true') {
            return this.searchFromAPI(this.searchInputEl.value.trim());
        }
        return this.loadSearchResults(fetchYearPopularAnime, true);
    }

    setSearchStatus(message){
        this.searchStatusEl.textContent = message;
        this.searchStatusEl.hidden = !message;
    }

    async loadSearchResults(load, popular){
        this.searchRequest?.abort();
        const request = new AbortController();
        this.searchRequest = request;
        this.popularButtonEl.setAttribute('aria-pressed', popular);
        this.resetAnimeList([]);
        this.setSearchStatus(popular ? '正在加载本年热门动画…' : '');
        try {
            const animes = await load(request.signal);
            if (this.searchRequest !== request) return;
            this.resetAnimeList(animes);
            if (popular) {
                const message = animes.length ? `本年热门 · ${animes.length} 部` : '暂时没有本年热门动画。';
                this.setSearchStatus(message);
            }
        } catch {
            if (this.searchRequest !== request) return;
            this.popularButtonEl.setAttribute('aria-pressed', 'false');
            this.setSearchStatus('加载失败，请重试。');
        } finally {
            if (this.searchRequest === request) this.searchRequest = undefined;
        }
    }

    resetAnimeList(animes){
        const items = animes.map(anime => {
            const item = document.createElement('div');
            item.className = 'anime-item';
            item.dataset.id = anime.id;
            const cover = document.createElement('img');
            cover.crossOrigin = 'anonymous';
            cover.src = getCoverURLById(anime.id);
            cover.alt = '';
            cover.loading = 'lazy';
            const title = document.createElement('h3');
            title.textContent = anime.name_cn || anime.name || anime.title;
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
            
            loadImage(getCoverURLById(id),el=>{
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
        if (this.searchBoxEl.dataset.show === 'true') this.closeSearchBox();
        if (this.outputEl.dataset.show === 'true') this.closeOutput();
    }

    downloadImage(){
        const fileName = `[动画盘点][${this.title}].jpg`;
        const mime = 'image/jpeg';
        const imgURL = this.canvas.toDataURL(mime,0.8);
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




// 提前准备一份缓存
Caches[`${APIURL}animes`] = [
	{
        "id": 464376,
        "title": "败犬女主太多了！"
    },
    {
        "id": 389156,
        "title": "地。-关于地球的运动-"
    },
    {
        "id": 431767,
        "title": "GIRLS BAND CRY"
    },
    {
        "id": 395378,
        "title": "迷宫饭"
    },
    {
        "id": 372010,
        "title": "狼与香辛料 行商邂逅贤狼"
    },
    {
        "id": 404809,
        "title": "末日列车去哪里？"
    },
    {
        "id": 429644,
        "title": "名侦探柯南：百万美元的五棱星"
    },
    {
        "id": 448478,
        "title": "失忆投捕"
    }
]


