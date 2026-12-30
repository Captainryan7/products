/*
 * SIEGLO 技术支持中心 · 授权访问（客户端加密资料库解锁）
 * 依赖：js/auth-config.js（授权配置）、vault/manifest.js（密文清单）、js/ta-core.js、js/ta-web.js
 * 资料文件与数据统一存放在 vault/ 目录（AES-256-GCM 密文），未登录无法解密。
 */
(function (window, document) {
  'use strict';

  const CFG = window.SIEGLO_AUTH_CFG || null;
  const VAULT = window.SIEGLO_VAULT || null;
  const STORE_KEY = 'sieglo_auth_v1';
  const ROLE_LABELS = (CFG && CFG.roleLabels) || { internal: '内部账号', agent: '代理商账号' };

  const state = {
    unlocked: false,
    role: '',
    roleLabel: '',
    name: '',
    id: '',
    mkBytes: null,
    mkKey: null,
    loading: false
  };

  const fileCache = {};   // path -> Uint8Array（明文）
  const blobUrlCache = {}; // path -> blob url
  let supportLoaded = false;
  let supportLoading = null;
  let pendingCustomTA = false;
  let toastTimer = null;

  function $(id) { return document.getElementById(id); }
  function te(s) { return new TextEncoder().encode(s); }
  function td(u) { return new TextDecoder().decode(u); }
  function b64ToBytes(s) {
    const bin = atob(s);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function bytesToB64(u) {
    let s = '';
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  }
  function normCode(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function escHtml(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(msg) {
    let el = $('authToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'authToast';
      el.className = 'sup-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%, 0)';
    el.style.pointerEvents = 'none';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%, 20px)';
    }, 2600);
  }

  async function deriveKek(code, salt, iter) {
    const base = await crypto.subtle.importKey('raw', te(normCode(code)), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
    );
  }

  async function importMk(bytes) {
    return crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['decrypt']);
  }

  async function decryptBlob(mkKey, buf, aad) {
    const u = new Uint8Array(buf);
    if (u.length < 32 || u[0] !== 0x53 || u[1] !== 0x47 || u[2] !== 0x4c || u[3] !== 0x31) {
      throw new Error('vault blob 格式错误');
    }
    const iv = u.slice(4, 16);
    const ct = u.slice(16);
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv, additionalData: te(aad) }, mkKey, ct);
    return new Uint8Array(pt);
  }

  function readSaved() {
    try {
      const sources = [localStorage.getItem(STORE_KEY), sessionStorage.getItem(STORE_KEY)];
      for (let i = 0; i < sources.length; i++) {
        if (!sources[i]) continue;
        const o = JSON.parse(sources[i]);
        if (!o || !o.mk || !o.role) continue;
        if (o.exp && Date.now() > o.exp) { clearSaved(); continue; }
        return o;
      }
    } catch (e) {}
    return null;
  }
  function clearSaved() {
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
  }
  function saveSaved(acc, mkBytes, remember) {
    const rec = {
      v: 1, id: acc.id, name: acc.name, role: acc.role,
      mk: bytesToB64(mkBytes),
      exp: remember ? (Date.now() + 30 * 24 * 3600 * 1000) : 0
    };
    try {
      if (remember) { sessionStorage.removeItem(STORE_KEY); localStorage.setItem(STORE_KEY, JSON.stringify(rec)); }
      else { localStorage.removeItem(STORE_KEY); sessionStorage.setItem(STORE_KEY, JSON.stringify(rec)); }
    } catch (e) {}
  }

  function setLockedUI(locked) {
    const page = $('page-support');
    if (page) page.classList.toggle('locked', !!locked);
    const lock = $('supLock');
    if (lock) lock.style.display = locked ? '' : 'none';
  }

  function renderAccountBar() {
    const body = $('supBody');
    if (!body) return;
    let bar = $('supAuthBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'supAuthBar';
      bar.className = 'sup-authbar';
      body.insertBefore(bar, body.firstChild);
    }
    bar.innerHTML =
      '<div class="sup-authbar-in">' +
        '<span class="auth-dot"></span>' +
        '<span class="auth-bar-txt">已授权访问</span>' +
        '<span class="auth-bar-name">' + escHtml(state.name || '已授权用户') + '</span>' +
        '<span class="auth-bar-role role-' + escHtml(state.role) + '">' + escHtml(state.roleLabel) + '</span>' +
        '<button type="button" class="auth-bar-out" id="authLogoutBtn">退出登录</button>' +
      '</div>';
    const out = $('authLogoutBtn');
    if (out) out.addEventListener('click', function () { logout(); });
  }

  function evalDataBundle(bundle) {
    if (!bundle || !bundle.ta) throw new Error('support data missing');
    new Function(bundle.ta)();
    new Function(bundle.manuals)();
    new Function(bundle.alarms)();
    new Function(bundle.mcodes)();
    new Function(bundle.gcodes)();
  }

  function loadSupportScript() {
    if (supportLoaded) return Promise.resolve();
    if (supportLoading) return supportLoading;
    supportLoading = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'js/support-page.js';
      s.async = false;
      s.onload = function () { supportLoaded = true; resolve(); };
      s.onerror = function () { supportLoading = null; reject(new Error('support-page.js 加载失败')); };
      document.body.appendChild(s);
    });
    return supportLoading;
  }

  async function activate(mkBytes, acc) {
    if (!VAULT || !VAULT.data) throw new Error('vault manifest missing');
    const mkKey = await importMk(mkBytes);
    const res = await fetch(VAULT.data, { cache: 'no-store' });
    if (!res.ok) throw new Error('资料库加载失败（' + res.status + '）');
    const dataBuf = await res.arrayBuffer();
    const plain = await decryptBlob(mkKey, dataBuf, 'support-data-v1');
    const bundle = JSON.parse(td(plain));
    evalDataBundle(bundle);

    state.unlocked = true;
    state.role = acc.role;
    state.roleLabel = ROLE_LABELS[acc.role] || acc.role;
    state.name = acc.name;
    state.id = acc.id;
    state.mkBytes = mkBytes;
    state.mkKey = mkKey;

    setLockedUI(false);
    renderAccountBar();
    try { await loadSupportScript(); } catch (e) { console.error(e); toast('技术支持组件加载失败，请刷新页面重试'); }

    if (pendingCustomTA) {
      pendingCustomTA = false;
      if (typeof window.__openCustomTA === 'function') {
        setTimeout(function () { try { window.__openCustomTA(); } catch (e) {} }, 60);
      }
    }
    // 若地址带技术支持分区锚点，登录后定位到对应分区
    const h = (location.hash || '').replace(/^#/, '');
    if (['supTA', 'supManuals', 'supAlarm', 'supMCode', 'supGCode'].indexOf(h) !== -1) {
      const target = $(h);
      if (target) setTimeout(function () { try { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 180);
    }
  }

  async function tryUnlock(code, remember, opts) {
    opts = opts || {};
    if (!CFG || !VAULT) return { ok: false, error: '授权配置尚未加载，请刷新页面重试' };
    if (!window.crypto || !window.crypto.subtle) return { ok: false, error: '当前浏览器不支持安全解密，请使用新版 Edge / Chrome 访问' };
    const norm = normCode(code);
    if (norm.length < 12) return { ok: false, error: '授权码格式不正确，请完整输入（如 SGL-XXXX-XXXX-XXXX-XXXX）' };
    if (!CFG.accounts || !CFG.accounts.length) return { ok: false, error: '尚未发放授权码，请联系管理员' };
    const hint = norm.indexOf('SGL') === 0 ? norm.slice(3, 7) : '';
    let candidates = CFG.accounts.filter(function (a) { return a.hint === hint; });
    if (!candidates.length) candidates = CFG.accounts;
    const salt = b64ToBytes(CFG.salt);
    let kek;
    try { kek = await deriveKek(code, salt, CFG.iter); } catch (e) { return { ok: false, error: '授权验证失败，请重试' }; }
    for (let i = 0; i < candidates.length; i++) {
      const acc = candidates[i];
      try {
        const iv = b64ToBytes(acc.iv);
        const ct = b64ToBytes(acc.w);
        const mkBuf = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: iv, additionalData: te('sieglo-auth-v1|' + acc.id + '|' + acc.role) },
          kek, ct
        );
        const mkBytes = new Uint8Array(mkBuf);
        if (mkBytes.length !== 32) continue;
        await activate(mkBytes, acc);
        if (!opts.skipSave) saveSaved(acc, mkBytes, !!remember);
        return { ok: true, acc: acc };
      } catch (e) {
        // 密钥不匹配，继续尝试下一个候选
      }
    }
    return { ok: false, error: '授权码无效或已停用，请核对后重试' };
  }

  function logout() {
    clearSaved();
    // 清掉内存中的明文与 blob，再刷新回锁定状态
    for (const k in blobUrlCache) { try { URL.revokeObjectURL(blobUrlCache[k]); } catch (e) {} }
    try { localStorage.removeItem(STORE_KEY); } catch (e) {}
    window.location.reload();
  }

  /* ---------------- 资料库文件解密下载 ---------------- */
  function mimeOf(path) {
    const p = String(path).toLowerCase();
    if (p.endsWith('.pdf')) return 'application/pdf';
    if (p.endsWith('.docx')) return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (p.endsWith('.xlsx')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (p.endsWith('.pdf')) return 'application/pdf';
    return 'application/octet-stream';
  }

  async function getBytes(path) {
    if (!state.unlocked || !state.mkKey) throw new Error('NOT_UNLOCKED');
    if (fileCache[path]) return fileCache[path];
    const meta = VAULT && VAULT.files && VAULT.files[path];
    if (!meta) throw new Error('文件不在资料库中：' + path);
    const res = await fetch(meta.enc, { cache: 'no-store' });
    if (!res.ok) throw new Error('资料下载失败（' + res.status + '）');
    const buf = await res.arrayBuffer();
    const plain = await decryptBlob(state.mkKey, buf, 'file:' + path);
    fileCache[path] = plain;
    return plain;
  }

  async function getBlobUrl(path) {
    if (blobUrlCache[path]) return blobUrlCache[path];
    const bytes = await getBytes(path);
    const blob = new Blob([bytes], { type: mimeOf(path) });
    const url = URL.createObjectURL(blob);
    blobUrlCache[path] = url;
    return url;
  }

  async function downloadVault(path, fileName) {
    if (!state.unlocked) { toast('请先登录后再下载技术资料'); return; }
    try {
      toast('正在解密并准备下载…');
      const bytes = await getBytes(path);
      const blob = new Blob([bytes], { type: mimeOf(path) });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName || path.split('/').pop();
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
      toast('已开始下载：' + (fileName || path.split('/').pop()));
    } catch (e) {
      console.error(e);
      toast('资料解密下载失败，请刷新页面重新登录后再试');
    }
  }

  /* ---------------- 登录弹窗（任意页面触发） ---------------- */
  function ensureLoginModal() {
    let modal = $('authLoginModal');
    if (modal) return modal;
    modal = document.createElement('div');
    modal.className = 'sup-modal';
    modal.id = 'authLoginModal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-hidden', 'true');
    modal.innerHTML =
      '<div class="sup-modal-card auth-modal-card">' +
        '<div class="sup-modal-h">' +
          '<div class="sup-modal-ht">' +
            '<h3 id="authModalTitle">技术支持中心 · 授权访问</h3>' +
            '<p>此功能需要授权码登录后使用</p>' +
          '</div>' +
          '<button type="button" class="sup-modal-x" id="authModalClose" aria-label="关闭">×</button>' +
        '</div>' +
        '<div class="sup-modal-b">' +
          '<div class="auth-modal-body">' +
            '<div class="sup-lock-icon sm">' +
              '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="10.5" width="16" height="10" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.5" r="1.3" fill="currentColor" stroke="none"/></svg>' +
            '</div>' +
            '<p class="auth-modal-lead" id="authModalLead">输入纵晟技术部发放的授权码，即可解锁技术协议、说明书、报警库与 M / G 代码查询。</p>' +
            '<form id="authModalForm" class="sup-lock-form" autocomplete="off">' +
              '<div class="auth-input-wrap">' +
                '<input id="authMCode" class="auth-code-input" type="password" spellcheck="false" autocomplete="off" autocapitalize="characters" placeholder="授权码（SGL-XXXX-XXXX-XXXX-XXXX）" aria-label="授权码">' +
                '<button type="button" class="auth-eye" id="authMEye">显示</button>' +
              '</div>' +
              '<button type="submit" class="sup-btn sup-btn-p lg" id="authMBtn">验证并进入</button>' +
            '</form>' +
            '<label class="auth-remember"><input type="checkbox" id="authMRemember" checked> <span>记住此设备 30 天（公共电脑请勿勾选）</span></label>' +
            '<div class="auth-msg" id="authMMsg" role="alert"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeLoginModal();
    });
    $('authModalClose').addEventListener('click', closeLoginModal);
    $('authMEye').addEventListener('click', function () {
      const inp = $('authMCode');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      this.textContent = show ? '隐藏' : '显示';
    });
    $('authModalForm').addEventListener('submit', async function (e) {
      e.preventDefault();
      const input = $('authMCode');
      const btn = $('authMBtn');
      const msg = $('authMMsg');
      if (!input.value.trim()) { msg.textContent = '请输入授权码'; msg.className = 'auth-msg err'; input.focus(); return; }
      msg.textContent = '';
      msg.className = 'auth-msg';
      btn.disabled = true;
      const orig = btn.textContent;
      btn.textContent = '正在验证…';
      const r = await tryUnlock(input.value, $('authMRemember').checked, {});
      btn.disabled = false;
      btn.textContent = orig;
      if (r.ok) {
        msg.textContent = '验证通过';
        msg.className = 'auth-msg ok';
        const cb = modal._onSuccess;
        closeLoginModal();
        if (typeof cb === 'function') cb(r.acc);
      } else {
        msg.textContent = r.error || '授权码无效';
        msg.className = 'auth-msg err';
        input.select();
      }
    });
    return modal;
  }

  function openLoginModal(title, lead, onSuccess) {
    const modal = ensureLoginModal();
    if (title) $('authModalTitle').textContent = title;
    if (lead) $('authModalLead').textContent = lead;
    modal._onSuccess = onSuccess || null;
    $('authMCode').value = '';
    $('authMCode').type = 'password';
    $('authMEye').textContent = '显示';
    $('authMMsg').textContent = '';
    $('authMMsg').className = 'auth-msg';
    modal.classList.add('on');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { try { $('authMCode').focus(); } catch (e) {} }, 60);
  }
  function closeLoginModal() {
    const modal = $('authLoginModal');
    if (!modal) return;
    modal.classList.remove('on');
    modal.setAttribute('aria-hidden', 'true');
    modal._onSuccess = null;
    if (!document.querySelectorAll('.sup-modal.on').length) document.body.style.overflow = '';
  }

  /* ---------------- 绑定事件 ---------------- */
  // 1) 技术支持页内的锁定表单
  function bindLockForm() {
    const form = $('supLockForm');
    if (!form) return;
    const input = $('supLockCode');
    const eye = $('supLockEye');
    if (eye) {
      eye.addEventListener('click', function () {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        eye.textContent = show ? '隐藏' : '显示';
      });
    }
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      const msg = $('supLockMsg');
      const btn = $('supLockBtn');
      const code = input.value.trim();
      if (!code) { msg.textContent = '请输入授权码'; msg.className = 'auth-msg err'; input.focus(); return; }
      msg.textContent = '';
      msg.className = 'auth-msg';
      btn.disabled = true;
      const orig = btn.textContent;
      btn.textContent = '正在验证…';
      try {
        const r = await tryUnlock(code, $('supLockRemember') ? $('supLockRemember').checked : true, {});
        btn.disabled = false;
        btn.textContent = orig;
        if (r.ok) {
          msg.textContent = '';
          input.value = '';
          toast('验证通过，欢迎 ' + r.acc.name + '（' + (ROLE_LABELS[r.acc.role] || r.acc.role) + '）');
        } else {
          msg.textContent = r.error || '授权码无效';
          msg.className = 'auth-msg err';
          input.select();
        }
      } catch (err) {
        console.error(err);
        btn.disabled = false;
        btn.textContent = orig;
        msg.textContent = '验证失败，请检查网络后重试';
        msg.className = 'auth-msg err';
      }
    });
  }

  // 2) 全局代理：定制技术协议按钮 / 加密资料下载 / 加密 PDF 阅读 / 登录后才能点的锚点
  document.addEventListener('click', function (e) {
    const customBtn = e.target.closest('[data-open-custom-ta]');
    if (customBtn && !state.unlocked) {
      e.preventDefault();
      e.stopImmediatePropagation();
      openLoginModal('登录后生成定制技术协议', '按当前选型一键生成正式技术协议，需要使用授权码登录后使用。', function () {
        pendingCustomTA = true;
        loadSupportScript().then(function () {
          if (pendingCustomTA) {
            pendingCustomTA = false;
            if (typeof window.__openCustomTA === 'function') setTimeout(function () { try { window.__openCustomTA(); } catch (err) {} }, 60);
          }
        });
      });
      return;
    }

    const dl = e.target.closest('[data-vault-dl]');
    if (dl) {
      e.preventDefault();
      e.stopPropagation();
      if (!state.unlocked) {
        openLoginModal('登录后下载技术资料', '标准技术协议、说明书与报警手册等资料仅向授权用户开放。');
        return;
      }
      downloadVault(dl.getAttribute('data-vault-dl'), dl.getAttribute('data-fname'));
      return;
    }

    const pdf = e.target.closest('[data-vault-pdf]');
    if (pdf) {
      e.preventDefault();
      e.stopPropagation();
      if (!state.unlocked) {
        openLoginModal('登录后查看技术资料', '标准技术协议、说明书与报警手册等资料仅向授权用户开放。');
        return;
      }
      const path = pdf.getAttribute('data-vault-pdf');
      const title = pdf.getAttribute('data-title') || '资料在线阅读';
      if (typeof window.__supportOpenVaultPdf === 'function') {
        window.__supportOpenVaultPdf(path, title);
      } else {
        getBlobUrl(path).then(function (url) { window.open(url, '_blank', 'noopener'); }).catch(function () { toast('资料解密失败'); });
      }
      return;
    }

    const nw = e.target.closest('[data-vault-open]');
    if (nw) {
      e.preventDefault();
      e.stopPropagation();
      if (!state.unlocked) {
        openLoginModal('登录后查看技术资料', '标准技术协议、说明书与报警手册等资料仅向授权用户开放。');
        return;
      }
      const path = nw.getAttribute('data-vault-open');
      let win = null;
      try { win = window.open('about:blank', '_blank'); } catch (err) { win = null; }
      getBlobUrl(path).then(function (url) {
        if (win && !win.closed) {
          try { win.opener = null; win.location.href = url; return; } catch (err) {}
        }
        const a = document.createElement('a');
        a.href = url; a.target = '_blank'; a.rel = 'noopener';
        document.body.appendChild(a); a.click();
        setTimeout(function () { a.remove(); }, 2000);
      }).catch(function (err) {
        console.error(err);
        if (win && !win.closed) { try { win.close(); } catch (e) {} }
        toast('资料解密失败，请刷新页面重新登录后再试');
      });
      return;
    }
  }, true);

  // 3) 未登录时，任何“#supX”锚点都先滚动到锁定登录卡，而不是滚到隐藏内容
  document.addEventListener('click', function (e) {
    if (state.unlocked) return;
    const a = e.target.closest('a[href^="#sup"]');
    if (!a) return;
    // 路由脚本会负责切到技术支持页；这里在切页后把视线带到登录卡
    setTimeout(function () {
      const lock = $('supLock');
      if (lock && lock.style.display !== 'none') {
        try { lock.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (err) {}
        const inp = $('supLockCode');
        if (inp) setTimeout(function () { try { inp.focus({ preventScroll: true }); } catch (err) {} }, 350);
      }
    }, 80);
  });

  // 关闭登录弹窗（仅弹窗自身）
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && $('authLoginModal') && $('authLoginModal').classList.contains('on')) {
      e.stopPropagation();
      closeLoginModal();
    }
  }, true);

  // 4) 启动恢复已记住的登录状态
  async function boot() {
    setLockedUI(!state.unlocked);
    bindLockForm();
    if (!CFG || !VAULT) {
      console.error('[auth] 缺少 auth-config.js / vault/manifest.js');
      const m = $('supLockMsg');
      if (m) { m.textContent = '认证组件尚未加载，请刷新页面重试'; m.className = 'auth-msg err'; }
      return;
    }
    const saved = readSaved();
    if (!saved) return;
    try {
      const mkBytes = b64ToBytes(saved.mk);
      const acc = { id: saved.id, name: saved.name, role: saved.role };
      await activate(mkBytes, acc);
    } catch (err) {
      console.warn('[auth] 本地登录状态已失效：', err && err.message);
      clearSaved();
      setLockedUI(true);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  window.SIEGLO_AUTH = {
    state: state,
    unlock: function (code, remember) { return tryUnlock(code, remember !== false, {}); },
    logout: logout,
    download: downloadVault,
    getBytes: getBytes,
    getBlobUrl: getBlobUrl,
    openLoginModal: openLoginModal,
    isUnlocked: function () { return state.unlocked; }
  };
})(window, document);
