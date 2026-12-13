<template>
	<main class="ranking-shell ranking-surface">
		<section class="toolbar" aria-label="工具栏">
			<div class="toolbar-toggles" role="group" aria-label="显示选项">
				<button
					type="button"
					class="pill-toggle"
					:class="{ active: store.showTitles }"
					:aria-pressed="store.showTitles"
					@click="store.showTitles = !store.showTitles"
				>
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M4 7V4h16v3" />
						<path d="M9 20h6" />
						<path d="M12 4v16" />
					</svg>
					<span>显示片名</span>
				</button>
				<button
					type="button"
					class="pill-toggle"
					:class="{ active: store.compactMode }"
					:aria-pressed="store.compactMode"
					@click="store.compactMode = !store.compactMode"
				>
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<rect x="3" y="3" width="7" height="7" rx="1" />
						<rect x="14" y="3" width="7" height="7" rx="1" />
						<rect x="3" y="14" width="7" height="7" rx="1" />
						<rect x="14" y="14" width="7" height="7" rx="1" />
					</svg>
					<span>紧凑海报</span>
				</button>
				<button
					type="button"
					class="pill-toggle"
					:class="{ active: iwriter }"
					:aria-pressed="iwriter"
					@click="toggleWriter"
				>
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
						<circle cx="12" cy="7" r="4" />
					</svg>
					<span>填表人</span>
				</button>
			</div>

			<div class="toolbar-actions">
				<button
					type="button"
					class="btn btn-primary"
					:disabled="exportingImage"
					@click="captureimg"
				>
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
						<polyline points="7 10 12 15 17 10" />
						<line x1="12" y1="15" x2="12" y2="3" />
					</svg>
					<span>{{ exportingImage ? '生成中…' : '导出图片' }}</span>
				</button>

				<button
					type="button"
					class="btn btn-soft"
					:class="{ active: activeMenu === 'share' }"
					:aria-expanded="activeMenu === 'share'"
					@click="toggleMenu('share')"
				>
					<span>备份与分享</span>
				</button>

				<button
					type="button"
					class="btn"
					:class="confirmingClear ? 'btn-danger' : 'btn-danger-soft'"
					:disabled="!hasRankedItems"
					@click="handleClearClick"
				>
					<span>{{ confirmingClear ? '确认清空分级？' : '清空分级' }}</span>
				</button>
			</div>

			<div v-show="activeMenu === 'share'" class="toolbar-drawer">
				<div class="drawer-group">
					<span class="drawer-label">导出</span>
					<button type="button" class="btn btn-soft btn-sm" @click="openCodeShare">生成分享码</button>
					<button type="button" class="btn btn-soft btn-sm" @click="savejson">导出 JSON</button>
				</div>
				<div class="drawer-divider" aria-hidden="true"></div>
				<div class="drawer-group">
					<span class="drawer-label">导入</span>
					<button type="button" class="btn btn-soft btn-sm" @click="openCodeImport">导入分享码</button>
					<label class="btn btn-soft btn-sm file">
						<input type="file" @change="handleFileUpload" accept=".json" />
						<span>导入 JSON</span>
					</label>
				</div>
			</div>
		</section>

		<div v-if="ifcodeshare" class="modal-backdrop" @click.self="closeCodeShare">
			<div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="share-modal-title">
				<div class="modal-header">
					<h2 id="share-modal-title">分享当前榜单</h2>
					<button type="button" class="close-btn" @click="closeCodeShare" aria-label="关闭">×</button>
				</div>
				<div class="modal-body">
					<textarea class="share-code-textarea" readonly :value="shareCode" @focus="$event.target.select()"></textarea>
					<button type="button" class="btn btn-primary modal-action" @click="copyShareCode">复制分享码</button>
				</div>
			</div>
		</div>

		<div v-if="ifcodeimport" class="modal-backdrop" @click.self="closeCodeImport">
			<div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
				<div class="modal-header">
					<h2 id="import-modal-title">导入分享码</h2>
					<button type="button" class="close-btn" @click="closeCodeImport" aria-label="关闭">×</button>
				</div>
				<div class="modal-body">
					<textarea v-model="importCodeInput" class="import-code-textarea" placeholder="粘贴分享码"></textarea>
					<button type="button" class="btn btn-primary modal-action" @click="decodeCodeToData">导入数据</button>
				</div>
			</div>
		</div>

		<div v-if="exportedImageUrl" class="modal-backdrop" @click.self="closeExportPreview">
			<div class="modal-content export-modal" role="dialog" aria-modal="true" aria-labelledby="export-modal-title">
				<div class="modal-header">
					<h2 id="export-modal-title">榜单图片已生成</h2>
					<button type="button" class="close-btn" @click="closeExportPreview" aria-label="关闭">×</button>
				</div>
				<div class="export-theme-bar" role="group" aria-label="导出图片风格">
					<button
						v-for="theme in exportThemeList"
						:key="theme.id"
						type="button"
						class="export-theme-pill"
						:class="{ active: exportTheme === theme.id }"
						:aria-pressed="exportTheme === theme.id"
						:disabled="exportingImage"
						@click="switchExportTheme(theme.id)"
					>
						<span
							class="export-theme-swatch"
							:style="{ backgroundColor: theme.bg, borderColor: theme.rowBorder }"
						></span>
						<span>{{ theme.label }}</span>
					</button>
				</div>
				<div class="export-preview-frame" :class="{ 'is-dark-preview': exportTheme === 'dark' }">
					<img :src="exportedImageUrl" alt="导出的动画分组榜单">
				</div>
				<div class="export-modal-actions">
					<button type="button" class="btn btn-soft" @click="copyExportedImage">复制图片</button>
					<button type="button" class="btn btn-primary" @click="downloadExportedImage">下载 PNG</button>
				</div>
			</div>
		</div>

		<RowSettingBox
			v-if="ifsetting"
			:index="settingindex"
			@closesettingbox="handleclosesettingbox"
			@reopensetting="handlereopensetting"
		/>
		<SearchAnimeBox v-if="ifsearch" @closesearchbox="handleclosesearchbox" />

		<div ref="imageRankTable" class="imageranktable">
			<div class="table-heading">
				<div class="board-title-wrap">
					<input
						v-model="store.boardTitle"
						type="text"
						class="board-title-input"
						aria-label="榜单标题"
						placeholder="点击编辑榜单标题"
					>
				</div>
				<div class="writer" v-show="iwriter">
					<span>填表人</span>
					<input
						v-model="store.writerName"
						type="text"
						placeholder="写上你的名字"
						:style="{ width: Math.max(9, Math.min(20, (store.writerName?.length || 0) + 2)) + 'rem' }"
					>
				</div>
			</div>
			<template v-for="rankitem in store.ranklist" :key="rankitem.index">
				<ImageRankTable
					v-if="rankitem.index > 0"
					:index="rankitem.index"
					@opensettingbox="handleopensettingbox"
				/>
			</template>
			<button type="button" class="add-tier-row" @click="addNewTier">
				<span>+ 添加分级行</span>
			</button>
		</div>

		<section class="pool-panel">
			<div class="pool-heading">
				<div>
					<div class="pool-title-row">
						<h2>待排序动画</h2>
						<span class="pool-badge">{{ poolPosters.length }}</span>
					</div>
					<span v-if="editingPool" class="pool-sub" role="status">已选 {{ selectedPoolCount }} 张</span>
				</div>
				<div class="pool-actions">
					<template v-if="editingPool">
						<button type="button" class="btn btn-soft btn-sm" :disabled="!poolPosters.length" @click="toggleAllPoolPosters">
							{{ allPoolPostersSelected ? '取消全选' : '全选' }}
						</button>
						<button type="button" class="btn btn-soft btn-sm" @click="closePoolEditor">完成</button>
						<button
							type="button"
							class="btn btn-danger-soft btn-sm"
							:disabled="!selectedPoolCount"
							@click="confirmPoolDeletion"
						>
							删除所选 ({{ selectedPoolCount }})
						</button>
					</template>
					<template v-else>
						<button type="button" class="btn btn-primary btn-sm" @click="handleopensearchbox">
							+ 搜索动画
						</button>
						<label class="btn btn-soft btn-sm file">
							<input type="file" accept="image/*" multiple @change="handleLocalImageUpload" />
							<span>上传本地图</span>
						</label>
						<button
							type="button"
							class="btn btn-soft btn-sm"
							:disabled="!poolPosters.length"
							@click="editingPool = true"
						>
							批量管理
						</button>
					</template>
				</div>
			</div>
			<SortableImageList
				ref="sortableImageList"
				:editing="editingPool"
				:selected-posters="selectedPoolPosters"
				@toggle-selection="togglePoolSelection"
				@opensearchbox="handleopensearchbox"
			/>
		</section>
	</main>
