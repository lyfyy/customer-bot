export const STYLES = `
/* ── Widget 容器 ── */
.bot-sdk-widget {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 9999;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
}

/* ── FAB 按钮 ── */
.bot-sdk-fab {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: linear-gradient(135deg, #4D47DC 0%, #7B76F2 100%);
  box-shadow: 0 4px 16px rgba(77,71,220,.4);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform .2s, box-shadow .2s;
  color: #fff;
  font-size: 22px;
}
.bot-sdk-fab:hover {
  transform: scale(1.08);
  box-shadow: 0 6px 20px rgba(77,71,220,.5);
}

/* ── 对话面板（默认小尺寸） ── */
.bot-sdk-panel {
  position: fixed;
  bottom: 90px;
  right: 24px;
  width: 380px;
  height: 560px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 8px 40px rgba(0,0,0,.18);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition: opacity .2s, transform .2s, width .25s, height .25s, border-radius .25s;
  z-index: 9998;
}
.bot-sdk-panel.hidden {
  opacity: 0;
  pointer-events: none;
  transform: translateY(12px);
}

/* ── 半屏展开模式 ── */
.bot-sdk-panel.expanded {
  right: 0 !important;
  top: 0 !important;
  bottom: 0 !important;
  left: 50% !important;
  width: 50% !important;
  height: 100% !important;
  border-radius: 0 !important;
  box-shadow: -4px 0 24px rgba(0,0,0,.14);
  transition: none;
}

/* ── Header ── */
.bot-sdk-header {
  background: linear-gradient(135deg, #4D47DC 0%, #7B76F2 100%);
  color: #fff;
  padding: 12px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
  cursor: grab;
  user-select: none;
}
.bot-sdk-panel.expanded .bot-sdk-header { cursor: default; }
.bot-sdk-header-title {
  font-size: 15px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
}
.bot-sdk-header-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
.bot-sdk-icon-btn {
  background: none;
  border: none;
  color: rgba(255,255,255,.8);
  cursor: pointer;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background .15s, color .15s;
  padding: 0;
}
.bot-sdk-icon-btn svg { width: 15px; height: 15px; }
.bot-sdk-icon-btn:hover { background: rgba(255,255,255,.18); color: #fff; }

/* ── 消息列表 ── */
.bot-sdk-messages {
  flex: 1;
  overflow-y: auto;
  padding: 14px 14px 8px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  scroll-behavior: smooth;
}
.bot-sdk-messages::-webkit-scrollbar { width: 4px; }
.bot-sdk-messages::-webkit-scrollbar-thumb { background: #e0e0e0; border-radius: 2px; }

.bot-sdk-message {
  display: flex;
  gap: 8px;
  max-width: 100%;
}
.bot-sdk-message.user { flex-direction: row-reverse; }

.bot-sdk-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: #4D47DC;
  color: #fff;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.bot-sdk-message.user .bot-sdk-avatar { background: #e8e8f0; color: #4D47DC; }

/* ── 气泡（纯文本 + Markdown 两用） ── */
.bot-sdk-bubble {
  background: #f4f4f8;
  border-radius: 12px;
  padding: 10px 14px;
  font-size: 13.5px;
  line-height: 1.65;
  color: #222;
  max-width: calc(100% - 46px);
  word-break: break-word;
  overflow-wrap: anywhere;
}
.bot-sdk-message.user .bot-sdk-bubble {
  background: #4D47DC;
  color: #fff;
}

/* 流式光标 */
.bot-sdk-bubble.streaming { white-space: pre-wrap; }
.bot-sdk-bubble.streaming::after {
  content: '▋';
  animation: blink .8s infinite;
}
@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }

/* Markdown 元素样式 */
.bot-sdk-bubble p   { margin: 0 0 6px; }
.bot-sdk-bubble p:last-child { margin-bottom: 0; }
.bot-sdk-bubble h1  { font-size: 15px; font-weight: 700; margin: 8px 0 4px; }
.bot-sdk-bubble h2  { font-size: 14px; font-weight: 700; margin: 6px 0 4px; }
.bot-sdk-bubble h3  { font-size: 13.5px; font-weight: 600; margin: 6px 0 4px; }
.bot-sdk-bubble ul  { margin: 4px 0 4px 16px; padding: 0; list-style: disc; }
.bot-sdk-bubble li  { margin: 3px 0; }
.bot-sdk-bubble strong { font-weight: 700; }
.bot-sdk-bubble em     { font-style: italic; }
.bot-sdk-bubble a   { color: #4D47DC; text-decoration: underline; }
.bot-sdk-message.user .bot-sdk-bubble a { color: #c0bdff; }
.bot-sdk-bubble code {
  background: rgba(77,71,220,.08);
  border-radius: 4px;
  padding: 1px 5px;
  font-family: 'SFMono-Regular', Consolas, 'Courier New', monospace;
  font-size: 12.5px;
}
.bot-sdk-message.user .bot-sdk-bubble code {
  background: rgba(255,255,255,.2);
}
.bot-sdk-bubble pre {
  background: #1e1e2e;
  border-radius: 8px;
  padding: 10px 12px;
  overflow-x: auto;
  margin: 6px 0;
}
.bot-sdk-bubble pre code {
  background: none;
  padding: 0;
  color: #cdd6f4;
  font-size: 12px;
}

/* ── 操作确认卡 ── */
.bot-sdk-confirm-card {
  background: #fff;
  border: 1.5px solid #4D47DC;
  border-radius: 12px;
  padding: 12px 14px;
  font-size: 13px;
  max-width: calc(100% - 46px);
}
.bot-sdk-confirm-card .title   { font-weight: 600; color: #4D47DC; margin-bottom: 8px; }
.bot-sdk-confirm-card .summary { color: #555; margin-bottom: 10px; line-height: 1.5; }
.bot-sdk-confirm-card .risk {
  display: inline-block;
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 10px;
  background: #FFF3CD;
  color: #856404;
  margin-bottom: 10px;
}
.bot-sdk-confirm-card .risk.L5 { background: #FFCDD2; color: #B71C1C; }
.bot-sdk-confirm-card .risk.L4 { background: #FFE0B2; color: #E65100; }
.bot-sdk-confirm-card .risk.L3 { background: #FFF3CD; color: #856404; }
.bot-sdk-confirm-card .actions { display: flex; gap: 8px; }
.bot-sdk-confirm-card .btn-confirm {
  flex: 1; padding: 6px; background: #4D47DC; color: #fff;
  border: none; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 500;
}
.bot-sdk-confirm-card .btn-cancel {
  flex: 1; padding: 6px; background: #f0f0f0; color: #666;
  border: none; border-radius: 8px; cursor: pointer; font-size: 13px;
}

/* ── 生成中占位（流式阶段，完成后替换为 Markdown） ── */
.bot-generating {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #7B76F2;
  font-size: 12px;
}

/* ── 思考动画 ── */
.bot-sdk-thinking {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #999;
  font-size: 12px;
  padding: 6px 0;
}
.bot-sdk-dots { display: flex; gap: 3px; }
.bot-sdk-dots span {
  width: 6px; height: 6px;
  background: #4D47DC; border-radius: 50%;
  animation: dotBounce 1.2s infinite ease-in-out;
}
.bot-sdk-dots span:nth-child(2) { animation-delay: .2s; }
.bot-sdk-dots span:nth-child(3) { animation-delay: .4s; }
@keyframes dotBounce {
  0%,80%,100% { transform: scale(.6); opacity: .4; }
  40%          { transform: scale(1);  opacity: 1;  }
}

/* ── 输入区 ── */
.bot-sdk-input-area {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid #f0f0f0;
  flex-shrink: 0;
  background: #fafafa;
}
.bot-sdk-input {
  flex: 1;
  border: 1.5px solid #e8e8e8;
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
  resize: none;
  outline: none;
  font-family: inherit;
  line-height: 1.4;
  max-height: 100px;
  overflow-y: auto;
  transition: border-color .15s;
  background: #fff;
}
.bot-sdk-input:focus { border-color: #4D47DC; }
.bot-sdk-send-btn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #4D47DC;
  color: #fff;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  align-self: flex-end;
  transition: background .15s;
  padding: 0;
}
.bot-sdk-send-btn svg { width: 16px; height: 16px; }
.bot-sdk-send-btn:hover    { background: #3d38c0; }
.bot-sdk-send-btn:disabled { background: #ccc; cursor: not-allowed; }

/* ── Tour 引导覆盖层 ── */
.bot-sdk-tour-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.55);
  z-index: 99990;
  transition: background .25s;
}

/* Spotlight 高亮孔 */
.bot-sdk-tour-spotlight {
  position: fixed;
  border-radius: 6px;
  box-shadow: 0 0 0 2px #4D47DC, 0 0 20px rgba(77,71,220,.25);
  z-index: 99991;
  pointer-events: none;
  transition: all .3s ease;
}
.bot-sdk-tour-spotlight.centered {
  display: none;
}

/* Tooltip 提示卡 */
.bot-sdk-tour-tooltip {
  position: fixed;
  z-index: 99992;
  width: 340px;
  background: #fff;
  border-radius: 14px;
  box-shadow: 0 12px 48px rgba(0,0,0,.25);
  transition: all .3s ease;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', sans-serif;
}
.bot-sdk-tour-tooltip.centered {
  top: 50% !important;
  left: 50% !important;
  transform: translate(-50%, -50%);
  width: 380px;
}
.bot-sdk-tour-tooltip-inner {
  padding: 20px 22px;
}
.bot-sdk-tour-step-badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  color: #4D47DC;
  background: rgba(77,71,220,.08);
  padding: 2px 10px;
  border-radius: 20px;
  margin-bottom: 10px;
}
.bot-sdk-tour-step-title {
  margin: 0 0 8px;
  font-size: 16px;
  font-weight: 700;
  color: #1a1a2e;
  line-height: 1.35;
}
.bot-sdk-tour-step-desc {
  margin: 0 0 18px;
  font-size: 13.5px;
  color: #555;
  line-height: 1.6;
}

/* 导航按钮组 */
.bot-sdk-tour-nav {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bot-sdk-tour-btn {
  padding: 7px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  border: 1.5px solid transparent;
  transition: all .15s;
  font-family: inherit;
}
.bot-sdk-tour-btn.btn-prev {
  background: #f5f5f5;
  color: #555;
  border-color: #e8e8e8;
}
.bot-sdk-tour-btn.btn-prev:hover:not(:disabled) { background: #e8e8e8; }
.bot-sdk-tour-btn.btn-prev:disabled { opacity: .4; cursor: not-allowed; }

.bot-sdk-tour-btn.btn-skip {
  background: transparent;
  color: #999;
  margin-left: auto;
}
.bot-sdk-tour-btn.btn-skip:hover { color: #666; background: #f5f5f5; }

.bot-sdk-tour-btn.btn-next {
  background: #4D47DC;
  color: #fff;
}
.bot-sdk-tour-btn.btn-next:hover { background: #3d38c0; }
`
