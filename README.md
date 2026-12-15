# AnimeTierList

年度动画排行工具，包含动画分组和动画格子。

## 食用方法

1. 打开[动画分组](https://atoposyz.github.io/AnimeTierList/)或[动画格子](https://atoposyz.github.io/AnimeTierList/#/grid/favorites)。动画格子包含[个人喜好表](https://atoposyz.github.io/AnimeTierList/#/grid/favorites)、[年度 Top 20](https://atoposyz.github.io/AnimeTierList/#/grid/top20)和[自定义格子](https://atoposyz.github.io/AnimeTierList/#/grid/custom)。
2. 当您发现网页在搜索动画和展示图片不尽人意时，可以等一下小水管的服务器，也可以选择手动构建来提高浏览体验

两个工具共用 `src/` 中的 Vue 应用和路由，`public/grid/` 里的旧页面会转到对应模式。运行 `pnpm build` 会把应用输出到 `dist/`。推送到 `store` 分支后，现有 GitHub Actions 会发布整份产物。

### 提高浏览体验

1. 将项目下载到本地
2. 打开项目，运行
```sh
npm i
npm run dev
```
即可在本地运行本项目，请注意命令行中的报错信息，正常情况下是不会报错的

3. 修改`src/components/SearchAnimeBox.vue`中的26~28行，其中26行负责搜索动画，获取动画id；28行用于获取动画海报；27行是运行的瓶颈，这一行向代理服务器请求图片，以通过浏览器CORS
4. ctrl+左键命令行的网址打开项目页面

## 核心功能

- **年度动画分组 (`/tier`)**：
  - 搜索番剧（支持关键词、Bangumi ID/条目链接精确直达、2023–2026 年份季度/剧场版浏览，自动标出已在榜单中的作品）
  - **Bangumi 个人观看记录一键导入**：输入 Bangumi 用户名或主页链接，按观看状态与年份批量导入，支持按评分自动预分档及同步短评
  - **快速分档模式**：支持键盘数字键 `1–9` 逐一分档、跳过、撤销与顺手填写短评
  - 支持直接粘贴剪贴板图片、上传本地图片、粘贴图片直链添加海报
  - 支持多榜单管理、档位预设模板、撤销/重做（`Ctrl+Z` / `Ctrl+Y`）、单番短评与 **AI 锐评**（支持 Gemini、DeepSeek 及任意 OpenAI 格式 API）
  - 支持生成 4 套主题（标准宽版 / 手机竖图）PNG 长图、纯文本与 Markdown 总结，以及 ID 精简 JSON / 分享码 / 一键分享链接
  - 支持将分级前 20 部作品一键同步到「年度 Top 20」动画格子
- **动画格子 (`/grid`)**：个人喜好表、年度 Top 20、自定义格子（支持 `3×3` / `4×4` / `5×3` 快捷模板与交换位置）

## TODO

### 搜索与导入：
- [x] 添加一个根据 `bgm id` 的精确搜索
- [x] 添加一个直接根据网址传图片的功能
- [x] 导入 Bangumi 个人已看/在看动画记录

### settings 添加功能：
- [x] 添加行
- [x] 换颜色
- [x] 删除行

### 保存与分享
- [x] 保存图片功能想办法把右边的 setting 去掉
- [x] json 只保存 id（v2 精简格式）