</template>

<script>
import SortableImageList from '@/components/SortableImageList.vue';
import ImageRankTable from '@/components/ImageRankTable.vue';
import RowSettingBox from './RowSettingBox.vue';
import SearchAnimeBox from '@/components/SearchAnimeBox.vue';
import { store } from '@/utils/store.js';
import { showToast } from '@/utils/toast.js';
import { toPng } from 'html-to-image';
import LZString from 'lz-string';

function readImageAsCompactDataUrl(file, maxWidth = 260) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = reject;
		reader.onload = () => {
			const img = new Image();
			img.onerror = reject;
			img.onload = () => {
				const scale = Math.min(1, maxWidth / img.naturalWidth);
				const width = Math.max(1, Math.round(img.naturalWidth * scale));
				const height = Math.max(1, Math.round(img.naturalHeight * scale));
				const canvas = document.createElement('canvas');
				canvas.width = width;
				canvas.height = height;
				const ctx = canvas.getContext('2d');
				ctx.drawImage(img, 0, 0, width, height);
				resolve(canvas.toDataURL('image/jpeg', 0.86));
			};
			img.src = reader.result;
		};
		reader.readAsDataURL(file);
	});
}

const EXPORT_THEMES = {
	light: {
		id: 'light',
		label: '简约白',
		bg: '#ffffff',
		rowBg: '#f9fbfd',
		rowAltBg: '#f4f7fa',
		rowBorder: '#e2e8f0',
		title: '#192638',
		muted: '#5b6b7f',
		watermark: '#94a3b8',
	},
	warm: {
		id: 'warm',
		label: '暖纸感',
		bg: '#fbf7ef',
		rowBg: '#f6f0e4',
		rowAltBg: '#f1e9da',
		rowBorder: '#e2d6c3',
		title: '#2c2319',
		muted: '#6e5e4b',
		watermark: '#9a8b76',
	},
	dark: {
		id: 'dark',
		label: '暗夜画廊',
		bg: '#121926',
		rowBg: '#192336',
		rowAltBg: '#1e2a40',
		rowBorder: '#2a3952',
		title: '#f8fafc',
		muted: '#94a3b8',
		watermark: '#64748b',
	},
};

