import { inspect, describe, rules, type Issue } from './audit.ts'
import { event, starter, sanitized } from './fixtures.ts'
import { save, esc as e } from './ui.ts'
const ui = new Map([...document.querySelectorAll<HTMLElement>('[id]')].map((n) => [n.id, n]))
const $ = (key: string) => ui.get(key)!
const demo = $('example'),
  dlg = $('dialog') as HTMLDialogElement,
  source = $('source') as HTMLTextAreaElement
let report = inspect(demo),
  selected = 0,
  total = 0,
  show = true,
  training = false,
  custom = false
let track: string[] = [],
  original = ''
source.value = starter
function draw() {
  const bounds = demo.parentElement!.getBoundingClientRect()
  $('badges').replaceChildren()
  if (show)
    report.order.forEach((el, i) => {
      const r = el.getBoundingClientRect(),
        dot = document.createElement('b')
      dot.textContent = String(i + 1)
      dot.style.left = r.left - bounds.left - 11 + 'px'
      dot.style.top = r.top - bounds.top - 11 + 'px'
      $('badges').appendChild(dot)
    })
  const el = report.issues[selected]?.node,
    frame = $('outline')
  frame.hidden = !el
  if (!el) return
  const r = el.getBoundingClientRect()
  Object.assign(frame.style, {
    left: r.left - bounds.left - 4 + 'px',
    top: r.top - bounds.top - 4 + 'px',
    width: r.width + 8 + 'px',
    height: r.height + 8 + 'px',
  })
}
function fix({ node: n, key }: Issue) {
  switch (key) {
    case 'name':
      n.setAttribute('aria-label', '收藏本场活动')
      break
    case 'target':
      n.removeAttribute('aria-describedby')
      break
    case 'label':
      n.setAttribute('aria-label', '接收确认信的邮箱')
      break
    case 'order':
      n.removeAttribute('tabindex')
      break
    case 'alt':
      n.setAttribute('alt', '第六期丝网印刷课海报，黑色花瓣围成唱片')
      break
    case 'contrast':
      n.style.color = '#565263'
      break
  }
}
function render(fresh = false) {
  report = inspect(demo)
  if (fresh) {
    total = report.issues.length
    selected = 0
    track = []
    $('trail').textContent = '点「试走 Tab」后按 Tab 键，按 Esc 退出'
  }
  const { issues, order, tested, skipped } = report
  selected = Math.max(0, Math.min(selected, issues.length - 1))
  $('number').textContent = String(issues.length)
  $('mode').textContent = custom ? '02　/　自定义片段' : '01　/　活动报名'
  $('stats').textContent =
    order.length + ' 个焦点　·　' + tested + ' 处文字　·　跳过 ' + skipped + ' 处复杂背景'
  $('issues').innerHTML =
    issues
      .map(
        (c, i) =>
          `<button data-index="${i}" aria-pressed="${i === selected}"><span class="index">${('0' + (i + 1)).slice(-2)}</span><span><b>${rules[c.key]}</b><small>${e(c.detail)}</small></span><span class="push"></span>↗</button>`,
      )
      .join('') || '<div class="clear">✓　本轮未检出问题</div>'
  $('issues')
    .querySelectorAll('button')
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          selected = i
          render()
          $('issues').querySelectorAll('button')[i].focus({ preventScroll: true })
          if (custom) issues[i].node.scrollIntoView({ block: 'nearest' })
        }),
    )
  const issue = issues[selected]
  $('action').innerHTML =
    `<p>${issue ? issue.fix : '建议再用读屏软件检查控件名称与含义。'}</p>` +
    (custom
      ? '<button id="edit">编辑源片段</button>'
      : `<div><button id="fix" ${!issue ? 'disabled' : ''}>应用修复</button> <button id="back" ${issues.length === total ? 'disabled' : ''}>撤回全部</button> <small>${total - issues.length} / ${total} 已修复</small></div>`)
  if (custom) $('action').querySelector('button')!.onclick = () => dlg.showModal()
  else {
    $('action').querySelector<HTMLButtonElement>('#fix')!.onclick = () => {
      fix(issue)
      render()
      $('action').querySelector<HTMLButtonElement>('#fix')?.focus({ preventScroll: true })
    }
    $('action').querySelector<HTMLButtonElement>('#back')!.onclick = reset
  }
  requestAnimationFrame(draw)
}
function reset() {
  custom = false
  demo.className = ''
  demo.innerHTML = event
  render(true)
}
demo.onclick = (ev) => {
  if ((ev.target as HTMLElement).closest('a')) ev.preventDefault()
}
demo.addEventListener('focusin', (ev) => {
  const i = report.order.indexOf(ev.target as HTMLElement)
  if (i >= 0) {
    track.push(String(i + 1))
    $('trail').textContent = track.slice(-12).join('  →  ')
  }
})
const outside = () => [...document.querySelectorAll('button')].filter((b) => !demo.contains(b))
function stopWalk() {
  training = false
  outside().forEach((b) => b.removeAttribute('tabindex'))
  $('start').textContent = '试走 Tab ↗'
}
document.addEventListener('focusin', (ev) => {
  if (training && !demo.contains(ev.target as Node)) stopWalk()
})
$('start').onclick = () => {
  track = []
  if (report.order.length) {
    training = true
    outside().forEach((b) => (b.tabIndex = -1))
    $('start').textContent = 'Esc 退出试走'
  }
  report.order[0]?.focus()
  if (!report.order.length) $('trail').textContent = '没有可用焦点'
}
document.addEventListener('keydown', (ev) => {
  if (training && ev.key === 'Escape') {
    stopWalk()
    $('start').focus()
  }
})
$('toggle').onclick = () => {
  show = !show
  $('toggle').setAttribute('aria-pressed', String(show))
  draw()
}
$('reset').onclick = reset
$('paste').onclick = () => dlg.showModal()
$('cancel').onclick = () => dlg.close()
$('run').onclick = () => {
  try {
    original = source.value
    const tree = sanitized(original)
    demo.replaceChildren(tree)
    custom = true
    demo.className = 'custom'
    dlg.close()
    $('error').textContent = ''
    render(true)
  } catch (e) {
    $('error').textContent = String(e)
  }
}
$('export').onclick = () =>
  save(
    'focusarc.json',
    JSON.stringify(
      {
        context: custom ? 'isolated-fragment' : 'event-demo',
        initial: total,
        remaining: report.issues.map(({ node, ...c }) => ({ ...c, element: describe(node) })),
        order: report.order.map(describe),
        tested: report.tested,
        skipped: report.skipped,
      },
      null,
      2,
    ),
    'application/json',
  )
new ResizeObserver(draw).observe(demo)
window.addEventListener('resize', draw)
reset()
