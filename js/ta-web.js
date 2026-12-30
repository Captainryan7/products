/*
 * SIEGLO 技术协议 · 浏览器端渲染、导出与打印适配层（ta-web.js）
 * 依赖：ta-core.js（SIEGLO_TA_CORE）、ta-data.js（SIEGLO_TA_DATA）；docx 库按需懒加载 vendor/docx.iife.js
 */
(function (window) {
  'use strict';

  const TEAL = '0F6B6E';
  const TEAL_DARK = '0B4F52';
  const TEAL_LIGHT = 'EEF7F6';
  const INK = '16232C';
  const BODY = '27343D';
  const MUTED = '5D6B76';
  const BORDER = 'C7D4D8';

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function renderDocHtml(doc) {
    const m = doc.meta || {};
    let h = '';
    h += '<div class="ta-doc" lang="zh-CN">';
    h += '<div class="ta-doc-headbar"><div class="ta-logo-text">SIEGLO<span>纵晟精密</span></div><div class="ta-comp"><b>纵晟（上海）精密机械有限公司</b><small>SIEGLO (SHANGHAI) PRECISION MACHINERY CO., LTD.</small></div></div>';
    h += '<div class="ta-doc-title">数 控 机 床 技 术 协 议</div>';
    h += '<div class="ta-doc-subtitle">' + esc(m.model) + '  ·  ' + esc(m.subTitle) + '</div>';
    h += '<table class="ta-tbl ta-cover"><tbody>';
    (doc.coverRows || []).forEach(r => {
      h += '<tr><th style="width:24%">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>';
    });
    h += '</tbody></table>';

    (doc.chapters || []).forEach(ch => {
      h += '<div class="ta-banner">' + esc(ch.no + '、' + ch.title) + '</div>';
      (ch.blocks || []).forEach(b => {
        if (b.t === 'h3') {
          h += '<h4 class="ta-h4">' + esc(b.text) + '</h4>';
        } else if (b.t === 'p') {
          h += '<p class="ta-p">' + esc(b.text) + '</p>';
        } else if (b.t === 'bullets') {
          h += '<ul class="ta-ul">' + (b.items || []).map(it => '<li>' + esc(it) + '</li>').join('') + '</ul>';
        } else if (b.t === 'cfgline') {
          h += '<div class="ta-cfgline">' + esc(b.text) + '</div>';
        } else if (b.t === 'note') {
          h += '<div class="ta-note' + (b.tone === 'warn' ? ' warn' : '') + '">' + esc(b.text) + '</div>';
        } else if (b.t === 'table') {
          const kind = b.kind || 'param';
          h += '<div class="ta-tbl-wrap"><table class="ta-tbl"><thead><tr>';
          (b.headers || []).forEach((hh, ci) => {
            const w = (b.widths && b.widths[ci]) ? b.widths[ci] : Math.round(100 / (b.headers || []).length);
            h += '<th style="width:' + w + '%">' + esc(hh) + '</th>';
          });
          h += '</tr></thead><tbody>';
          (b.rows || []).forEach(r => {
            h += '<tr>';
            (b.headers || []).forEach((_, ci) => {
              const v = (r && ci < r.length) ? r[ci] : '';
              h += '<td' + ((ci === 0 && (kind === 'param' || kind === 'kv')) || (kind === 'config' && ci === 2) ? ' class="ta-strong"' : '') + '>' + esc(v) + '</td>';
            });
            h += '</tr>';
          });
          h += '</tbody></table></div>';
        }
      });
    });
    h += '<div class="ta-doc-footline">协议编号：' + esc(m.docNo) + ' ｜ 版本：' + esc(m.version)  + ' ｜ 本协议为技术与配置确认文件，商务条款以双方正式合同为准</div>';
    h += '</div>';
    return h;
  }

  let docxLoadingPromise = null;
  function loadDocxLib() {
    if (window.docx && window.docx.Document && window.docx.Packer) return Promise.resolve(window.docx);
    if (docxLoadingPromise) return docxLoadingPromise;
    docxLoadingPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'vendor/docx.iife.js';
      s.async = true;
      s.onload = () => {
        if (window.docx && window.docx.Document) resolve(window.docx);
        else { docxLoadingPromise = null; reject(new Error('docx 组件初始化失败')); }
      };
      s.onerror = () => { docxLoadingPromise = null; reject(new Error('docx 组件加载失败，请检查网络后重试')); };
      (document.head || document.body).appendChild(s);
    });
    return docxLoadingPromise;
  }

  let logoCachePromise = null;
  function getLogoDataUrl() {
    if (logoCachePromise) return logoCachePromise;
    logoCachePromise = new Promise(resolve => {
      try {
        fetch('images/sieglo-logo.png', { cache: 'force-cache' })
          .then(r => (r.ok ? r.blob() : Promise.reject(new Error('logo http'))))
          .then(blob => {
            const fr = new FileReader();
            fr.onload = () => resolve(fr.result || null);
            fr.onerror = () => resolve(null);
            fr.readAsDataURL(blob);
          })
          .catch(() => resolve(null));
      } catch (e) { resolve(null); }
    });
    return logoCachePromise;
  }

  async function buildTADocxBlob(doc) {
    await loadDocxLib();
    const dx = window.docx;
    const m = doc.meta || {};
    const logoUrl = await getLogoDataUrl();
    const PageWidthDxa = 11906;
    const MarginL = 1134, MarginR = 1134;
    const UsableDxa = PageWidthDxa - MarginL - MarginR; // ~9638 dxa

    function run(text, opts) {
      opts = opts || {};
      return new dx.TextRun(Object.assign({
        text: String(text === undefined || text === null ? '' : text),
        font: { ascii: 'Arial', hAnsi: 'Arial', eastAsia: '宋体' },
        size: 20,
        color: BODY
      }, opts));
    }
    function headingRun(text, size, color) {
      return run(text, { font: { ascii: 'Arial', hAnsi: 'Arial', eastAsia: '微软雅黑' }, size: size || 22, bold: true, color: color || TEAL_DARK });
    }
    const noBorderObj = { style: dx.BorderStyle.NIL, size: 0, color: 'FFFFFF' };
    const noBorders = { top: noBorderObj, bottom: noBorderObj, left: noBorderObj, right: noBorderObj, insideHorizontal: noBorderObj, insideVertical: noBorderObj };
    function gridBorders(color, sz) {
      const b = { style: dx.BorderStyle.SINGLE, size: sz || 4, color: color || BORDER };
      return { top: b, bottom: b, left: b, right: b, insideHorizontal: b, insideVertical: b };
    }
    function cellMargins(top, bottom, left, right) {
      return { top: top || 50, bottom: bottom || 50, left: left || 85, right: right || 85 };
    }

    const children = [];

    // Header top table (brand + company)
    let logoChildren;
    if (logoUrl && dx.ImageRun) {
      const base64 = logoUrl.split(',')[1];
      const bin = atob(base64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      logoChildren = [new dx.Paragraph({ children: [new dx.ImageRun({ type: 'png', data: bytes, transformation: { width: 160, height: 48 } })] })];
    } else {
      logoChildren = [new dx.Paragraph({ children: [new dx.TextRun({ text: 'SIEGLO 纵晟精密', bold: true, size: 32, color: TEAL, font: { ascii: 'Arial', eastAsia: '微软雅黑' } })] })];
    }
    children.push(new dx.Table({
      width: { size: 100, type: dx.WidthType.PERCENTAGE },
      borders: noBorders,
      rows: [new dx.TableRow({
        cantSplit: true,
        children: [
          new dx.TableCell({ width: { size: Math.round(UsableDxa * 0.44), type: dx.WidthType.DXA }, margins: cellMargins(0, 40, 0, 0), children: logoChildren }),
          new dx.TableCell({
            width: { size: Math.round(UsableDxa * 0.56), type: dx.WidthType.DXA }, margins: cellMargins(0, 40, 0, 0),
            children: [
              new dx.Paragraph({ alignment: dx.AlignmentType.RIGHT, children: [headingRun('纵晟（上海）精密机械有限公司', 22, INK)] }),
              new dx.Paragraph({ alignment: dx.AlignmentType.RIGHT, children: [run('SIEGLO (SHANGHAI) PRECISION MACHINERY CO., LTD.', { size: 15, color: MUTED })] })
            ]
          })
        ]
      })]
    }));
    children.push(new dx.Paragraph({ alignment: dx.AlignmentType.CENTER, spacing: { before: 200, after: 80 }, keepNext: true, children: [headingRun('数 控 机 床 技 术 协 议', 44, INK)] }));
    children.push(new dx.Paragraph({
      alignment: dx.AlignmentType.CENTER,
      spacing: { after: 200 },
      keepNext: true,
      border: { bottom: { style: dx.BorderStyle.SINGLE, size: 14, color: TEAL, space: 8 } },
      children: [headingRun(m.model + '  ·  ' + m.subTitle, 26, TEAL)]
    }));

    // Cover table
    children.push(new dx.Table({
      width: { size: UsableDxa, type: dx.WidthType.DXA },
      borders: gridBorders(BORDER, 4),
      rows: (doc.coverRows || []).map(r => new dx.TableRow({
        cantSplit: true,
        children: [
          new dx.TableCell({
            width: { size: Math.round(UsableDxa * 0.23), type: dx.WidthType.DXA },
            shading: { fill: TEAL_LIGHT, type: dx.ShadingType.CLEAR, color: 'auto' },
            margins: cellMargins(70, 70, 110, 90), verticalAlign: dx.VerticalAlign.CENTER,
            children: [new dx.Paragraph({ children: [headingRun(r[0], 19, TEAL_DARK)] })]
          }),
          new dx.TableCell({
            width: { size: Math.round(UsableDxa * 0.77), type: dx.WidthType.DXA },
            margins: cellMargins(70, 70, 110, 90), verticalAlign: dx.VerticalAlign.CENTER,
            children: [new dx.Paragraph({ children: [run(r[1], { size: 19, color: INK, bold: true })] })]
          })
        ]
      }))
    }));
    children.push(new dx.Paragraph({ spacing: { after: 60 }, children: [] }));

    function addBanner(text) {
      children.push(new dx.Table({
        width: { size: UsableDxa, type: dx.WidthType.DXA },
        borders: noBorders,
        rows: [new dx.TableRow({
          cantSplit: true,
          children: [new dx.TableCell({
            width: { size: UsableDxa, type: dx.WidthType.DXA },
            shading: { fill: TEAL, type: dx.ShadingType.CLEAR, color: 'auto' },
            margins: cellMargins(85, 85, 140, 120),
            verticalAlign: dx.VerticalAlign.CENTER,
            children: [new dx.Paragraph({ keepNext: true, spacing: { before: 40, after: 40 }, children: [headingRun(text, 23, 'FFFFFF')] })]
          })]
        })]
      }));
      children.push(new dx.Paragraph({ keepNext: true, spacing: { before: 0, after: 40 }, children: [] }));
    }

    function addTableBlock(b) {
      const headers = b.headers || [];
      const rows = b.rows || [];
      const kind = b.kind || 'param';
      const widths = b.widths || headers.map(() => 100 / headers.length);
      const totalW = widths.reduce((a, c) => a + c, 0) || 100;
      function cw(i) { return Math.round(UsableDxa * widths[i] / totalW); }

      const tableRows = [];
      tableRows.push(new dx.TableRow({
        tableHeader: true, cantSplit: true,
        children: headers.map((h, ci) => new dx.TableCell({
          width: { size: cw(ci), type: dx.WidthType.DXA },
          shading: { fill: TEAL_DARK, type: dx.ShadingType.CLEAR, color: 'auto' },
          margins: cellMargins(65, 65, 80, 80), verticalAlign: dx.VerticalAlign.CENTER,
          children: [new dx.Paragraph({ alignment: kind === 'sign' ? dx.AlignmentType.LEFT : dx.AlignmentType.CENTER, spacing: { before: 20, after: 20 }, children: [headingRun(h, 18, 'FFFFFF')] })]
        }))
      }));
      rows.forEach((r, ri) => {
        tableRows.push(new dx.TableRow({
          cantSplit: true,
          children: headers.map((_, ci) => {
            const val = (r && ci < r.length) ? r[ci] : '';
            const isLabel = (ci === 0 && (kind === 'param' || kind === 'kv')) || (kind === 'config' && ci === 2);
            const sh = (ri % 2 === 1 && kind !== 'sign') ? { shading: { fill: 'F5F9FA', type: dx.ShadingType.CLEAR, color: 'auto' } } : {};
            return new dx.TableCell(Object.assign({
              width: { size: cw(ci), type: dx.WidthType.DXA },
              margins: cellMargins(kind === 'sign' ? 110 : 50, kind === 'sign' ? 110 : 50, 85, 85),
              verticalAlign: dx.VerticalAlign.CENTER,
              children: [new dx.Paragraph({ spacing: { before: 10, after: 10, line: 250 }, children: [run(val, { size: 18, bold: isLabel || (kind === 'sign' && ci === 1 && ri === 0), color: isLabel ? '1F313B' : BODY })] })]
            }, sh));
          })
        }));
      });
      children.push(new dx.Table({ width: { size: UsableDxa, type: dx.WidthType.DXA }, borders: gridBorders(BORDER, 4), rows: tableRows }));
      children.push(new dx.Paragraph({ spacing: { after: 60 }, children: [] }));
    }

    (doc.chapters || []).forEach(ch => {
      addBanner(ch.no + '、' + ch.title);
      (ch.blocks || []).forEach(b => {
        if (b.t === 'h3') {
          children.push(new dx.Paragraph({ keepNext: true, spacing: { before: 140, after: 60 }, children: [headingRun(b.text, 21, TEAL_DARK)] }));
        } else if (b.t === 'p') {
          children.push(new dx.Paragraph({ spacing: { line: 300, after: 60 }, indent: { firstLine: 400 }, children: [run(b.text, { size: 20, color: BODY })] }));
        } else if (b.t === 'bullets') {
          (b.items || []).forEach(it => {
            children.push(new dx.Paragraph({
              spacing: { line: 280, after: 40 },
              indent: { left: 280, hanging: 180 },
              children: [headingRun('▪ ', 19, TEAL), run(it, { size: 20, color: BODY })]
            }));
          });
        } else if (b.t === 'cfgline') {
          children.push(new dx.Paragraph({
            keepNext: true, spacing: { before: 40, after: 60, line: 260 }, indent: { left: 120 },
            shading: { fill: TEAL_LIGHT, type: dx.ShadingType.CLEAR, color: 'auto' },
            children: [headingRun(b.text, 18, TEAL_DARK)]
          }));
        } else if (b.t === 'note') {
          const warn = b.tone === 'warn';
          children.push(new dx.Table({
            width: { size: UsableDxa, type: dx.WidthType.DXA },
            borders: {
              top: noBorderObj, right: noBorderObj, bottom: noBorderObj, insideHorizontal: noBorderObj, insideVertical: noBorderObj,
              left: { style: dx.BorderStyle.SINGLE, size: 20, color: warn ? 'D98A0B' : TEAL }
            },
            rows: [new dx.TableRow({
              cantSplit: true,
              children: [new dx.TableCell({
                width: { size: UsableDxa, type: dx.WidthType.DXA },
                shading: { fill: warn ? 'FFF7EA' : 'F1F8F7', type: dx.ShadingType.CLEAR, color: 'auto' },
                margins: cellMargins(70, 70, 130, 110),
                children: [new dx.Paragraph({ spacing: { line: 260 }, children: [run(b.text, { size: 18, color: warn ? '7A4B05' : '1D4E4C' })] })]
              })]
            })]
          }));
          children.push(new dx.Paragraph({ spacing: { after: 60 }, children: [] }));
        } else if (b.t === 'table') {
          addTableBlock(b);
        }
      });
    });

    const wordDoc = new dx.Document({
      creator: 'SIEGLO 纵晟精密',
      title: (m.title || m.model) + ' ' + (m.subTitle || ''),
      description: 'SIEGLO 数控机床技术协议',
      styles: {
        default: {
          document: { run: { font: { ascii: 'Arial', hAnsi: 'Arial', eastAsia: '宋体' }, size: 20, color: BODY } }
        }
      },
      sections: [{
        properties: {
          page: {
            size: { width: PageWidthDxa, height: 16838 },
            margin: { top: 1191, bottom: 1077, left: MarginL, right: MarginR, header: 567, footer: 510 }
          }
        },
        headers: {
          default: new dx.Header({
            children: [new dx.Paragraph({
              border: { bottom: { style: dx.BorderStyle.SINGLE, size: 6, color: TEAL, space: 4 } },
              children: [
                headingRun('SIEGLO 纵晟精密  |  ' + m.model + ' 技术协议', 17, TEAL),
                run('　　' + (m.docNo || ''), { size: 16, color: MUTED })
              ]
            })]
          })
        },
        footers: {
          default: new dx.Footer({
            children: [new dx.Paragraph({
              alignment: dx.AlignmentType.CENTER,
              children: [
                run('纵晟（上海）精密机械有限公司  ·  第 ', { size: 17, color: MUTED, font: { ascii: 'Arial', eastAsia: '微软雅黑' } }),
                new dx.TextRun({ children: [dx.PageNumber.CURRENT], size: 17, color: MUTED }),
                run(' 页', { size: 17, color: MUTED, font: { ascii: 'Arial', eastAsia: '微软雅黑' } })
              ]
            })]
          })
        },
        children: children
      }]
    });

    return dx.Packer.toBlob(wordDoc);
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'document.docx';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 4000);
  }

  const PRINT_STYLES = `
    *{box-sizing:border-box}
    body{margin:0;background:#fff;color:#27343D;font-family:"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;font-size:11pt;line-height:1.65}
    @page{size:A4;margin:17mm 15mm}
    .ta-doc-headbar{display:flex;justify-content:space-between;align-items:center;border-bottom:2.5pt solid #0F6B6E;padding-bottom:8px;margin-bottom:14px}
    .ta-logo-text{font-size:23pt;font-weight:800;letter-spacing:.06em;color:#0F6B6E}
    .ta-logo-text span{font-size:12pt;margin-left:8px;letter-spacing:.1em}
    .ta-comp{text-align:right;font-size:10pt;color:#16232C}
    .ta-comp small{display:block;font-size:7.5pt;color:#5D6B76;margin-top:2px}
    .ta-doc-title{text-align:center;font-size:21pt;font-weight:800;letter-spacing:.12em;color:#16232C;margin:8px 0 4px}
    .ta-doc-subtitle{text-align:center;font-size:13pt;font-weight:700;color:#0F6B6E;margin-bottom:12px}
    .ta-tbl{width:100%;border-collapse:collapse;margin:6px 0 10px;table-layout:fixed}
    .ta-tbl th,.ta-tbl td{border:0.75pt solid #C7D4D8;padding:5px 7px;font-size:9.3pt;vertical-align:middle;word-break:break-word}
    .ta-tbl thead th{background:#0B4F52;color:#fff;font-weight:700;text-align:left;font-size:9.2pt}
    .ta-cover th{background:#EEF7F6;color:#0B4F52;text-align:left;font-weight:700}
    .ta-tbl tbody tr:nth-child(even) td{background:#F7FAFB}
    .ta-tbl td.ta-strong{font-weight:700;color:#16232C}
    thead{display:table-header-group}
    tr{break-inside:avoid;page-break-inside:avoid}
    .ta-banner{background:#0F6B6E;color:#fff;font-weight:700;font-size:12pt;padding:6px 10px;margin:14px 0 7px;break-inside:avoid;break-after:avoid;page-break-after:avoid}
    .ta-h4{font-size:10.8pt;font-weight:700;color:#0B4F52;margin:9px 0 4px;break-after:avoid;page-break-after:avoid}
    .ta-p{margin:0 0 5px;text-indent:2em;font-size:10.2pt;line-height:1.68;text-align:justify}
    .ta-ul{margin:3px 0 7px;padding-left:18px}
    .ta-ul li{font-size:10pt;line-height:1.6;margin-bottom:2px}
    .ta-cfgline{background:#EEF7F6;color:#0B4F52;font-weight:700;font-size:9.2pt;padding:4px 8px;margin:3px 0 5px;break-after:avoid}
    .ta-note{border-left:3pt solid #0F6B6E;background:#F1F8F7;color:#1D4E4C;padding:6px 10px;font-size:9.3pt;margin:5px 0 8px;break-inside:avoid}
    .ta-note.warn{border-left-color:#D98A0B;background:#FFF7EA;color:#7A4B05}
    .ta-doc-footline{border-top:0.75pt solid #C7D4D8;padding-top:6px;margin-top:14px;font-size:8.5pt;color:#5D6B76}
    @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
  `;

  function printDocHtml(doc) {
    const inner = renderDocHtml(doc);
    const fullHtml = '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(doc.meta.model) + '_技术协议</title><style>' + PRINT_STYLES + '</style></head><body>' + inner + '</body></html>';
    const prevFocus = document.activeElement;
    const restoreFocus = () => {
      try {
        if (document.activeElement === iframe) {
          try { window.focus(); } catch (e) {}
          try { if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus({ preventScroll: true }); } catch (e) {}
        }
      } catch (e) {}
    };
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:2px;height:2px;border:0;opacity:0;pointer-events:none';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);
    const idoc = iframe.contentDocument || iframe.contentWindow.document;
    idoc.open();
    idoc.write(fullHtml);
    idoc.close();
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      try { if (iframe.parentNode) iframe.parentNode.removeChild(iframe); } catch (e) {}
      restoreFocus();
    };
    setTimeout(() => {
      try { iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true }); } catch (e) {}
      try {
        iframe.contentWindow.print();
      } catch (e) {
        console.error(e);
      }
      restoreFocus();
      setTimeout(cleanup, 60000);
    }, 320);
  }

  function customFileName(model, marketMode) {
    const tag = marketMode === 'dom_cn' ? 'CUST_CN' : (marketMode === 'dom_std' ? 'CUST_STD' : 'CUST');
    const ascii = String(model).replace(/\s+/g, '_').replace(/[^A-Za-z0-9_+-]/g, '');
    return 'SIEGLO_' + ascii + '_' + tag + '_TA.docx';
  }

  window.SIEGLO_TA_WEB = {
    renderDocHtml, buildTADocxBlob, loadDocxLib, downloadBlob, printDocHtml, customFileName, esc
  };
})(window);
