<template>
	<main class="ranking-shell ranking-surface">
		<section class="board-bar" aria-label="榜单与模板管理">
			<div class="board-bar-left">
				<div class="dropdown-wrap">
					<button
						type="button"
						class="board-switcher-btn"
						:class="{ active: activeMenu === 'boards' }"
						:aria-expanded="activeMenu === 'boards'"
						@click="toggleMenu('boards')"
					>
						<span class="board-dot" aria-hidden="true"></span>
						<span class="board-name-ellipsis">{{ store.boardTitle || '动画分组' }}</span>
						<span class="board-count-pill">{{ boardsList.length }} 份榜单</span>
						<span class="chevron" aria-hidden="true">▾</span>
					</button>

					<div v-if="activeMenu === 'boards'" class="dropdown-panel boards-panel" role="dialog" aria-label="切换或新建榜单">
						<div class="panel-head">
							<strong>我的榜单</strong>
							<button type="button" class="mini-text-btn" @click="duplicateCurrentBoard">+ 复制当前</button>
						</div>
						<div class="board-list">
							<div
								v-for="item in boardsList"
								:key="item.id"
								class="board-item"
								:class="{ active: item.isActive }"
							>
								<button type="button" class="board-item-main" @click="handleSwitchBoard(item.id)">
									<span class="board-item-title">{{ item.title }}</span>
									<span class="board-item-meta">已分 {{ item.rankedCount }} · 待排 {{ item.waitingCount }}</span>
								</button>
								<button
									v-if="boardsList.length > 1"
									type="button"
									class="board-item-del"
									title="删除榜单"
									aria-label="删除榜单"
									@click.stop="handleDeleteBoard(item.id)"
								>×</button>
							</div>
						</div>
						<form class="new-board-form" @submit.prevent="handleCreateBoard">
							<input
								v-model="newBoardTitle"
								type="text"
								placeholder="新榜单标题（如：2026 四月番）"
								aria-label="新榜单标题"
							>
							<div class="new-board-row">
								<select v-model="newBoardPreset" aria-label="选择档位模板">
									<option v-for="preset in tierPresets" :key="preset.id" :value="preset.id">
										模板：{{ preset.label }}
									</option>
								</select>
								<button type="submit" class="btn btn-primary btn-sm">新建榜单</button>
							</div>
						</form>
					</div>
				</div>

				<div class="dropdown-wrap">
					<button
						type="button"
						class="preset-trigger-btn"
						:class="{ active: activeMenu === 'presets' }"
						:aria-expanded="activeMenu === 'presets'"
						@click="toggleMenu('presets')"
					>
						<span>档位模板</span>
						<span class="chevron" aria-hidden="true">▾</span>
					</button>
					<div v-if="activeMenu === 'presets'" class="dropdown-panel presets-panel">
						<div class="panel-head">
							<strong>一键切换档位风格</strong>
						</div>
						<button
							v-for="preset in tierPresets"
							:key="preset.id"
							type="button"
							class="preset-option"
							@click="handleApplyPreset(preset)"
						>
							<span class="preset-title">{{ preset.label }}</span>
							<span class="preset-swatches">
								<span
									v-for="(row, rIdx) in preset.rows"
									:key="rIdx"
									class="preset-swatch"
									:style="{ backgroundColor: row.color }"
									:title="row.name"
								></span>
							</span>
						</button>
					</div>
				</div>
			</div>

			<div class="board-bar-right">
				<div class="history-group" role="group" aria-label="撤销与重做">
					<button
						type="button"
						class="icon-tool-btn"
						:disabled="!canUndo"
						title="撤销 (Ctrl+Z)"
						aria-label="撤销"
						@click="handleUndo"
					>
						<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polyline points="9 14 4 9 9 4" />
							<path d="M20 20v-7a4 4 0 0 0-4-4H4" />
						</svg>
						<span>撤销</span>
					</button>
					<button
						type="button"
						class="icon-tool-btn"
						:disabled="!canRedo"
						title="重做 (Ctrl+Y)"
						aria-label="重做"
						@click="handleRedo"
					>
						<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
							<polyline points="15 14 20 9 15 4" />
							<path d="M4 20v-7a4 4 0 0 1 4-4h12" />
						</svg>
						<span>重做</span>
					</button>
				</div>
			</div>
		</section>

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
				<button
					type="button"
					class="pill-toggle"
					:class="{ active: Boolean(store.summaryNote) || showSummaryEditor }"
					:aria-pressed="Boolean(store.summaryNote) || showSummaryEditor"
					@click="openAiRoast"
				>
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M12 3l1.9 5.3L19 10l-5.1 1.7L12 17l-1.9-5.3L5 10l5.1-1.7z" />
					</svg>
					<span>AI 锐评</span>
				</button>
			</div>

			<div class="toolbar-actions">
				<button
					type="button"
					class="btn btn-soft"
					@click="openBangumiImport"
				>
					<span>Bangumi 导入</span>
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

				<button
					type="button"
					class="btn btn-primary"
					@click="openExportPreview('image')"
				>
					<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
						<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
						<polyline points="7 10 12 15 17 10" />
						<line x1="12" y1="15" x2="12" y2="3" />
					</svg>
					<span>导出 / 总结</span>
				</button>
			</div>

			<div v-show="activeMenu === 'share'" class="toolbar-drawer">
				<div class="drawer-group">
					<span class="drawer-label">导出与联动</span>
					<button type="button" class="btn btn-soft btn-sm" @click="openExportPreview('report')">生成年度报告</button>
					<button type="button" class="btn btn-soft btn-sm" @click="copyShareLink">复制分享链接</button>
					<button type="button" class="btn btn-soft btn-sm" @click="openCodeShare">生成分享码</button>
					<button type="button" class="btn btn-soft btn-sm" @click="savejson">导出 JSON</button>
					<button type="button" class="btn btn-soft btn-sm" :disabled="!hasRankedItems" @click="syncToTop20Grid">同步到 Top 20 格子</button>
				</div>
				<div class="drawer-divider" aria-hidden="true"></div>
				<div class="drawer-group">
					<span class="drawer-label">导入</span>
					<button type="button" class="btn btn-soft btn-sm" @click="openCodeImport">导入分享码 / 链接</button>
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
					<p class="modal-hint">已使用 ID 精简编码，可将分享码或完整链接发给好友。</p>
					<textarea class="share-code-textarea" readonly :value="shareCode" @focus="$event.target.select()"></textarea>
					<div class="share-modal-actions">
						<button type="button" class="btn btn-soft" @click="copyShareLink">复制分享链接</button>
						<button type="button" class="btn btn-primary" @click="copyShareCode">复制分享码</button>
					</div>
				</div>
			</div>
		</div>

		<div v-if="ifcodeimport" class="modal-backdrop" @click.self="closeCodeImport">
			<div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="import-modal-title">
				<div class="modal-header">
					<h2 id="import-modal-title">导入分享码或分享链接</h2>
					<button type="button" class="close-btn" @click="closeCodeImport" aria-label="关闭">×</button>
				</div>
				<div class="modal-body">
					<textarea v-model="importCodeInput" class="import-code-textarea" placeholder="粘贴分享码（v2:... / 旧版分享码）或完整分享链接"></textarea>
					<button type="button" class="btn btn-primary modal-action" @click="decodeCodeToData">导入到当前榜单</button>
				</div>
			</div>
		</div>

		<div v-if="pendingShareImport" class="modal-backdrop" @click.self="pendingShareImport = null">
			<div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="shared-link-modal-title">
				<div class="modal-header">
					<h2 id="shared-link-modal-title">收到一份分享榜单</h2>
					<button type="button" class="close-btn" @click="pendingShareImport = null" aria-label="关闭">×</button>
				</div>
				<div class="modal-body">
					<p class="shared-summary">
						《<strong>{{ pendingShareImport.meta?.boardTitle || '动画分组' }}</strong>》
						（共 {{ sharedLinkItemCount }} 部动画）
					</p>
					<p class="modal-hint">请选择导入方式，避免直接覆盖你当前正在整理的榜单：</p>
					<div class="share-modal-actions">
						<button type="button" class="btn btn-soft" @click="applyPendingShare('replace')">覆盖当前榜单</button>
						<button type="button" class="btn btn-primary" @click="applyPendingShare('new')">新建为独立榜单（推荐）</button>
					</div>
				</div>
			</div>
		</div>

		<TierExportModal
			v-if="ifExportModal"
			:target-element="$refs.imageRankTable"
			:show-writer="iwriter"
			:initial-tab="exportInitialTab"
			@close="ifExportModal = false"
		/>

		<RowSettingBox
			v-if="ifsetting"
			:index="settingindex"
			@closesettingbox="handleclosesettingbox"
			@reopensetting="handlereopensetting"
		/>
		<SearchAnimeBox v-if="ifsearch" @closesearchbox="handleclosesearchbox" />
		<BangumiImportModal v-if="ifBangumiImport" @close="ifBangumiImport = false" />
		<AiRoastModal v-if="ifAiRoast" @close="ifAiRoast = false" @applied="onAiRoastApplied" />
		<QuickRankModal
			v-if="ifQuickRank"
			@close="ifQuickRank = false"
			@open-export="openExportFromQuickRank"
		/>
		<PosterActionModal
			v-if="inspectedPoster"
			:row-index="inspectedPoster.rowIndex"
			:poster-index="inspectedPoster.posterIndex"
			@close="inspectedPoster = null"
		/>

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
			<div v-if="hasRankedItems" class="tier-dist-bar" aria-label="各档位作品占比">
				<div class="tier-dist-track">
					<span
						v-for="tier in tierDistribution"
						:key="tier.index"
						class="tier-dist-seg"
						:style="{ flexGrow: tier.count, backgroundColor: tier.color }"
						:title="`${tier.name}：${tier.count} 部 (${tier.share}%)`"
					></span>
				</div>
				<span class="tier-dist-caption">已分级 {{ rankedTotalCount }} 部</span>
			</div>
			<template v-for="rankitem in store.ranklist" :key="rankitem.index">
				<ImageRankTable
					v-if="rankitem.index > 0"
					:index="rankitem.index"
					@opensettingbox="handleopensettingbox"
					@inspect-poster="openPosterAction"
				/>
			</template>
			<div v-if="showSummaryEditor || store.summaryNote" class="summary-note-editor">
				<div class="summary-note-head">
					<span class="summary-note-title">✦ AI 锐评</span>
					<div class="summary-note-actions">
						<button type="button" class="mini-text-btn" @click="openAiRoast">✦ 重新锐评 / 配置</button>
						<button
							v-if="store.summaryNote"
							type="button"
							class="mini-text-btn"
							@click="clearAiRoast"
						>清空</button>
					</div>
				</div>
				<textarea
					v-model="store.summaryNote"
					class="summary-note-textarea"
					rows="3"
					maxlength="800"
					aria-label="AI 锐评正文"
					placeholder="点击「AI 锐评」自动生成，也可以直接在这里手动编辑…"
				></textarea>
			</div>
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
					<div v-if="!editingPool && poolPosters.length > 6" class="pool-filter-box">
						<input
							v-model="poolFilter"
							type="search"
							aria-label="筛选待排序动画"
							placeholder="筛选待排片名…"
						>
						<button v-if="poolFilter" type="button" class="pool-filter-clear" aria-label="清空筛选" @click="poolFilter = ''">×</button>
					</div>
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
						<button
							v-if="poolPosters.length"
							type="button"
							class="btn btn-soft btn-sm"
							@click="openQuickRank"
						>
							快速分档
						</button>
						<button type="button" class="btn btn-soft btn-sm" @click="openBangumiImport">
							Bangumi 导入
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
			<div v-if="!hasRankedItems && !poolPosters.length && !editingPool" class="quick-start-strip">
				<button type="button" class="quick-start-card" @click="openBangumiImport">
					<strong>从 Bangumi 一键导入</strong>
					<span>拉取个人看过 / 在看动画，可选按评分自动分档</span>
				</button>
				<button type="button" class="quick-start-card" @click="handleopensearchbox">
					<strong>浏览 / 搜索 2026 新番</strong>
					<span>支持季度新番、剧场版，或粘贴 Bangumi 链接直达</span>
				</button>
				<button type="button" class="quick-start-card" @click="loadSampleAnime">
					<strong>载入 2026 热门示例</strong>
					<span>一键放入 8 部热门动画，立刻体验拖拽或快速分档</span>
				</button>
			</div>
			<SortableImageList
				ref="sortableImageList"
				:editing="editingPool"
				:selected-posters="selectedPoolPosters"
				:filter-query="poolFilter"
				@toggle-selection="togglePoolSelection"
				@inspect-poster="openPosterAction"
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
import BangumiImportModal from '@/components/BangumiImportModal.vue';
import AiRoastModal from '@/components/AiRoastModal.vue';
import PosterActionModal from '@/components/PosterActionModal.vue';
import QuickRankModal from '@/components/QuickRankModal.vue';
import TierExportModal from '@/components/TierExportModal.vue';
import { animeCoverUrl } from '@/utils/animeApi.js';
import { syncTierToTop20 } from '@/utils/gridBridge.js';
import { TIER_PRESETS, store } from '@/utils/store.js';
import { canRedo, canUndo, initTierHistory, redo, undo } from '@/utils/tierHistory.js';
import { decodeTierShareCode, encodeTierShareCode } from '@/utils/tierShare.js';
import {
	boardsList,
	createBoard,
	deleteBoard,
	duplicateBoard,
	importAsNewBoard,
	switchBoard,
} from '@/utils/tierStorage.js';
import { showToast } from '@/utils/toast.js';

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

