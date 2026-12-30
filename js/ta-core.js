/*
 * SIEGLO 纵晟精密 · 技术协议核心生成引擎（ta-core.js）
 * 浏览器与 Node 双端共用：同一套输入、同一套输出规范（canonical doc schema）。
 * 约束：
 *  - 不出现价格、成本、客户名、内部料号、内部项目代号、个人手机号、放大器字样或放大器型号；
 *  - 配置表严格跟随传入的 groups；官网核定 modelSpec / table / modelStandards 优先于历史 PDF 源参数；
 *  - 内销规则：dom_cn 切换国产数控系统（SYNTEC / 华中 HNC）及国产配套；dom_std 对 HT/CT 刀塔机执行佳贺卡盘 + 国产油缸（不带检测开关）；
 *  - 交货期仅输出 YYYY//MM//DD 格式；未确认参数写“按技术协议确认”。
 */
(function (root) {
  'use strict';

  const VERSION = 'V2026.12';
  const COMPANY = {
    cn: '纵晟（上海）精密机械有限公司',
    en: 'SIEGLO (SHANGHAI) PRECISION MACHINERY CO., LTD.',
    addr: '上海市金山区山阳镇卫清东路 1888 号 7 幢',
    tel: '+86 21 6067 9978',
    email: 'info@sieglo.com.cn',
    web: 'www.sieglo.com.cn'
  };

  const CNC_IDS = new Set(['cnc', 'cbCnc', 'h20Cnc', 'h23Cnc', 'c5pCnc']);
  const CHUCK_IDS = new Set(['chuckMain', 'chuckSub', 'chuck', 'cbChuck', 'h20Chuck', 'h23Chuck']);
  const TAIL_IDS = new Set(['tailstock', 'cbSub', 'h20Tail', 'h23Tail']);
  const TURRET_IDS = new Set(['turret', 'cbTurret', 'h20Turret', 'h23Turret']);
  const MAG_IDS = new Set(['magazine', 'pmMag', 'c5pMag']);
  const SCALE_IDS = new Set(['scale', 'cbScale', 'c5pScale']);
  const MEASURE_IDS = new Set(['measure', 'cbMeasure', 'c5pMeasure', 'toolsetter']);
  const COOLANT_IDS = new Set(['coolant', 'scCoolantShared', 'c5pCoolant']);
  const CHIP_IDS = new Set(['chip', 'scChipShared', 'c5pChip']);
  const DOOR_IDS = new Set(['door', 'scDoorShared']);

  function tagOf(g) {
    const id = (g && g.id) || '';
    const label = (g && g.label) || '';
    if (CNC_IDS.has(id)) return 'cnc';
    if (CHUCK_IDS.has(id)) return 'chuck';
    if (TAIL_IDS.has(id)) return 'tail';
    if (id === 'yaxis') return 'yaxis';
    if (TURRET_IDS.has(id)) return 'turret';
    if (id === 'lowerTurret') return 'lowerTurret';
    if (MAG_IDS.has(id)) return 'magazine';
    if (id === 'spindle') return label.indexOf('车铣') !== -1 ? 'milling' : 'spindle';
    if (id === 'pmHead' || id === 'cbSpindle' || id === 'h20Spindle' || id === 'h23Spindle' || id === 'c5pSpindle') return 'spindle';
    if (SCALE_IDS.has(id)) return 'scale';
    if (COOLANT_IDS.has(id)) return 'coolant';
    if (id === 'spindleCare') return 'spindleCare';
    if (CHIP_IDS.has(id)) return 'chip';
    if (DOOR_IDS.has(id)) return 'door';
    if (MEASURE_IDS.has(id)) return 'measure';
    if (id === 'structure') return 'structure';
    if (id === 'delivery') return 'delivery';
    if (id === 'panel') return 'panel';
    if (id === 'rotary') return 'rotary';
    if (id === 'head') return 'head';
    if (id === 'pmStroke' || id === 'pmTable' || id === 'variant') return 'capExtra';
    if (id === 'fixture') return 'toolExtra';
    return 'other';
  }

  function cleanText(s) {
    if (s === null || s === undefined) return '';
    let t = String(s);
    t = t.replace(/伺服放大器/g, '伺服驱动系统')
      .replace(/主轴放大器/g, '主轴驱动系统')
      .replace(/放大器/g, '驱动单元');
    t = t.replace(/µm/g, 'μm').replace(/维护成本低/g, '日常维护简便').replace(/维护成本/g, '日常维护工作量');
    t = t.replace(/\barcs\b/gi, '″');
    t = t.replace(/([XYZ]\d)轴/g, '$1 轴');
    t = t.replace(/(\d)-(\d+\s*mm)/g, '$1–$2');
    t = t.replace(/(?<![\d,.])(\d{4,})(?=\s*(?:mm|kg|kW)\b)/g, function(m){ return m.replace(/\B(?=(\d{3})+(?!\d))/g, ','); });
    t = t.replace(/[ \t]{2,}/g, ' ').trim();
    return t;
  }

  function modelAscii(model) {
    return String(model).replace(/\s+/g, '_').replace(/[^A-Za-z0-9_+-]/g, '');
  }
  function agreementFileName(model, kind) {
    return 'downloads/tech-agreements/SIEGLO_' + modelAscii(model) + '_' + (kind === 'std' ? 'Standard' : 'Custom') + '_TA.docx';
  }

  function hasImportCncBrand(t) {
    return /SIEMENS|西门子|FANUC|发那科/i.test(String(t || ''));
  }
  function safeFromText(t, marketMode) {
    if (marketMode === 'dom_cn' && hasImportCncBrand(t)) return '页面原选进口系统方案';
    return cleanText(t);
  }

  function defaultCncText(sid, model, stdCncText) {
    if (stdCncText) return cleanText(stdCncText);
    if (sid === 'cm' || model === 'CM500+') return 'SIEMENS SINUMERIK ONE 数控系统';
    if (sid === 'tc' || sid === 'tcpro' || sid === 'tcplus') return 'SIEMENS SINUMERIK ONE 数控系统（ShopTurn / ShopMill）';
    if (sid === 'vt') return 'SIEMENS / FANUC 数控系统（按功能配置与技术协议选定）';
    if (sid === 'special' && model === 'PM270') return 'SIEMENS ONE 数控系统 · 24 寸触摸屏';
    if (sid === 'special' && model === 'SP200') return 'FANUC / SIEMENS 超精密数控系统（按技术协议选定）';
    return 'FANUC / SIEMENS 数控系统（按技术协议选定）';
  }

  function domesticCncFallback(cnBrand) {
    if (cnBrand === 'HNC') {
      return { v: '华中 HNC 数控系统（国产方案）', d: '国产数控系统 · 配套国产驱动与电机，具体型号按技术协议确认' };
    }
    return { v: '新代 SYNTEC 数控系统（国产方案）', d: '国产数控系统 · 配套国产驱动与电机，具体型号按技术协议确认' };
  }

  /**
   * 应用公司市场规则，返回 { groups, adjustments, flags, cncVal }
   */
  function applyMarketRules(rawGroups, opts) {
    opts = opts || {};
    const marketMode = opts.marketMode || 'export';
    const cnBrand = opts.cnBrand === 'HNC' ? 'HNC' : 'SYNTEC';
    const groups = (rawGroups || []).map(g => ({ id: g.id, label: g.label, v: cleanText(g.v), d: cleanText(g.d || ''), isDelivery: !!g.isDelivery }));
    const adjustments = [];
    const flags = { marketMode, cnBrand, domCn: false, domStdChuckOil: false, injectedCnc: false };

    if (marketMode === 'dom_cn') {
      flags.domCn = true;
      const fallback = domesticCncFallback(cnBrand);
      const cncIdx = groups.findIndex(g => tagOf(g) === 'cnc');
      if (cncIdx !== -1) {
        const old = groups[cncIdx];
        let nv = fallback.v, nd = fallback.d;
        const cands = (opts.cncChoices && opts.cncChoices.length ? opts.cncChoices : ((opts.choicesById && opts.choicesById[old.id]) || []));
        const pat = cnBrand === 'HNC' ? /华中|HNC/i : /SYNTEC|新代/i;
        const hit = cands.find(c => pat.test(c.v) && !/不选配/.test(c.v));
        if (hit) {
          nv = cleanText(hit.v);
          nd = cleanText(hit.d || fallback.d);
          if (hasImportCncBrand(nv)) { nv = fallback.v; nd = fallback.d; }
        }
        groups[cncIdx] = { id: old.id, label: old.label, v: nv, d: nd, isDelivery: false };
        if (old.v !== nv || old.d !== nd) {
          adjustments.push({ label: old.label, from: safeFromText(old.v, marketMode), to: nv, reason: '内销国产数控系统替代规则（2026-12-15）' });
        }
      } else {
        const baseDefCnc = defaultCncText(opts.baseSid || '', opts.baseModel || '', opts.stdCncText || '');
        groups.unshift({ id: 'cncDomRule', label: '数控系统', v: fallback.v, d: fallback.d, isDelivery: false });
        flags.injectedCnc = true;
        adjustments.push({ label: '数控系统', from: safeFromText(baseDefCnc, marketMode), to: fallback.v, reason: '内销一律切换国产数控系统（2026-12-15 规则）' });
      }

      // 光栅尺按国产方案选（已选配光栅尺时替换为国产光栅配套方案；未选配光栅则不强行加装）
      groups.forEach((g, idx) => {
        if (tagOf(g) !== 'scale') return;
        if (/不选配|不含光栅|编码器反馈（标配）/.test(g.v)) return;
        if (/国产/.test(g.v) && !/海德汉|HEIDENHAIN|SIEMENS|西门子|FANUC/i.test(g.v)) return;
        const cands = (opts.choicesById && opts.choicesById[g.id]) || [];
        const domHit = cands.find(c => /国产/.test(c.v) && !/不选配/.test(c.v));
        const oldSummary = /海德汉|HEIDENHAIN|SIEMENS|西门子|FANUC|发那科/i.test(g.v) ? '页面原选光栅测量方案' : g.v;
        if (domHit) {
          groups[idx] = { id: g.id, label: g.label, v: cleanText(domHit.v), d: cleanText(domHit.d || '国产光栅测量反馈方案'), isDelivery: false };
        } else {
          groups[idx] = { id: g.id, label: g.label, v: '全闭环光栅尺测量反馈（国产光栅方案）', d: '国产光栅尺品牌与型号按国产配套方案确认', isDelivery: false };
        }
        adjustments.push({ label: g.label, from: oldSummary, to: groups[idx].v, reason: '内销国产系统配套光栅按国产方案选' });
      });

      // 其余配置项若残留进口系统品牌描述（如驱动/电机说明），替换为国产配套表述
      groups.forEach((g, idx) => {
        if (tagOf(g) === 'cnc') return;
        if (hasImportCncBrand(g.v) || hasImportCncBrand(g.d)) {
          const nv = g.v.replace(/SIEMENS|西门子|FANUC|发那科/gi, '国产配套');
          const nd = g.d.replace(/SIEMENS|西门子|FANUC|发那科/gi, '国产配套');
          if (nv !== g.v) adjustments.push({ label: g.label, from: safeFromText(g.v, marketMode), to: nv, reason: '内销国产配套替换进口品牌字样' });
          groups[idx] = { id: g.id, label: g.label, v: nv, d: nd, isDelivery: g.isDelivery };
        }
      });
    } else if (marketMode === 'dom_std') {
      // 油缸与卡盘规则仅限 HT / CT 刀塔机（2026-12-26 补充）
      const applyChuckOil = (opts.baseSid === 'ht' || opts.baseSid === 'ct');
      if (applyChuckOil) {
        flags.domStdChuckOil = true;
        groups.forEach((g, idx) => {
          if (tagOf(g) !== 'chuck') return;
          const sizeM = g.v.match(/(\d+)\s*寸/);
          const psiM = g.v.match(/ψ\s*(\d+)/) || g.v.match(/Ø\s*(\d+)/);
          let nv = g.v;
          if (!/佳贺/.test(g.v)) {
            nv = sizeM ? ('佳贺 ' + sizeM[1] + ' 寸三爪液压卡盘') : '佳贺 液压三爪卡盘（规格按技术协议确认）';
          }
          let nd = (psiM ? ('卡盘直径参考 ψ' + psiM[1] + ' mm · ') : '') + '配国产油缸（不带检测开关）';
          if (/外置|高速|中空|三爪/.test(g.v) && !/三爪/.test(nv) && /三爪/.test(g.v)) {
            // nv 已含三爪
          }
          if (g.v !== nv || g.d !== nd) {
            groups[idx] = { id: g.id, label: g.label, v: nv, d: nd, isDelivery: false };
            if (g.v !== nv) {
              adjustments.push({ label: g.label, from: cleanText(g.v), to: nv, reason: '内销标准系统卡盘配套规则（2026-12-26）' });
            }
          }
        });
        adjustments.push({ label: '液压回转油缸', from: '标准油缸配套方案', to: '国产油缸（不带检测开关）', reason: '内销标准系统油缸规则（限 HT / CT 刀塔机）' });
      }
    }

    const cncG = groups.find(g => tagOf(g) === 'cnc');
    const cncVal = cncG ? cncG.v : (flags.domCn ? domesticCncFallback(cnBrand).v : defaultCncText(opts.baseSid || '', opts.baseModel || '', opts.stdCncText || ''));
    return { groups, adjustments, flags, cncVal };
  }

  function isNoSelect(s) {
    return /不选配|不含|无需|不配|无第四轴|无转台/.test(String(s || ''));
  }
  function normSlash(s) {
    return String(s || '').replace(/\s*\/\s*/g, ' / ').trim();
  }
  function normParensSpace(s) {
    return String(s || '').replace(/（\s+/g, '（').replace(/\s+）/g, '）');
  }

  function canonKey(k) {
    const map = {
      '主轴扭矩': '主轴最大扭矩',
      '主轴额定功率（参考）': '主轴额定功率',
      '主轴鼻端 / 接口': '主轴鼻端接口',
      '主轴接口': '主轴鼻端接口',
      '刀具刀方尺寸': '车削刀具刀方尺寸',
      '主轴最高转速（参考）': '主轴最高转速',
      '最大车削直径（参考）': '最大车削直径'
    };
    return map[k] || k;
  }

  function paramOrderRank(k) {
    const ranks = [
      /^(最大车削直径|最大加工直径|最大加工长度|最大加工高度|车削直径)/,
      /^(床身上方回转直径|刀架滑座上方回转直径)/,
      /^(主轴间距|主轴鼻端到工作台距离|主轴端面)/,
      /^(工作台尺寸|工作台最大承重|转台规格|五轴结构|工作台与真空装夹)/,
      /^(功能配置)/,
      /^X1 轴行程/, /^X 轴行程/, /^X 轴/,
      /^Y1 轴行程/, /^Y 轴行程/, /^Y 轴配置/, /^Y 轴/,
      /^Z1 轴行程/, /^Z1 \/ Z2/, /^Z 轴行程/,
      /^A 轴行程/, /^B 轴行程/, /^C 轴行程/,
      /^(主轴形式|主轴配置|内置电主轴|主轴箱|电主轴|五轴主轴摆头)/,
      /^(主轴传动形式|主轴结构形式|主轴类型|主轴接口)/,
      /^(主轴鼻端接口)/,
      /^(主轴刀柄接口)/,
      /^(主轴通孔直径|最大棒料通径)/,
      /^(主轴前轴承直径|主轴拉杆内径)/,
      /^(主轴额定功率|主轴功率)/,
      /^(主轴最高转速|主轴转速)/,
      /^(主轴最大扭矩|主轴扭矩)/,
      /^(车铣主轴)/,
      /^(正主轴卡盘|主轴卡盘配置|卡盘|副主轴卡盘|卡盘规格|夹持配置)/,
      /^(第四轴|五轴|转台)/,
      /^(尾座|副主轴与 Y 轴|副主轴鼻端|副主轴最高转速)/,
      /^(B 轴摆角|B 轴|摆角)/,
      /^(行程与加工范围方案)/
    ];
    for (let i = 0; i < ranks.length; i++) {
      if (ranks[i].test(k)) return i;
    }
    return 200;
  }

  function routeTable(k, cat) {
    if (cat === 'acc' || /精度$/.test(k) || /加工精度/.test(k)) return 'B';
    if (cat === 'aux' || /电源|气源|耗气|压缩空气|环境温度|相对湿度|海拔|噪声|净重|外形尺寸|油箱|冷却液箱|液压系统压力|冷却系统|排屑方式/.test(k)) return 'C';
    if (k === '数控系统' || k === '主轴刀柄接口') return k === '数控系统' ? 'B' : 'A';
    if (cat === 'tool' || cat === 'feed' || cat === 'toolExtra' || /刀库|刀塔|刀具|刀方|分度|换刀|快移速度|进给推力/.test(k)) return 'B';
    return 'A';
  }

  function buildParamTables(base, groups, marketFlags, cncValResolved) {
    const rows = new Map();
    const meta = new Map();
    function setRow(k, v, cat, prio) {
      k = canonKey(cleanText(k));
      v = cleanText(v);
      if (!k || !v || /undefined|NaN/.test(v)) return;
      v = normParensSpace(v);
      rows.set(k, v);
      meta.set(k, { cat: cat || 'cap', prio: prio || 10 });
    }
    function hasRow(k) { return rows.has(k); }
    function hasAny(re) {
      for (const k of rows.keys()) if (re.test(k)) return true;
      return false;
    }
    function delRow(k) { rows.delete(k); meta.delete(k); }

    // Helper lookups from active groups
    const byTag = (t) => groups.filter(g => tagOf(g) === t);
    const cncGs = byTag('cnc');
    const spindleGs = byTag('spindle');
    const millingGs = byTag('milling');
    const chuckGs = byTag('chuck');
    const tailGs = byTag('tail');
    const turGs = byTag('turret');
    const magGs = byTag('magazine');
    const yGs = byTag('yaxis');
    const scaleGs = byTag('scale');
    const coolGs = byTag('coolant');
    const chipGs = byTag('chip');
    const structGs = byTag('structure');

    // Selected tail condition
    let hasTailSelected = false, hasSubSelected = false, noTailSelected = false;
    if (tailGs.length) {
      tailGs.forEach(g => {
        const t = g.v + ' ' + (g.d || '');
        if (/无尾座|不选配|不配副主轴|不配.*尾座/.test(g.v) && !/副主轴构型/.test(g.v)) noTailSelected = true;
        if (/副主轴/.test(g.v) && !/无尾座/.test(g.v) && !/^不配副主轴/.test(g.v)) {
          // '副主轴（标配）' -> sub; '副主轴构型（双主轴加工方案）' -> sub
          hasSubSelected = true;
        }
        if (/尾座/.test(g.v) && !/无尾座/.test(g.v) && !/不配.*尾座/.test(g.v)) hasTailSelected = true;
        if (g.id === 'cbSub') {
          if (/副主轴/.test(g.v)) { hasSubSelected = true; noTailSelected = false; }
          if (/伺服尾座/.test(g.v)) { hasTailSelected = true; noTailSelected = false; }
        }
      });
    }
    if (base.model === 'SP200') { hasSubSelected = true; }

    // Y axis selected condition (ht has yaxis group)
    let yEnabled = true;
    if (yGs.length) {
      yEnabled = !yGs.some(g => isNoSelect(g.v) || /不配.*Y/.test(g.v));
    }

    const spindleTextAll = spindleGs.map(g => g.v + ' ' + (g.d || '')).join(' ');

    // 1) Source supplemental rows (priority 10, guarded)
    (base.srcRows || []).forEach(sr => {
      const kind = sr.kind;
      if (kind === 'bore_ht') {
        // HT 主轴孔/轴承/棒料仅在所选主轴形式与源接口匹配时采用
        const n = base.srcNose || '';
        const matchNose = n && (spindleTextAll.indexOf(n) !== -1 || (n === 'FL220h5' && /FL220/.test(spindleTextAll)));
        if (matchNose) setRow(sr.k, sr.v, sr.cat, 10);
        return;
      }
      if (kind === 'ht_power' || kind === 'ht_torque' || kind === 'ht_rpm') {
        // HT 基准动力参数在下方与所选主轴选项合并处理（先占位后覆盖）
        const kk = sr.k.replace('（基准方案）', '');
        const labelSuffix = (kind === 'ht_power' || kind === 'ht_torque') ? '（参考）' : '';
        setRow(kk + labelSuffix, sr.v, 'spindle', 12);
        return;
      }
      if (kind === 'tail') {
        if (hasTailSelected && !noTailSelected) setRow(sr.k + '（参考）', sr.v, 'tail', 10);
        return;
      }
      if (kind === 'src_iface') {
        // VM 源主轴接口（如 BT40）与所选主轴组一致才放入主轴接口，否则由所选主轴组给出
        return;
      }
      if (kind === 'src_if_power' || kind === 'src_if_torque') {
        // 下面检查所选主轴组是否匹配 BT40
        const iface = (base.srcNose || 'BT40').replace(/\s+/g, '');
        const matchIface = spindleGs.some(g => g.v.replace(/\s+/g, '').indexOf(iface) !== -1 || (g.d || '').indexOf(iface) !== -1);
        if (matchIface) setRow(sr.k, sr.v, 'spindle', 15);
        return;
      }
      if (kind === 'tool_dim' && sr.k === '换刀时间（不含主轴松拉刀）') {
        setRow(sr.k, sr.v, 'tool', 10);
        return;
      }
      if (sr.k === '刀塔分度时间（30°，带锁）' || sr.k === '刀塔分度时间（30°，无锁）') {
        if (turGs.length || base.sid === 'ct' || base.sid === 'ctpro' || base.sid === 'ht') setRow(sr.k, sr.v, 'tool', 10);
        return;
      }
      if (sr.k === '车削刀具刀方尺寸') {
        if (turGs.length || base.sid === 'ct' || base.sid === 'ctpro' || base.sid === 'ht') setRow(sr.k, sr.v, 'tool', 10);
        return;
      }
      if (sr.k === '最大刀具长度' || sr.k === '单把刀具最大重量') {
        // 刀库与刀塔都有时避免冲突：仅作参考行标注
        setRow(sr.k + (turGs.length ? '（刀塔参考）' : ''), sr.v, 'tool', 10);
        return;
      }
      // CT 系列 Y 轴行程在未选 Y（仅 ht 有 yaxis 组）不处理；CT 自带 Y 行程
      setRow(sr.k, sr.v, sr.cat, 10);
    });

    // 2) 官网 modelSpec 与 table 核定值（优先级 40 / 50，覆盖源冲突值）
    (base.specRows || []).forEach(([k, v]) => setRow(k, v, null, 40));
    (base.tableRows || []).forEach(([k, v]) => setRow(k, v, null, 50));

    // 源主轴接口（exact 源）与所选主轴不冲突时填入主轴鼻端接口（prio 45）
    if (base.srcNose) {
      const sn = base.srcNose.replace(/\s*\/\s*/g, ' / ');
      if (base.sid !== 'ht' || spindleTextAll.indexOf(base.srcNose) !== -1) {
        setRow('主轴鼻端接口', sn, 'spindle', 45);
      }
    }

    // 修正 CT8/CT10 主轴转速范围重复标签
    if (hasRow('主轴转速范围') && hasRow('主轴最高转速')) delRow('主轴转速范围');
    if (base.sid === 'cm') {
      if (hasRow('转台规格')) delRow('工作台尺寸');
      // CM 工作台尺寸若只有 D... 与转台规格重复，统一显示转台规格
    }

    // 3) 所选配置组动态覆盖（优先级 80）
    // CNC
    cncGs.forEach(g => setRow('数控系统', g.v, 'tool', 85));
    if (cncValResolved) setRow('数控系统', cncValResolved, 'tool', 86);

    // 主轴组（主车削/铣削主轴）
    spindleGs.forEach(g => {
      setRow(g.label === '电主轴' ? '主轴配置（电主轴）' : g.label, g.v, 'spindle', 85);
      const vd = g.v + ' · ' + (g.d || '');
      // kW
      const mkw = vd.match(/(\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?)\s*kW/);
      if (mkw && !/kw/i.test('')) {
        const kv = normSlash(mkw[1]) + ' kW';
        setRow('主轴额定功率', kv, 'spindle', 86);
        delRow('主轴驱动功率（参考）');
      }
      // rpm（优先 d 中“最高 xxx rpm”，否则 v 中第一个 rpm）
      let rpmVal = '';
      const mdr = (g.d || '').match(/最高\s*([\d,]+(?:\s*[–-]\s*[\d,]+)?)\s*rpm/);
      const mvr = g.v.match(/([\d,]+)\s*rpm/);
      if (mdr) rpmVal = mdr[1].replace(/\s*-\s*/, '–') + ' rpm';
      else if (mvr) rpmVal = mvr[1] + ' rpm';
      if (rpmVal) {
        setRow('主轴最高转速', rpmVal, 'spindle', 86);
      }
      // N·m
      const mnm = vd.match(/([\d,]+(?:\s*\/\s*[\d,]+)?)\s*N·m/);
      if (mnm) {
        setRow('主轴最大扭矩', normSlash(mnm[1]) + ' N·m', 'spindle', 86);
        delRow('主轴最大扭矩（参考）');
      }
      // 刀柄接口（HSK / BT / SK / HSK A63 等）
      const msh = vd.match(/\b(HSK[\s-]*A?\d+[A-Z]?|BT\s*\d+|SK\s*\d+)\b/i);
      if (msh) {
        const tok = msh[1].toUpperCase().replace(/\s+/g, msh[1].toUpperCase().startsWith('HSK') ? '' : '');
        setRow('主轴刀柄接口', tok, 'spindle', 86);
      }
      // 主轴鼻端（A2-x 或 FL...）
      const mn = vd.match(/\b(A2-\d+|FL\d+\w*)\b/);
      if (mn && !hasRow('主轴鼻端接口')) {
        // 对 HT 系列按所选主轴形式给出鼻端
        if (base.sid === 'ht') setRow('主轴鼻端接口', mn[1], 'spindle', 85);
      } else if (mn && base.sid === 'ht') {
        setRow('主轴鼻端接口', mn[1], 'spindle', 86);
      }
      // d 中明确写的主轴孔径（如 A2-5 的 Ø52 mm）
      const mb = (g.d || '').match(/主轴孔径\s*(Ø\s*\d+)\s*mm/);
      if (mb) setRow('主轴通孔直径', mb[1].replace(/\s+/g, '') + ' mm', 'spindle', 86);
      const mbar = (g.d || '').match(/Ø(\d+)\s*mm\s*棒料|棒料通过/);
      if (g.d && /Ø\d+/.test(g.d) && /棒料/.test(g.d)) {
        const mbb = g.d.match(/Ø\s*(\d+)\s*mm/);
        if (mbb) setRow('最大棒料通径', 'Ø' + mbb[1] + ' mm', 'spindle', 86);
      }
    });
    // HT 剩余基准行清理：若已写主轴额定功率则删基准参考重复行
    if (hasRow('主轴额定功率')) {
      delRow('主轴驱动功率（参考）');
      if (hasRow('主轴最大扭矩')) delRow('主轴最大扭矩（参考）');
    }

    // 车铣主轴接口
    millingGs.forEach(g => {
      setRow('车铣主轴接口', g.v, 'spindle', 85);
      const mr = g.v.match(/([\d,]+)\s*rpm/);
      if (mr) setRow('车铣主轴最高转速', mr[1] + ' rpm', 'spindle', 84);
    });

    // 卡盘组
    if (chuckGs.length) delRow('卡盘规格');
    chuckGs.forEach(g => {
      const rk = (g.label === '卡盘') ? '主轴卡盘配置' : g.label;
      setRow(rk, g.v, 'spindle', 85);
    });

    // 尾座 / 副主轴组
    tailGs.forEach(g => {
      setRow(g.label, g.v, 'tail', 85);
      if (noTailSelected) {
        // 移除源尾座参数行
        for (const k of Array.from(rows.keys())) {
          if (/尾座套筒行程|尾座最大轴向力/.test(k)) delRow(k);
        }
      }
    });

    // Y 轴组
    yGs.forEach(g => {
      if (yEnabled) {
        setRow('Y 轴配置', g.v, 'cap', 85);
        const my = g.v.match(/(±\s*\d+)\s*mm/);
        if (my) setRow('Y 轴行程', my[1].replace(/\s+/g, '') + ' mm', 'cap', 86);
      } else {
        setRow('Y 轴配置', g.v, 'cap', 85);
        for (const k of Array.from(rows.keys())) {
          if (/^Y\d*\s*轴行程/.test(k) || /^Y\d*\s*轴/.test(k) && k !== 'Y 轴配置') delRow(k);
        }
      }
    });

    // 五轴结构 / 转台、第四轴、铣头
    structGs.forEach(g => {
      setRow(g.label, g.v, 'cap', 86);
      delRow('转台规格');
      const mk = g.v.match(/([\d,]+)\s*kg/);
      if (mk) setRow('工作台最大承重', mk[1] + ' kg', 'cap', 86);
      const md = g.v.match(/D?(\d+×\d+)/);
      if (md) setRow('转台尺寸', md[1] + ' mm', 'cap', 85);
    });
    byTag('rotary').forEach(g => setRow(g.label, g.v, 'cap', 84));
    byTag('head').forEach(g => setRow(g.label, g.v, 'spindle', 84));
    byTag('capExtra').forEach(g => setRow(g.label, g.v, 'cap', 84));

    // 刀库 / 刀塔 / 刀座包组
    magGs.forEach(g => setRow(g.label, g.v, 'tool', 86));
    turGs.forEach(g => setRow(g.label, g.v, 'tool', 86));
    byTag('lowerTurret').forEach(g => {
      if (!isNoSelect(g.v)) setRow(g.label, g.v, 'tool', 85);
    });
    byTag('toolExtra').forEach(g => setRow(g.label, g.v, 'tool', 82));
    // tooling 与 liveholders 组若明确选了动力刀座/刀具包也反映在刀库刀塔参数表
    groups.forEach(g => {
      if ((g.id === 'liveholders' || g.id === 'tooling') && !isNoSelect(g.v)) {
        setRow(g.label, g.v, 'tool', 80);
      }
    });

    // 光栅 / 测量反馈
    scaleGs.forEach(g => setRow('位置测量方式', g.v, 'tool', 86));

    // 冷却与排屑
    coolGs.forEach(g => setRow('冷却系统', g.v, 'aux', 86));
    chipGs.forEach(g => setRow('排屑方式', g.v, 'aux', 86));

    // 主轴功率 / 转速 / 扭矩 若从 selected spindle v/d 得出则替换基准参考行
    if (hasRow('主轴额定功率')) delRow('主轴驱动功率（参考）');
    if (hasRow('主轴最大扭矩')) delRow('主轴最大扭矩（参考）');

    // 4) 精度行（accRows）
    (base.accRows || []).forEach(([k, v]) => {
      if (!yEnabled && /Y/.test(k)) {
        // HT 等 Y 未选时若有 X/Y 行则跳过；X/Z 行不受影响
        return;
      }
      setRow(k, v, 'acc', 30);
    });

    // 5) 诚实占位补全关键项（绝不编造未公开数值）
    const sid = base.sid;
    const mdl = base.model;
    const isTurnFam = (sid === 'tc' || sid === 'tcpro' || sid === 'tcplus' || sid === 'ct' || sid === 'ctpro' || sid === 'ht');
    const isTurnSpecial = (mdl === 'CT8-B' || mdl === 'SP200' || mdl === 'HT20B' || mdl === 'HT23B');
    if (isTurnFam || isTurnSpecial) {
      if (!hasAny(/最大车削直径/)) setRow('最大车削直径', '按技术协议确认', 'cap', 20);
      if (!hasAny(/^(主轴.*(鼻端|接口)|主轴传动形式|主轴结构形式|主轴类型)/)) setRow('主轴鼻端接口', '按所选主轴配置确认', 'spindle', 20);
      if (!hasAny(/^主轴.*功率/)) setRow('主轴驱动功率', '按所选主轴与驱动方案确认', 'spindle', 20);
      if (!hasAny(/^主轴.*转速/)) setRow('主轴最高转速', '按所选主轴方案确认', 'spindle', 20);
    } else if (sid === 'vt') {
      setRow('X / Z 轴行程', hasAny(/行程/) ? rows.get('X / Z 轴行程') || '按机型结构与技术协议确认' : '按机型结构与技术协议确认', 'cap', 20);
      if (!hasAny(/^主轴.*功率/)) setRow('主轴驱动功率', '按主轴电机方案与技术协议确认', 'spindle', 20);
    } else {
      // vm / cm / gmf / PM270 等加工中心类
      if (!hasAny(/工作台尺寸|转台尺寸|五轴结构|转台规格/)) setRow('工作台尺寸', '按技术协议确认', 'cap', 20);
      ['X 轴行程', 'Y 轴行程', 'Z 轴行程'].forEach(ax => {
        if (!hasRow(ax)) setRow(ax, '按技术协议确认', 'cap', 20);
      });
      if (!hasAny(/^主轴.*(刀柄接口|鼻端接口|接口)/)) setRow('主轴刀柄接口', '按技术协议确认', 'spindle', 20);
      if (!hasAny(/^主轴.*功率/)) setRow('主轴驱动功率', '按技术协议确认', 'spindle', 20);
      if (!hasAny(/^主轴.*转速/)) setRow('主轴最高转速', '按技术协议确认', 'spindle', 20);
    }

    // 6) 公用与辅助条件标准行（放在 C 表）
    setRow('供电电源', 'AC 380 V ±10%，50 Hz，三相五线制，保护接地 PE（特殊电压按合同确认）', 'aux', 90);
    setRow('压缩空气气源', '6 bar（0.6 MPa）洁净干燥压缩空气', 'aux', 90);
    setRow('环境温度', mdl === 'SP200' ? '恒温超精密环境，具体温湿度波动要求按专项技术方案确认' : '+15～+35 ℃', 'aux', 90);
    setRow('相对湿度', '≤75%（无凝露）', 'aux', 90);
    setRow('安装海拔', '≤1,000 m', 'aux', 90);

    // 精度为空时给标准精度说明行
    const accKeys = Array.from(rows.keys()).filter(k => /精度/.test(k));
    if (!accKeys.length) {
      setRow('精度验收标准', '按出厂几何精度检验合格证与双方确认验收大纲执行', 'acc', 30);
    }

    const buckets = { A: [], B: [], C: [] };
    for (const [k, v] of rows.entries()) {
      const m = meta.get(k);
      const b = routeTable(k, m ? m.cat : 'cap');
      buckets[b].push([k, v]);
    }
    // 排序：A 按 paramOrderRank；B 先刀库刀塔、再快移推力、再精度、最后数控系统；C 先冷却排屑/油压箱、再外廓电容量、再公用环境
    function sortKeyB(k) {
      if (k === '数控系统') return 900;
      if (/精度|加工精度/.test(k)) return 800;
      if (/快移|推力/.test(k)) return 500;
      return 100;
    }
    function sortKeyC(k) {
      if (/冷却|排屑/.test(k)) return 10;
      if (/液压|油箱|冷却液箱/.test(k)) return 20;
      if (/噪声|净重|外形/.test(k)) return 40;
      if (/电源|供电/.test(k)) return 50;
      if (/压缩空气|环境温度|相对湿度|海拔/.test(k)) return 60;
      return 30;
    }
    buckets.A.sort((a, b) => paramOrderRank(a[0]) - paramOrderRank(b[0]));
    buckets.B.sort((a, b) => sortKeyB(a[0]) - sortKeyB(b[0]) || a[0].localeCompare(b[0], 'zh'));
    buckets.C.sort((a, b) => sortKeyC(a[0]) - sortKeyC(b[0]));

    return [
      { title: '3.1 加工范围、行程与主轴系统', headers: ['参数项目', '技术规格'], widths: [32, 68], rows: buckets.A },
      { title: '3.2 进给驱动、刀库刀塔与精度指标', headers: ['参数项目', '技术规格'], widths: [32, 68], rows: buckets.B },
      { title: '3.3 冷却排屑、公用条件与外廓参考', headers: ['参数项目', '技术规格'], widths: [32, 68], rows: buckets.C }
    ];
  }

  function buildHighlights(base, groups, cncVal, flags) {
    const domCn = flags && flags.domCn;
    const out = [];
    function push(x) {
      x = cleanText(x);
      if (!x || x.length > 130) return;
      if (/undefined|NaN/.test(x)) return;
      if (domCn && (hasImportCncBrand(x) || /HEIDENHAIN|海德汉/i.test(x))) return;
      // 过滤系列范围值（如 520–680 mm / 800–1,550 mm）
      if (/\d[\d,]*\s*–\s*\d[\d,]*\s*(mm|kg|kW)/.test(x) && x.indexOf('主轴扭矩') === -1 && base.sid !== 'tcpro') return;
      if (out.indexOf(x) === -1) out.push(x);
    }
    (base.highlights || []).slice(0, 5).forEach(push);
    groups.forEach(g => {
      const t = tagOf(g);
      if (t === 'structure') push('结构形式：' + g.v);
      if (t === 'spindle' && base.sid !== 'tc' && base.sid !== 'tcpro' && base.sid !== 'tcplus') push('主轴方案：' + g.v);
      if (t === 'magazine' || t === 'turret') push(g.label + '：' + g.v);
    });
    push('数控系统：' + cncVal);
    return out.slice(0, 10);
  }

  function machineFamily(base) {
    const sid = base.sid, m = base.model;
    if (sid === 'tc' || sid === 'tcpro' || sid === 'tcplus') return 'latheMill';
    if (sid === 'ct' || sid === 'ctpro') return 'turning';
    if (sid === 'ht') return 'htTurning';
    if (sid === 'vt') return 'vTurning';
    if (sid === 'cm' || m === 'CM500+') return 'fiveAxis';
    if (sid === 'vm') return 'vmc';
    if (sid === 'gmf') return 'gantry';
    if (m === 'PM270') return 'composite5';
    if (m === 'CT8-B' || m === 'HT20B' || m === 'HT23B') return 'turning';
    if (m === 'SP200') return 'ultraTurning';
    return 'turning';
  }

  function buildTechSections(base, groups, marketResult, opts) {
    const fam = machineFamily(base);
    const mdl = base.model, sid = base.sid;
    const byTag = (t) => groups.filter(g => tagOf(g) === t);
    const firstTag = (t) => byTag(t)[0] || null;
    const secs = [];
    const isHardrail = (mdl === 'CT8-B');
    const isNoSel = (v) => /不选配|标配编码器|不含/.test(v || '');

    function cfgText(gs, prefixLabels) {
      const arr = (Array.isArray(gs) ? gs : [gs]).filter(Boolean).map(g => g.label + '：' + g.v);
      return arr.length ? ('本协议配置：' + arr.join('；')) : '';
    }
    function addSec(title, cfgLine, paras) {
      const cleanParas = (paras || []).map(cleanText).filter(p => p && p.length > 4);
      if (!cleanParas.length && !cfgLine) return;
      secs.push({ title, cfgLine: cleanText(cfgLine || ''), paras: cleanParas });
    }

    // 1. 整机结构与床身
    let bedP = [];
    const hardRailExtra = isHardrail ? ' 导轨面采用高刚性硬轨结构（B = 硬轨），抗振性与承载刚性强，适合重载连续切削。' : '';
    if (isHardrail) {
      bedP.push('整机采用高刚性铸铁斜床身与伺服轴硬轨结构，导轨副经精密加工与耐磨处理，具备优异的吸振性、热稳定性与长期精度保持性，专为重载车削工况设计。');
    } else if (fam === 'latheMill') {
      bedP.push('床身采用高刚性整体铸铁结构，经时效处理消除内应力，具备良好的抗振性与热稳定性，适合多面体复杂零件的一次装夹连续复合加工。');
      if (sid === 'tc' || sid === 'tcpro' || sid === 'tcplus') bedP.push('正、副主轴对置或复合滑台布局（按本机结构构型），配合车铣摆头与进给滑座协同运动，实现车削、铣削、钻孔与攻丝等工序集成。');
    } else if (fam === 'htTurning' || fam === 'turning') {
      bedP.push('床身采用高刚性灰口铸铁整体斜床身结构，排屑顺畅、重心低、刚性好；导轨与传动支承经优化匹配，兼顾高动态响应与重切削稳定性。');
      if (base.highlights.some(h => /HT300/.test(h))) bedP.push('床身材料采用 HT300 灰口铸铁，经充分时效处理，保证长期精度稳定性。');
    } else if (fam === 'vTurning') {
      bedP.push('采用立式车床经典结构布局，由底座床身、立柱与横梁构成高刚性承载框架，工件装夹于立式旋转工作台，适合大型盘类、环类与壳体零件车削。');
    } else if (fam === 'fiveAxis') {
      if (mdl === 'CM500+') bedP.push('采用桥式龙门摇篮五轴结构，主轴与摇篮转台协同运动，床身具备高抗扭刚度与热对称性，适合中小复杂零件的五轴联动加工。');
      else bedP.push('采用高刚性床身与摇篮式五轴转台结构（回转轴形式随所选转台构型），床身经精密铸造与时效处理，为五轴联动加工提供稳定的几何基础。');
    } else if (fam === 'vmc') {
      bedP.push('采用立式加工中心高刚性 C 型床身立柱结构（床身与立柱布局经优化设计），基础铸件经时效处理，保证高速进给与重切削下的结构稳定性。');
    } else if (fam === 'gantry') {
      bedP.push('采用龙门式高刚性框架结构，由床身、双立柱与横梁组成封闭受力框架，滑枕与横梁导轨副支撑主轴进行大行程三轴进给，适合大型模具与结构件加工。');
    } else if (fam === 'composite5') {
      bedP.push('采用龙门移动式五轴结构，移动龙门横梁带动五轴摆头完成三维曲面轨迹运动，床身采用适合复合材料加工的开放式大行程工作台布局。');
    } else {
      bedP.push('采用超精密高刚性床身与热对称结构设计，关键基础件经精密时效与研磨处理，配合恒温工作环境控制，保障亚微米级几何精度。');
    }
    addSec('整机结构与床身', '', bedP);

    // 2. 主轴系统
    const spG = firstTag('spindle');
    const pmHeadG = groups.find(g => g.id === 'pmHead');
    const mainSpG = spG || pmHeadG || null;
    const spDesc = mainSpG ? (mainSpG.v + ' ' + (mainSpG.d || '')) : (base.modelSpec || '') + ' ' + base.highlights.join(' ');
    let spParas = [];
    if (/静压/.test(spDesc) || mdl === 'SP200') {
      spParas.push('主轴采用液体静压主轴结构，通过静压油膜支承主轴回转，实现无机械接触磨损的高精度回转运动，具备极高的回转精度与阻尼特性。');
      if (mdl === 'SP200') spParas.push('静压头架回转精度 < 0.2 μm（官网核定指标），配合整机恒温控制与精密测量反馈，满足超精密车削要求。');
    } else if (/电主轴|内藏/.test(spDesc)) {
      spParas.push('主轴采用内藏式电主轴（主轴电机与主轴一体化集成），结构紧凑、传动链短、振动小、动态响应快，适合高速高精度切削与车铣复合加工。');
      spParas.push('电主轴配备恒温冷却与精密轴承预紧结构，并通过主轴定向（C 轴 / M19 定位）与松拉刀机构实现刀具自动夹紧与松开。');
    } else if (/皮带|FL\d/.test(spDesc) && !/A2-\d+\s*主轴/.test(mainSpG ? mainSpG.v : '')) {
      if (/机械主轴.*减速机|减速机/.test(spDesc)) {
        spParas.push('主轴采用机械主轴配减速机传动方案，兼顾低速大扭矩重切削与常用转速区间性能，适用于大直径余量去除与重载加工。');
      } else {
        spParas.push('主轴采用皮带（同步带 / V 型带）传动主轴箱结构，传动平稳、缓冲吸振性能好，主轴支承由高精密轴承组承担，维护方便且运行可靠性高。');
        if (mainSpG && mainSpG.d) spParas.push('所选主轴方案特性：' + mainSpG.d + '。');
      }
    } else if (/直联|直连/.test(spDesc)) {
      spParas.push('主轴采用直联传动机械主轴，由主轴电机通过联轴器直接驱动主轴旋转，传动刚性好、响应快，配合主轴油冷系统保证长时间加工的温升稳定性。');
    } else if (/机械主轴|A2-/.test(spDesc) || mdl === 'HT20B' || mdl === 'HT23B') {
      spParas.push('主轴采用高刚性机械主轴箱结构，主轴由精密轴承组支承并配液压松拉刀机构（按机型配置），保证重载切削时的刚性与夹持刀柄可靠性。');
      if (mainSpG && mainSpG.d) spParas.push('主轴方案说明：' + mainSpG.d + '。');
    } else {
      spParas.push('主轴系统按所选主轴方案配置高刚性主轴与精密轴承支承，集成主轴定向、松拉刀与冷却接口，满足车削与铣削复合加工要求。');
    }
    spParas.push('主轴功率、转速、扭矩与接口尺寸详见第三章主要技术参数表；具体主轴电机型号与驱动匹配以最终确认的成套方案为准。');
    addSec('主轴系统', cfgText(mainSpG), spParas);

    // 3. 进给驱动与导轨
    let feedParas = [];
    if (isHardrail) {
      feedParas.push('各进给轴由交流伺服电机驱动，经预紧滚珠丝杠传递运动；导轨采用高刚性硬轨结构，接触面进行精密刮研或磨削处理并配自动润滑，具备高刚性、高阻尼与低热变形特性。');
    } else if (fam === 'vTurning' || fam === 'gantry') {
      feedParas.push('进给轴采用交流伺服电机配预紧滚珠丝杠（或重型齿轮齿条按机型结构）驱动，承载导轨采用高刚性滚动导轨副或重型滑动导轨副，满足大负载进给刚性与长行程精度保持要求。');
    } else {
      feedParas.push('进给系统采用交流伺服电机与预紧滚珠丝杠直连驱动，导轨采用高刚性精密直线滚动导轨副（低摩擦、高响应）或重载滚柱导轨副，丝杠两端精密支承并进行预拉伸。');
      feedParas.push('数控系统对各直线轴进行螺距误差补偿与反向间隙补偿（按系统功能配置），确保机床的几何精度、定位精度与轮廓插补精度。');
    }
    const feedNote = '各轴行程、快移速度及推力参数详见主要技术参数表。';
    addSec('进给驱动与导轨系统', cfgText(yGsFilter(groups)), feedParas.concat([feedNote]));

    function yGsFilter(gs) { return gs.filter(g => tagOf(g) === 'yaxis'); }

    // 4. 位置测量与在线检测
    const scaleG = firstTag('scale');
    const measGs = byTag('measure');
    let measParas = [];
    const scaleSel = scaleG && !isNoSel(scaleG.v) && /光栅|闭环/.test(scaleG.v);
    if (scaleSel) {
      measParas.push('本方案选配光栅尺直接位置测量反馈，构成全闭环位置控制系统：光栅尺直接读取移动部件实际位移，消除丝杠热伸长与反向间隙对定位精度的影响。');
      measParas.push('光栅尺配备密封防护壳与压缩空气吹扫保护接口（按配置接入洁净气源），保证测量系统在切削液与油雾环境下长期稳定工作。' + (marketResult.flags.domCn ? '光栅尺按内销国产配套方案选型，品牌型号以最终确认配置为准。' : ''));
    } else {
      measParas.push('直线进给轴位置检测采用伺服电机编码器反馈（半闭环控制），结合精密滚珠丝杠传动与系统螺距误差补偿，满足稳定的定位与重复定位精度要求。');
    }
    const measSel = measGs.filter(g => !isNoSel(g.v) && !/标准配置$/.test(g.v));
    if (measSel.length) {
      measParas.push('在线检测配置：' + measSel.map(g => g.label + '选用「' + g.v + '」').join('；') + '。用于刀具长度/直径补偿或工件在线找正测量，具体使用操作参照随机测量装置使用手册。');
    }
    addSec('位置测量与在线检测', cfgText([scaleG].concat(measGs).filter(Boolean)), measParas);

    // 5. 刀库、刀塔与自动换刀
    const magGs = byTag('magazine');
    const turGs = byTag('turret');
    const ltGs = byTag('lowerTurret');
    let toolParas = [];
    const toolCfgGs = [];
    if (fam === 'vTurning') {
      const tv = groups.find(g => g.id === 'tooling' || g.id === 'variant');
      if (tv) toolCfgGs.push(tv);
      toolParas.push('刀架与刀具配置按所选「' + (tv ? tv.label + '：' + tv.v : '标准刀架配置') + '」执行。刀架转位或自动换刀装置具备机械定位锁紧与到位检测，满足重载车削刀具刚性夹持要求。');
      toolParas.push('刀具夹持刀方尺寸、刀位数与可选动力刀座包详见第三章与第四章配置表。');
    } else if (turGs.length || sid === 'ct' || sid === 'ctpro' || sid === 'ht') {
      const tg = turGs[0];
      if (tg) {
        toolCfgGs.push(tg);
        const ttext = tg.v + ' ' + (tg.d || '');
        const kindWord = /液压/.test(ttext) ? '液压驱动刀塔' : (/伺服/.test(ttext) ? '伺服驱动刀塔' : '数控刀塔');
        const ifaceM = ttext.match(/(BMT\s*\d+|VDI\s*\d+)/i);
        toolParas.push('本方案配置' + kindWord + '，选定规格为「' + tg.v + '」。换刀动作由数控系统 T 指令编程控制，支持自动选刀、双向就近选刀与换刀到位确认。');
        if (ifaceM) toolParas.push('刀塔刀具安装接口为 ' + ifaceM[1].replace(/\s+/g, '') + ' 系列标准接口，动力刀具（如选配动力刀座）由刀塔内置动力轴驱动，实现铣削、钻孔与攻丝复合加工。');
        else toolParas.push('刀塔采用高精度端齿盘或精密分度机构定位锁紧，重复定位刚性好，车削刀具与刀座安装尺寸匹配所选刀塔规格。');
      } else {
        toolParas.push('本机采用伺服动力刀塔进行刀具转位与定位，刀位数量及刀具接口以本协议配置表选定项为准。');
      }
      ltGs.forEach(g => {
        if (!isNoSel(g.v)) {
          toolCfgGs.push(g);
          toolParas.push('下刀塔选配方案：' + g.v + '（' + (g.d || '多通道复合车削') + '），与主刀塔协同实现上下双刀同时加工或缩短非切削辅助时间。');
        }
      });
      const holderG = groups.find(g => g.id === 'liveholders' || g.id === 'tooling');
      if (holderG && !isNoSel(holderG.v) && !/标配|基础/.test(holderG.v)) {
        toolParas.push('刀座与刀具附件选配：' + holderG.label + '选用「' + holderG.v + '」，随箱交付明细按装箱单清点。');
      }
    } else if (magGs.length) {
      magGs.forEach(g => toolCfgGs.push(g));
      magGs.forEach(g => {
        const ttext = g.v + ' ' + (g.d || '');
        const magType = /链式/.test(ttext) ? '链式刀库' : (/盘式|圆盘/.test(ttext) ? '盘式（圆盘）刀库' : '自动换刀刀库');
        toolParas.push('自动换刀系统配置为「' + g.v + '」，采用' + magType + '储刀方式。刀具交换由自动换刀机构在主轴定向停稳、松拉刀确认及安全门联锁满足后自动完成。');
        const ifaceM = ttext.match(/(HSK[\s-]*A?\d+|BT\s*\d+|SK\s*\d+|C6)/i);
        if (ifaceM) toolParas.push('刀库匹配刀柄接口为 ' + ifaceM[1].replace(/\s+/g, '') + '，刀柄与拉钉需采用符合相应标准规格的刀具附件。');
      });
      if (mdl === 'PM270') toolParas.push('刀库含专用锯片拾取工位（可放置 Ø450 mm 规格锯片），满足木材、塑料及复合材料的铣削与锯切复合加工切换需求。');
      if (fam === 'gantry') {
        const headG = firstTag('head');
        if (headG) toolParas.push('铣头 / 附件头配置：' + headG.label + '选用「' + headG.v + '」，用于扩展大型工件侧面、斜面等复合加工能力。');
      }
    } else {
      toolParas.push('刀具与刀座配置按第四章配置方案明细执行；换刀与刀具装夹操作遵守随机操作手册安全规程。');
    }
    addSec('刀库、刀塔与自动换刀系统', cfgText(toolCfgGs), toolParas);

    // 6. 回转轴、B 轴与车铣复合功能（按构型输出）
    let rotTitle = '回转轴与复合加工功能', rotParas = [], rotCfg = '';
    if (fam === 'latheMill') {
      rotCfg = 'B 轴摆角与车铣主轴参数以第三章参数表及所选车铣主轴接口配置为准';
      const mg = firstTag('milling');
      if (mg) rotCfg = cfgText([mg]);
      rotParas.push('本机配备 B 轴车铣摆头与车铣主轴（车铣主轴接口见所选配置「' + (mg ? mg.v : '按配置') + '」），B 轴摆角覆盖 ±120°（按机型核定摆角范围），支持在空间角度定位后进行铣削、钻孔与攻丝，也可进行联动插补加工。');
      rotParas.push('车铣主轴具备主轴定向与 C 轴分度功能，配合正副主轴装夹切换，可在一次装夹条件下完成工件六个面的完整加工，减少二次装夹误差。');
    } else if (fam === 'fiveAxis') {
      const stG = firstTag('structure');
      const sTxt = stG ? stG.v : (base.modelSpec || '');
      const isBC = /^B\s*\/\s*C/.test(sTxt);
      const axisName = isBC ? 'B / C 轴' : 'A / C 轴';
      rotCfg = stG ? cfgText([stG]) : '';
      const driveDesc = /蜗轮蜗杆/.test(sTxt) ? '蜗轮蜗杆机械传动（自锁性好、承载刚度高）' : (/DD|直驱/.test(sTxt) ? 'DD 力矩电机直驱（无机械传动间隙、动态响应快）' : '高精度回转驱动机构');
      rotParas.push('五轴回转进给采用 ' + axisName + ' 摇篮式回转台结构，回转驱动形式为' + driveDesc + '。回转轴角度定位、夹紧与联动控制由数控系统直接管理。');
      rotParas.push('通过 X / Y / Z 三个直线轴与 ' + axisName + ' 两个回转轴的五轴联动（含 RTCP 刀具中心点控制功能，视所选数控系统配置），可实现复杂空间曲面一次装夹连续加工。');
      const rg = firstTag('rotary');
      if (rg) rotParas.push('附加回转轴配置：' + rg.label + '选用「' + rg.v + '」。');
    } else {
      // ct / ctpro / ht / vm / gmf / vt / special
      let extraParas = [];
      const yg = firstTag('yaxis');
      const cbSub = groups.find(g => g.id === 'cbSub');
      if (yg && !isNoSel(yg.v)) {
        extraParas.push('本方案选配插补 Y 轴进给（' + yg.v + '），配合主轴 C 轴分度定位，可进行偏心钻孔、铣平面与轮廓铣削等车铣复合加工。');
        if (yg) rotCfg = cfgText([yg]);
      } else if (cbSub) {
        rotCfg = cfgText([cbSub]);
        extraParas.push('复合构型按所选方案执行：' + cbSub.v + '。通过主轴分度与联动进给实现复杂工序的车铣复合加工。');
      } else if (sid === 'ct' || sid === 'ctpro') {
        rotParas.push('主轴具备 C 轴分度 / 主轴定向功能，配合动力刀塔上的动力刀具可进行端面与圆周面的钻孔、铣槽等复合加工。');
        if (sid === 'ctpro') rotParas.push('本机为双主轴双刀塔车铣构型，正副主轴与上下刀塔协同，可在一台机床上连续完成工件两端车削与复合工序。');
      } else if (sid === 'vm' || sid === 'gmf') {
        const rg = firstTag('rotary');
        if (rg) {
          rotCfg = cfgText([rg]);
          extraParas.push('回转工作台 / 附加轴配置：' + rg.label + '选用「' + rg.v + '」。');
          if (!isNoSel(rg.v)) extraParas.push('回转轴与三直线轴配合，可扩展多面体加工能力，减少装夹次数；具体联动控制功能以所选数控系统软件包为准。');
          else extraParas.push('本方案未选配附加回转工作台（或未启用第四/五轴转台），机床按所选直线轴与主轴功能运行。');
        } else {
          extraParas.push('机床标准三轴联动（X / Y / Z），主轴支持 M19 主轴定向；附加第四轴或五轴转台扩展按第四章所选配置执行。');
        }
      } else if (fam === 'composite5') {
        rotParas.push('五轴摆头实现 A / C 轴大范围回转摆动（摆头摆角与行程参数按本机型核定配置），配合龙门移动结构实现大型三维曲面复材构件的多轴联动加工。');
      } else if (mdl === 'SP200') {
        extraParas.push('本机配置正交 Y 轴（±40 mm）与副主轴协同结构，支持高精度端面、外圆、内孔及复合车削工序，配合主轴精密定向完成精密零件一次装夹加工。');
      } else if (fam === 'htTurning' || fam === 'turning') {
        if (yg && isNoSel(yg.v)) {
          extraParas.push('本方案 Y 轴按「' + yg.v + '」配置，机床以 X / Z 直线轴与主轴车削功能为主，满足高效精密车削需求。');
          rotCfg = cfgText([yg]);
        } else {
          extraParas.push('机床具备主轴定向与数控车削循环控制功能，可完成内外圆、锥面、螺纹、切槽等标准车削工序；附加复合功能按第四章所选配置执行。');
        }
      }
      rotParas = extraParas.concat(rotParas);
    }
    if (rotParas.length || rotCfg) addSec(rotTitle, rotCfg, rotParas);

    // 7. 工件夹紧与卡盘系统
    const ckGs = byTag('chuck');
    if (ckGs.length || fam === 'composite5') {
      let ckParas = [];
      if (fam === 'composite5') {
        const ptG = groups.find(g => g.id === 'pmTable');
        if (ptG) ckParas.push('工件装夹采用所选真空吸附装夹方案：' + ptG.label + '「' + ptG.v + '」，利用真空负压均匀固定复材板材与异形毛坯，装夹变形小、装卸效率高。');
        else ckParas.push('工件装夹采用多横梁真空吸盘矩阵与真空泵组吸附固定，适配大面积复材板材的柔性装夹。');
      } else {
        ckGs.forEach(g => {
          ckParas.push('夹持配置（' + g.label + '）选用「' + g.v + '」' + (g.d ? ('——' + g.d) : '') + '。卡盘夹紧与松开通过液压系统驱动，由操作面板按钮、脚踏开关（按配置）或加工程序 M 功能指令控制。');
        });
        if (marketResult.flags.domStdChuckOil) {
          ckParas.push('液压夹紧油缸按内销配套规则采用国产油缸（不带检测开关），夹紧与松开到位控制逻辑按不带检测开关方案在电气与程序中配套实现。');
        } else if (marketResult.flags.domCn) {
          ckParas.push('液压夹紧配套件按内销国产化配套方案选型，卡盘与油缸具体品牌型号在最终确认配置单中列明。');
        } else {
          ckParas.push('液压卡盘配套旋转油缸及液压管路（拉杆拉管尺寸与卡盘型号匹配），油缸接口与夹紧行程匹配所选卡盘规格；具体品牌与连接尺寸以最终确认配置为准。');
        }
      }
      addSec('工件夹紧与卡盘系统', cfgText(ckGs), ckParas);
    }

    // 8. 尾座与副主轴（仅车削类或配置涉及尾座/副主轴机型输出）
    const hasTailFamily = (fam === 'latheMill' || fam === 'htTurning' || fam === 'turning' || fam === 'ultraTurning' || fam === 'turning');
    if (hasTailFamily || groups.some(g => g.id === 'cbSub')) {
      const tlG = firstTag('tail');
      const tlV = tlG ? tlG.v : '';
      const tlD = tlG ? (tlG.d || '') : '';
      let tailParas = [];
      let noTail = false, hasSub = false, hasTS = false, isServoTS = false;
      if (tlG) {
        if (/无尾座/.test(tlV) && !/副主轴/.test(tlV.replace('无尾座', ''))) {
          // '不配副主轴 / 尾座' 单独再判
        }
        if (/无尾座/.test(tlV) || /不配副主轴/.test(tlD)) {
          noTail = true;
        }
        if (/副主轴/.test(tlV) && !/^无尾座/.test(tlV) && !/无副主轴/.test(tlV)) {
          // TC 的 '副主轴（标配）'；若 tlV 是 '副主轴 + Y 轴构型' 也算
          if (!/尾座/.test(tlV) || /副主轴/.test(tlV.split('（')[0])) hasSub = true;
        }
        if (/尾座/.test(tlV) && !/^无尾座/.test(tlV)) {
          hasTS = true;
          if (/伺服/.test(tlV)) isServoTS = true;
        }
        if (tlG.id === 'cbSub') {
          noTail = false;
          hasSub = /副主轴/.test(tlV);
          hasTS = /伺服尾座/.test(tlV);
          isServoTS = /伺服尾座/.test(tlV);
        }
        if (mdl === 'HT20B' || mdl === 'HT23B') {
          // h20Tail / h23Tail 尾座配置
          hasTS = !/不选配/.test(tlV);
          isServoTS = /伺服/.test(tlV);
        }
      } else if (mdl === 'SP200') {
        hasSub = true;
      }
      if (noTail && !hasSub) {
        tailParas.push('本方案尾座 / 副主轴配置为「' + tlV + '」，即本机未配置尾座顶紧或副主轴接料部件。工件装夹与悬伸长度由工艺方案确定，长轴类零件加工需方应配合适当工装支撑。');
      } else {
        if (hasSub) {
          tailParas.push('本机配置副主轴（对置主轴）单元：' + (tlG ? tlV : '副主轴标配') + '，用于工件自动传递与背面车铣加工，避免二次装夹误差。副主轴夹持、松夹与正副主轴对接由数控程序 M 代码协调控制，副主轴鼻端接口与转速见主要技术参数表或按主轴配套方案确认。');
        }
        if (hasTS && !hasSub) {
          if (isServoTS) tailParas.push('尾座采用伺服电机驱动方案，尾座位置移动与顶紧力控制可通过加工程序设定与伺服调节完成，顶尖规格按所选配置「' + tlV + '」配套。');
          else tailParas.push('尾座采用液压驱动方案（' + tlV + '），套筒伸缩与顶紧动作支持 M 代码编程控制与操作面板点动操作，尾座行程与轴向推力参数详见主要技术参数表（如列出）。');
          tailParas.push('尾座顶尖夹紧、退让与主轴旋转互锁逻辑由数控系统与 PLC 程序联锁保护，防止误动作干涉加工。');
        } else if (hasTS && hasSub) {
          tailParas.push('尾座部件按所选配置「' + tlV + '」配套。');
        }
      }
      addSec('尾座与副主轴配置说明', cfgText(tlG), tailParas);
    }

    // 9. 数控系统、伺服驱动与电气安全
    const cncG = firstTag('cnc');
    const panG = firstTag('panel');
    const cncCfgStr = '数控系统：' + marketResult.cncVal + (panG ? ('；' + panG.label + '：' + panG.v) : '');
    let cncParas = [];
    cncParas.push('本方案采用「' + marketResult.cncVal + '」数控系统，负责各伺服进给轴、主轴、刀库/刀塔及外围辅助动作的集中控制与协调，具备多轴插补、刀具补偿、固定循环与宏程序功能（具体功能包以系统版本配置为准）。');
    if (panG) cncParas.push('人机交互与操作配置按所选「' + panG.v + '」执行（' + (panG.d || '配相应显示与操作面板') + '），机床支持程序编辑、模拟校验、MDI 手动输入与自动循环运行。');
    else cncParas.push('数控操作面板与显示终端按标准配置配套，操作方式符合人体工程学与机床操作安全要求，便于程序编辑、对刀设置与状态监控。');
    if (marketResult.flags.domCn) {
      cncParas.push('驱动器与伺服电机按内销国产化规则配套国产品牌方案，数控系统、驱动器与电机成套匹配调试；具体电机与驱动型号不在本协议中逐一锁定，按双方最终确认的成套配置单执行。');
    } else {
      cncParas.push('伺服驱动系统与电机同平台成套配套，确保各进给轴动态响应、轮廓精度与长期运行稳定性；电机与驱动装置的具体配置按成套方案匹配确认。');
    }
    cncParas.push('整机电气系统采用 AC 380 V、50 Hz 三相五线制供电并设置可靠保护接地 PE。电柜内部元器件布置规范、标识清晰，配置过载、短路保护及电柜温控装置（按所选配置）；现场漏电保护装置由需方按当地电气规范设置并确认兼容性。');
    addSec('数控系统、伺服驱动与电气安全', cncCfgStr, cncParas);

    // 10. 冷却与主轴温控
    const coolG = firstTag('coolant');
    const scG = firstTag('spindleCare');
    let coolParas = [];
    const cv = coolG ? (coolG.v + ' ' + (coolG.d || '')) : '';
    if (/15\s*bar|高压/.test(cv) && !/不选配/.test(cv)) {
      coolParas.push('冷却系统按所选「' + coolG.v + '」配置高压冷却单元，冷却液经多级过滤后输送至刀塔/刀座或主轴中心出水通道（具体出水形式随刀塔与主轴构型），直接冲淋切削点，有效降低切削温度并冲断铁屑。');
    } else if (coolG) {
      coolParas.push('冷却系统按所选「' + coolG.v + '」配置冷却液供给与循环系统（' + (coolG.d || '满足加工区冷却与排屑冲刷需求') + '），通过喷嘴对切削区域进行冷却润滑与冲屑。');
    } else {
      coolParas.push('冷却系统配置标准冷却液泵与多方向可调喷嘴，对加工区进行冷却润滑；冷却泵流量与压力按所选冷却模块规格配套。');
    }
    if (scG) {
      coolParas.push('主轴温控与主轴防护配置：' + scG.label + '选用「' + scG.v + '」' + (scG.d ? ('（' + scG.d + '）') : '') + '。恒温油冷装置（如选）可将主轴温升控制在合理区间，降低热伸长对加工精度的影响。');
    } else if (sid === 'cm' || sid === 'vm') {
      coolParas.push('主轴配备冷却/保护系统（按标配或所选主轴冷却配置），保证主轴长时间高速运转下的温度稳定性。');
    }
    coolParas.push('冷却液箱容积参考参数见主要技术参数表；切削液（冷却液）由需方根据加工工艺自备并定期维护更换。');
    addSec('冷却系统与主轴温控', cfgText([coolG, scG].filter(Boolean)), coolParas);

    // 11. 液压、润滑与气动
    let hyParas = [
      '液压系统由紧凑式液压泵站、控制阀组、过滤器与压力表组成，为卡盘夹紧、刀塔动作、尾座顶紧等液压执行元件提供稳定动力（具体支路数按本机配置的液压执行机构匹配）。系统具备压力调节与过载保护功能。',
      '导轨与丝杠润滑采用集中自动润滑系统，按设定周期对各润滑点定量供油，并配润滑油箱液位监测与故障报警提示，保证运动副良好润滑与使用寿命。',
      '气动系统使用 6 bar（0.6 MPa）洁净干燥压缩空气，用于刀柄松夹吹扫、切削区域吹屑、主轴密封吹气以及光栅尺气密防护（按所选配置接入）。'
    ];
    if (marketResult.flags.domCn) hyParas[0] = '液压系统由液压泵站、控制阀组与过滤器组成，为所选液压执行机构提供稳定动力；相关液压附件按内销国产化配套方案选型。';
    addSec('液压、润滑与气动系统', '', hyParas);

    // 12. 自动排屑与安全防护
    const chipG = firstTag('chip');
    const doorG = firstTag('door');
    let chipParas = [];
    if (chipG && /不选配/.test(chipG.v)) {
      chipParas.push('排屑配置按所选「' + chipG.v + '」执行：本方案未选配自动排屑装置，加工产生的切屑落入床身下部落屑区域后由人工定期清理；如需后续加装排屑器，应提前确认地基空间与接口。');
    } else if (chipG) {
      chipParas.push('自动排屑配置为「' + chipG.v + '」，排屑器布置于机床排屑口下方（或侧向排出位置按布局），将切屑连续输送至集屑小车集中收集，减少人工清理停机时间。');
    } else {
      chipParas.push('排屑方式按所选配置及双方确认的布局方案执行。');
    }
    let guardText = '';
    if (doorG) {
      const dv = doorG.v + ' ' + (doorG.d || '');
      if (/自动门|电动门/.test(dv) && !/不选配/.test(doorG.v)) {
        guardText = '机床采用全封闭钣金防护罩并选配自动防护门（' + doorG.v + '），防护门具备与加工循环及主轴旋转的安全联锁控制与到位确认；' + (doorG.d || '') + '。';
      } else {
        guardText = '防护门配置为「' + doorG.v + '」，与机床安全联锁系统集成；防护罩具备防切削液飞溅与铁屑阻挡功能，并设透明观察窗便于观察加工状态。';
      }
    } else {
      guardText = '机床采用全封闭钣金防护结构，滑动防护门与主轴运行、换刀动作及辅助循环设置安全联锁保护；观察窗采用防飞溅安全玻璃，内设机床工作照明。';
    }
    chipParas.push(guardText);
    chipParas.push('设备安全设计遵循机械电气安全相关规范，急停按钮布置于操作面板及便于触及位置；防护门打开时自动循环按安全逻辑停止，需手动确认后恢复。');
    addSec('自动排屑与安全防护', cfgText([chipG, doorG].filter(Boolean)), chipParas);

    // 13. 其他模块化选配汇总
    const coveredTags = new Set(['cnc', 'spindle', 'milling', 'chuck', 'tail', 'turret', 'lowerTurret', 'magazine', 'yaxis', 'scale', 'measure', 'coolant', 'spindleCare', 'chip', 'door', 'structure', 'delivery', 'panel', 'capExtra']);
    const miscList = [];
    groups.forEach(g => {
      if (g.isDelivery || coveredTags.has(tagOf(g))) return;
      // 跳过已经并入刀塔节的 liveholders / tooling（如已写入则不再重复）
      if (g.id === 'liveholders' || g.id === 'tooling') return;
      if (g.id === 'rotary' || g.id === 'head' || g.id === 'toolExtra') return;
      if (isNoSel(g.v) || /^(标准配置|标配)$/.test(g.v)) return;
      miscList.push(g.label + '：' + g.v);
    });
    const miscParas = miscList.length
      ? ['除上述各主要子系统外，本方案在第四章配置明细中确定的模块化选配与附件包括：' + miscList.join('；') + '。', '上述选配附件由乙方负责随机安装、接线、调试及与数控系统的联机验证；需方在使用前应阅读相应部件的随机使用说明书。']
      : ['除第四章配置方案明细所列的标准与选配项目外，无额外增加的非标模块。如后续双方签署补充技术变更单增加附件，以书面补充文件为准。'];
    addSec('模块化选配与专项附件说明', miscList.length ? ('另选项目数：' + miscList.length + ' 项（详见第四章配置方案明细）') : '', miscParas);

    return secs;
  }

  /**
   * buildPayload(base, rawGroups, opts) -> payload (纯数据，可 JSON 序列化)
   */
  function buildPayload(base, rawGroups, opts) {
    opts = opts || {};
    const mode = opts.mode === 'custom' ? 'custom' : 'std';
    const market = applyMarketRules(rawGroups, {
      marketMode: mode === 'std' ? 'export' : (opts.marketMode || 'export'),
      cnBrand: opts.cnBrand || 'SYNTEC',
      cncChoices: opts.cncChoices || [],
      choicesById: opts.choicesById || {},
      baseSid: base.sid,
      baseModel: base.model,
      stdCncText: base.stdCncText || ''
    });
    const groups = market.groups;
    const model = base.model;

    const docNo = 'SIEGLO-TA-' + modelAscii(model).replace(/\+/g, 'Plus') + '-' + (mode === 'std' ? 'STD' : 'CUS') + '-V2026.12';
    let deliveryDate = '';
    if (mode === 'custom' && opts.deliveryDate) {
      const dd = String(opts.deliveryDate).trim();
      if (/^\d{4}\/\/\d{2}\/\/\d{2}$/.test(dd)) deliveryDate = dd;
    }

    // 用户相对标准默认组的勾选项差异（基于传入的 rawGroups，不是规则调整后的）
    const stdGroups = Array.isArray(opts.stdGroups) ? opts.stdGroups : [];
    const userDiff = [];
    if (mode === 'custom' && stdGroups.length) {
      const stdMap = {};
      stdGroups.forEach(sg => { stdMap[sg.id] = sg; });
      rawGroups.forEach(g => {
        if (g.isDelivery) {
          const sd = stdGroups.find(x => x.isDelivery);
          if (sd && sd.v !== g.v) userDiff.push([g.label, safeFromText(sd.v, market.flags.marketMode), safeFromText(g.v, market.flags.marketMode)]);
          return;
        }
        const sd = stdMap[g.id];
        if (sd && sd.v !== g.v) {
          userDiff.push([g.label, safeFromText(sd.v, market.flags.marketMode), safeFromText(g.v, market.flags.marketMode)]);
        }
      });
    }

    const cncGResolved = groups.find(g => tagOf(g) === 'cnc');
    const cncValFinal = cncGResolved ? cncGResolved.v : (market.cncVal || defaultCncText(base.sid, base.model, base.stdCncText));
    const paramTables = buildParamTables(base, groups, market.flags, cncValFinal);
    const highlights = buildHighlights(base, groups, market.cncVal, market.flags);
    const safeModelSpec = (market.flags.domCn && (hasImportCncBrand(base.modelSpec) || /HEIDENHAIN|海德汉/i.test(base.modelSpec || ''))) ? '' : (base.modelSpec || '');
    const techSections = buildTechSections(base, groups, market, opts);
    const configRows = groups.filter(g => !g.isDelivery).map((g, i) => [String(i + 1), cleanText(g.label), cleanText(g.v), cleanText(g.d || '') || '—']);
    const deliveryG = groups.find(g => g.isDelivery || tagOf(g) === 'delivery');
    const deliveryText = deliveryG ? cleanText(deliveryG.v) : '单机交付';

    return {
      meta: {
        model, sid: base.sid, seriesName: base.seriesName, seriesCode: base.seriesCode, seriesSub: base.seriesSub,
        kind: mode, marketMode: market.flags.marketMode, cnBrand: market.flags.cnBrand,
        docNo, version: VERSION,
        title: model + ' 数控机床技术协议',
        subTitle: mode === 'std' ? '标准配置版（Standard Configuration）' : '选型定制版（Customized Configuration）',
        deliveryDate,
        file: agreementFileName(model, 'std'),
        seriesImg: ''
      },
      coverRows: [
        ['甲方（需方）', '________________________（正式签署时填写）'],
        ['乙方（供方）', COMPANY.cn],
        ['产品名称与型号', base.seriesName + ' · ' + model + '（' + (base.seriesCode || '') + '）'],
        ['协议版本编号', docNo],
        ['计划交货日期', mode === 'custom' && deliveryDate ? deliveryDate : '按双方商务合同约定']
      ],
      modelSpec: cleanText(safeModelSpec),
      brief: cleanText(base.brief || ''),
      highlights,
      paramTables,
      configRows,
      userDiff,
      adjustments: market.adjustments.map(a => ({ label: cleanText(a.label), from: cleanText(a.from), to: cleanText(a.to), reason: cleanText(a.reason) })),
      flags: {
        domCn: market.flags.domCn,
        domStdChuckOil: market.flags.domStdChuckOil,
        injectedCnc: market.flags.injectedCnc,
        marketMode: market.flags.marketMode
      },
      techSections,
      deliveryText,
      inds: Array.isArray(opts.inds) ? opts.inds.map(cleanText).filter(Boolean) : [],
      note: cleanText(opts.note || '')
    };
  }

  function assembleDoc(payload) {
    const m = payload.meta;
    const chapters = [];

    chapters.push({
      no: '一', title: '总则与适用范围',
      blocks: [
        { t: 'p', text: '本技术协议规定了 ' + m.seriesName + ' 旗下 ' + m.model + ' 型数控机床在本方案中的主要技术参数、供货配置、结构与电气技术说明、检验验收、包装运输、安装调试、质量保证及售后服务等技术条款，作为甲乙双方设备制造、交付与验收的技术依据。' },
        { t: 'p', text: m.kind === 'std'
          ? '本文件为标准配置版本，依据公司官方产品资料与标准配置技术文件编制，用于标准方案技术说明与前期技术确认。正式订单执行时，本文件所列标准配置可作为合同附件的基础文本，具体交货期、商务条款及双方书面确认的修改内容以最终签署的技术协议与商务合同为准。'
          : '本文件为根据当前在线选型结果实时生成的定制配置版本，所列配置明细反映了本次方案选定的技术配置组合。本版本在双方代表签字并加盖公章（或合同章）确认后生效，作为设备生产与验收的技术依据；未尽事项以双方商务合同为准。' },
        { t: 'p', text: '乙方保证所供设备为全新、未使用的合格产品，设计制造符合相关国家标准与行业规范；设备的零部件加工、装配、电气成套与出厂检验均按乙方质量管理体系执行。' }
      ]
    });

    const ch2Blocks = [];
    if (payload.brief) ch2Blocks.push({ t: 'p', text: '系列定位：' + payload.brief });
    ch2Blocks.push({ t: 'bullets', items: payload.highlights.slice() });
    if (payload.modelSpec) ch2Blocks.push({ t: 'note', tone: 'info', text: '规格概要：' + payload.modelSpec });
    chapters.push({ no: '二', title: '标准版本技术特点', blocks: ch2Blocks });

    const ch3Blocks = [];
    payload.paramTables.forEach(pt => {
      ch3Blocks.push({ t: 'h3', text: pt.title });
      ch3Blocks.push({ t: 'table', headers: pt.headers, widths: pt.widths, rows: pt.rows, kind: 'param' });
    });
    ch3Blocks.push({ t: 'note', tone: 'info', text: '参数表说明：标注“参考”或“基准方案参考”的项目为标准配置参考基准值，随所选主轴箱、电机、卡盘、刀塔等具体方案配套微调时，以双方最终确认的配置单与正式技术协议为准；未公开的详细外形与安装尺寸以最终确认的方案布置图为准。' });
    chapters.push({ no: '三', title: '主要技术参数', blocks: ch3Blocks });

    const ch4Blocks = [];
    ch4Blocks.push({ t: 'p', text: '以下为本方案确定的供货配置明细。表中所列各项均已纳入本次协议供货范围（含标准项与本次选定的选配件），作为生产备货与出厂核对的依据。' });
    ch4Blocks.push({ t: 'table', headers: ['序号', '配置项目', '选定配置', '技术说明'], widths: [7, 20, 33, 40], rows: payload.configRows, kind: 'config' });
    if (payload.inds.length) ch4Blocks.push({ t: 'p', text: '目标加工行业（参考）：' + payload.inds.join('、') + '。' });
    if (payload.note) ch4Blocks.push({ t: 'note', tone: 'info', text: '需方补充技术要求：' + payload.note + '（补充需求的可实施性与具体参数指标由双方工程师进一步确认，形成书面确认记录后生效。）' });
    if (payload.flags.marketMode === 'dom_cn') {
      ch4Blocks.push({ t: 'note', tone: 'warn', text: '内销国产化规则说明：根据公司内销订单技术规范（2026-12-15 规则），内销订单数控系统采用国产数控系统方案，驱动器、电机及电器附件、光栅尺等按国产配套方案执行；具体品牌型号在双方最终确认的成套配置单中明确。' });
    }
    if (payload.flags.domStdChuckOil) {
      ch4Blocks.push({ t: 'note', tone: 'info', text: '内销标准系统配套说明：按公司油缸与卡盘配套口径，HT / CT 刀塔机内销标准系统方案采用佳贺卡盘配国产油缸（不带检测开关）方案，相关控制逻辑已按此配套。' });
    }
    if (payload.userDiff && payload.userDiff.length) {
      ch4Blocks.push({ t: 'h3', text: '4.1 本方案与标准默认选型的差异说明' });
      ch4Blocks.push({ t: 'table', headers: ['配置项目', '标准默认配置', '本次选定配置'], widths: [22, 39, 39], rows: payload.userDiff.map(r => r.slice(0, 3)), kind: 'diff' });
    }
    if (payload.adjustments && payload.adjustments.length) {
      ch4Blocks.push({ t: 'h3', text: '4.2 配套规则调整明细' });
      ch4Blocks.push({ t: 'table', headers: ['配置项目', '页面原方案', '调整后方案', '调整依据'], widths: [17, 25, 30, 28], rows: payload.adjustments.map(a => [a.label, a.from, a.to, a.reason]), kind: 'adj' });
    }
    chapters.push({ no: '四', title: '配置方案明细', blocks: ch4Blocks });

    const ch5Blocks = [];
    payload.techSections.forEach((ts, idx) => {
      ch5Blocks.push({ t: 'h3', text: '5.' + (idx + 1) + ' ' + ts.title });
      if (ts.cfgLine) ch5Blocks.push({ t: 'cfgline', text: ts.cfgLine });
      ts.paras.forEach(p => ch5Blocks.push({ t: 'p', text: p }));
    });
    chapters.push({ no: '五', title: '机械、电气与控制技术说明', blocks: ch5Blocks });

    chapters.push({
      no: '六', title: '供货范围与随机附件',
      blocks: [
        { t: 'h3', text: '6.1 供货范围与随机附件' },
        { t: 'bullets', items: [
          '机床主机一台（型号：' + m.model + '），含床身、主轴系统、进给机构、刀库/刀塔、液压与冷却系统、全封闭钣金防护及电气控制柜等成套本体结构；',
          '第四章配置方案明细表中所列的全部选定配置与模块化选配项（含数控系统、伺服驱动成套、卡盘、刀库/刀塔、测量、冷却、排屑与附件包等按所选内容交付）；',
          '标准随机附件与工具：地脚紧固件及调整垫铁一套、机床随机标准工具包一套、标准润滑与维护附件（按装箱单）；',
          '易损件与备件：随箱提供出厂标准随机备件包（如保险管、密封圈、过滤芯等，具体种类与数量以装箱单为准）。'
        ] },
        { t: 'h3', text: '6.2 不属乙方供货范围的项目（由需方自备或另行订购）' },
        { t: 'bullets', items: [
          '地基土建施工、基础预埋件混凝土工程及二次灌浆材料（乙方提供地基条件图与参考要求）；',
          '车间配电柜至机床总电源开关之间的进线电缆及外部配电设施；',
          '外部压缩空气站、储气罐、干燥过滤装置及外部压缩空气管路；',
          '切削液（冷却液）及非标专用油品（首注液压油与导轨润滑油按乙方出厂标准加注或按双方约定清单执行）；',
          '加工用工装夹具、非标卡爪、切削刀具与刀柄拉钉（第四章配置明细中已明确列明的随机附件或刀具包除外）；',
          '外部自动上下料装置与产线自动化集成设备（交付方案明确选择交钥匙方案且另有专项清单约定的除外）。'
        ] }
      ]
    });

    chapters.push({
      no: '七', title: '技术资料、包装运输与交货期',
      blocks: [
        { t: 'h3', text: '7.1 随机技术资料（随设备交付，中文版本）' },
        { t: 'bullets', items: [
          '机床使用说明书（含机械结构说明、操作安全规程、日常维护与润滑保养表）；',
          '电气原理图与电气接线图册（含主要元器件清单与接线端子说明）；',
          '所选数控系统操作手册与编程手册（按本次所选数控系统品牌版本配套提供）；',
          '产品合格证明书、装箱单与出厂几何精度检验单；',
          '外购功能部件随机资料（如卡盘、刀库刀塔、排屑器、测量装置等的随机说明书或操作要点资料，按实际装配品牌配套提供）。'
        ] },
        { t: 'h3', text: '7.2 交货期、交付方式与包装运输' },
        { t: 'table', headers: ['项目', '约定内容'], widths: [24, 76], rows: [
          ['交付方案', payload.deliveryText],
          ['计划交货日期', m.deliveryDate || '按双方商务合同约定'],
          ['交货地点与运输方式', '按双方商务合同约定；运输保险与装卸责任划分按合同条款执行'],
          ['包装要求', '满足长途运输防潮、防锈、防震与防碰撞包装要求（具体箱装方式按机型结构与目的地运输条件确定）']
        ], kind: 'kv' },
        { t: 'p', text: '交货期自双方正式合同及本技术协议生效、且需方按合同要求支付预付款并提供全部定制确认信息之日起计算。如因需方变更技术要求或现场基础未按期具备条件导致延期，交货期相应顺延并由双方书面确认。' }
      ]
    });

    const fam = machineFamily({ sid: m.sid, model: m.model });
    const stdItems = [];
    if (fam === 'latheMill' || fam === 'htTurning' || fam === 'turning' || fam === 'ultraTurning') {
      stdItems.push('GB/T 16462.1-2023（卧式数控车床几何精度检验标准中适用条款）；');
    } else if (fam === 'vTurning') {
      stdItems.push('立式车床相关国家与行业检验标准中适用条款（具体几何精度验收项目以双方确认的出厂检验单为准）；');
    } else {
      stdItems.push('GB/T 34880.2-2025（加工中心检验条件中适用条款）；');
    }
    stdItems.push('GB/T 17421.1-1998（数控机床定位精度与重复定位精度检验方法）；');
    stdItems.push('VDI 3441（机床轴定位精度统计检验与评定方法）；');
    if (m.model === 'SP200') stdItems.push('超精密车削专项验收要求：主轴回转精度、工件圆度与表面粗糙度等按双方专项确认的试件与验收大纲执行。');
    stdItems.push('本协议第三章主要技术参数与第四章配置方案明细。');

    chapters.push({
      no: '八', title: '安装、调试与验收',
      blocks: [
        { t: 'h3', text: '8.1 安装前条件准备' },
        { t: 'bullets', items: [
          '需方在设备到货前完成车间地基施工与保养期（按乙方提供的地基条件图施工），车间具备防尘、防振与相对恒温条件；',
          '提供符合本协议要求的 AC 380 V ±10%、50 Hz 三相五线电源与 6 bar 洁净干燥压缩空气接口；',
          '设备就位所需的开箱场地、吊装搬运通道及配合人员由需方按双方合同约定协调准备。'
        ] },
        { t: 'h3', text: '8.2 开箱、就位与调试验收流程' },
        { t: 'p', text: '设备到达交货地点后，甲乙双方共同开箱检查外包装与装箱清单，核对主机、附件与随机资料数量及外观完好情况。设备就位、水平调整、通电通气、参数检查与几何精度复检由乙方或乙方授权服务工程师负责实施（吊装就位配合由需方按合同提供）。' },
        { t: 'p', text: '调试完成后，机床按以下依据进行验收：' },
        { t: 'bullets', items: stdItems },
        { t: 'p', text: '验收分为空运转功能检验、几何与定位精度检验以及切削验证三个环节。切削验证所用典型试件的材质、尺寸与图纸由双方事先确认，试切刀具与切削液由需方提供（或按双方书面约定执行）。各项验收合格后，双方签署《设备安装调试与验收报告》。验收期限、整改程序与异议提出时限按双方商务合同约定执行。' }
      ]
    });

    chapters.push({
      no: '九', title: '质量保证与售后服务',
      blocks: [
        { t: 'bullets', items: [
          '质保期限：保修期限与保修范围以随设备提供的保修卡及双方商务合同约定为准，自设备验收合格之日起按保修条款计算。',
          '保修责任范围：在需方按随机使用说明书正确操作、维护与保养的前提下，因产品设计、制造或装配质量原因造成的故障或损坏，由乙方按保修规定负责维修或更换相关零部件。',
          '不属于免费保修范围的情形：需方违反操作规程使用设备造成的损坏；意外事故、外力撞击、火灾水淹或不可抗力造成的损坏；未经乙方书面授权私自拆卸、改装设备结构、电气系统或数控参数造成的故障；使用非乙方原厂或未经乙方认可的非标配件造成的损坏；易损件正常磨损消耗（具体以随机保修卡《保修范围说明》为准）。',
          '售后服务响应：乙方提供设备使用过程中的远程技术指导与现场维修支持。需方报修时应提供机型、设备编号、故障现象与报警信息，乙方核实后安排远程指导或上门服务；质保期外的服务与差旅、配件费用按乙方服务标准或双方约定执行。',
          '备件供应与技术支持：乙方在设备正常使用周期内持续提供原厂备件供应、维护保养建议及软件/固件技术咨询，保障客户长期稳定生产。',
          '操作与维护培训：在设备安装调试期间，乙方工程师对需方指定的操作工与设备维护人员进行现场基本操作、程序使用、日常点检、安全注意事项及常见报警处理培训。'
        ] },
        { t: 'note', tone: 'info', text: '售后服务联系信息：' + COMPANY.cn + ' ｜ 地址：' + COMPANY.addr + ' ｜ 服务座机：' + COMPANY.tel + ' ｜ 邮箱：' + COMPANY.email + ' ｜ 官网：' + COMPANY.web }
      ]
    });

    chapters.push({
      no: '十', title: '其他约定与协议签署',
      blocks: [
        { t: 'p', text: '1. 本技术协议作为双方商务合同的技术附件，与商务合同正文具有同等效力；当商务合同正文另有明确书面约定时，涉及商务权责条款以合同正文为准，技术条款以双方最后签署确认的技术文件为准。' },
        { t: 'p', text: '2. 乙方在产品持续改进过程中可对非关键局部结构、布局细节或同等档次配套部件进行优化调整，但不得降低本协议约定的主要技术性能指标；凡涉及第四章关键配置项及第三章主要性能参数的变更，须经需方书面确认。' },
        { t: 'p', text: '3. 本协议未尽事宜，由甲乙双方友好协商并签订书面补充协议解决。本协议一式两份，甲乙双方各执一份，自双方代表签字并加盖公章（或合同专用章）之日起生效。' },
        { t: 'h3', text: '签署栏' },
        { t: 'table', headers: ['甲方（需方）', '乙方（供方）'], widths: [50, 50], rows: [
          ['单位名称：__________________________', '单位名称：' + COMPANY.cn],
          ['代表签字：__________________________', '代表签字：__________________________'],
          ['盖章（公章 / 合同章）：', '盖章（公章 / 合同章）：'],
          ['日期：______年____月____日', '日期：______年____月____日']
        ], kind: 'sign' },
        { t: 'p', text: '乙方联系信息：地址：' + COMPANY.addr + ' ｜ 座机：' + COMPANY.tel + ' ｜ 邮箱：' + COMPANY.email + ' ｜ 官网：' + COMPANY.web }
      ]
    });

    // 最终全量清洗校验（所有字符串过 cleanText）
    const doc = { meta: m, coverRows: payload.coverRows, chapters };
    function deepClean(node) {
      if (typeof node === 'string') return cleanText(node);
      if (Array.isArray(node)) return node.map(deepClean);
      if (node && typeof node === 'object') {
        const o = {};
        for (const k of Object.keys(node)) o[k] = deepClean(node[k]);
        return o;
      }
      return node;
    }
    return deepClean(doc);
  }

  function buildDoc(base, rawGroups, opts) {
    return assembleDoc(buildPayload(base, rawGroups, opts));
  }

  const API = {
    VERSION, COMPANY, tagOf, cleanText, modelAscii, agreementFileName,
    applyMarketRules, buildParamTables, buildPayload, assembleDoc, buildDoc, machineFamily
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.SIEGLO_TA_CORE = API;
})(typeof window !== 'undefined' ? window : globalThis);
