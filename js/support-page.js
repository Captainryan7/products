/*
 * SIEGLO 技术支持中心（support-page.js）
 * 模块：标准技术协议库（54）· 定制技术协议一键生成 · 说明书查阅下载（35）· 报警处理方法库（377）· M 代码查询（11 套配置档 / 355 条）· G 代码查询（42 条）
 * 依赖：ta-core.js、ta-data.js、ta-web.js、manuals-data.js、alarms-data.js、mcodes-data.js、gcodes-data.js
 */
(function (window, document) {
  'use strict';

  const CORE = window.SIEGLO_TA_CORE;
  const TDATA = window.SIEGLO_TA_DATA;
  const TW = window.SIEGLO_TA_WEB;
  const MDATA = (window.SIEGLO_MANUALS && window.SIEGLO_MANUALS.items) || [];
  const ADATA = (window.SIEGLO_ALARMS && window.SIEGLO_ALARMS.items) || [];

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  let toastTimer = null;
  function toast(msg) {
    let el = $('supToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'supToast';
      el.className = 'sup-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  /* ==================== 弹窗统一生命周期管理 ==================== */
  let savedBodyOverflow = '';
  function anyModalOpen() {
    return document.querySelectorAll('.sup-modal.on').length > 0;
  }
  function syncBodyOverflow() {
    if (anyModalOpen()) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = savedBodyOverflow || '';
    }
  }
  function openModal(id) {
    const m = $(id);
    if (!m) return;
    if (!anyModalOpen()) savedBodyOverflow = document.body.style.overflow || '';
    document.querySelectorAll('.sup-modal.on').forEach(function (other) {
      if (other.id !== id) closeModal(other.id);
    });
    m.classList.add('on');
    m.setAttribute('aria-hidden', 'false');
    syncBodyOverflow();
  }
  function closeModal(id) {
    const m = $(id);
    if (!m) return;
    m.classList.remove('on');
    m.setAttribute('aria-hidden', 'true');
    if (id === 'manualReaderModal') {
      const f = $('manReaderFrame');
      if (f) { f.removeAttribute('data-vault-file'); f.src = 'about:blank'; }
    }
    syncBodyOverflow();
  }
  function closeAllModals() {
    document.querySelectorAll('.sup-modal.on').forEach(function (m) {
      closeModal(m.id);
    });
    document.body.style.overflow = savedBodyOverflow || '';
  }
  window.__supportCloseModals = closeAllModals;

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      const open = document.querySelectorAll('.sup-modal.on');
      if (open.length) {
        e.preventDefault();
        closeModal(open[open.length - 1].id);
      }
    }
  });

  document.addEventListener('click', function (e) {
    const closer = e.target.closest('[data-close-modal]');
    if (closer) {
      closeModal(closer.getAttribute('data-close-modal'));
      return;
    }
    if (e.target && e.target.classList && e.target.classList.contains('sup-modal')) {
      closeModal(e.target.id);
      return;
    }
    const insideLink = e.target.closest('.sup-modal a[href^="#"]');
    if (insideLink) {
      closeAllModals();
    }
  });

  // 移动端窄屏下让「技术支持」选中项在横滑导航条内居中显示（只改 nav 容器 scrollLeft，绝不动页面纵向 scrollY）
  (function () {
    const navBar = document.querySelector('.nav nav');
    if (!navBar) return;
    const supLink = navBar.querySelector('a[data-nav="support"]');
    if (!supLink) return;
    let lastState = supLink.classList.contains('active');
    function ensureVisible() {
      const on = supLink.classList.contains('active');
      if (on && (!lastState || navBar.scrollWidth > navBar.clientWidth)) {
        const target = supLink.offsetLeft - navBar.clientWidth / 2 + supLink.offsetWidth / 2;
        try {
          navBar.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
        } catch (e) {
          navBar.scrollLeft = Math.max(0, target);
        }
      }
      lastState = on;
    }
    const mo = new MutationObserver(ensureVisible);
    navBar.querySelectorAll('a[data-nav]').forEach(function (a) {
      mo.observe(a, { attributes: true, attributeFilter: ['class'] });
    });
  })();

  // 页面内锚点快捷导航高亮（点击时同步高亮，不影响主路由）
  document.querySelectorAll('.sup-anchor[data-sup-anchor]').forEach(function (a) {
    a.addEventListener('click', function () {
      document.querySelectorAll('.sup-anchor').forEach(function (x) { x.classList.remove('on'); });
      a.classList.add('on');
    });
  });

  /* ==================== 技术协议：标准版 54 机型 ==================== */
  const taSeriesList = [];
  const seenSid = {};
  if (TDATA && TDATA.order) {
    TDATA.order.forEach(function (k) {
      const e = TDATA.models[k];
      if (e && !seenSid[e.sid]) {
        seenSid[e.sid] = true;
        taSeriesList.push({ sid: e.sid, name: String(e.seriesName || e.sid).replace(/\s*系列$/, '') });
      }
    });
  }
  const taState = { sid: '', q: '' };
  const stdDocCache = {};

  function coverModelParts(model) {
    let base = model, suf = '';
    const m = String(model).match(/^(.*?)(Pro|Plus|B|L)$/);
    if (m && m[2] && m[1].length >= 2) { base = m[1]; suf = m[2]; }
    const longCls = model.length > 7 ? ' very-long' : (model.length > 5 ? ' long' : '');
    return '<b class="' + longCls.trim() + '">' + esc(base) + '</b>' + (suf ? '<small>' + esc(suf) + '</small>' : '');
  }

  function renderTaSeriesChips() {
    const wrap = $('taSeriesChips');
    if (!wrap) return;
    let h = '<button type="button" class="sup-chip' + (taState.sid === '' ? ' on' : '') + '" data-ta-sid="">全部系列（54）</button>';
    taSeriesList.forEach(function (s) {
      const cnt = TDATA.order.filter(function (k) { return TDATA.models[k].sid === s.sid; }).length;
      h += '<button type="button" class="sup-chip' + (taState.sid === s.sid ? ' on' : '') + '" data-ta-sid="' + esc(s.sid) + '">' + esc(s.name) + '（' + cnt + '）</button>';
    });
    wrap.innerHTML = h;
  }

  function renderTaList() {
    const box = $('taList');
    if (!box || !TDATA) return;
    const q = taState.q.trim().toLowerCase();
    const basePool = TDATA.order.map(function (k) { return TDATA.models[k]; }).filter(function (e) {
      return !taState.sid || e.sid === taState.sid;
    });
    function taRankOf(e) {
      if (!q) return 1;
      const m = e.model.toLowerCase();
      if (m === q) return 0;
      if (m.indexOf(q) === 0) return 1;
      if (m.indexOf(q) !== -1) return 2;
      const specHay = [e.model, e.base.modelSpec || '', e.docNo || '', JSON.stringify(e.cncChoices || [])].join(' ').toLowerCase();
      if (specHay.indexOf(q) !== -1) return 3;
      return -1;
    }
    let ranked = basePool.map(function (e) { return { e: e, r: taRankOf(e) }; }).filter(function (x) { return x.r >= 0; });
    if (!ranked.length && q) {
      ranked = basePool.filter(function (e) {
        const hay = (e.model + ' ' + e.seriesName + ' ' + e.docNo + ' ' + (e.base.modelSpec || '') + ' ' + (e.base.brief || '') + ' ' + JSON.stringify(e.base.highlights || '')).toLowerCase();
        return hay.indexOf(q) !== -1;
      }).map(function (e) { return { e: e, r: 5 }; });
    }
    ranked.sort(function (a, b) { return a.r - b.r; });
    const list = ranked.map(function (x) { return x.e; });
    const cntEl = $('taCount');
    if (cntEl) cntEl.textContent = '共 ' + list.length + ' 份标准版技术协议';
    if (!list.length) {
      box.innerHTML = '<div class="sup-empty">未找到匹配的机型技术协议，请换个型号关键词（如 TC8、HT31、VL1780、PM270）试试。</div>';
      return;
    }
    let h = '';
    list.forEach(function (e) {
      const key = e.sid + '|' + e.model;
      const spec = (e.base.modelSpec || e.base.brief || '涵盖主要技术参数、供货范围、检验验收、包装运输、安装调试与售后条款。').slice(0, 72);
      h += '<article class="bk-card ta-bk" data-ta-key="' + esc(key) + '">' +
        '<div class="bk-spine">' +
          '<span class="bk-tag">STD</span>' +
          '<div class="bk-model">' + coverModelParts(e.model) + '</div>' +
          '<span class="bk-brand">SIEGLO</span>' +
        '</div>' +
        '<div class="bk-main">' +
          '<div class="bk-trow"><h4>' + esc(e.model) + ' 数控机床技术协议</h4><span class="bk-pill">标准配置版</span><span class="bk-series">' + esc(e.seriesName) + '</span></div>' +
          '<div class="bk-meta">' + esc(e.docNo) + ' ｜ Word (.docx) ｜ 10 章完整技术条款</div>' +
          '<p class="bk-desc">' + esc(spec) + '</p>' +
        '</div>' +
        '<div class="bk-acts">' +
          '<button type="button" class="sup-btn sup-btn-o" data-ta-read="' + esc(key) + '">在线阅读</button>' +
          '<button type="button" class="sup-btn sup-btn-p" data-vault-dl="' + esc(e.file) + '" data-fname="' + esc(e.model + '_标准版技术协议.docx') + '">下载标准版</button>' +
        '</div>' +
      '</article>';
    });
    box.innerHTML = h;
  }

  function getStdDoc(key) {
    if (stdDocCache[key]) return stdDocCache[key];
    const e = TDATA.models[key];
    if (!e) return null;
    const doc = CORE.buildDoc(e.base, e.stdGroups, { mode: 'std', marketMode: 'export', stdGroups: e.stdGroups });
    stdDocCache[key] = doc;
    return doc;
  }

  let curReaderDoc = null;
  function openTaReader(key) {
    const e = TDATA.models[key];
    const doc = getStdDoc(key);
    if (!e || !doc) { toast('标准协议加载失败，请直接下载 Word 版本'); return; }
    curReaderDoc = doc;
    $('taReaderTitle').textContent = e.model + ' 数控机床技术协议（标准配置版）';
    $('taReaderSub').textContent = e.seriesName + ' ｜ 编号 ' + e.docNo + ' ｜ 可在线阅读、下载 Word 或打印另存 PDF';
    const dl = $('taReaderDl');
    dl.setAttribute('href', '#');
    dl.setAttribute('data-vault-dl', e.file);
    dl.setAttribute('data-fname', e.model + '_标准版技术协议.docx');
    dl.removeAttribute('download');
    $('taReaderBody').innerHTML = TW.renderDocHtml(doc);
    const bodyScroll = $('taReaderScroll');
    if (bodyScroll) bodyScroll.scrollTop = 0;
    openModal('taReaderModal');
  }

  /* ==================== 定制技术协议一键生成 ==================== */
  let curCustomState = null;
  let curCustomDoc = null;
  const MODE_LABELS = {
    export: '外销通用',
    dom_std: '内销标准系统',
    dom_cn: '内销国产系统'
  };

  function cleanAdjText(t, mode) {
    let s = String(t || '');
    if (mode === 'dom_cn') {
      s = s.replace(/SIEMENS|西门子|SINUMERIK/gi, '原系统').replace(/FANUC|发那科/gi, '原系统').replace(/海德汉|HEIDENHAIN/gi, '原光栅');
    }
    s = s.replace(/放大器/g, '驱动器');
    return s;
  }

  function readModalOptions() {
    const modeEl = document.querySelector('input[name="taMarketMode"]:checked');
    const marketMode = modeEl ? modeEl.value : 'export';
    const cnbEl = document.querySelector('input[name="taCnBrand"]:checked');
    const cnBrand = cnbEl ? cnbEl.value : 'SYNTEC';
    const dateVal = ($('taCustDate') ? $('taCustDate').value : '').trim();
    const ddRaw = dateVal ? dateVal.replace(/-/g, '//') : '';
    const deliveryDate = /^\d{4}\/\/\d{2}\/\/\d{2}$/.test(ddRaw) ? ddRaw : '';
    const note = ($('taCustNote') ? $('taCustNote').value.trim() : '').slice(0, 300);
    return { marketMode: marketMode, cnBrand: cnBrand, deliveryDate: deliveryDate, note: note };
  }

  function refreshCustomPreview(rebuildOnly) {
    if (!curCustomState || !TDATA || !CORE || !TW) return;
    const st = curCustomState;
    const entry = TDATA.models[st.sid + '|' + st.model];
    if (!entry) {
      toast('当前机型暂不支持生成技术协议');
      return;
    }
    const o = readModalOptions();
    const cnWrap = $('taCustCnWrap');
    if (cnWrap) cnWrap.style.display = (o.marketMode === 'dom_cn') ? 'flex' : 'none';

    const groups = st.groups && st.groups.length ? st.groups : entry.stdGroups;
    const opts = {
      mode: 'custom',
      marketMode: o.marketMode,
      cnBrand: o.cnBrand,
      deliveryDate: o.deliveryDate,
      stdGroups: entry.stdGroups,
      cncChoices: (st.cncChoices && st.cncChoices.length) ? st.cncChoices : (entry.cncChoices || []),
      choicesById: st.choicesById || {},
      note: o.note,
      inds: st.inds || []
    };
    const payload = CORE.buildPayload(entry.base, groups, opts);
    const doc = CORE.assembleDoc(payload);
    curCustomDoc = doc;

    $('taCustPreview').innerHTML = TW.renderDocHtml(doc);

    const modeDesc = MODE_LABELS[o.marketMode] || '外销通用';
    const cfgCount = groups.filter(function (g) { return !g.isDelivery; }).length;
    const statusParts = ['模式：' + modeDesc + (o.marketMode === 'dom_cn' ? (o.cnBrand === 'HNC' ? '（华中数控）' : '（新代数控）') : '')];
    statusParts.push('供货配置 ' + cfgCount + ' 项');
    statusParts.push('交货期：' + (o.deliveryDate || '按双方商务合同约定'));
    if (st.sid !== entry.sid || st.model !== entry.model) {
      // 理论不会发生，防御性提示
      statusParts.push('按当前配置生成');
    }
    $('taCustStatus').textContent = statusParts.join(' ｜ ');

    const adjBox = $('taCustAdjBox');
    let ah = '';
    if (o.marketMode === 'dom_std' && entry.sid !== 'ht' && entry.sid !== 'ct') {
      // 非 HT/CT 刀塔机在标准系统模式下无特殊替换，提示清晰
      ah += '<div class="ta-adj-tip">当前为「内销 · 标准系统」模式：保留已选数控系统不变。卡盘与油缸配套调整规则仅针对 HT / CT 刀塔机执行。</div>';
    }
    const adjs = payload.adjustments || [];
    if (adjs.length) {
      ah += '<div class="ta-adj-title">内销规则已自动调整 ' + adjs.length + ' 项（协议内同步列明调整说明）</div><ul class="ta-adj-list">';
      adjs.slice(0, 8).forEach(function (a) {
        ah += '<li><b>' + esc(cleanAdjText(a.label, o.marketMode)) + '</b>：' + esc(cleanAdjText(a.from, o.marketMode)) + ' → <span>' + esc(cleanAdjText(a.to, o.marketMode)) + '</span></li>';
      });
      if (adjs.length > 8) ah += '<li>……其余 ' + (adjs.length - 8) + ' 项详见协议「配置调整说明」章节。</li>';
      ah += '</ul>';
    }
    const uDiff = payload.userDiff || [];
    if (uDiff.length) {
      ah += '<div class="ta-diff-line">本次选型与标准配置相比变更了 ' + uDiff.length + ' 项选配，已在协议第四章附配置差异对照表。</div>';
    }
    adjBox.innerHTML = ah;
    adjBox.style.display = ah ? 'block' : 'none';
    if (!rebuildOnly) { /* 同步状态栏完毕 */ }
  }

  function openCustomTA() {
    if (!CORE || !TDATA || !TW) {
      toast('技术协议组件尚未加载完成，请刷新页面重试');
      return;
    }
    let st = null;
    try {
      if (typeof window.__cfgGetState === 'function') st = window.__cfgGetState();
    } catch (err) {
      st = null;
    }
    if (!st || !st.model) {
      st = { sid: 'tc', model: 'TC10', seriesName: 'TC 系列', groups: TDATA.models['tc|TC10'].stdGroups, inds: [], note: '', cncChoices: TDATA.models['tc|TC10'].cncChoices, choicesById: {} };
    }
    curCustomState = st;
    $('taCustModel').textContent = st.model;
    $('taCustSeries').textContent = st.seriesName || (TDATA.models[st.sid + '|' + st.model] || {}).seriesName || st.sid;
    const nonDel = (st.groups || []).filter(function (g) { return !g.isDelivery; }).length;
    $('taCustGroupCount').textContent = nonDel + ' 项';
    if ($('taCustNote')) $('taCustNote').value = st.note || '';
    refreshCustomPreview();
    openModal('taCustomModal');
  }

  async function downloadCustomDocx(btn) {
    if (!curCustomState || !TW) return;
    if (btn && btn.getAttribute('data-busy') === '1') return;
    if (btn) { btn.setAttribute('data-busy', '1'); btn.dataset.origText = btn.textContent; btn.textContent = '正在生成 Word…'; btn.classList.add('loading'); }
    try {
      refreshCustomPreview(true);
      if (!curCustomDoc) throw new Error('doc not ready');
      const blob = await TW.buildTADocxBlob(curCustomDoc);
      const o = readModalOptions();
      const mTag = MODE_LABELS[o.marketMode] || '外销通用';
      const fname = curCustomState.model + '_定制技术协议_' + mTag + '.docx';
      TW.downloadBlob(blob, fname);
      toast('已开始下载：' + fname);
    } catch (err) {
      console.error(err);
      toast('Word 生成未完成，请检查网络后重试');
    } finally {
      if (btn) { btn.setAttribute('data-busy', '0'); btn.textContent = btn.dataset.origText || '下载 Word（.docx）'; btn.classList.remove('loading'); }
    }
  }

  /* ==================== 说明书查阅与下载（35 册书架式） ==================== */
  MDATA.forEach(function (m, idx) { m._idx = idx; });
  const manualsByFile = {};
  MDATA.forEach(function (m) { manualsByFile[m.file] = m; });

  const MCATS = [
    { k: '', label: '全部' },
    { k: 'om', label: '操作说明书' },
    { k: 'install', label: '安装调试' },
    { k: 'attach', label: '部件与附件' },
    { k: 'measure', label: '对刀与测量' },
    { k: 'maint', label: '维护保养与保修' }
  ];
  const MCAT_MAP = {};
  MCATS.forEach(function (c) { MCAT_MAP[c.k] = c.label; });
  const mState = { cat: '', q: '', lang: '' };

  function renderManualCats() {
    const wrap = $('manCatTabs');
    if (!wrap) return;
    let h = '';
    MCATS.forEach(function (c) {
      const n = c.k === '' ? MDATA.length : MDATA.filter(function (m) { return m.cat === c.k; }).length;
      h += '<button type="button" class="sup-chip' + (mState.cat === c.k ? ' on' : '') + '" data-mcat="' + esc(c.k) + '">' + esc(c.label) + '（' + n + '）</button>';
    });
    wrap.innerHTML = h;
  }

  function langBadgeText(lang) {
    if (lang === '英文') return 'EN';
    if (lang === '中英双语') return '双语';
    return '中文';
  }

  function renderManuals() {
    const box = $('manList');
    if (!box) return;
    const q = mState.q.trim().toLowerCase();
    const list = MDATA.filter(function (m) {
      if (mState.cat && m.cat !== mState.cat) return false;
      if (mState.lang && m.lang !== mState.lang) return false;
      if (!q) return true;
      const hay = (m.title + ' ' + m.desc + ' ' + (m.tags || []).join(' ') + ' ' + m.lang + ' ' + m.id).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    if ($('manCount')) $('manCount').textContent = '显示 ' + list.length + ' / 共 ' + MDATA.length + ' 册';
    if (!list.length) {
      box.innerHTML = '<div class="sup-empty">没有匹配的说明书。试试搜索「操作」「液压」「CM500」「雷尼绍」「对刀」或切换分类与语言筛选。</div>';
      return;
    }
    let h = '';
    list.forEach(function (m) {
      const chips = (m.tags || []).slice(0, 4).map(function (t) { return '<span class="bk-chip">' + esc(t) + '</span>'; }).join('');
      const sizeText = (typeof m.mb === 'number' ? m.mb.toFixed(2) : String(m.mb)) + ' MB';
      h += '<article class="bk-card man-bk">' +
        '<div class="bk-spine man-tone-' + esc(m.cat) + '">' +
          '<span class="bk-tag">' + esc(langBadgeText(m.lang)) + '</span>' +
          '<div class="bk-man-cat">' + esc((MCAT_MAP[m.cat] || '说明书').replace('说明书', '') || '手册') + '</div>' +
          '<div class="bk-pdf-word">PDF</div>' +
          '<span class="bk-brand">SIEGLO</span>' +
        '</div>' +
        '<div class="bk-main">' +
          '<div class="bk-trow"><h4>' + esc(m.title) + '</h4></div>' +
          '<p class="bk-desc full">' + esc(m.desc) + '</p>' +
          (chips ? '<div class="bk-chips">' + chips + '</div>' : '') +
          '<div class="bk-meta">PDF ｜ ' + esc(m.pages) + ' 页 ｜ ' + esc(sizeText) + ' ｜ ' + esc(m.lang) + ' ｜ ' + esc(m.ver || '现行版') + '</div>' +
        '</div>' +
        '<div class="bk-acts">' +
          '<button type="button" class="sup-btn sup-btn-o" data-man-read="' + m._idx + '">在线阅读</button>' +
          '<button type="button" class="sup-btn sup-btn-p" data-vault-dl="' + esc(m.file) + '" data-fname="' + esc(m.shortTitle + '.pdf') + '">下载 PDF</button>' +
        '</div>' +
      '</article>';
    });
    box.innerHTML = h;
  }

  function openManualReaderByFile(file, fallbackTitle) {
    const m = manualsByFile[file];
    const title = m ? m.title : (fallbackTitle || '资料在线阅读');
    const shortTitle = m ? m.shortTitle : title.replace(/[\\/:*?"<>|]/g, '_');
    $('manReaderTitle').textContent = title;
    const openNew = $('manReaderOpenNew');
    openNew.setAttribute('href', '#');
    openNew.setAttribute('data-vault-open', file);
    openNew.setAttribute('data-title', title);
    const dl = $('manReaderDl');
    dl.setAttribute('href', '#');
    dl.setAttribute('data-vault-dl', file);
    dl.setAttribute('data-fname', shortTitle + '.pdf');
    dl.removeAttribute('download');
    const f = $('manReaderFrame');
    f.setAttribute('data-vault-file', file);
    f.setAttribute('src', 'about:blank');
    openModal('manualReaderModal');
    if (window.SIEGLO_AUTH && typeof window.SIEGLO_AUTH.getBlobUrl === 'function') {
      if (window.SIEGLO_AUTH.state && !window.SIEGLO_AUTH.state.unlocked) return;
      toast('正在解密说明书…');
      window.SIEGLO_AUTH.getBlobUrl(file).then(function (url) {
        if (f.getAttribute('data-vault-file') !== file) return;
        f.setAttribute('src', url + '#view=FitH');
      }).catch(function (err) {
        console.error(err);
        toast('说明书解密失败，请刷新页面重新登录后再试');
      });
    }
  }

  /* ==================== 报警处理方法库（377 条） ==================== */
  const AL_GROUPS = [
    { k: 'all', label: '全部' },
    { k: 'o', label: '纵晟原厂' },
    { k: 'fanuc', label: 'FANUC' },
    { k: 'sie', label: 'SIEMENS 828D' },
    { k: 'sop', label: '排查 SOP' }
  ];
  const alState = { q: '', grp: 'all', cat: '', shown: 60 };
  const expandedAl = {};
  let filteredAl = [];
  let alItemById = {};
  ADATA.forEach(function (it) { alItemById[it.id] = it; });

  function renderAlGroupChips() {
    const wrap = $('alGroupChips');
    if (!wrap) return;
    let h = '';
    AL_GROUPS.forEach(function (g) {
      const n = g.k === 'all' ? ADATA.length : ADATA.filter(function (it) { return it.grp === g.k; }).length;
      h += '<button type="button" class="sup-chip al-grp-chip grp-' + esc(g.k) + (alState.grp === g.k ? ' on' : '') + '" data-algrp="' + esc(g.k) + '">' + esc(g.label) + '（' + n + '）</button>';
    });
    wrap.innerHTML = h;
  }

  function renderAlCatOptions() {
    const sel = $('alCat');
    if (!sel) return;
    const counts = {};
    ADATA.forEach(function (it) { counts[it.cat] = (counts[it.cat] || 0) + 1; });
    const cats = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b, 'zh'); });
    let h = '<option value="">全部专业分类（15 类）</option>';
    cats.forEach(function (c) {
      h += '<option value="' + esc(c) + '">' + esc(c) + '（' + counts[c] + '）</option>';
    });
    sel.innerHTML = h;
    sel.value = alState.cat;
  }

  function foldCn(s) {
    return String(s || '').toLowerCase().replace(/排屑器|排屑机/g, '排屑');
  }

  function cjkBigramMatch(hayFold, tokFold) {
    const runs = tokFold.match(/[一-龥]{3,}/g) || [];
    for (let r = 0; r < runs.length; r++) {
      const run = runs[r];
      const grams = [];
      for (let i = 0; i < run.length - 1; i++) grams.push(run.slice(i, i + 2));
      if (!grams.length) continue;
      let hit = 0;
      for (let g = 0; g < grams.length; g++) {
        if (hayFold.indexOf(grams[g]) !== -1) hit++;
      }
      const firstHit = hayFold.indexOf(grams[0]) !== -1;
      const lastHit = hayFold.indexOf(grams[grams.length - 1]) !== -1;
      if (hit / grams.length >= 0.6 && (firstHit || lastHit)) return true;
    }
    return false;
  }

  function matchAlarmToken(it, tokRaw) {
    const tok = tokRaw.trim().toLowerCase();
    if (!tok) return true;
    const codeLc = it.code.toLowerCase();
    if (codeLc.indexOf(tok) !== -1) return true;
    const hayRaw = it.title + ' ' + (it.en || '') + ' ' + it.cause + ' ' + (it.sysTag || '') + ' ' + it.cat + ' ' + (it.tags || []).join(' ');
    const hay = hayRaw.toLowerCase();
    if (hay.indexOf(tok) !== -1) return true;
    const hayFold = foldCn(hayRaw);
    const tokFold = foldCn(tok);
    if (tokFold && hayFold.indexOf(tokFold) !== -1) return true;
    if (cjkBigramMatch(hayFold, tokFold)) return true;

    // 去前导零数字匹配：SV401 -> SV0401；401 -> 数字部分为 401 的码；116 -> 700116 尾号
    const m = tok.match(/^([a-z]{0,5})[-_\s]?0*(\d+)$/);
    if (m) {
      const pref = m[1].toUpperCase();
      const digitsRaw = tok.match(/\d+/)[0];
      const num = parseInt(digitsRaw, 10);
      const cm = it.code.match(/^([A-Za-z]*)(\d+)$/);
      if (cm) {
        const iPref = cm[1].toUpperCase();
        const iNum = parseInt(cm[2], 10);
        if (iNum === num && (!pref || pref === iPref)) return true;
        // 纯数字输入时支持后三位尾号（如 116 -> 700116）
        if (!pref && /^\d+$/.test(tok) && tok.length >= 3 && tok.length <= 3) {
          if (it.code.indexOf('700') === 0 && cm[2].slice(-3) === tok.padStart(3, '0')) return true;
        }
      }
    }
    return false;
  }

  function matchAlarm(it, q) {
    if (!q) return true;
    const tokens = q.split(/[\s,，、]+/).filter(Boolean);
    for (let i = 0; i < tokens.length; i++) {
      if (!matchAlarmToken(it, tokens[i])) return false;
    }
    return true;
  }

  function badgeClass(grp) {
    if (grp === 'o') return 'b-o';
    if (grp === 'sop') return 'b-sop';
    return 'b-sys';
  }

  function alCardHtml(it, forceOpen) {
    const isOpen = forceOpen || !!expandedAl[it.id];
    if (isOpen) expandedAl[it.id] = true;
    let body = '';
    if (isOpen) {
      let manBtns = '';
      (it.manuals || []).slice(0, 4).forEach(function (mf) {
        const mm = manualsByFile[mf];
        const mTitle = mm ? mm.shortTitle : mf.split('/').pop();
        manBtns += '<button type="button" class="al-man-btn" data-al-man="' + esc(mf) + '">阅读说明书：' + esc(mTitle) + '</button>';
      });
      let linksHtml = '';
      if ((it.links || []).length) {
        linksHtml = '<div class="al-rel"><span class="al-sub-lbl">关联报警代码：</span>' +
          it.links.map(function (lc) { return '<button type="button" class="al-link-chip" data-al-jump="' + esc(lc) + '">' + esc(lc) + '</button>'; }).join('') +
          '</div>';
      }
      body = '<div class="al-body">' +
        '<div class="al-sysline"><span>适用平台：' + esc(it.sysTag) + '</span><span>专业分类：' + esc(it.cat) + '</span></div>' +
        (it.en ? '<p class="al-en"><b>英文原文：</b>' + esc(it.en) + '</p>' : '') +
        '<div class="al-cause"><b>可能原因：</b>' + esc(it.cause) + '</div>' +
        '<div class="al-steps-box"><div class="al-sub-lbl">处理步骤（按顺序排查）：</div><ol class="al-steps">' +
          it.steps.map(function (st) { return '<li>' + esc(st) + '</li>'; }).join('') +
        '</ol></div>' +
        '<div class="al-safe"><b>安全提示（必读）：</b>' + esc(it.safe) + '</div>' +
        '<div class="al-acts">' +
          '<button type="button" class="sup-btn sup-btn-p sm" data-al-copy="' + esc(it.id) + '">复制处理方案</button>' +
          (manBtns ? '<div class="al-man-btns">' + manBtns + '</div>' : '') +
        '</div>' +
        linksHtml +
      '</div>';
    }
    return '<article class="al-card' + (isOpen ? ' open' : '') + '" data-al-id="' + esc(it.id) + '" data-al-code="' + esc(it.code) + '">' +
      '<button type="button" class="al-head" data-al-toggle="' + esc(it.id) + '" aria-expanded="' + (isOpen ? 'true' : 'false') + '">' +
        '<span class="al-code">' + esc(it.code) + '</span>' +
        '<span class="al-title">' + esc(it.title) + '</span>' +
        '<span class="al-right"><span class="al-badge ' + badgeClass(it.grp) + '">' + esc(it.badge) + '</span><span class="al-cat-tag">' + esc(it.cat) + '</span><span class="al-chev">›</span></span>' +
      '</button>' + body + '</article>';
  }

  function renderAlarms() {
    const box = $('alList');
    if (!box) return;
    filteredAl = ADATA.filter(function (it) {
      if (alState.grp !== 'all' && it.grp !== alState.grp) return false;
      if (alState.cat && it.cat !== alState.cat) return false;
      return matchAlarm(it, alState.q);
    });
    const qs = alState.q.trim().toLowerCase();
    if (qs) {
      const qf = foldCn(qs);
      const scoreMap = {};
      const orderMap = {};
      ADATA.forEach(function (it, i) { orderMap[it.id] = i; });
      filteredAl.forEach(function (it) {
        let sc = 0;
        const codeLc = it.code.toLowerCase();
        if (codeLc === qs) sc += 200;
        else if (codeLc.indexOf(qs) !== -1) sc += 80;
        (it.tags || []).forEach(function (t) {
          const tl = String(t).toLowerCase();
          if (tl === qs) sc += 120;
          else if (qf.length >= 2 && foldCn(tl) === qf) sc += 60;
        });
        if (qf.length >= 2 && foldCn(it.title).indexOf(qf) !== -1) sc += 40;
        scoreMap[it.id] = sc;
      });
      filteredAl.sort(function (a, b) { return (scoreMap[b.id] - scoreMap[a.id]) || (orderMap[a.id] - orderMap[b.id]); });
    }
    if ($('alCount')) $('alCount').textContent = '找到 ' + filteredAl.length + ' 条结果' + (filteredAl.length > alState.shown ? '（当前显示前 ' + alState.shown + ' 条）' : '');
    const slice = filteredAl.slice(0, alState.shown);
    if (!slice.length) {
      box.innerHTML = '<div class="sup-empty">未找到相关报警。建议缩短关键词（如只输报警数字 <code>401</code>、<code>1016</code>，或输入现象词「刀塔」「过载」「卡盘」）。</div>';
    } else {
      box.innerHTML = slice.map(function (it) { return alCardHtml(it, false); }).join('');
    }
    const moreWrap = $('alMoreWrap');
    if (moreWrap) {
      moreWrap.style.display = filteredAl.length > alState.shown ? 'block' : 'none';
      const mb = $('alMoreBtn');
      if (mb) mb.textContent = '加载更多（每次 60 条，剩余 ' + (filteredAl.length - alState.shown) + ' 条）';
    }
  }

  function copyAlarmPlan(id) {
    const it = alItemById[id];
    if (!it) return;
    const lines = [
      '【SIEGLO 报警处理方案】' + it.code + ' ' + it.title,
      '来源：' + it.badge + ' ｜ 适用：' + it.sysTag + ' ｜ 分类：' + it.cat
    ];
    if (it.en) lines.push('英文原文：' + it.en);
    lines.push('可能原因：' + it.cause);
    lines.push('处理步骤：');
    it.steps.forEach(function (s, i) { lines.push((i + 1) + '. ' + s); });
    lines.push('安全提示：' + it.safe);
    lines.push('技术支持：纵晟（上海）精密机械有限公司  +86 21 6067 9978  info@sieglo.com.cn');
    const text = lines.join('\n');

    function fallbackCopy() {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;left:-9999px;top:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast('已复制 ' + it.code + ' 处理方案'); }
      catch (e) { toast('复制失败，请手动选择文字复制'); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('已复制 ' + it.code + ' 处理方案');
      }).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  function jumpToAlarmCode(code) {
    alState.q = code;
    alState.grp = 'all';
    alState.cat = '';
    alState.shown = 60;
    if ($('alSearch')) $('alSearch').value = code;
    renderAlGroupChips();
    if ($('alCat')) $('alCat').value = '';
    renderAlarms();
    const cards = $('alList').querySelectorAll('.al-card');
    let target = null;
    cards.forEach(function (c) {
      if (!target && c.getAttribute('data-al-code') === code) target = c;
    });
    if (!target && cards.length) target = cards[0];
    if (target) {
      const id = target.getAttribute('data-al-id');
      if (!target.classList.contains('open')) {
        expandedAl[id] = true;
        const it = alItemById[id];
        const tmp = document.createElement('div');
        tmp.innerHTML = alCardHtml(it, true);
        const fresh = tmp.firstChild;
        target.parentNode.replaceChild(fresh, target);
        target = fresh;
      }
      setTimeout(function () {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
    }
  }

  function exportAlarmsCsv() {
    if (!filteredAl.length) { toast('当前筛选结果为 0 条，暂无可导出的数据'); return; }
    const headers = ['报警代码', '来源分组', '中文标题', '英文原文', '适用系统/平台', '专业分类', '可能原因', '处理步骤', '安全提示', '关联报警代码'];
    function qcell(v) {
      return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"';
    }
    const rows = [headers.map(qcell).join(',')];
    filteredAl.forEach(function (it) {
      const steps = it.steps.map(function (s, i) { return (i + 1) + '. ' + s; }).join('\n');
      rows.push([
        it.code, it.badge, it.title, it.en || '', it.sysTag, it.cat, it.cause, steps, it.safe, (it.links || []).join('、')
      ].map(qcell).join(','));
    });
    const csv = '\ufeff' + rows.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const d = new Date();
    const ds = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    TW.downloadBlob(blob, 'SIEGLO_报警处理方法筛选导出_' + ds + '.csv');
    toast('已导出 ' + filteredAl.length + ' 条报警数据（CSV，Excel 可直接打开）');
  }

  /* ==================== M 代码查询（按机型 · 11 套配置档 · 355 条） ==================== */
  const MCODE = window.SIEGLO_MCODES || {};
  const M_PROFILES = MCODE.profiles || [];
  const M_CODES = MCODE.codes || [];
  const M_CONFLICTS = MCODE.conflicts || [];
  const M_PROF_BY_ID = {};
  M_PROFILES.forEach(function (p) { M_PROF_BY_ID[p.id] = p; });
  const mcState = { p: M_PROFILES.length ? M_PROFILES[0].id : 'all', q: '', shown: 80 };
  let filteredMc = [];

  function escRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function mgQueryTokens(q) {
    return String(q || '').toLowerCase().split(/[\s,，、]+/).filter(function (t) { return !!t; });
  }

  // 将查询词（长度 >= 2）在原文中高亮；先在原文定位再逐段转义，避免破坏 HTML
  function mgHl(raw, q) {
    const s = String(raw === null || raw === undefined ? '' : raw);
    const toks = mgQueryTokens(q).filter(function (t) { return t.length >= 2; }).sort(function (a, b) { return b.length - a.length; });
    if (!toks.length) return esc(s);
    let re;
    try { re = new RegExp('(' + toks.map(escRe).join('|') + ')', 'gi'); } catch (err) { return esc(s); }
    let out = '', last = 0, m;
    while ((m = re.exec(s))) {
      if (m.index === re.lastIndex) re.lastIndex++;
      out += esc(s.slice(last, m.index)) + '<mark class="mg-hl">' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    return out + esc(s.slice(last));
  }

  function mcNormCode(s) {
    const t = String(s || '').toUpperCase().replace(/\s+/g, '');
    const m = t.match(/^M0*(\d+)(.*)$/);
    return m ? ('M' + parseInt(m[1], 10) + m[2]) : t;
  }

  function mcMatch(it, q) {
    const tokens = mgQueryTokens(q);
    if (!tokens.length) return true;
    const prof = M_PROF_BY_ID[it.p] || {};
    const codeNorm = mcNormCode(it.code);
    const cm = codeNorm.match(/^M(\d+)/);
    const codeNum = cm ? String(parseInt(cm[1], 10)) : '';
    const hay = (it.code + ' ' + it.func + ' ' + (it.note || '') + ' ' + (prof.name || '') + ' ' + (prof.short || '') + ' ' + (prof.models || '') + ' ' + (prof.sys || '')).toLowerCase();
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      let ok = false;
      if (/^m0*\d/i.test(tok)) {
        const tn = mcNormCode(tok);
        if (tn && codeNorm.indexOf(tn) === 0) ok = true;
      } else if (/^\d+$/.test(tok)) {
        if (codeNum && codeNum === String(parseInt(tok, 10))) ok = true;
      }
      if (!ok && hay.indexOf(tok) !== -1) ok = true;
      if (!ok) return false;
    }
    return true;
  }

  function mcCodeHtml(code, q) {
    const s = String(code || '');
    const m = s.match(/^(M[0-9]+)\s+(.+)$/i);
    if (m) return '<span class="mg-code">' + mgHl(m[1], q) + '</span> <span class="mg-arg">' + mgHl(m[2], q) + '</span>';
    return '<span class="mg-code">' + mgHl(s, q) + '</span>';
  }

  function mcNoteHtml(note, q) {
    const n = String(note || '').trim();
    if (!n) return '<span class="mg-note empty">—</span>';
    let cls = 'mg-note';
    if (/待核对/.test(n)) cls += ' warn';
    else if (n === 'OK' || n === '原表如此' || n === '实机核对：OK') cls += ' dim';
    return '<span class="' + cls + '">' + mgHl(n, q) + '</span>';
  }

  function renderMcChips() {
    const wrap = $('mcProfChips');
    if (!wrap) return;
    if (!M_PROFILES.length) { wrap.innerHTML = ''; return; }
    let h = '<button type="button" class="sup-chip' + (mcState.p === 'all' ? ' on' : '') + '" data-mc-prof="all">全部配置档（' + M_PROFILES.length + ' 套 · ' + M_CODES.length + ' 条）</button>';
    M_PROFILES.forEach(function (p) {
      h += '<button type="button" class="sup-chip' + (mcState.p === p.id ? ' on' : '') + '" data-mc-prof="' + esc(p.id) + '" title="' + esc(p.name + ' ｜ ' + p.models + ' ｜ ' + p.sys) + '">' + esc(p.short || p.name) + '（' + p.count + '）</button>';
    });
    wrap.innerHTML = h;
    const sel = $('mcProfSel');
    if (sel) {
      let sh = '<option value="all">全部配置档（' + M_PROFILES.length + ' 套 · ' + M_CODES.length + ' 条）</option>';
      M_PROFILES.forEach(function (p) {
        sh += '<option value="' + esc(p.id) + '">' + esc(p.name) + '（' + p.count + ' 条）</option>';
      });
      sel.innerHTML = sh;
      sel.value = mcState.p;
    }
  }

  function renderMcProfCard() {
    const box = $('mcProfCard');
    if (!box) return;
    if (!M_PROFILES.length) { box.innerHTML = ''; return; }
    if (mcState.p === 'all') {
      box.innerHTML = '<div class="mc-prof-main">' +
        '<div class="mc-prof-kicker">ALL PROFILES · CROSS-PROFILE LOOKUP</div>' +
        '<h3 class="mc-prof-name">全部配置档 · 跨档检索</h3>' +
        '<p class="mc-prof-feat">搜索会同时在 ' + M_PROFILES.length + ' 套配置档的 ' + M_CODES.length + ' 条 M 代码中进行，结果按配置档分组显示，便于对照同一 M 代码在不同系统 / 机型下的不同含义。想浏览整张表，点选上方任一具体配置档即可。</p>' +
      '</div>' +
      '<div class="mc-prof-side"><div class="mc-prof-num">' + M_PROFILES.length + '<em>套</em></div><span>共 ' + M_CODES.length + ' 条</span></div>';
      return;
    }
    const p = M_PROF_BY_ID[mcState.p];
    if (!p) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="mc-prof-main">' +
      '<div class="mc-prof-kicker">SELECTED PROFILE · 当前配置档</div>' +
      '<h3 class="mc-prof-name">' + esc(p.name) + '</h3>' +
      '<div class="mc-prof-tags"><span class="mc-tag sys">' + esc(p.sys) + '</span><span class="mc-tag">表格日期 ' + esc(p.date) + '</span></div>' +
      '<div class="mc-prof-models"><b>适用机型：</b>' + esc(p.models) + '</div>' +
      '<p class="mc-prof-feat"><b>本档要点：</b>' + esc(p.feature || '—') + '</p>' +
    '</div>' +
    '<div class="mc-prof-side"><div class="mc-prof-num">' + p.count + '<em>条</em></div><span>本档 M 代码</span></div>';
  }

  function renderMcList() {
    const body = $('mcBody');
    if (!body) return;
    const q = mcState.q.trim();
    const allMode = mcState.p === 'all';
    filteredMc = M_CODES.filter(function (it) {
      if (!allMode && it.p !== mcState.p) return false;
      return mcMatch(it, q);
    });
    const cntEl = $('mcCount');
    if (cntEl) {
      if (allMode) {
        cntEl.textContent = q ? ('在 ' + M_PROFILES.length + ' 套配置档中找到 ' + filteredMc.length + ' 条相关 M 代码') : ('全部配置档共 ' + M_CODES.length + ' 条 M 代码');
      } else {
        const p = M_PROF_BY_ID[mcState.p] || {};
        cntEl.textContent = q ? ('在「' + (p.short || p.name || '') + '」中找到 ' + filteredMc.length + ' 条') : ('「' + (p.name || '') + '」共 ' + (p.count || 0) + ' 条 M 代码');
      }
    }
    const moreWrap = $('mcMoreWrap');
    if (!filteredMc.length) {
      body.innerHTML = '<tr><td colspan="3"><div class="sup-empty mg-empty">' + (M_CODES.length ? '没有匹配的 M 代码。试试只输入代码（如 <code>M10</code>、<code>M50</code>）或功能词（「卡盘」「中心架」「排屑」「刀库」），也可以切到「全部配置档」查其他配置。' : 'M 代码数据尚未加载，请刷新页面重试。') + '</div></td></tr>';
      if (moreWrap) moreWrap.style.display = 'none';
      return;
    }
    const grpCount = {};
    if (allMode) {
      filteredMc.forEach(function (it) { grpCount[it.p] = (grpCount[it.p] || 0) + 1; });
    }
    const slice = filteredMc.slice(0, mcState.shown);
    let h = '';
    let curP = '';
    slice.forEach(function (it) {
      if (allMode && it.p !== curP) {
        curP = it.p;
        const p = M_PROF_BY_ID[it.p] || {};
        h += '<tr class="mg-grp-row"><td colspan="3"><span class="g-name">' + esc(p.name || it.p) + '</span><span class="g-meta">' + esc((p.sys || '') + ' ｜ ' + (p.models || '')) + '</span><span class="g-count">' + (grpCount[it.p] || 0) + ' 条</span></td></tr>';
      }
      h += '<tr class="mg-row"><td>' + mcCodeHtml(it.code, q) + '</td><td class="mg-func">' + mgHl(it.func, q) + '</td><td>' + mcNoteHtml(it.note, q) + '</td></tr>';
    });
    body.innerHTML = h;
    if (moreWrap) {
      const more = filteredMc.length > mcState.shown;
      moreWrap.style.display = more ? 'block' : 'none';
      if (more && $('mcMoreBtn')) $('mcMoreBtn').textContent = '加载更多（每次 80 条，剩余 ' + (filteredMc.length - mcState.shown) + ' 条）';
    }
  }

  function renderMcConflicts() {
    const box = $('mcConflictList');
    if (!box) return;
    if (!M_CONFLICTS.length) { box.innerHTML = ''; return; }
    let h = '';
    M_CONFLICTS.forEach(function (c) {
      h += '<div class="mc-cf">' +
        '<div class="mc-cf-head"><span class="mc-cf-code">' + esc(c.code) + '</span><span class="mc-cf-tip">' + esc(c.tip) + '</span></div>' +
        '<div class="mc-cf-grid">' +
          '<div class="mc-cf-cell"><b>A 配置</b>' + esc(c.a) + '</div>' +
          '<div class="mc-cf-cell"><b>B 配置</b>' + esc(c.b) + '</div>' +
        '</div>' +
      '</div>';
    });
    box.innerHTML = h;
  }

  function exportMcodesCsv() {
    if (!filteredMc.length) { toast('当前筛选结果为 0 条，暂无可导出的数据'); return; }
    const headers = ['配置档', '数控系统', '适用机型', 'M 代码', '功能说明', '备注 / 说明', '表格日期'];
    function qcell(v) { return '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"'; }
    const rows = [headers.map(qcell).join(',')];
    filteredMc.forEach(function (it) {
      const p = M_PROF_BY_ID[it.p] || {};
      rows.push([p.name || '', p.sys || '', p.models || '', it.code || '', it.func || '', it.note || '', p.date || ''].map(qcell).join(','));
    });
    const csv = '\ufeff' + rows.join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const d = new Date();
    const ds = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    const tag = mcState.p === 'all' ? '全部配置档' : ((M_PROF_BY_ID[mcState.p] || {}).name || 'M代码').replace(/\s*·\s*/g, '').replace(/[\\/:*?"<>|]/g, '_');
    TW.downloadBlob(blob, 'SIEGLO_M代码查询_' + tag + '_' + ds + '.csv');
    toast('已导出 ' + filteredMc.length + ' 条 M 代码（CSV，Excel 可直接打开）');
  }

  /* ==================== G 代码查询（42 条 · HT / CT 系列说明书附件通用表） ==================== */
  const GCODE = window.SIEGLO_GCODES || {};
  const G_ITEMS = GCODE.items || [];
  const gcState = { grp: '', q: '', diff: '' };
  const gcGroupList = [];
  G_ITEMS.forEach(function (it) { if (gcGroupList.indexOf(it.grp) === -1) gcGroupList.push(it.grp); });
  gcGroupList.sort(function (a, b) { return parseFloat(a) - parseFloat(b); });

  function gcFmtGrp(g) {
    const s = String(g === null || g === undefined ? '' : g).trim();
    const n = parseFloat(s);
    if (isNaN(n)) return s || '—';
    return (n < 10 ? '0' : '') + String(n);
  }

  function gcNorm(s) {
    const t = String(s || '').toUpperCase().replace(/\s+/g, '');
    const m = t.match(/^G0*(\d+)(.*)$/);
    return m ? ('G' + parseInt(m[1], 10) + m[2]) : t;
  }

  function gcMatch(it, q) {
    const tokens = mgQueryTokens(q);
    if (!tokens.length) return true;
    const stdN = gcNorm(it.std);
    const spN = gcNorm(it.sp);
    const stdNum = (stdN.match(/^G(\d+)/) || [])[1] || '';
    const spNum = (spN.match(/^G(\d+)/) || [])[1] || '';
    const hay = (it.std + ' ' + it.sp + ' ' + it.cn + ' ' + (it.en || '')).toLowerCase();
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      let ok = false;
      if (/^g0*\d/i.test(tok)) {
        const tn = gcNorm(tok);
        if (tn && (stdN.indexOf(tn) === 0 || spN.indexOf(tn) === 0)) ok = true;
      } else if (/^\d+$/.test(tok)) {
        const num = String(parseInt(tok, 10));
        if (stdNum === num || spNum === num) ok = true;
      }
      if (!ok && hay.indexOf(tok) !== -1) ok = true;
      if (!ok) return false;
    }
    return true;
  }

  function renderGcChips() {
    const wrap = $('gcGrpChips');
    if (!wrap) return;
    if (!G_ITEMS.length) { wrap.innerHTML = ''; return; }
    let h = '<button type="button" class="sup-chip' + (gcState.grp === '' ? ' on' : '') + '" data-gc-grp="">全部群组（' + G_ITEMS.length + '）</button>';
    gcGroupList.forEach(function (g) {
      const n = G_ITEMS.filter(function (it) { return it.grp === g; }).length;
      h += '<button type="button" class="sup-chip' + (gcState.grp === g ? ' on' : '') + '" data-gc-grp="' + esc(g) + '" title="原表群组 ' + esc(g) + '">群组 ' + esc(gcFmtGrp(g)) + '（' + n + '）</button>';
    });
    wrap.innerHTML = h;
  }

  function renderGcList() {
    const body = $('gcBody');
    if (!body) return;
    const q = gcState.q.trim();
    const list = G_ITEMS.filter(function (it) {
      if (gcState.grp !== '' && it.grp !== gcState.grp) return false;
      if (gcState.diff === 'diff' && it.std === it.sp) return false;
      if (gcState.diff === 'same' && it.std !== it.sp) return false;
      return gcMatch(it, q);
    });
    if ($('gcCount')) $('gcCount').textContent = '找到 ' + list.length + ' 条 G 代码' + (list.length === G_ITEMS.length ? '（全表 ' + G_ITEMS.length + ' 条）' : ' / 共 ' + G_ITEMS.length + ' 条');
    if (!list.length) {
      body.innerHTML = '<tr><td colspan="4"><div class="sup-empty mg-empty">' + (G_ITEMS.length ? '没有匹配的 G 代码。试试只输入代码（如 <code>G01</code>、<code>G98</code>）或功能词（「螺纹」「钻深孔」「平面」），也可以放宽群组或写法筛选。' : 'G 代码数据尚未加载，请刷新页面重试。') + '</div></td></tr>';
      return;
    }
    let h = '';
    list.forEach(function (it) {
      const diff = it.std !== it.sp;
      h += '<tr class="mg-row">' +
        '<td><span class="mg-code">' + mgHl(it.std, q) + '</span></td>' +
        '<td><span class="mg-code' + (diff ? ' ne' : '') + '">' + mgHl(it.sp, q) + '</span></td>' +
        '<td><span class="gc-grp">' + esc(gcFmtGrp(it.grp)) + '</span></td>' +
        '<td><span class="gc-cn">' + mgHl(it.cn, q) + '</span>' + (diff ? '<span class="gc-badge">标准 ≠ 特殊</span>' : '') +
          '<span class="gc-en">' + mgHl(it.en || '', q) + '</span></td>' +
      '</tr>';
    });
    body.innerHTML = h;
  }

  /* ==================== 全局事件委托绑定 ==================== */
  document.addEventListener('click', function (e) {
    // 标准协议
    const taReadBtn = e.target.closest('[data-ta-read]');
    if (taReadBtn) { openTaReader(taReadBtn.getAttribute('data-ta-read')); return; }
    const taSidBtn = e.target.closest('[data-ta-sid]');
    if (taSidBtn) {
      taState.sid = taSidBtn.getAttribute('data-ta-sid');
      renderTaSeriesChips();
      renderTaList();
      return;
    }

    // 说明书
    const manCatBtn = e.target.closest('[data-mcat]');
    if (manCatBtn) {
      mState.cat = manCatBtn.getAttribute('data-mcat');
      renderManualCats();
      renderManuals();
      return;
    }
    const manReadBtn = e.target.closest('[data-man-read]');
    if (manReadBtn) {
      const m = MDATA[parseInt(manReadBtn.getAttribute('data-man-read'), 10)];
      if (m) openManualReaderByFile(m.file, m.title);
      return;
    }

    // 报警
    const alGrpBtn = e.target.closest('[data-algrp]');
    if (alGrpBtn) {
      alState.grp = alGrpBtn.getAttribute('data-algrp');
      alState.shown = 60;
      renderAlGroupChips();
      renderAlarms();
      return;
    }
    const alToggle = e.target.closest('[data-al-toggle]');
    if (alToggle) {
      const id = alToggle.getAttribute('data-al-toggle');
      const it = alItemById[id];
      const card = alToggle.closest('.al-card');
      if (!it || !card) return;
      const nowOpen = !card.classList.contains('open');
      if (nowOpen) expandedAl[id] = true; else delete expandedAl[id];
      const tmp = document.createElement('div');
      tmp.innerHTML = alCardHtml(it, nowOpen);
      card.parentNode.replaceChild(tmp.firstChild, card);
      return;
    }
    const alCopyBtn = e.target.closest('[data-al-copy]');
    if (alCopyBtn) { copyAlarmPlan(alCopyBtn.getAttribute('data-al-copy')); return; }
    const alManBtn = e.target.closest('[data-al-man]');
    if (alManBtn) { openManualReaderByFile(alManBtn.getAttribute('data-al-man')); return; }
    const alJumpBtn = e.target.closest('[data-al-jump]');
    if (alJumpBtn) { jumpToAlarmCode(alJumpBtn.getAttribute('data-al-jump')); return; }

    // M 代码 / G 代码
    const mcProfBtn = e.target.closest('[data-mc-prof]');
    if (mcProfBtn) {
      mcState.p = mcProfBtn.getAttribute('data-mc-prof');
      mcState.shown = 80;
      renderMcChips();
      renderMcProfCard();
      renderMcList();
      return;
    }
    const gcGrpBtn = e.target.closest('[data-gc-grp]');
    if (gcGrpBtn) {
      gcState.grp = gcGrpBtn.getAttribute('data-gc-grp');
      renderGcChips();
      renderGcList();
      return;
    }

    // 定制弹窗 / 阅读弹窗打开入口
    const openCustomBtn = e.target.closest('[data-open-custom-ta]');
    if (openCustomBtn) { openCustomTA(); return; }

    const goSupAnchor = e.target.closest('[data-sup-scroll]');
    if (goSupAnchor) {
      const anchorId = goSupAnchor.getAttribute('data-sup-scroll');
      if (window.SIEGLO_NAV && typeof window.SIEGLO_NAV.go === 'function') {
        window.SIEGLO_NAV.go(anchorId);
      }
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'taSearch') {
      taState.q = e.target.value;
      renderTaList();
    } else if (e.target && e.target.id === 'manSearch') {
      mState.q = e.target.value;
      renderManuals();
    } else if (e.target && e.target.id === 'alSearch') {
      alState.q = e.target.value;
      alState.shown = 60;
      renderAlarms();
    } else if (e.target && e.target.id === 'mcSearch') {
      mcState.q = e.target.value;
      mcState.shown = 80;
      renderMcList();
    } else if (e.target && e.target.id === 'gcSearch') {
      gcState.q = e.target.value;
      renderGcList();
    } else if (e.target && (e.target.id === 'taCustNote' || e.target.id === 'taCustDate')) {
      refreshCustomPreview();
    }
  });

  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'manLang') {
      mState.lang = e.target.value;
      renderManuals();
    } else if (e.target && e.target.id === 'alCat') {
      alState.cat = e.target.value;
      alState.shown = 60;
      renderAlarms();
    } else if (e.target && e.target.id === 'gcDiff') {
      gcState.diff = e.target.value;
      renderGcList();
    } else if (e.target && e.target.id === 'mcProfSel') {
      mcState.p = e.target.value;
      mcState.shown = 80;
      renderMcChips();
      renderMcProfCard();
      renderMcList();
    } else if (e.target && (e.target.name === 'taMarketMode' || e.target.name === 'taCnBrand' || e.target.id === 'taCustDate')) {
      refreshCustomPreview();
    }
  });

  function initSupport() {
    if (window.__supInitDone) return;
    window.__supInitDone = true;

    renderTaSeriesChips();
    renderTaList();
    renderManualCats();
    renderManuals();
    renderAlGroupChips();
    renderAlCatOptions();
    renderAlarms();
    renderMcChips();
    renderMcProfCard();
    renderMcList();
    renderMcConflicts();
    renderGcChips();
    renderGcList();

    const bind = function (id, ev, fn) {
      const el = $(id);
      if (el) el.addEventListener(ev, fn);
    };
    bind('taClearBtn', 'click', function () { taState.sid = ''; taState.q = ''; if ($('taSearch')) $('taSearch').value = ''; renderTaSeriesChips(); renderTaList(); });
    bind('manClearBtn', 'click', function () { mState.q = ''; mState.lang = ''; mState.cat = ''; if ($('manSearch')) $('manSearch').value = ''; if ($('manLang')) $('manLang').value = ''; renderManualCats(); renderManuals(); });
    bind('alClearBtn', 'click', function () { alState.q = ''; alState.grp = 'all'; alState.cat = ''; alState.shown = 60; if ($('alSearch')) $('alSearch').value = ''; if ($('alCat')) $('alCat').value = ''; renderAlGroupChips(); renderAlarms(); });
    bind('alMoreBtn', 'click', function () { alState.shown += 60; renderAlarms(); });
    bind('alCsvBtn', 'click', exportAlarmsCsv);
    bind('mcClearBtn', 'click', function () {
      mcState.q = ''; mcState.shown = 80;
      if ($('mcSearch')) $('mcSearch').value = '';
      renderMcList();
    });
    bind('mcMoreBtn', 'click', function () { mcState.shown += 80; renderMcList(); });
    bind('mcCsvBtn', 'click', exportMcodesCsv);
    bind('gcClearBtn', 'click', function () {
      gcState.grp = ''; gcState.q = ''; gcState.diff = '';
      if ($('gcSearch')) $('gcSearch').value = '';
      if ($('gcDiff')) $('gcDiff').value = '';
      renderGcChips();
      renderGcList();
    });
    bind('taCustRefresh', 'click', function () { refreshCustomPreview(); toast('预览已按当前选项更新'); });
    bind('taCustDownloadBtn', 'click', function () { downloadCustomDocx(this); });
    bind('taCustPrintBtn', 'click', function () {
      refreshCustomPreview(true);
      if (curCustomDoc && TW) { TW.printDocHtml(curCustomDoc); toast('已调起打印预览，可在打印机选项中选择「另存为 PDF」'); }
    });
    bind('taReaderPrint', 'click', function () {
      if (curReaderDoc && TW) TW.printDocHtml(curReaderDoc);
    });

    setTimeout(function () {
      const h = (location.hash || '').replace(/^#/, '');
      if (['supTA', 'supManuals', 'supAlarm', 'supMCode', 'supGCode'].indexOf(h) !== -1) {
        document.querySelectorAll('.sup-anchor').forEach(function (x) { x.classList.remove('on'); });
        document.querySelectorAll('.sup-anchor[data-sup-anchor="' + h + '"]').forEach(function (x) { x.classList.add('on'); });
      }
    }, 350);
  }

  window.__openCustomTA = openCustomTA;
  window.__supportOpenVaultPdf = openManualReaderByFile;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSupport);
  } else {
    initSupport();
  }
})(window, document);
