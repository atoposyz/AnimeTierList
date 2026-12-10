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

## TODO

### 搜索功能有点菜了：
- [ ] 添加一个根据`bgm id`的精确搜索
- [ ] 添加一个直接根据网址传图片的功能，但是不保证能保存为图片


### settings添加功能：

- [x] 添加行
- [x] 换颜色
- [x] 删除行

### 美化

### 保存

- [x] 保存图片功能想办法把右边的setting去掉
- [ ] json只保存id

### 导入

- [ ] 自动爬取个人某年已看动画 https://github.com/Shell32-Natsu/bangumi_yearly_report

暂时先想这些
