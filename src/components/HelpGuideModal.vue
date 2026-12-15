<template>
  <Teleport to="body">
    <div class="help-backdrop" @click.self="dismiss">
      <div class="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-guide-title">
        <header class="help-head">
          <div>
            <h2 id="help-guide-title">使用技巧与快捷键</h2>
            <p>把年度动画总结做得又快又好看的实用小技巧</p>
          </div>
          <button type="button" class="close-btn" aria-label="关闭" @click="dismiss">×</button>
        </header>

        <div class="help-body">
          <div class="tip-grid">
            <section class="tip-card">
              <h3>1. 极速找番与导入</h3>
              <ul>
                <li><strong>Bangumi 一键导入</strong>：输入用户名或主页链接，按观看状态与年份批量导入，还支持按评分自动分档与同步短评。</li>
                <li><strong>ID / 链接直达</strong>：搜索框直接粘贴 <code>bgm.tv/subject/xxx</code> 或条目 ID 精确查找；也可切换「+ 图片链接」贴直链。</li>
                <li><strong>剪贴板秒贴海报</strong>：在分组页面直接按 <kbd>Ctrl+V</kbd> 粘贴截图或图片即可加入待排序区。</li>
              </ul>
            </section>

            <section class="tip-card">
              <h3>2. 高效排序与编辑</h3>
              <ul>
                <li><strong>快速分档</strong>：待排序区点「快速分档」，支持键盘 <kbd>1</kbd>–<kbd>9</kbd> 直接分档、<kbd>Space</kbd> 跳过、<kbd>Z</kbd> 撤销。</li>
                <li><strong>点击海报写短评</strong>：单击任意海报可编辑片名、撰写单番短评或一键移到指定档位；桌面端悬浮右上角可快速退回或删除。</li>
                <li><strong>多榜单与撤销</strong>：左上角「我的榜单」可切换/新建/复制多份榜单；全局支持 <kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd> 撤销重做。</li>
              </ul>
            </section>

            <section class="tip-card">
              <h3>3. AI 锐评与花样导出</h3>
              <ul>
                <li><strong>✦ AI 锐评</strong>：支持 Gemini、DeepSeek 或任意 OpenAI 格式接口，结合你的档位分布和短评生成毒舌/温暖/漫评风格锐评。</li>
                <li><strong>三大导出模式</strong>：「分组长图」（含手机竖图）、「年度报告」（含 MVP TOP3 与口味诊断）和「文字 / Markdown」。</li>
                <li><strong>短链与格子联动</strong>：支持生成精简分享链接；一键将前 20 部作品同步到「年度 Top 20」动画格子，或从格子里的「我的分组」直接选番。</li>
              </ul>
            </section>
          </div>
        </div>

        <footer class="help-footer">
          <button type="button" class="btn-primary" @click="dismiss">知道了</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

const emit = defineEmits(['close'])

function dismiss() {
  emit('close')
}

function onKeydown(event) {
  if (event.key === 'Escape') dismiss()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.help-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1060;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  background: rgba(15, 23, 42, 0.62);
  backdrop-filter: blur(8px);
}

.help-modal {
  display: flex;
  flex-direction: column;
  width: min(680px, 100%);
  max-height: calc(100dvh - 32px);
  overflow: hidden;
  border: 1px solid var(--ranking-line, #dce4eb);
  border-radius: 18px;
  background: #f7f9fc;
  color: #192638;
  box-shadow: 0 24px 70px rgba(15, 23, 42, 0.34);
}

.help-head {
  flex: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid #dce4eb;
  background: #ffffff;
}

.help-head h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
}

.help-head p {
  margin: 3px 0 0;
  color: #5b6b7f;
  font-size: 13px;
}

.close-btn {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border: 0;
  border-radius: 8px;
  background: #eef2f6;
  color: #425268;
  font-size: 22px;
  line-height: 1;
  cursor: pointer;
}

.close-btn:hover {
  background: #e3edf3;
}

.help-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 16px 22px;
}

.tip-grid {
  display: grid;
  gap: 12px;
}

.tip-card {
  padding: 14px 16px;
  border: 1px solid #dce4eb;
  border-radius: 12px;
  background: #ffffff;
}

.tip-card h3 {
  margin: 0 0 8px;
  color: #19596d;
  font-size: 15px;
  font-weight: 800;
}

.tip-card ul {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 6px;
  color: #344054;
  font-size: 13px;
  line-height: 1.55;
}

.tip-card kbd,
.tip-card code {
  padding: 1px 5px;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  background: #f8fafc;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
}

.help-footer {
  flex: none;
  display: flex;
  justify-content: flex-end;
  padding: 12px 22px;
  border-top: 1px solid #dce4eb;
  background: #ffffff;
}

.btn-primary {
  min-height: 38px;
  padding: 0 18px;
  border: 0;
  border-radius: 9px;
  background: var(--ranking-accent, #236f86);
  color: #ffffff;
  font: inherit;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
}

.btn-primary:hover {
  background: var(--ranking-accent-hover, #19596d);
}
</style>