export default {
	components: {
		ImageRankTable,
		SortableImageList,
		SearchAnimeBox,
		RowSettingBox,
	},
	data() {
		return {
			store,
			iwriter: Boolean(store.writerName),
			ifsetting: false,
			ifsearch: false,
			activeMenu: null,
			ifcodeshare: false,
			ifcodeimport: false,
			settingindex: 1,
			shareCode: '',
			importCodeInput: '',
			editingPool: false,
			selectedPoolPosters: new Set(),
			confirmingClear: false,
			clearTimer: null,
			exportingImage: false,
			exportedImageUrl: '',
			exportTheme: 'light',
			exportThemeList: Object.values(EXPORT_THEMES),
		};
	},
	created() {
		this.imageDataCache = new Map();
	},
	computed: {
		poolPosters() {
			return this.store.ranklist[0].urls;
		},
		hasRankedItems() {
			return this.store.ranklist.slice(1).some(row => row.urls.length > 0);
		},
		selectedPoolCount() {
			return this.poolPosters.filter(poster => this.selectedPoolPosters.has(poster)).length;
		},
		allPoolPostersSelected() {
			return this.poolPosters.length > 0 && this.selectedPoolCount === this.poolPosters.length;
		},
	},
	mounted() {
		window.addEventListener('keydown', this.onKeydown);
	},
	beforeUnmount() {
		window.removeEventListener('keydown', this.onKeydown);
		clearTimeout(this.clearTimer);
	},
	methods: {
		onKeydown(event) {
			if (event.key !== 'Escape') return;
			if (this.exportedImageUrl) this.closeExportPreview();
			else if (this.ifcodeshare) this.closeCodeShare();
			else if (this.ifcodeimport) this.closeCodeImport();
		},
		toggleMenu(name) {
			this.activeMenu = this.activeMenu === name ? null : name;
		},
		toggleWriter() {
			this.iwriter = !this.iwriter;
		},
		addNewTier() {
			store.addBottomRow();
			showToast('已添加新的分级行', 'success');
		},
		handleClearClick() {
			if (!this.hasRankedItems) return;
			if (!this.confirmingClear) {
				this.confirmingClear = true;
				clearTimeout(this.clearTimer);
				this.clearTimer = setTimeout(() => {
					this.confirmingClear = false;
				}, 3200);
				return;
			}
			clearTimeout(this.clearTimer);
			this.confirmingClear = false;
			store.ClearRankList();
			showToast('已清空分级，动画已移回待排序区', 'info');
		},
		toggleAllPoolPosters() {
			this.selectedPoolPosters = new Set(this.allPoolPostersSelected ? [] : this.poolPosters);
		},
		togglePoolSelection(poster) {
			if (this.selectedPoolPosters.has(poster)) {
				this.selectedPoolPosters.delete(poster);
			} else {
				this.selectedPoolPosters.add(poster);
			}
		},
		closePoolEditor() {
			this.editingPool = false;
			this.selectedPoolPosters.clear();
		},
		confirmPoolDeletion() {
			if (!this.selectedPoolCount) return;
			const count = this.selectedPoolCount;
			this.store.ranklist[0].urls = this.poolPosters.filter(poster => !this.selectedPoolPosters.has(poster));
			this.closePoolEditor();
			showToast(`已移除 ${count} 张待排序海报`, 'info');
		},
		async handleLocalImageUpload(event) {
			const files = Array.from(event.target.files || []);
			event.target.value = '';
			if (!files.length) return;
			let added = 0;
			for (const file of files) {
				if (!file.type.startsWith('image/')) continue;
				try {
					const dataUrl = await readImageAsCompactDataUrl(file);
					const title = file.name.replace(/\.[^.]+$/, '');
					store.AddNewAnime(dataUrl, title);
					added++;
				} catch {
					// Skip unreadable image files.
				}
			}
			if (added) {
				showToast(`已添加 ${added} 张本地海报到待排序区`, 'success');
			} else {
				showToast('未能读取所选图片，请重试', 'error');
			}
		},
		handlereopensetting(index) {
			this.settingindex = index;
			this.ifsetting = true;
		},
		handleopensettingbox(index) {
			this.settingindex = index;
			this.ifsetting = true;
		},
		handleclosesettingbox() {
			this.ifsetting = false;
		},
		handleopensearchbox() {
			this.ifsearch = true;
		},
		handleclosesearchbox() {
			this.ifsearch = false;
		},
		switchExportTheme(themeId) {
			if (!EXPORT_THEMES[themeId] || this.exportingImage || this.exportTheme === themeId) return;
			this.exportTheme = themeId;
			this.captureimg(themeId);
		},
		async captureimg(themeId = this.exportTheme) {
			const element = this.$refs.imageRankTable;
			if (!element || this.exportingImage) return;
			const theme = EXPORT_THEMES[themeId] || EXPORT_THEMES.light;
			const isInitialOpen = !this.exportedImageUrl;
			this.exportingImage = true;

			if (document.fonts && document.fonts.ready) {
				await document.fonts.ready;
			}

			const clone = element.cloneNode(true);
			const container = document.createElement('div');
			Object.assign(container.style, {
				position: 'fixed',
				top: '-10000px',
				left: '-10000px',
				width: element.offsetWidth + 'px',
				zIndex: '-1',
				background: theme.bg,
			});
			container.appendChild(clone);
			document.body.appendChild(container);

			try {
				Object.assign(clone.style, {
					background: theme.bg,
					border: 'none',
					borderRadius: '0',
					boxShadow: 'none',
					padding: '28px 32px 20px',
				});

				const tableHeading = clone.querySelector('.table-heading');
				if (tableHeading) {
					tableHeading.style.marginBottom = '16px';
				}

				clone.querySelectorAll('.row-controls, .settings, .empty-row-hint, .tier-count, .add-tier-row').forEach(el => {
					el.style.display = 'none';
				});

				clone.querySelectorAll('.image-rank-row').forEach((row, idx) => {
					Object.assign(row.style, {
						gridTemplateColumns: '132px 1fr',
						background: idx % 2 === 0 ? theme.rowBg : theme.rowAltBg,
						borderColor: theme.rowBorder,
						boxShadow: 'none',
						marginBottom: '8px',
					});
				});

				clone.querySelectorAll('.image-list').forEach(list => {
					if (!list.children.length) {
						list.style.border = 'none';
						list.style.background = 'transparent';
					}
				});

				const titleInput = clone.querySelector('.board-title-input');
				if (titleInput) {
					const heading = document.createElement('h2');
					heading.textContent = this.store.boardTitle?.trim() || '动画分组';
					Object.assign(heading.style, {
						margin: '0',
						color: theme.title,
						fontSize: '26px',
						fontWeight: '800',
						lineHeight: '1.28',
						letterSpacing: '-0.01em',
					});
					titleInput.replaceWith(heading);
				}

				const writerEl = clone.querySelector('.writer');
				const writerName = this.store.writerName?.trim() || '';
				if (writerEl) {
					if (!this.iwriter || !writerName) {
						writerEl.style.display = 'none';
					} else {
						writerEl.style.display = 'flex';
						writerEl.style.color = theme.muted;
						const writerInput = writerEl.querySelector('input');
						if (writerInput) {
							const span = document.createElement('span');
							span.textContent = writerName;
							Object.assign(span.style, {
								color: theme.title,
								fontWeight: '700',
								fontSize: '15px',
							});
							writerInput.replaceWith(span);
						}
					}
				}

				const footer = document.createElement('div');
				Object.assign(footer.style, {
					marginTop: '14px',
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					fontSize: '11px',
					fontWeight: '500',
					color: theme.watermark,
				});
				const now = new Date();
				const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
				const leftMark = document.createElement('span');
				leftMark.textContent = '动画信息来自番组计划';
				const rightMark = document.createElement('span');
				rightMark.textContent = dateStr;
				footer.append(leftMark, rightMark);
				clone.appendChild(footer);

				const images = clone.querySelectorAll('img');
				const tasks = Array.from(images).map(async img => {
					const src = img.src;
					if (!src || src.startsWith('data:')) return;
					const cached = this.imageDataCache.get(src);
					if (cached) {
						img.removeAttribute('srcset');
						img.src = cached;
						return;
					}
					try {
						img.removeAttribute('srcset');
						img.setAttribute('loading', 'eager');
						const response = await fetch(src + (src.includes('?') ? '&' : '?') + 't=' + Date.now(), {
							cache: 'no-cache',
							mode: 'cors',
						});
						const blob = await response.blob();
						const base64Url = await new Promise((resolve, reject) => {
							const reader = new FileReader();
							reader.onloadend = () => resolve(reader.result);
							reader.onerror = reject;
							reader.readAsDataURL(blob);
						});
						this.imageDataCache.set(src, base64Url);
						img.src = base64Url;
					} catch (err) {
						console.warn('图片转为 Base64 失败，将尝试使用原链接:', src, err);
					}
				});

				await Promise.all(tasks);

				const dataUrl = await toPng(clone, {
					backgroundColor: theme.bg,
					pixelRatio: Math.min(2, window.devicePixelRatio || 2),
					skipAutoScale: true,
					cacheBust: true,
				});

				this.exportedImageUrl = dataUrl;
				if (isInitialOpen) {
					showToast('图片已生成，可预览、下载或复制', 'success');
				}
			} catch (e) {
				console.error('导出图片失败:', e);
				showToast('导出失败：请检查网络或图片跨域设置', 'error', 4000);
			} finally {
				document.body.removeChild(container);
				this.exportingImage = false;
			}
		},
		downloadExportedImage() {
			if (!this.exportedImageUrl) return;
			const safeTitle = (this.store.boardTitle || '年度动画分级').replace(/[\\/:*?"<>|]/g, '_');
			const link = document.createElement('a');
			link.href = this.exportedImageUrl;
			link.download = `${safeTitle}_${Date.now()}.png`;
			link.click();
			showToast('已开始下载 PNG 图片', 'success');
		},
		async copyExportedImage() {
			if (!this.exportedImageUrl) return;
			try {
				const response = await fetch(this.exportedImageUrl);
				const blob = await response.blob();
				await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
				showToast('图片已复制到剪贴板', 'success');
			} catch {
				showToast('当前浏览器不支持复制图片，请点击下载', 'warning');
			}
		},
		closeExportPreview() {
			this.exportedImageUrl = '';
		},
		savejson() {
			const json = store.DumpJson();
			const blob = new Blob([json], { type: 'application/json' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = 'anime-tier-list.json';
			a.click();
			URL.revokeObjectURL(url);
			this.activeMenu = null;
			showToast('已导出 JSON 备份文件', 'success');
		},
		handleFileUpload(event) {
			const file = event.target.files[0];
			event.target.value = '';
			if (!file) return;
			if (file.type === 'application/json' || file.name.endsWith('.json')) {
				const reader = new FileReader();
				reader.onload = e => {
					try {
						const json_file = JSON.parse(e.target.result);
						store.LoadRankList(json_file.rank);
						store.LoadSortableList(json_file.sortable);
						store.LoadMeta(json_file.meta);
						if (json_file.meta?.writerName) this.iwriter = true;
						this.activeMenu = null;
						showToast('JSON 榜单导入成功', 'success');
					} catch (error) {
						console.error('Error parsing JSON:', error);
						showToast('JSON 解析失败，请检查文件内容', 'error');
					}
				};
				reader.onerror = () => showToast('读取文件失败', 'error');
				reader.readAsText(file);
			} else {
				showToast('请上传有效的 JSON 文件', 'warning');
			}
		},
		encodeDataToCode() {
			try {
				const data = {
					rank: store.ranklist,
					sortable: store.sortablelist,
					meta: {
						boardTitle: store.boardTitle,
						writerName: store.writerName,
					},
				};
				const jsonStr = JSON.stringify(data);
				this.shareCode = LZString.compressToEncodedURIComponent(jsonStr);
				this.ifcodeshare = true;
				this.activeMenu = null;
			} catch (error) {
				console.error('编码失败:', error);
				showToast('分享码生成失败，请重试', 'error');
			}
		},
		decodeCodeToData() {
			try {
				const input = this.importCodeInput.trim();
				if (!input) {
					showToast('请粘贴有效的分享码', 'warning');
					return;
				}
				const jsonStr = LZString.decompressFromEncodedURIComponent(input);
				if (!jsonStr) throw new Error('decompress failed');
				const data = JSON.parse(jsonStr);
				store.LoadRankList(data.rank);
				store.LoadSortableList(data.sortable);
				store.LoadMeta(data.meta);
				if (data.meta?.writerName) this.iwriter = true;
				this.importCodeInput = '';
				this.ifcodeimport = false;
				this.activeMenu = null;
				showToast('分享码导入成功', 'success');
			} catch (error) {
				console.error('解码失败:', error);
				showToast('分享码无效或已损坏，请检查后重试', 'error');
			}
		},
		copyShareCode() {
			navigator.clipboard
				.writeText(this.shareCode)
				.then(() => {
					this.ifcodeshare = false;
					showToast('分享码已复制到剪贴板', 'success');
				})
				.catch(() => {
					showToast('复制失败，请手动选中复制', 'warning');
				});
		},
		openCodeShare() {
			this.encodeDataToCode();
		},
		openCodeImport() {
			this.importCodeInput = '';
			this.ifcodeimport = true;
			this.activeMenu = null;
		},
		closeCodeImport() {
			this.ifcodeimport = false;
			this.importCodeInput = '';
		},
		closeCodeShare() {
			this.ifcodeshare = false;
			this.shareCode = '';
		},
	},
};
</script>

<style scoped>
.toolbar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px 16px;
	margin-bottom: 16px;
	padding: 12px 14px;
	border: 1px solid rgba(31, 41, 55, 0.08);
	border-radius: 14px;
	background: #ffffff;
	box-shadow: 0 2px 10px rgba(25, 38, 56, 0.04);
}

.toolbar-toggles,
.toolbar-actions {
	display: flex;
	align-items: center;
	gap: 8px;
	flex-wrap: wrap;
}

.pill-toggle {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	min-height: 36px;
	padding: 0 12px;
	border: 1px solid var(--ranking-line);
	border-radius: 999px;
	background: #f8fafc;
	color: #425268;
	font-size: 13px;
	font-weight: 700;
	cursor: pointer;
	transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

.pill-toggle:hover {
	border-color: rgba(35, 111, 134, 0.35);
	background: #eef7f8;
	color: var(--ranking-accent-hover);
}

.pill-toggle.active {
	border-color: var(--ranking-accent);
	background: #e3f3f6;
	color: var(--ranking-accent-hover);
}

.toolbar-drawer {
	flex-basis: 100%;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 10px 16px;
	padding-top: 12px;
	border-top: 1px dashed rgba(31, 41, 55, 0.1);
}

.drawer-group {
	display: flex;
	align-items: center;
	flex-wrap: wrap;
	gap: 8px;
}

.drawer-label {
	color: #667085;
	font-size: 12px;
	font-weight: 800;
	text-transform: uppercase;
	letter-spacing: 0.04em;
}

.drawer-divider {
	width: 1px;
	height: 22px;
	background: rgba(31, 41, 55, 0.12);
}

.btn {
	position: relative;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	gap: 6px;
	min-height: 38px;
	border: 1px solid transparent;
	border-radius: 9px;
	padding: 0 14px;
	background: var(--ranking-accent);
	color: white;
	font-size: 14px;
	font-weight: 700;
	line-height: 1;
	cursor: pointer;
	transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.15s ease, border-color 0.15s ease;
}

.btn-sm {
	min-height: 34px;
	padding: 0 12px;
	font-size: 13px;
}

.btn:disabled {
	opacity: 0.45;
	cursor: not-allowed;
	transform: none;
	box-shadow: none;
}

.btn-primary {
	background: var(--ranking-accent);
	color: #ffffff;
	box-shadow: 0 6px 16px rgba(35, 111, 134, 0.22);
}

.btn-primary:hover:not(:disabled) {
	transform: translateY(-1px);
	background: var(--ranking-accent-hover);
	box-shadow: 0 10px 22px rgba(35, 111, 134, 0.26);
}

.btn-soft {
	border-color: rgba(35, 111, 134, 0.18);
	background: #eef7f8;
	color: #19596d;
	box-shadow: none;
}

.btn-soft:hover:not(:disabled),
.btn-soft.active {
	background: #dff0f2;
	border-color: rgba(35, 111, 134, 0.35);
}

.btn-danger-soft {
	border-color: rgba(194, 65, 12, 0.18);
	background: #fff3ed;
	color: #9a3412;
}

.btn-danger-soft:hover:not(:disabled) {
	background: #ffe4d6;
}

.btn-danger {
	background: #dc2626;
	color: #ffffff;
	box-shadow: 0 6px 14px rgba(220, 38, 38, 0.24);
}

.btn-danger:hover:not(:disabled) {
	background: #b91c1c;
}

.file {
	overflow: hidden;
}

.file input {
	position: absolute;
	inset: 0;
	font-size: 100px;
	opacity: 0;
	cursor: pointer;
}

.imageranktable,
.pool-panel {
	background: #ffffff;
	border: 1px solid rgba(31, 41, 55, 0.08);
	border-radius: 14px;
	padding: 16px 18px;
	box-shadow: 0 2px 10px rgba(25, 38, 56, 0.04);
}

.table-heading,
.pool-heading {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 16px;
	margin-bottom: 12px;
}

.board-title-wrap {
	flex: 1;
	min-width: 180px;
}

.board-title-input {
	width: 100%;
	max-width: 420px;
	padding: 4px 8px;
	margin-left: -8px;
	border: 1px solid transparent;
	border-radius: 8px;
	background: transparent;
	color: #1f2937;
	font-size: 24px;
	font-weight: 800;
	line-height: 1.3;
	transition: border-color 0.15s ease, background-color 0.15s ease;
}

.board-title-input:hover {
	border-color: rgba(31, 41, 55, 0.12);
	background: #f8fafc;
}

.board-title-input:focus {
	border-color: rgba(35, 111, 134, 0.45);
	background: #ffffff;
	box-shadow: 0 0 0 3px rgba(35, 111, 134, 0.1);
}

.add-tier-row {
	display: flex;
	align-items: center;
	justify-content: center;
	width: 100%;
	min-height: 40px;
	margin-top: 6px;
	border: 1.5px dashed rgba(35, 111, 134, 0.25);
	border-radius: 10px;
	background: #f8fbfc;
	color: var(--ranking-accent);
	font-size: 13px;
	font-weight: 700;
	cursor: pointer;
	transition: background-color 0.15s ease, border-color 0.15s ease;
}

.add-tier-row:hover {
	background: #eaf5f7;
	border-color: var(--ranking-accent);
}

.pool-panel {
	margin-top: 14px;
}

.pool-heading > :first-child {
	min-width: 0;
}

.pool-title-row {
	display: flex;
	align-items: center;
	gap: 8px;
}

.pool-heading h2 {
	margin: 0;
	color: #1f2937;
	font-size: 20px;
	font-weight: 800;
}

.pool-badge {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	min-width: 24px;
	height: 22px;
	padding: 0 7px;
	border-radius: 999px;
	background: #eef4f7;
	color: var(--ranking-accent-hover);
	font-size: 12px;
	font-weight: 800;
	font-variant-numeric: tabular-nums;
}

.pool-sub {
	color: #667085;
	font-size: 13px;
}

.pool-actions {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
}

.writer {
	display: flex;
	align-items: center;
	justify-content: flex-end;
	gap: 8px;
	color: #667085;
	font-size: 14px;
	font-weight: 600;
}

.writer input {
	min-width: 9rem;
	border: 1px solid rgba(31, 41, 55, 0.12);
	background: #f8fafc;
	padding: 7px 10px;
	border-radius: 8px;
	outline: none;
	font-size: 14px;
	color: #1f2937;
}

.modal-backdrop {
	position: fixed;
	inset: 0;
	display: flex;
	align-items: center;
	justify-content: center;
	padding: 20px;
	background: rgba(15, 23, 42, 0.58);
	backdrop-filter: blur(8px);
	z-index: 999;
}

.modal-content {
	width: min(520px, 100%);
	max-height: calc(100dvh - 40px);
	overflow: auto;
	padding: 22px;
	border-radius: 16px;
	background: white;
	box-shadow: 0 24px 70px rgba(15, 23, 42, 0.28);
}

.export-modal {
	width: min(760px, 100%);
}

.export-theme-bar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
	margin-bottom: 12px;
}

.export-theme-pill {
	display: inline-flex;
	align-items: center;
	gap: 6px;
	min-height: 34px;
	padding: 0 12px;
	border: 1px solid var(--ranking-line);
	border-radius: 999px;
	background: #ffffff;
	color: #425268;
	font-size: 13px;
	font-weight: 700;
	cursor: pointer;
	transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.export-theme-pill:hover:not(:disabled) {
	background: #f2f7f9;
	border-color: rgba(35, 111, 134, 0.35);
}

.export-theme-pill.active {
	border-color: var(--ranking-accent);
	background: #e3f3f6;
	color: var(--ranking-accent-hover);
}

.export-theme-pill:disabled {
	opacity: 0.6;
	cursor: wait;
}

.export-theme-swatch {
	width: 13px;
	height: 13px;
	border-radius: 50%;
	border: 1.5px solid #cbd5e1;
	flex: none;
}

.export-preview-frame {
	padding: 10px;
	border: 1px solid var(--ranking-line);
	border-radius: 12px;
	background: #f8fafc;
	max-height: 58dvh;
	overflow: auto;
	transition: background-color 0.2s ease, border-color 0.2s ease;
}

.export-preview-frame.is-dark-preview {
	background: #0b111c;
	border-color: #1e293b;
}

.export-preview-frame img {
	display: block;
	width: 100%;
	height: auto;
	border-radius: 8px;
}

.export-tip {
	margin-top: 10px;
	text-align: center;
}

.export-modal-actions {
	display: flex;
	justify-content: flex-end;
	gap: 10px;
	margin-top: 14px;
}

.modal-header {
	display: flex;
	justify-content: space-between;
	align-items: center;
	gap: 16px;
	margin-bottom: 14px;
}

.modal-header h2 {
	margin: 0;
	color: #1f2937;
	font-size: 20px;
	font-weight: 800;
}

.close-btn {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	width: 34px;
	height: 34px;
	border: 1px solid rgba(31, 41, 55, 0.08);
	border-radius: 8px;
	background: #f8fafc;
	color: #475467;
	font-size: 22px;
	line-height: 1;
	cursor: pointer;
}

.close-btn:hover {
	background: #eef2f6;
}

.modal-hint {
	margin: 0 0 12px;
	color: #667085;
	font-size: 13px;
}

.share-code-textarea,
.import-code-textarea {
	box-sizing: border-box;
	width: 100%;
	min-height: 132px;
	padding: 12px;
	border: 1px solid rgba(31, 41, 55, 0.12);
	border-radius: 10px;
	background: #f8fafc;
	color: #1f2937;
	font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
	font-size: 12px;
	resize: vertical;
}

.modal-action {
	width: 100%;
	margin-top: 12px;
}

@media (max-width: 760px) {
	.toolbar,
	.table-heading {
		align-items: stretch;
		flex-direction: column;
	}

	.pool-heading {
		align-items: flex-start;
		flex-wrap: wrap;
		gap: 10px;
	}

	.toolbar-actions {
		justify-content: flex-start;
	}

	.drawer-divider {
		display: none;
	}

	.imageranktable,
	.pool-panel {
		padding: 12px;
	}

	.board-title-input {
		font-size: 20px;
	}
}
</style>