export default {
	components: {
		ImageRankTable,
		SortableImageList,
		SearchAnimeBox,
		RowSettingBox,
		BangumiImportModal,
		AiRoastModal,
		PosterActionModal,
		QuickRankModal,
		TierExportModal,
	},
	data() {
		return {
			store,
			tierPresets: TIER_PRESETS,
			iwriter: Boolean(store.writerName),
			showSummaryEditor: Boolean(store.summaryNote),
			ifsetting: false,
			ifsearch: false,
			ifBangumiImport: false,
			ifAiRoast: false,
			ifQuickRank: false,
			ifExportModal: false,
			exportInitialTab: 'image',
			inspectedPoster: null,
			activeMenu: null,
			ifcodeshare: false,
			ifcodeimport: false,
			settingindex: 1,
			shareCode: '',
			importCodeInput: '',
			pendingShareImport: null,
			newBoardTitle: '',
			newBoardPreset: 'default',
			poolFilter: '',
			editingPool: false,
			selectedPoolPosters: new Set(),
			confirmingClear: false,
			clearTimer: null,
		};
	},
	created() {
		initTierHistory();
	},
	computed: {
		boardsList() {
			return boardsList.value;
		},
		canUndo() {
			return canUndo.value;
		},
		canRedo() {
			return canRedo.value;
		},
		poolPosters() {
			return this.store.ranklist[0].urls;
		},
		hasRankedItems() {
			return this.store.ranklist.slice(1).some(row => row.urls.length > 0);
		},
		rankedTotalCount() {
			return this.store.ranklist.slice(1).reduce((sum, row) => sum + (row.urls?.length || 0), 0);
		},
		tierDistribution() {
			const total = this.rankedTotalCount;
			return this.store.ranklist
				.slice(1)
				.filter(row => (row.urls?.length || 0) > 0)
				.map(row => ({
					index: row.index,
					name: row.name || '未命名',
					color: row.color || '#FFD166',
					count: row.urls.length,
					share: total ? Math.round((row.urls.length / total) * 100) : 0,
				}));
		},
		sharedLinkItemCount() {
			if (!this.pendingShareImport?.ranklist) return 0;
			return this.pendingShareImport.ranklist.reduce((sum, row) => sum + (row.urls?.length || 0), 0);
		},
		selectedPoolCount() {
			return this.poolPosters.filter(poster => this.selectedPoolPosters.has(poster)).length;
		},
		allPoolPostersSelected() {
			return this.poolPosters.length > 0 && this.selectedPoolCount === this.poolPosters.length;
		},
	},
	watch: {
		'$route.query.share': {
			immediate: true,
			handler(rawShare) {
				if (typeof rawShare !== 'string' || !rawShare.trim()) return;
				try {
					this.pendingShareImport = decodeTierShareCode(rawShare);
				} catch {
					showToast('分享链接无效或已损坏', 'error');
				}
				this.$router.replace({ name: 'tier', query: {} });
			},
		},
		'store.writerName'(name) {
			if (name) this.iwriter = true;
		},
		'store.summaryNote'(note) {
			if (note) this.showSummaryEditor = true;
		},
	},
	mounted() {
		window.addEventListener('keydown', this.onKeydown);
		window.addEventListener('click', this.onWindowClick);
		window.addEventListener('paste', this.onWindowPaste);
	},
	beforeUnmount() {
		window.removeEventListener('keydown', this.onKeydown);
		window.removeEventListener('click', this.onWindowClick);
		window.removeEventListener('paste', this.onWindowPaste);
		clearTimeout(this.clearTimer);
	},
	methods: {
		async onWindowPaste(event) {
			if (
				this.ifsearch ||
				this.ifBangumiImport ||
				this.ifAiRoast ||
				this.ifExportModal ||
				this.ifQuickRank ||
				this.ifcodeimport ||
				this.ifcodeshare ||
				this.inspectedPoster
			) {
				return;
			}
			const active = document.activeElement;
			if (
				active &&
				(active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable)
			) {
				return;
			}
			const items = Array.from(event.clipboardData?.items || []);
			const imageItems = items.filter(item => item.type.startsWith('image/'));
			if (!imageItems.length) return;
			event.preventDefault();
			let added = 0;
			for (const item of imageItems) {
				const file = item.getAsFile();
				if (!file) continue;
				try {
					const dataUrl = await readImageAsCompactDataUrl(file);
					store.AddNewAnime(dataUrl, '剪贴板海报');
					added++;
				} catch {
					// Skip unreadable clipboard image.
				}
			}
			if (added) {
				showToast(`已从剪贴板粘贴 ${added} 张海报到待排序区`, 'success');
			}
		},
		onWindowClick(event) {
			if ((this.activeMenu === 'boards' || this.activeMenu === 'presets') && !event.target.closest('.dropdown-wrap')) {
				this.activeMenu = null;
			}
		},
		onKeydown(event) {
			if ((event.ctrlKey || event.metaKey) && !event.altKey) {
				const active = document.activeElement;
				const isEditingText =
					active &&
					(active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.isContentEditable);
				if (!isEditingText) {
					const key = event.key.toLowerCase();
					if (key === 'z' && !event.shiftKey) {
						event.preventDefault();
						this.handleUndo();
						return;
					}
					if (key === 'y' || (key === 'z' && event.shiftKey)) {
						event.preventDefault();
						this.handleRedo();
						return;
					}
				}
			}
			if (event.key !== 'Escape') return;
			if (this.pendingShareImport) this.pendingShareImport = null;
			else if (this.ifcodeshare) this.closeCodeShare();
			else if (this.ifcodeimport) this.closeCodeImport();
			else if (this.activeMenu) this.activeMenu = null;
		},
		handleUndo() {
			if (undo()) showToast('已撤销上一步', 'info');
		},
		handleRedo() {
			if (redo()) showToast('已重做操作', 'info');
		},
		toggleMenu(name) {
			this.activeMenu = this.activeMenu === name ? null : name;
		},
		toggleWriter() {
			this.iwriter = !this.iwriter;
		},
		openAiRoast() {
			this.activeMenu = null;
			this.ifAiRoast = true;
		},
		onAiRoastApplied(text) {
			this.showSummaryEditor = Boolean(text);
		},
		clearAiRoast() {
			store.summaryNote = '';
			this.showSummaryEditor = false;
		},
		openBangumiImport() {
			this.activeMenu = null;
			this.ifBangumiImport = true;
		},
		openQuickRank() {
			this.activeMenu = null;
			this.ifQuickRank = true;
		},
		openExportFromQuickRank() {
			this.ifQuickRank = false;
			this.openExportPreview();
		},
		openPosterAction(payload) {
			if (!payload) return;
			this.inspectedPoster = payload;
		},
		syncUiMetaFlags() {
			this.iwriter = Boolean(store.writerName);
			this.showSummaryEditor = Boolean(store.summaryNote);
		},
		handleSwitchBoard(id) {
			if (switchBoard(id)) {
				this.poolFilter = '';
				this.closePoolEditor();
				this.syncUiMetaFlags();
				showToast(`已切换至「${store.boardTitle || '动画分组'}」`, 'info');
			}
			this.activeMenu = null;
		},
		handleCreateBoard() {
			const title = this.newBoardTitle.trim() || '新动画榜单';
			createBoard({ title, presetId: this.newBoardPreset });
			this.newBoardTitle = '';
			this.poolFilter = '';
			this.closePoolEditor();
			this.syncUiMetaFlags();
			this.activeMenu = null;
			showToast(`已创建榜单「${title}」`, 'success');
		},
		duplicateCurrentBoard() {
			const created = duplicateBoard();
			this.activeMenu = null;
			if (created) {
				this.syncUiMetaFlags();
				showToast(`已复制为「${created.boardTitle}」`, 'success');
			}
		},
		handleDeleteBoard(id) {
			if (deleteBoard(id)) {
				this.syncUiMetaFlags();
				showToast('已删除榜单', 'info');
			}
		},
		handleApplyPreset(preset) {
			store.applyPreset(preset.id);
			this.activeMenu = null;
			showToast(`已套用「${preset.label}」档位模板`, 'success');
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
		openExportPreview(tab = 'image') {
			this.activeMenu = null;
			this.exportInitialTab = typeof tab === 'string' ? tab : 'image';
			this.ifExportModal = true;
		},
		loadSampleAnime() {
			const samples = [
				{ id: 604826, title: '超辉夜姬！' },
				{ id: 515759, title: '葬送的芙莉莲 第二季' },
				{ id: 622206, title: '尼古喵喵' },
				{ id: 501963, title: '无职转生 第三季 ～到了异世界就拿出真本事～' },
				{ id: 443831, title: 'Fate/strange Fake' },
				{ id: 554779, title: '学生会也有洞！' },
				{ id: 525565, title: '相反的你和我' },
				{ id: 472741, title: '咒术回战 死灭回游 前篇' },
			];
			let added = 0;
			for (const anime of samples) {
				if (store.hasPoster(anime.id)) continue;
				store.AddNewAnime(animeCoverUrl(anime.id), anime.title);
				added++;
			}
			if (added) {
				showToast(`已载入 ${added} 部 2026 热门示例动画，可拖拽或点击「快速分档」体验`, 'success');
			}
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
						const decoded = store.LoadBoardPayload(json_file);
						if (decoded.meta?.writerName) this.iwriter = true;
						if (decoded.meta?.summaryNote) this.showSummaryEditor = true;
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
		buildShareCode() {
			return encodeTierShareCode(store);
		},
		buildShareUrl() {
			const code = this.buildShareCode();
			const href = this.$router.resolve({ name: 'tier', query: { share: code } }).href;
			return `${window.location.origin}${window.location.pathname}${href}`;
		},
		copyShareLink() {
			try {
				const url = this.buildShareUrl();
				if (url.length > 6000) {
					showToast('榜单含较多本地图片，链接较长，建议使用分享码或导出 JSON', 'warning', 4000);
				}
				navigator.clipboard
					.writeText(url)
					.then(() => {
						this.ifcodeshare = false;
						this.activeMenu = null;
						showToast('分享链接已复制到剪贴板', 'success');
					})
					.catch(() => {
						this.shareCode = this.buildShareCode();
						this.ifcodeshare = true;
						showToast('自动复制失败，可手动复制分享码', 'warning');
					});
			} catch (error) {
				console.error('生成分享链接失败:', error);
				showToast('生成分享链接失败，请重试', 'error');
			}
		},
		encodeDataToCode() {
			try {
				this.shareCode = this.buildShareCode();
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
					showToast('请粘贴有效的分享码或链接', 'warning');
					return;
				}
				const decoded = decodeTierShareCode(input);
				store.LoadRankList(decoded.ranklist);
				store.LoadSortableList(decoded.sortablelist);
				store.summaryNote = '';
				store.LoadMeta(decoded.meta);
				if (decoded.meta?.writerName) this.iwriter = true;
				if (decoded.meta?.summaryNote) this.showSummaryEditor = true;
				this.importCodeInput = '';
				this.ifcodeimport = false;
				this.activeMenu = null;
				showToast('分享码导入成功', 'success');
			} catch (error) {
				console.error('解码失败:', error);
				showToast('分享码无效或已损坏，请检查后重试', 'error');
			}
		},
		applyPendingShare(mode) {
			const payload = this.pendingShareImport;
			if (!payload) return;
			this.pendingShareImport = null;
			if (mode === 'new') {
				importAsNewBoard(payload);
				this.iwriter = Boolean(store.writerName);
				this.showSummaryEditor = Boolean(store.summaryNote);
				showToast(`已新建榜单「${store.boardTitle || '导入的动画榜单'}」`, 'success');
				return;
			}
			store.LoadRankList(payload.ranklist);
			store.LoadSortableList(payload.sortablelist);
			store.summaryNote = '';
			store.LoadMeta(payload.meta);
			if (payload.meta?.writerName) this.iwriter = true;
			if (payload.meta?.summaryNote) this.showSummaryEditor = true;
			showToast('已导入分享榜单到当前工作区', 'success');
		},
		syncToTop20Grid() {
			const count = syncTierToTop20(store.ranklist, store.boardTitle);
			this.activeMenu = null;
			if (!count) {
				showToast('请先将动画拖入分级行中', 'warning');
				return;
			}
			this.$router.push({ name: 'top20' });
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
.board-bar {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px 14px;
	margin-bottom: 10px;
}

.board-bar-left,
.board-bar-right {
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	gap: 8px;
}

.dropdown-wrap {
	position: relative;
}

.board-switcher-btn,
.preset-trigger-btn,
.icon-tool-btn {
	display: inline-flex;
	align-items: center;
	gap: 7px;
	min-height: 36px;
	padding: 0 12px;
	border: 1px solid rgba(31, 41, 55, 0.1);
	border-radius: 10px;
	background: #ffffff;
	color: #192638;
	font: inherit;
	font-size: 13px;
	font-weight: 700;
	cursor: pointer;
	box-shadow: 0 1px 4px rgba(25, 38, 56, 0.04);
	transition: border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease;
}

.board-switcher-btn:hover,
.preset-trigger-btn:hover,
.icon-tool-btn:hover:not(:disabled),
.board-switcher-btn.active,
.preset-trigger-btn.active {
	border-color: rgba(35, 111, 134, 0.36);
	background: #eef7f8;
	color: var(--ranking-accent-hover);
}

.icon-tool-btn:disabled {
	opacity: 0.42;
	cursor: not-allowed;
}

.board-dot {
	width: 8px;
	height: 8px;
	border-radius: 50%;
	background: var(--ranking-accent);
	flex: none;
}

.board-name-ellipsis {
	max-width: 170px;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.board-count-pill {
	padding: 1px 7px;
	border-radius: 999px;
	background: #eef4f7;
	color: #425268;
	font-size: 11px;
	font-weight: 700;
}

.chevron {
	font-size: 11px;
	opacity: 0.65;
}

.dropdown-panel {
	position: absolute;
	top: calc(100% + 6px);
	left: 0;
	z-index: 60;
	width: min(320px, calc(100vw - 40px));
	padding: 12px;
	border: 1px solid var(--ranking-line);
	border-radius: 13px;
	background: #ffffff;
	box-shadow: 0 16px 40px rgba(15, 23, 42, 0.18);
}

.presets-panel {
	width: min(260px, calc(100vw - 40px));
}

.panel-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	margin-bottom: 8px;
	font-size: 13px;
	color: #344054;
}

.mini-text-btn {
	border: 0;
	padding: 2px 6px;
	border-radius: 6px;
	background: #eef7f8;
	color: var(--ranking-accent-hover);
	font: inherit;
	font-size: 12px;
	font-weight: 700;
	cursor: pointer;
}

.mini-text-btn:hover {
	background: #dff0f2;
}

.board-list {
	display: grid;
	gap: 5px;
	max-height: 220px;
	overflow: auto;
	margin-bottom: 10px;
}

.board-item {
	display: flex;
	align-items: center;
	gap: 4px;
	border: 1px solid rgba(31, 41, 55, 0.08);
	border-radius: 9px;
	background: #f8fafc;
	overflow: hidden;
}

.board-item.active {
	border-color: var(--ranking-accent);
	background: #eaf5f7;
}

.board-item-main {
	flex: 1;
	min-width: 0;
	display: grid;
	gap: 1px;
	padding: 7px 10px;
	border: 0;
	background: transparent;
	text-align: left;
	cursor: pointer;
	color: #192638;
}

.board-item-title {
	font-size: 13px;
	font-weight: 700;
	overflow: hidden;
	text-overflow: ellipsis;
	white-space: nowrap;
}

.board-item-meta {
	color: #64748b;
	font-size: 11px;
}

.board-item-del {
	width: 28px;
	height: 28px;
	margin-right: 4px;
	border: 0;
	border-radius: 7px;
	background: transparent;
	color: #64748b;
	font-size: 16px;
	cursor: pointer;
}

.board-item-del:hover {
	background: #fee2e2;
	color: #b91c1c;
}

.new-board-form {
	display: grid;
	gap: 7px;
	padding-top: 9px;
	border-top: 1px dashed rgba(31, 41, 55, 0.12);
}

.new-board-form input,
.new-board-row select {
	box-sizing: border-box;
	padding: 7px 9px;
	border: 1px solid var(--ranking-line);
	border-radius: 8px;
	background: #f8fafc;
	color: #192638;
	font: inherit;
	font-size: 12px;
}

.new-board-row {
	display: flex;
	gap: 6px;
}

.new-board-row select {
	flex: 1;
	min-width: 0;
}

.preset-option {
	width: 100%;
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 8px 10px;
	margin-top: 4px;
	border: 1px solid rgba(31, 41, 55, 0.08);
	border-radius: 9px;
	background: #f8fafc;
	color: #192638;
	font: inherit;
	font-size: 13px;
	font-weight: 700;
	cursor: pointer;
}

.preset-option:hover {
	border-color: var(--ranking-accent);
	background: #eef7f8;
}

.preset-swatches {
	display: flex;
	gap: 3px;
}

.preset-swatch {
	width: 11px;
	height: 11px;
	border-radius: 3px;
}

.history-group {
	display: flex;
	gap: 6px;
}

.summary-note-editor {
	margin-top: 10px;
	padding: 10px 12px;
	border: 1px solid rgba(35, 111, 134, 0.16);
	border-radius: 10px;
	background: #f5fafb;
	display: grid;
	gap: 8px;
}

.summary-note-head {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
}

.summary-note-title {
	color: #19596d;
	font-size: 12px;
	font-weight: 800;
}

.summary-note-actions {
	display: flex;
	gap: 6px;
}

.summary-note-textarea {
	box-sizing: border-box;
	width: 100%;
	padding: 8px 10px;
	border: 1px solid var(--ranking-line);
	border-radius: 8px;
	background: #ffffff;
	color: #192638;
	font: inherit;
	font-size: 13px;
	line-height: 1.55;
	resize: vertical;
	outline: none;
}

.summary-note-textarea:focus {
	border-color: var(--ranking-accent);
}

.pool-filter-box {
	position: relative;
	display: flex;
	align-items: center;
}

.pool-filter-box input {
	width: 150px;
	height: 34px;
	padding: 0 24px 0 10px;
	border: 1px solid var(--ranking-line);
	border-radius: 8px;
	background: #f8fafc;
	color: #192638;
	font: inherit;
	font-size: 12px;
	outline: none;
}

.pool-filter-box input:focus {
	border-color: var(--ranking-accent);
	background: #ffffff;
}

.pool-filter-clear {
	position: absolute;
	right: 4px;
	width: 20px;
	height: 20px;
	border: 0;
	border-radius: 50%;
	background: transparent;
	color: #64748b;
	font-size: 15px;
	line-height: 1;
	cursor: pointer;
}

.share-modal-actions {
	display: flex;
	flex-wrap: wrap;
	justify-content: flex-end;
	gap: 8px;
	margin-top: 12px;
}

.shared-summary {
	margin: 0 0 6px;
	font-size: 15px;
	color: #192638;
}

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

.tier-dist-bar {
	display: flex;
	align-items: center;
	gap: 10px;
	margin-bottom: 10px;
}

.tier-dist-track {
	flex: 1;
	display: flex;
	height: 7px;
	overflow: hidden;
	border-radius: 999px;
	background: #eef2f6;
	gap: 2px;
}

.tier-dist-seg {
	min-width: 6px;
	height: 100%;
	transition: flex-grow 0.2s ease;
}

.tier-dist-caption {
	color: #64748b;
	font-size: 12px;
	font-weight: 700;
	white-space: nowrap;
	font-variant-numeric: tabular-nums;
}

.quick-start-strip {
	display: grid;
	grid-template-columns: repeat(3, minmax(0, 1fr));
	gap: 10px;
	margin-bottom: 12px;
}

.quick-start-card {
	display: grid;
	gap: 4px;
	padding: 12px 14px;
	border: 1px solid rgba(35, 111, 134, 0.18);
	border-radius: 11px;
	background: #f5fafb;
	color: #192638;
	text-align: left;
	cursor: pointer;
	transition: transform 0.14s ease, border-color 0.14s ease, background-color 0.14s ease;
}

.quick-start-card:hover {
	transform: translateY(-1px);
	border-color: var(--ranking-accent);
	background: #eaf5f7;
}

.quick-start-card strong {
	color: #19596d;
	font-size: 14px;
	font-weight: 800;
}

.quick-start-card span {
	color: #5b6b7f;
	font-size: 12px;
	line-height: 1.4;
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

	.quick-start-strip {
		grid-template-columns: 1fr;
	}
}
</style>
