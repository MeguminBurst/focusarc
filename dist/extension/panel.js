"use strict";
(() => {
  // src/audit.ts
  function ratio(a, b) {
    const y = (rgb) => rgb.reduce((s, v2, i) => {
      const x = v2 / 255;
      return s + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    }, 0);
    const u = y(a), v = y(b);
    return (Math.max(u, v) + 0.05) / (Math.min(u, v) + 0.05);
  }
  var rules = {
    name: "交互控件缺少名称",
    alt: "图像缺少替代文本属性",
    label: "表单缺少标签",
    target: "引用的元素不存在",
    duplicate: "页面 ID 重复",
    order: "优先级打乱焦点顺序",
    contrast: "文字对比度偏低"
  };
  var fixes = {
    name: "给出可见文字或 aria-label，说明操作目的。",
    alt: "描述图像传达的信息。纯装饰图可用空 alt。",
    label: "用 label 关联表单项，避免只靠占位文字。",
    target: "修正 ARIA 引用或移除失效的 ID。",
    duplicate: "确保 ID 唯一并更新依赖它的引用。",
    order: "移除正数 tabindex，按阅读顺序组织源代码。",
    contrast: "加深前景色或选择更浅的实色背景。"
  };
  var color = (s) => /^rgb\(/.test(s) ? s.match(/\d+/g).map(Number) : null;
  function background(el) {
    let bg = null;
    for (let at = el; at; at = at.parentElement) {
      const st = getComputedStyle(at);
      if (st.opacity !== "1" || st.filter !== "none" || st.mixBlendMode !== "normal") return;
      if (bg) continue;
      if (st.backgroundImage !== "none") return;
      if (st.backgroundColor === "rgba(0, 0, 0, 0)") continue;
      bg = color(st.backgroundColor);
      if (!bg) return;
    }
    return bg ?? [255, 255, 255];
  }
  function inspect(root) {
    const all = [...root.querySelectorAll("*")].filter((n) => n instanceof HTMLElement);
    const ids = /* @__PURE__ */ new Map(), issues = [], order = [];
    let tested = 0, skipped = 0;
    function add(node, key, detail) {
      issues.push({ node, key, detail, fix: fixes[key] });
    }
    for (const n of all)
      if (n.id) {
        if (ids.has(n.id)) add(n, "duplicate", "#" + n.id);
        else ids.set(n.id, n);
      }
    const refs = (n, k) => n.getAttribute(k)?.trim().split(/\s+/).filter(Boolean) ?? [];
    for (const n of all) {
      if (n.closest("[inert],[hidden]") || !n.getClientRects().length || getComputedStyle(n).visibility !== "visible")
        continue;
      const tag = n.localName;
      if (n.tabIndex >= 0 && !n.matches(":disabled")) order.push(n);
      if (n.tabIndex > 0) add(n, "order", 'tabindex="' + n.tabIndex + '"');
      if (n.closest('[aria-hidden="true"]')) continue;
      for (const attr of ["aria-labelledby", "aria-describedby", "aria-controls"]) {
        const bad = refs(n, attr).filter((id) => !ids.has(id));
        if (bad.length) add(n, "target", attr + " → " + bad.join(", "));
      }
      const form = n.matches(
        "select,textarea,input:not([type=hidden],[type=submit],[type=reset],[type=button],[type=image])"
      );
      const control = n.matches(
        "a[href],button,[role=button],[role=link],input[type=button],input[type=image]"
      );
      if (form || control) {
        const text = n.getAttribute("aria-label")?.trim() || refs(n, "aria-labelledby").some((k) => ids.get(k)?.innerText?.trim()) || n.title.trim() || form && [...n.labels ?? []].some((l) => l.innerText.trim()) || control && (n.innerText.trim() || n.querySelector('img[alt]:not([alt=""])') || n.getAttribute("value")?.trim() || n.getAttribute("alt")?.trim());
        if (!text)
          add(
            n,
            form ? "label" : "name",
            tag + " · " + (n.getAttribute("placeholder") || n.id || n.getAttribute("type") || "无名称")
          );
      }
      if (tag === "img" && !n.hasAttribute("alt") && n.getAttribute("role") !== "presentation")
        add(n, "alt", n.id || "img");
      if (n.matches(":disabled,select,textarea,option") || ![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent?.trim()))
        continue;
      const st = getComputedStyle(n), fg = color(st.color), bg = background(n);
      if (!fg || !bg) {
        skipped++;
        continue;
      }
      tested++;
      const px = parseFloat(st.fontSize), min = px >= 24 || px >= 18.6667 && Number(st.fontWeight) >= 700 ? 3 : 4.5;
      const actual = ratio(fg, bg);
      if (actual < min) add(n, "contrast", actual.toFixed(3) + "∶1　建议 ≥ " + min + "∶1");
    }
    order.sort((p, q) => (p.tabIndex || Infinity) - (q.tabIndex || Infinity));
    return { issues, order, tested, skipped };
  }
  var describe = (n) => n.localName + (n.id ? "#" + n.id : "") + " " + (n.getAttribute("aria-label") || n.getAttribute("placeholder") || n.innerText || "").trim().slice(0, 42);

  // src/ui.ts
  var esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");

  // src/panel.ts
  function open() {
    const existing = document.querySelector("focus-arc-panel[data-open]");
    if (existing) {
      existing.dispatchEvent(new Event("focusarc-close"));
      return;
    }
    const host = document.createElement("focus-arc-panel");
    host.setAttribute("data-open", "");
    host.style.cssText = "all:initial!important;position:fixed!important;z-index:2147483647!important;right:14px!important;top:14px!important";
    const root = host.attachShadow({ mode: "closed" });
    const close = () => host.remove();
    host.addEventListener("focusarc-close", close);
    function refresh() {
      const report = inspect(document.body);
      const issueRows = report.issues.map((c) => ({
        node: c.node,
        name: rules[c.key],
        desc: c.detail + " · " + c.fix
      }));
      const focusRows = report.order.map((node, i) => ({
        node,
        name: "Tab " + (i + 1),
        desc: describe(node)
      }));
      function draw(focus = false) {
        const rows = focus ? focusRows : issueRows;
        root.innerHTML = `<style>*{box-sizing:border-box}section{width:min(365px,90vw);max-height:82vh;overflow:auto;background:white;color:#242232;font:14px/1.5 system-ui;border:1px solid #ddd9f2;box-shadow:0 6px 28px #1c133e35;border-radius:16px;padding:14px}h2{font-size:19px;margin:0 auto 0 0}div{display:flex;align-items:center;gap:6px;margin-bottom:8px}button{font:inherit;text-align:left;padding:7px 10px;border-radius:8px;border:none;cursor:pointer;background:#f2effb;color:#44348d}button:hover,button[aria-pressed=true]{background:#4a34ac;color:white}.row{width:100%;background:white;overflow-wrap:anywhere}small{display:block}p{font-size:12px;color:#645e78}</style><section aria-label="FocusArc"><div><h2>◉ FocusArc</h2><button id="refresh">重查</button><button id="close">关闭</button></div><div><button id="issues" aria-pressed="${!focus}">问题 ${issueRows.length}</button><button id="tabs" aria-pressed="${focus}">焦点 ${focusRows.length}</button></div><p>点击定位元素。已测 ${report.tested} 处文字，跳过 ${report.skipped} 处。仅检查主文档。</p>${rows.map((r) => '<button class="row"><b>' + esc(r.name) + "</b><small>" + esc(r.desc) + "</small></button>").join("") || "此列表为空"}</section>`;
        root.getElementById("close").onclick = close;
        root.getElementById("refresh").onclick = refresh;
        root.getElementById("issues").onclick = () => draw();
        root.getElementById("tabs").onclick = () => draw(true);
        root.querySelectorAll(".row").forEach(
          (el, i) => el.onclick = () => {
            const n = rows[i].node;
            if (!n.isConnected) {
              refresh();
              return;
            }
            n.scrollIntoView({ block: "center", inline: "nearest" });
            n.animate([{ outline: "4px solid #ff5419" }, { outline: "4px solid #ff541900" }], {
              duration: 1800
            });
          }
        );
      }
      draw();
    }
    refresh();
    document.body.append(host);
  }
  open();
})();
