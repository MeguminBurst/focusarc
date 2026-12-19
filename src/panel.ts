import { inspect, describe, rules } from './audit.ts'
import { esc } from './ui.ts'
function open() {
  const existing = document.querySelector('focus-arc-panel[data-open]')
  if (existing) {
    existing.dispatchEvent(new Event('focusarc-close'))
    return
  }
  const host = document.createElement('focus-arc-panel')
  host.setAttribute('data-open', '')
  host.style.cssText =
    'all:initial!important;position:fixed!important;z-index:2147483647!important;right:14px!important;top:14px!important'
  const root = host.attachShadow({ mode: 'closed' })
  const close = () => host.remove()
  host.addEventListener('focusarc-close', close)
  function refresh() {
    const report = inspect(document.body)
    const issueRows = report.issues.map((c) => ({
      node: c.node,
      name: rules[c.key],
      desc: c.detail + ' · ' + c.fix,
    }))
    const focusRows = report.order.map((node, i) => ({
      node,
      name: 'Tab ' + (i + 1),
      desc: describe(node),
    }))
    function draw(focus = false) {
      const rows = focus ? focusRows : issueRows
      root.innerHTML = `<style>*{box-sizing:border-box}section{width:min(365px,90vw);max-height:82vh;overflow:auto;background:white;color:#242232;font:14px/1.5 system-ui;border:1px solid #ddd9f2;box-shadow:0 6px 28px #1c133e35;border-radius:16px;padding:14px}h2{font-size:19px;margin:0 auto 0 0}div{display:flex;align-items:center;gap:6px;margin-bottom:8px}button{font:inherit;text-align:left;padding:7px 10px;border-radius:8px;border:none;cursor:pointer;background:#f2effb;color:#44348d}button:hover,button[aria-pressed=true]{background:#4a34ac;color:white}.row{width:100%;background:white;overflow-wrap:anywhere}small{display:block}p{font-size:12px;color:#645e78}</style><section aria-label="FocusArc"><div><h2>◉ FocusArc</h2><button id="refresh">重查</button><button id="close">关闭</button></div><div><button id="issues" aria-pressed="${!focus}">问题 ${issueRows.length}</button><button id="tabs" aria-pressed="${focus}">焦点 ${focusRows.length}</button></div><p>点击定位元素。已测 ${report.tested} 处文字，跳过 ${report.skipped} 处。仅检查主文档。</p>${rows.map((r) => '<button class="row"><b>' + esc(r.name) + '</b><small>' + esc(r.desc) + '</small></button>').join('') || '此列表为空'}</section>`
      root.getElementById('close')!.onclick = close
      root.getElementById('refresh')!.onclick = refresh
      root.getElementById('issues')!.onclick = () => draw()
      root.getElementById('tabs')!.onclick = () => draw(true)
      root.querySelectorAll<HTMLButtonElement>('.row').forEach(
        (el, i) =>
          (el.onclick = () => {
            const n = rows[i].node
            if (!n.isConnected) {
              refresh()
              return
            }
            n.scrollIntoView({ block: 'center', inline: 'nearest' })
            n.animate([{ outline: '4px solid #ff5419' }, { outline: '4px solid #ff541900' }], {
              duration: 1800,
            })
          }),
      )
    }
    draw()
  }
  refresh()
  document.body.append(host)
}
open()
