/**
 * IIROSE 独立媒体排序侧边栏插件 (External JS)
 * - 完全独立于 bundle.js 与原生 #shellHolder，不修改任何现有插件文件。
 * - 使用 Shadow DOM 隔离样式，深色半透明毛玻璃风格。
 * - 通信协议：
 *   - 静默拉取歌单：发送 "%a"，拦截对应一次 "a1..." 响应（避免弹出原生 #selectHolder）。
 *   - 调整排序：发送 '!14["{fromIdx}_{fromDuration}-{toIdx}_{toDuration}"]'，随后自动静默刷新校验。
 */
(function () {
  'use strict';

  var ROOT_ID = 'iirose-sort-dock-root';
  var INSTANCE_KEY = '__iiroseMediaSorter';
  var MAX_WAIT_MS = 30000;
  var FETCH_TIMEOUT_MS = 5000;
  var POST_SORT_REFRESH_DELAY_MS = 220;

  function resolveTargetWindow() {
    if (window.socket && window.document && window.document.body) {
      return window;
    }
    var frame = document.getElementById('mainFrame');
    if (frame && frame.contentWindow) {
      return frame.contentWindow;
    }
    return window;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDuration(rawDuration) {
    var sec = Math.max(0, Math.round(parseFloat(rawDuration) || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    var mm = (h > 0 && m < 10 ? '0' : '') + m;
    var ss = (s < 10 ? '0' : '') + s;
    return h > 0 ? h + ':' + mm + ':' + ss : mm + ':' + ss;
  }

  function buildCoverUrl(suffix) {
    if (!suffix) return '';
    if (/^https?:\/\//i.test(suffix)) return suffix;
    if (suffix.indexOf('//') === 0) return 'https:' + suffix;
    return 'http' + suffix;
  }

  function parseMediaPayload(payload, targetWin) {
    if (!payload) return [];
    var subsectionLabel =
      (targetWin.languageArr &&
        targetWin.languageArr[9] &&
        targetWin.languageArr[9][2] &&
        targetWin.languageArr[9][2][21]) ||
      '分段';

    var rawItems = payload.split('<');
    var list = [];
    for (var i = 0; i < rawItems.length; i++) {
      if (!rawItems[i]) continue;
      var cols = rawItems[i].split('>');
      var rawDuration = cols[0] || '0';
      var title = (cols[1] || '未知曲目').replace(/\*Subsection\*/g, subsectionLabel);
      var meta = cols[2] || '';
      var platformCode = meta.slice(0, 2);
      var artist = meta.slice(2).trim();
      var requester = (cols[3] || '').trim();
      var coverUrl = buildCoverUrl((cols[4] || '').trim());

      list.push({
        index: list.length,
        rawDuration: rawDuration,
        durationText: formatDuration(rawDuration),
        title: title,
        platformCode: platformCode,
        artist: artist,
        requester: requester,
        coverUrl: coverUrl
      });
    }
    return list;
  }

  function createStyles() {
    return [
      ':host {',
      '  all: initial;',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 90005;',
      '  pointer-events: none;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;',
      '  color: #eef1f7;',
      '}',
      '*, *::before, *::after {',
      '  box-sizing: border-box;',
      '}',
      '.dock-trigger {',
      '  pointer-events: auto;',
      '  position: fixed;',
      '  left: 0;',
      '  top: 0;',
      '  display: flex;',
      '  flex-direction: column;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 6px;',
      '  padding: 12px 9px;',
      '  border: 1px solid rgba(255, 255, 255, 0.16);',
      '  border-radius: 999px;',
      '  background: rgba(16, 18, 24, 0.80);',
      '  backdrop-filter: blur(18px) saturate(145%);',
      '  -webkit-backdrop-filter: blur(18px) saturate(145%);',
      '  color: #edf1f8;',
      '  cursor: grab;',
      '  touch-action: none;',
      '  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.10);',
      '  transition: left 0.24s cubic-bezier(0.22, 1, 0.36, 1), top 0.24s cubic-bezier(0.22, 1, 0.36, 1), transform 0.18s ease, background 0.18s ease, opacity 0.18s ease;',
      '  user-select: none;',
      '}',
      '.dock-trigger.orient-horizontal {',
      '  flex-direction: row;',
      '  padding: 8px 13px;',
      '  gap: 7px;',
      '}',
      '.dock-trigger.dragging {',
      '  cursor: grabbing;',
      '  transition: background 0.15s ease, opacity 0.15s ease;',
      '  transform: scale(1.04);',
      '}',
      '.dock-trigger:hover:not(.dragging) {',
      '  background: rgba(28, 32, 44, 0.92);',
      '  transform: scale(1.04);',
      '}',
      '.dock-trigger.hidden {',
      '  opacity: 0;',
      '  pointer-events: none;',
      '  transform: scale(0.85);',
      '}',
      '.dock-trigger-label {',
      '  writing-mode: vertical-rl;',
      '  font-size: 12px;',
      '  font-weight: 600;',
      '  letter-spacing: 2px;',
      '  line-height: 1.1;',
      '}',
      '.dock-trigger.orient-horizontal .dock-trigger-label {',
      '  writing-mode: horizontal-tb;',
      '  letter-spacing: 1px;',
      '}',
      '.dock-trigger-badge {',
      '  min-width: 20px;',
      '  height: 20px;',
      '  padding: 0 5px;',
      '  border-radius: 999px;',
      '  background: rgba(114, 158, 255, 0.24);',
      '  border: 1px solid rgba(114, 158, 255, 0.36);',
      '  color: #cfe0ff;',
      '  font-size: 10px;',
      '  font-weight: 600;',
      '  line-height: 18px;',
      '  text-align: center;',
      '}',
      '.panel {',
      '  pointer-events: auto;',
      '  position: fixed;',
      '  right: 14px;',
      '  top: 14px;',
      '  bottom: 78px;',
      '  width: 364px;',
      '  max-width: calc(100vw - 28px);',
      '  display: flex;',
      '  flex-direction: column;',
      '  border-radius: 14px;',
      '  border: 1px solid rgba(255, 255, 255, 0.13);',
      '  background: rgba(15, 17, 23, 0.80);',
      '  backdrop-filter: blur(22px) saturate(150%);',
      '  -webkit-backdrop-filter: blur(22px) saturate(150%);',
      '  box-shadow: 0 20px 54px rgba(0, 0, 0, 0.50), inset 0 1px 0 rgba(255, 255, 255, 0.08);',
      '  overflow: hidden;',
      '  transform: translateX(24px) scale(0.98);',
      '  opacity: 0;',
      '  pointer-events: none;',
      '  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;',
      '}',
      '.panel.side-left {',
      '  right: auto;',
      '  left: 14px;',
      '  transform: translateX(-24px) scale(0.98);',
      '}',
      '.panel.side-left #closeBtn svg {',
      '  transform: rotate(180deg);',
      '}',
      '.panel.open {',
      '  transform: translateX(0) scale(1);',
      '  opacity: 1;',
      '  pointer-events: auto;',
      '}',
      '.panel-header {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 12px 14px 10px;',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.08);',
      '  background: rgba(255, 255, 255, 0.03);',
      '}',
      '.header-title-wrap {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  min-width: 0;',
      '}',
      '.status-dot {',
      '  width: 8px;',
      '  height: 8px;',
      '  border-radius: 50%;',
      '  background: #4ade80;',
      '  box-shadow: 0 0 8px rgba(74, 222, 128, 0.65);',
      '  flex-shrink: 0;',
      '}',
      '.status-dot.busy {',
      '  background: #fbbf24;',
      '  box-shadow: 0 0 8px rgba(251, 191, 36, 0.75);',
      '}',
      '.status-dot.error {',
      '  background: #f87171;',
      '  box-shadow: 0 0 8px rgba(248, 113, 113, 0.75);',
      '}',
      '.header-title {',
      '  font-size: 14px;',
      '  font-weight: 600;',
      '  color: #f3f6fc;',
      '  letter-spacing: 0.3px;',
      '}',
      '.count-pill {',
      '  padding: 2px 8px;',
      '  border-radius: 999px;',
      '  font-size: 11px;',
      '  font-weight: 600;',
      '  color: #bfd4ff;',
      '  background: rgba(114, 158, 255, 0.16);',
      '  border: 1px solid rgba(114, 158, 255, 0.28);',
      '}',
      '.header-actions {',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '}',
      '.icon-btn {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 28px;',
      '  height: 28px;',
      '  border-radius: 8px;',
      '  border: 1px solid rgba(255, 255, 255, 0.10);',
      '  background: rgba(255, 255, 255, 0.05);',
      '  color: #d7deec;',
      '  cursor: pointer;',
      '  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;',
      '}',
      '.icon-btn:hover:not(:disabled) {',
      '  background: rgba(255, 255, 255, 0.13);',
      '  border-color: rgba(255, 255, 255, 0.22);',
      '  color: #ffffff;',
      '}',
      '.icon-btn:disabled {',
      '  opacity: 0.45;',
      '  cursor: not-allowed;',
      '}',
      '.search-bar {',
      '  padding: 10px 14px 8px;',
      '  border-bottom: 1px solid rgba(255, 255, 255, 0.06);',
      '}',
      '.search-input-wrap {',
      '  position: relative;',
      '  display: flex;',
      '  align-items: center;',
      '}',
      '.search-icon {',
      '  position: absolute;',
      '  left: 10px;',
      '  color: rgba(214, 222, 238, 0.50);',
      '  pointer-events: none;',
      '}',
      '.search-input {',
      '  width: 100%;',
      '  height: 33px;',
      '  padding: 0 30px 0 31px;',
      '  border-radius: 9px;',
      '  border: 1px solid rgba(255, 255, 255, 0.12);',
      '  background: rgba(255, 255, 255, 0.06);',
      '  color: #f3f6fc;',
      '  font-size: 12px;',
      '  outline: none;',
      '  transition: border-color 0.15s ease, background 0.15s ease;',
      '}',
      '.search-input::placeholder {',
      '  color: rgba(214, 222, 238, 0.42);',
      '}',
      '.search-input:focus {',
      '  border-color: rgba(124, 168, 255, 0.55);',
      '  background: rgba(255, 255, 255, 0.09);',
      '}',
      '.search-clear {',
      '  position: absolute;',
      '  right: 6px;',
      '  width: 20px;',
      '  height: 20px;',
      '  border: none;',
      '  border-radius: 50%;',
      '  background: rgba(255, 255, 255, 0.12);',
      '  color: #dce3f0;',
      '  font-size: 12px;',
      '  line-height: 20px;',
      '  text-align: center;',
      '  cursor: pointer;',
      '  display: none;',
      '}',
      '.search-clear.visible {',
      '  display: inline-block;',
      '}',
      '.filter-tip {',
      '  margin-top: 6px;',
      '  font-size: 11px;',
      '  color: rgba(214, 222, 238, 0.62);',
      '  display: none;',
      '}',
      '.filter-tip.visible {',
      '  display: block;',
      '}',
      '.list-wrap {',
      '  flex: 1;',
      '  overflow-y: auto;',
      '  padding: 8px 10px 10px;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 6px;',
      '}',
      '.list-wrap::-webkit-scrollbar {',
      '  width: 6px;',
      '}',
      '.list-wrap::-webkit-scrollbar-track {',
      '  background: transparent;',
      '}',
      '.list-wrap::-webkit-scrollbar-thumb {',
      '  background: rgba(255, 255, 255, 0.16);',
      '  border-radius: 999px;',
      '}',
      '.list-wrap::-webkit-scrollbar-thumb:hover {',
      '  background: rgba(255, 255, 255, 0.28);',
      '}',
      '.song-card {',
      '  position: relative;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 8px 8px;',
      '  border-radius: 10px;',
      '  border: 1px solid rgba(255, 255, 255, 0.08);',
      '  background: rgba(255, 255, 255, 0.045);',
      '  transition: background 0.14s ease, border-color 0.14s ease, opacity 0.14s ease;',
      '  user-select: none;',
      '}',
      '.song-card:hover {',
      '  background: rgba(255, 255, 255, 0.085);',
      '  border-color: rgba(255, 255, 255, 0.16);',
      '}',
      '.song-card.dragging {',
      '  opacity: 0.42;',
      '}',
      '.song-card.drop-before::before,',
      '.song-card.drop-after::after {',
      '  content: "";',
      '  position: absolute;',
      '  left: 6px;',
      '  right: 6px;',
      '  height: 2px;',
      '  border-radius: 2px;',
      '  background: #7ca8ff;',
      '  box-shadow: 0 0 8px rgba(124, 168, 255, 0.9);',
      '  pointer-events: none;',
      '}',
      '.song-card.drop-before::before {',
      '  top: -4px;',
      '}',
      '.song-card.drop-after::after {',
      '  bottom: -4px;',
      '}',
      '.drag-handle {',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 14px;',
      '  color: rgba(214, 222, 238, 0.42);',
      '  cursor: grab;',
      '  flex-shrink: 0;',
      '}',
      '.song-card[draggable="false"] .drag-handle {',
      '  opacity: 0.25;',
      '  cursor: not-allowed;',
      '}',
      '.index-badge {',
      '  min-width: 22px;',
      '  height: 20px;',
      '  padding: 0 4px;',
      '  border-radius: 6px;',
      '  background: rgba(255, 255, 255, 0.08);',
      '  color: #cbd5e8;',
      '  font-size: 11px;',
      '  font-weight: 600;',
      '  line-height: 20px;',
      '  text-align: center;',
      '  flex-shrink: 0;',
      '}',
      '.index-badge.first {',
      '  background: rgba(114, 158, 255, 0.22);',
      '  color: #dbe7ff;',
      '}',
      '.cover-box {',
      '  width: 34px;',
      '  height: 34px;',
      '  border-radius: 7px;',
      '  background: rgba(255, 255, 255, 0.06);',
      '  border: 1px solid rgba(255, 255, 255, 0.08);',
      '  overflow: hidden;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  color: rgba(214, 222, 238, 0.42);',
      '  flex-shrink: 0;',
      '}',
      '.cover-box img {',
      '  width: 100%;',
      '  height: 100%;',
      '  object-fit: cover;',
      '  display: block;',
      '}',
      '.song-info {',
      '  flex: 1;',
      '  min-width: 0;',
      '}',
      '.song-title {',
      '  font-size: 12.5px;',
      '  font-weight: 600;',
      '  color: #f3f6fc;',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.song-meta {',
      '  margin-top: 2px;',
      '  font-size: 11px;',
      '  color: rgba(208, 217, 235, 0.65);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}',
      '.song-actions {',
      '  display: grid;',
      '  grid-template-columns: repeat(2, 24px);',
      '  gap: 3px;',
      '  flex-shrink: 0;',
      '}',
      '.act-btn {',
      '  height: 20px;',
      '  padding: 0;',
      '  border-radius: 5px;',
      '  border: 1px solid rgba(255, 255, 255, 0.10);',
      '  background: rgba(255, 255, 255, 0.06);',
      '  color: #dce4f4;',
      '  font-size: 10.5px;',
      '  font-weight: 500;',
      '  cursor: pointer;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  transition: background 0.14s ease, border-color 0.14s ease, color 0.14s ease;',
      '}',
      '.act-btn:hover:not(:disabled) {',
      '  background: rgba(114, 158, 255, 0.28);',
      '  border-color: rgba(124, 168, 255, 0.50);',
      '  color: #ffffff;',
      '}',
      '.act-btn:disabled {',
      '  opacity: 0.28;',
      '  cursor: not-allowed;',
      '}',
      '.empty-state {',
      '  margin: auto;',
      '  padding: 28px 16px;',
      '  text-align: center;',
      '  color: rgba(214, 222, 238, 0.60);',
      '  font-size: 12.5px;',
      '  line-height: 1.6;',
      '}',
      '.panel-footer {',
      '  padding: 7px 14px;',
      '  border-top: 1px solid rgba(255, 255, 255, 0.08);',
      '  background: rgba(0, 0, 0, 0.18);',
      '  font-size: 11px;',
      '  color: rgba(214, 222, 238, 0.70);',
      '  white-space: nowrap;',
      '  overflow: hidden;',
      '  text-overflow: ellipsis;',
      '}'
    ].join('\n');
  }

  function createIconSvg(type) {
    if (type === 'sort') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h13"/><path d="M3 12h9"/><path d="M3 18h5"/><path d="M18 8v10"/><path d="m15 15 3 3 3-3"/></svg>';
    }
    if (type === 'refresh') {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';
    }
    if (type === 'close') {
      return '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>';
    }
    if (type === 'search') {
      return '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
    }
    if (type === 'music') {
      return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>';
    }
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  }

  function mountSorter(targetWin) {
    if (targetWin[INSTANCE_KEY] && typeof targetWin[INSTANCE_KEY].destroy === 'function') {
      targetWin[INSTANCE_KEY].destroy();
    }

    var doc = targetWin.document;
    var existingRoot = doc.getElementById(ROOT_ID);
    if (existingRoot) existingRoot.remove();

    var host = doc.createElement('div');
    host.id = ROOT_ID;
    doc.body.appendChild(host);

    var shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML =
      '<style>' + createStyles() + '</style>' +
      '<button type="button" class="dock-trigger" title="拖动可吸附四周边缘 · 点击打开媒体排序">' +
      '  ' + createIconSvg('sort') +
      '  <span class="dock-trigger-label">排序</span>' +
      '  <span class="dock-trigger-badge" id="triggerBadge">-</span>' +
      '</button>' +
      '<section class="panel" id="panel" aria-label="媒体排序侧边栏">' +
      '  <header class="panel-header">' +
      '    <div class="header-title-wrap">' +
      '      <span class="status-dot" id="statusDot"></span>' +
      '      <span class="header-title">媒体排序</span>' +
      '      <span class="count-pill" id="countPill">0 首</span>' +
      '    </div>' +
      '    <div class="header-actions">' +
      '      <button type="button" class="icon-btn" id="refreshBtn" title="刷新当前歌单">' + createIconSvg('refresh') + '</button>' +
      '      <button type="button" class="icon-btn" id="closeBtn" title="收起侧边栏">' + createIconSvg('close') + '</button>' +
      '    </div>' +
      '  </header>' +
      '  <div class="search-bar">' +
      '    <div class="search-input-wrap">' +
      '      <span class="search-icon">' + createIconSvg('search') + '</span>' +
      '      <input type="text" class="search-input" id="searchInput" placeholder="搜索歌名 / 歌手 / 点播人..." />' +
      '      <button type="button" class="search-clear" id="searchClear" title="清空搜索">×</button>' +
      '    </div>' +
      '    <div class="filter-tip" id="filterTip"></div>' +
      '  </div>' +
      '  <div class="list-wrap" id="listWrap"></div>' +
      '  <footer class="panel-footer" id="footerStatus">点击刷新或展开自动同步当前房间歌单</footer>' +
      '</section>';

    var triggerEl = shadow.querySelector('.dock-trigger');
    var triggerBadgeEl = shadow.getElementById('triggerBadge');
    var panelEl = shadow.getElementById('panel');
    var statusDotEl = shadow.getElementById('statusDot');
    var countPillEl = shadow.getElementById('countPill');
    var refreshBtnEl = shadow.getElementById('refreshBtn');
    var closeBtnEl = shadow.getElementById('closeBtn');
    var searchInputEl = shadow.getElementById('searchInput');
    var searchClearEl = shadow.getElementById('searchClear');
    var filterTipEl = shadow.getElementById('filterTip');
    var listWrapEl = shadow.getElementById('listWrap');
    var footerStatusEl = shadow.getElementById('footerStatus');

    var state = {
      isOpen: false,
      busy: false,
      loading: false,
      songs: [],
      searchQuery: '',
      pendingSilentFetch: false,
      fetchTimerId: null,
      refreshTimerId: null,
      dragFromIndex: null,
      dropTargetIndex: null,
      dropPlacement: null
    };

    var hookedSocket = null;
    var originalOnMessage = null;
    var socketCheckTimer = null;

    function setStatus(text, tone) {
      footerStatusEl.textContent = text;
      statusDotEl.classList.remove('busy', 'error');
      if (tone === 'busy') statusDotEl.classList.add('busy');
      if (tone === 'error') statusDotEl.classList.add('error');
    }

    function updateControlState() {
      refreshBtnEl.disabled = state.busy || state.loading;
      var countText = state.songs.length + ' 首';
      countPillEl.textContent = countText;
      triggerBadgeEl.textContent = state.songs.length ? String(state.songs.length) : '-';
      if (!dragSession && typeof applyDockLayout === 'function') {
        applyDockLayout();
      }
    }

    function clearDragDecorations() {
      var cards = listWrapEl.querySelectorAll('.song-card');
      for (var i = 0; i < cards.length; i++) {
        cards[i].classList.remove('dragging', 'drop-before', 'drop-after');
      }
      state.dropTargetIndex = null;
      state.dropPlacement = null;
    }

    function computeFilteredSongs() {
      var q = state.searchQuery.trim().toLowerCase();
      if (!q) return state.songs;
      var result = [];
      for (var i = 0; i < state.songs.length; i++) {
        var s = state.songs[i];
        var hay = (s.title + ' ' + s.artist + ' ' + s.requester).toLowerCase();
        if (hay.indexOf(q) !== -1) {
          result.push(s);
        }
      }
      return result;
    }

    function renderList() {
      updateControlState();
      var q = state.searchQuery.trim();
      var isFiltering = q.length > 0;
      searchClearEl.classList.toggle('visible', isFiltering);

      var visibleSongs = computeFilteredSongs();
      if (isFiltering) {
        filterTipEl.textContent = '筛选命中 ' + visibleSongs.length + ' / ' + state.songs.length + ' 首（筛选中仅支持按钮调整，清空搜索可拖拽）';
        filterTipEl.classList.add('visible');
      } else {
        filterTipEl.textContent = '';
        filterTipEl.classList.remove('visible');
      }

      if (state.loading && state.songs.length === 0) {
        listWrapEl.innerHTML = '<div class="empty-state">正在静默获取房间歌单...</div>';
        return;
      }

      if (state.songs.length === 0) {
        listWrapEl.innerHTML = '<div class="empty-state">当前房间歌单为空，或尚未同步<br>点击右上角刷新试试</div>';
        return;
      }

      if (visibleSongs.length === 0) {
        listWrapEl.innerHTML = '<div class="empty-state">没有匹配 “' + escapeHtml(q) + '” 的歌曲</div>';
        return;
      }

      var total = state.songs.length;
      var html = [];
      for (var i = 0; i < visibleSongs.length; i++) {
        var song = visibleSongs[i];
        var idx = song.index;
        var isFirst = idx === 0;
        var isLast = idx === total - 1;
        var disabledAll = state.busy || state.loading;
        var canDrag = !isFiltering && !disabledAll;
        var sublineParts = [];
        if (song.artist) sublineParts.push(song.artist);
        sublineParts.push(song.durationText);
        if (song.requester) sublineParts.push(song.requester);
        var subline = sublineParts.join(' · ');

        html.push(
          '<div class="song-card" data-index="' + idx + '" draggable="' + (canDrag ? 'true' : 'false') + '">' +
          '  <span class="drag-handle" title="' + (isFiltering ? '清空搜索后可拖拽' : '按住上下拖拽排序') + '">' + createIconSvg('drag') + '</span>' +
          '  <span class="index-badge' + (isFirst ? ' first' : '') + '">' + (idx + 1) + '</span>' +
          '  <div class="cover-box">' +
          (song.coverUrl
            ? '<img src="' + escapeHtml(song.coverUrl) + '" alt="" loading="lazy" referrerpolicy="no-referrer" />'
            : createIconSvg('music')) +
          '  </div>' +
          '  <div class="song-info">' +
          '    <div class="song-title" title="' + escapeHtml(song.title) + '">' + escapeHtml(song.title) + '</div>' +
          '    <div class="song-meta" title="' + escapeHtml(subline) + '">' + escapeHtml(subline) + '</div>' +
          '  </div>' +
          '  <div class="song-actions">' +
          '    <button type="button" class="act-btn" data-act="top" data-index="' + idx + '" title="置顶到第 1 位"' + (disabledAll || isFirst ? ' disabled' : '') + '>顶</button>' +
          '    <button type="button" class="act-btn" data-act="up" data-index="' + idx + '" title="上移一位"' + (disabledAll || isFirst ? ' disabled' : '') + '>↑</button>' +
          '    <button type="button" class="act-btn" data-act="down" data-index="' + idx + '" title="下移一位"' + (disabledAll || isLast ? ' disabled' : '') + '>↓</button>' +
          '    <button type="button" class="act-btn" data-act="bottom" data-index="' + idx + '" title="置底到最后一位"' + (disabledAll || isLast ? ' disabled' : '') + '>底</button>' +
          '  </div>' +
          '</div>'
        );
      }
      listWrapEl.innerHTML = html.join('');

      var imgs = listWrapEl.querySelectorAll('.cover-box img');
      for (var k = 0; k < imgs.length; k++) {
        imgs[k].addEventListener('error', function () {
          if (this.parentNode) {
            this.parentNode.innerHTML = createIconSvg('music');
          }
        });
      }
    }

    function ensureSocketHook() {
      var sock = targetWin.socket;
      if (!sock || sock === hookedSocket) return !!sock;

      if (hookedSocket && originalOnMessage && hookedSocket._onmessage === wrappedOnMessage) {
        hookedSocket._onmessage = originalOnMessage;
      }

      hookedSocket = sock;
      originalOnMessage = sock._onmessage;
      sock._onmessage = wrappedOnMessage;
      return true;
    }

    function wrappedOnMessage(msg) {
      if (typeof msg === 'string' && msg.indexOf('a1') === 0) {
        var parsed = parseMediaPayload(msg.slice(2), targetWin);
        if (state.pendingSilentFetch) {
          state.pendingSilentFetch = false;
          if (state.fetchTimerId) {
            clearTimeout(state.fetchTimerId);
            state.fetchTimerId = null;
          }
          state.loading = false;
          state.busy = false;
          state.songs = parsed;
          renderList();
          setStatus('已同步最新歌单（共 ' + parsed.length + ' 首）');
          return;
        }
        // 原生终端触发的 a1 响应：旁路同步副本并放行原生弹窗流程
        state.songs = parsed;
        if (state.isOpen) renderList();
        updateControlState();
      }

      if (typeof originalOnMessage === 'function') {
        return originalOnMessage.apply(this, arguments);
      }
    }

    function silentFetchQueue(reasonLabel) {
      if (!ensureSocketHook() || targetWin.socket.readyState !== 1) {
        setStatus('WebSocket 未连接，无法拉取歌单', 'error');
        return;
      }

      if (state.fetchTimerId) {
        clearTimeout(state.fetchTimerId);
        state.fetchTimerId = null;
      }

      state.pendingSilentFetch = true;
      state.loading = true;
      renderList();
      setStatus(reasonLabel || '正在同步歌单...', 'busy');

      state.fetchTimerId = setTimeout(function () {
        if (!state.pendingSilentFetch) return;
        state.pendingSilentFetch = false;
        state.loading = false;
        state.busy = false;
        renderList();
        setStatus('拉取超时：请确认当前房间有管理权限或网络正常', 'error');
      }, FETCH_TIMEOUT_MS);

      targetWin.socket.send('%a');
    }

    function moveSong(fromIndex, toIndex) {
      if (state.busy || state.loading) return;
      var total = state.songs.length;
      if (fromIndex < 0 || fromIndex >= total || toIndex < 0 || toIndex >= total) return;
      if (fromIndex === toIndex) return;

      if (!ensureSocketHook() || targetWin.socket.readyState !== 1) {
        setStatus('WebSocket 未连接，排序未发送', 'error');
        return;
      }

      var fromSong = state.songs[fromIndex];
      var toSong = state.songs[toIndex];
      if (!fromSong || !toSong) return;

      var cmdPayload = fromIndex + '_' + fromSong.rawDuration + '-' + toIndex + '_' + toSong.rawDuration;
      var frame = '!14' + JSON.stringify([cmdPayload]);

      state.busy = true;
      renderList();
      setStatus('正在移动「' + fromSong.title + '」到第 ' + (toIndex + 1) + ' 位...', 'busy');

      targetWin.socket.send(frame);

      if (state.refreshTimerId) {
        clearTimeout(state.refreshTimerId);
      }
      state.refreshTimerId = setTimeout(function () {
        state.refreshTimerId = null;
        silentFetchQueue('正在校验排序结果...');
      }, POST_SORT_REFRESH_DELAY_MS);
    }

    var EDGE_GAP = 10;
    var DOCK_STORAGE_KEY = 'iirose_media_sorter_dock_pos';

    function clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    }

    function loadDockPos() {
      var fallback = { edge: 'right', ratio: 0.35 };
      try {
        var raw = targetWin.localStorage && targetWin.localStorage.getItem(DOCK_STORAGE_KEY);
        if (!raw) return fallback;
        var parsed = JSON.parse(raw);
        if (!parsed || ['left', 'right', 'top', 'bottom'].indexOf(parsed.edge) === -1) {
          return fallback;
        }
        var ratio = typeof parsed.ratio === 'number' && !isNaN(parsed.ratio)
          ? clamp(parsed.ratio, 0, 1)
          : fallback.ratio;
        return { edge: parsed.edge, ratio: ratio };
      } catch (err) {
        return fallback;
      }
    }

    function saveDockPos(pos) {
      try {
        if (targetWin.localStorage) {
          targetWin.localStorage.setItem(DOCK_STORAGE_KEY, JSON.stringify(pos));
        }
      } catch (err) {
        // 忽略隐私模式或存储受限错误
      }
    }

    var dockPos = loadDockPos();
    var dragSession = null;
    var suppressNextClick = false;

    function applyDockLayout() {
      var isHorizontal = dockPos.edge === 'top' || dockPos.edge === 'bottom';
      triggerEl.classList.toggle('orient-horizontal', isHorizontal);

      var vw = targetWin.innerWidth || doc.documentElement.clientWidth || 1280;
      var vh = targetWin.innerHeight || doc.documentElement.clientHeight || 720;
      var rect = triggerEl.getBoundingClientRect();
      var w = rect.width || (isHorizontal ? 96 : 38);
      var h = rect.height || (isHorizontal ? 36 : 96);

      var maxX = Math.max(EDGE_GAP, vw - w - EDGE_GAP);
      var maxY = Math.max(EDGE_GAP, vh - h - EDGE_GAP);
      var left = EDGE_GAP;
      var top = EDGE_GAP;

      if (dockPos.edge === 'left') {
        left = EDGE_GAP;
        top = EDGE_GAP + dockPos.ratio * (maxY - EDGE_GAP);
      } else if (dockPos.edge === 'right') {
        left = maxX;
        top = EDGE_GAP + dockPos.ratio * (maxY - EDGE_GAP);
      } else if (dockPos.edge === 'top') {
        top = EDGE_GAP;
        left = EDGE_GAP + dockPos.ratio * (maxX - EDGE_GAP);
      } else {
        top = maxY;
        left = EDGE_GAP + dockPos.ratio * (maxX - EDGE_GAP);
      }

      triggerEl.style.left = Math.round(clamp(left, EDGE_GAP, maxX)) + 'px';
      triggerEl.style.top = Math.round(clamp(top, EDGE_GAP, maxY)) + 'px';

      var openOnLeft = dockPos.edge === 'left' || (isHorizontal && dockPos.ratio < 0.5);
      panelEl.classList.toggle('side-left', openOnLeft);
    }

    function snapTriggerFromCoords(left, top) {
      var vw = targetWin.innerWidth || doc.documentElement.clientWidth || 1280;
      var vh = targetWin.innerHeight || doc.documentElement.clientHeight || 720;
      var rect = triggerEl.getBoundingClientRect();
      var w = rect.width || 38;
      var h = rect.height || 96;

      var cx = left + w / 2;
      var cy = top + h / 2;
      var distances = [
        { edge: 'left', dist: cx },
        { edge: 'right', dist: vw - cx },
        { edge: 'top', dist: cy },
        { edge: 'bottom', dist: vh - cy }
      ];
      distances.sort(function (a, b) { return a.dist - b.dist; });
      var bestEdge = distances[0].edge;

      var isHorizontal = bestEdge === 'top' || bestEdge === 'bottom';
      triggerEl.classList.toggle('orient-horizontal', isHorizontal);
      var snappedRect = triggerEl.getBoundingClientRect();
      var sw = snappedRect.width || w;
      var sh = snappedRect.height || h;

      var availX = Math.max(1, vw - sw - EDGE_GAP * 2);
      var availY = Math.max(1, vh - sh - EDGE_GAP * 2);
      var ratio = isHorizontal
        ? clamp((cx - sw / 2 - EDGE_GAP) / availX, 0, 1)
        : clamp((cy - sh / 2 - EDGE_GAP) / availY, 0, 1);

      dockPos = { edge: bestEdge, ratio: ratio };
      saveDockPos(dockPos);
      applyDockLayout();
    }

    function togglePanel(open) {
      state.isOpen = !!open;
      panelEl.classList.toggle('open', state.isOpen);
      triggerEl.classList.toggle('hidden', state.isOpen);
      if (state.isOpen) {
        silentFetchQueue('正在同步歌单...');
      }
    }

    // UI 事件绑定
    triggerEl.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var rect = triggerEl.getBoundingClientRect();
      dragSession = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origLeft: rect.left,
        origTop: rect.top,
        width: rect.width,
        height: rect.height,
        moved: false
      };
      if (triggerEl.setPointerCapture) {
        try {
          triggerEl.setPointerCapture(e.pointerId);
        } catch (err) {
          // 忽略捕获失败
        }
      }
    });

    triggerEl.addEventListener('pointermove', function (e) {
      if (!dragSession || e.pointerId !== dragSession.pointerId) return;
      var dx = e.clientX - dragSession.startX;
      var dy = e.clientY - dragSession.startY;
      if (!dragSession.moved && Math.hypot(dx, dy) <= 5) return;

      if (!dragSession.moved) {
        dragSession.moved = true;
        triggerEl.classList.add('dragging');
      }

      var vw = targetWin.innerWidth || doc.documentElement.clientWidth || 1280;
      var vh = targetWin.innerHeight || doc.documentElement.clientHeight || 720;
      var maxX = Math.max(EDGE_GAP, vw - dragSession.width - EDGE_GAP);
      var maxY = Math.max(EDGE_GAP, vh - dragSession.height - EDGE_GAP);
      var nextLeft = clamp(dragSession.origLeft + dx, EDGE_GAP, maxX);
      var nextTop = clamp(dragSession.origTop + dy, EDGE_GAP, maxY);

      dragSession.lastLeft = nextLeft;
      dragSession.lastTop = nextTop;
      triggerEl.style.left = Math.round(nextLeft) + 'px';
      triggerEl.style.top = Math.round(nextTop) + 'px';
    });

    function finishTriggerDrag(e) {
      if (!dragSession || e.pointerId !== dragSession.pointerId) return;
      var session = dragSession;
      dragSession = null;
      triggerEl.classList.remove('dragging');
      if (triggerEl.releasePointerCapture) {
        try {
          triggerEl.releasePointerCapture(e.pointerId);
        } catch (err) {
          // 忽略释放失败
        }
      }
      if (session.moved) {
        suppressNextClick = true;
        setTimeout(function () { suppressNextClick = false; }, 120);
        var finalLeft = typeof session.lastLeft === 'number' ? session.lastLeft : session.origLeft;
        var finalTop = typeof session.lastTop === 'number' ? session.lastTop : session.origTop;
        snapTriggerFromCoords(finalLeft, finalTop);
      }
    }

    triggerEl.addEventListener('pointerup', finishTriggerDrag);
    triggerEl.addEventListener('pointercancel', finishTriggerDrag);

    triggerEl.addEventListener('click', function (e) {
      if (suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      togglePanel(true);
    });

    closeBtnEl.addEventListener('click', function () {
      togglePanel(false);
    });

    refreshBtnEl.addEventListener('click', function () {
      silentFetchQueue('正在刷新歌单...');
    });

    searchInputEl.addEventListener('input', function () {
      state.searchQuery = this.value || '';
      renderList();
    });

    ['keydown', 'keyup', 'keypress'].forEach(function (evtName) {
      searchInputEl.addEventListener(evtName, function (e) {
        e.stopPropagation();
      });
    });

    searchClearEl.addEventListener('click', function () {
      state.searchQuery = '';
      searchInputEl.value = '';
      renderList();
      searchInputEl.focus();
    });

    listWrapEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.act-btn') : null;
      if (!btn || btn.disabled) return;
      var idx = parseInt(btn.getAttribute('data-index'), 10);
      var act = btn.getAttribute('data-act');
      var total = state.songs.length;
      if (isNaN(idx)) return;

      if (act === 'top') moveSong(idx, 0);
      else if (act === 'up') moveSong(idx, idx - 1);
      else if (act === 'down') moveSong(idx, idx + 1);
      else if (act === 'bottom') moveSong(idx, total - 1);
    });

    listWrapEl.addEventListener('dragstart', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.song-card') : null;
      if (!card || card.getAttribute('draggable') !== 'true') {
        e.preventDefault();
        return;
      }
      var idx = parseInt(card.getAttribute('data-index'), 10);
      if (isNaN(idx)) return;
      state.dragFromIndex = idx;
      card.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(idx));
      }
    });

    listWrapEl.addEventListener('dragover', function (e) {
      if (state.dragFromIndex === null) return;
      var card = e.target && e.target.closest ? e.target.closest('.song-card') : null;
      if (!card) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';

      var hoverIdx = parseInt(card.getAttribute('data-index'), 10);
      if (isNaN(hoverIdx)) return;

      var rect = card.getBoundingClientRect();
      var placement = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';

      if (state.dropTargetIndex !== hoverIdx || state.dropPlacement !== placement) {
        var prevCards = listWrapEl.querySelectorAll('.song-card.drop-before, .song-card.drop-after');
        for (var i = 0; i < prevCards.length; i++) {
          prevCards[i].classList.remove('drop-before', 'drop-after');
        }
        state.dropTargetIndex = hoverIdx;
        state.dropPlacement = placement;
        card.classList.add(placement === 'before' ? 'drop-before' : 'drop-after');
      }
    });

    listWrapEl.addEventListener('drop', function (e) {
      if (state.dragFromIndex === null) return;
      e.preventDefault();
      var fromIdx = state.dragFromIndex;
      var hoverIdx = state.dropTargetIndex;
      var placement = state.dropPlacement;
      state.dragFromIndex = null;
      clearDragDecorations();

      if (hoverIdx === null || !placement) return;
      var gap = placement === 'before' ? hoverIdx : hoverIdx + 1;
      if (gap === fromIdx || gap === fromIdx + 1) return;

      var toIdx = fromIdx < gap ? gap - 1 : gap;
      moveSong(fromIdx, toIdx);
    });

    listWrapEl.addEventListener('dragend', function () {
      state.dragFromIndex = null;
      clearDragDecorations();
    });

    function handleResize() {
      if (!dragSession) applyDockLayout();
    }

    targetWin.addEventListener('resize', handleResize);
    ensureSocketHook();
    socketCheckTimer = setInterval(ensureSocketHook, 2000);
    renderList();
    applyDockLayout();

    targetWin[INSTANCE_KEY] = {
      open: function () { togglePanel(true); },
      close: function () { togglePanel(false); },
      refresh: function () { silentFetchQueue('手动刷新歌单...'); },
      getSongs: function () { return state.songs.slice(); },
      destroy: function () {
        if (socketCheckTimer) clearInterval(socketCheckTimer);
        if (state.fetchTimerId) clearTimeout(state.fetchTimerId);
        if (state.refreshTimerId) clearTimeout(state.refreshTimerId);
        targetWin.removeEventListener('resize', handleResize);
        if (hookedSocket && originalOnMessage && hookedSocket._onmessage === wrappedOnMessage) {
          hookedSocket._onmessage = originalOnMessage;
        }
        if (host && host.parentNode) host.parentNode.removeChild(host);
        delete targetWin[INSTANCE_KEY];
      }
    };
  }

  function bootstrap() {
    var startTime = Date.now();
    function tryMount() {
      var targetWin = resolveTargetWindow();
      if (targetWin && targetWin.document && targetWin.document.body && targetWin.socket) {
        mountSorter(targetWin);
        return true;
      }
      if (Date.now() - startTime >= MAX_WAIT_MS) {
        return true;
      }
      return false;
    }

    if (!tryMount()) {
      var waitTimer = setInterval(function () {
        if (tryMount()) {
          clearInterval(waitTimer);
        }
      }, 300);
    }
  }

  bootstrap();
})();
