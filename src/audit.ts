export type Rule = 'name' | 'alt' | 'label' | 'target' | 'duplicate' | 'order' | 'contrast'
export type Issue = { key: Rule; node: HTMLElement; detail: string; fix: string }
export function ratio(a: number[], b: number[]) {
  const y = (rgb: number[]) =>
    rgb.reduce((s, v, i) => {
      const x = v / 255
      return s + [0.2126, 0.7152, 0.0722][i] * (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
    }, 0)
  const u = y(a),
    v = y(b)
  return (Math.max(u, v) + 0.05) / (Math.min(u, v) + 0.05)
}
export const rules = {
  name: '交互控件缺少名称',
  alt: '图像缺少替代文本属性',
  label: '表单缺少标签',
  target: '引用的元素不存在',
  duplicate: '页面 ID 重复',
  order: '优先级打乱焦点顺序',
  contrast: '文字对比度偏低',
}
export const fixes = {
  name: '给出可见文字或 aria-label，说明操作目的。',
  alt: '描述图像传达的信息。纯装饰图可用空 alt。',
  label: '用 label 关联表单项，避免只靠占位文字。',
  target: '修正 ARIA 引用或移除失效的 ID。',
  duplicate: '确保 ID 唯一并更新依赖它的引用。',
  order: '移除正数 tabindex，按阅读顺序组织源代码。',
  contrast: '加深前景色或选择更浅的实色背景。',
}
const color = (s: string) => (/^rgb\(/.test(s) ? s.match(/\d+/g)!.map(Number) : null)
function background(el: HTMLElement) {
  let bg = null
  for (let at: HTMLElement | null = el; at; at = at.parentElement) {
    const st = getComputedStyle(at)
    if (st.opacity !== '1' || st.filter !== 'none' || st.mixBlendMode !== 'normal') return
    if (bg) continue
    if (st.backgroundImage !== 'none') return
    if (st.backgroundColor === 'rgba(0, 0, 0, 0)') continue
    bg = color(st.backgroundColor)
    if (!bg) return
  }
  return bg ?? [255, 255, 255]
}
export function inspect(root: HTMLElement) {
  const all = [...root.querySelectorAll<HTMLElement>('*')].filter((n) => n instanceof HTMLElement)
  const ids = new Map<string, HTMLElement>(),
    issues: Issue[] = [],
    order: HTMLElement[] = []
  let tested = 0,
    skipped = 0
  function add(node: HTMLElement, key: Rule, detail: string) {
    issues.push({ node, key, detail, fix: fixes[key] })
  }
  for (const n of all)
    if (n.id) {
      if (ids.has(n.id)) add(n, 'duplicate', '#' + n.id)
      else ids.set(n.id, n)
    }
  const refs = (n: HTMLElement, k: string) =>
    n.getAttribute(k)?.trim().split(/\s+/).filter(Boolean) ?? []
  for (const n of all) {
    if (
      n.closest('[inert],[hidden]') ||
      !n.getClientRects().length ||
      getComputedStyle(n).visibility !== 'visible'
    )
      continue
    const tag = n.localName
    if (n.tabIndex >= 0 && !n.matches(':disabled')) order.push(n)
    if (n.tabIndex > 0) add(n, 'order', 'tabindex="' + n.tabIndex + '"')
    if (n.closest('[aria-hidden="true"]')) continue
    for (const attr of ['aria-labelledby', 'aria-describedby', 'aria-controls']) {
      const bad = refs(n, attr).filter((id) => !ids.has(id))
      if (bad.length) add(n, 'target', attr + ' → ' + bad.join(', '))
    }
    const form = n.matches(
      'select,textarea,input:not([type=hidden],[type=submit],[type=reset],[type=button],[type=image])',
    )
    const control = n.matches(
      'a[href],button,[role=button],[role=link],input[type=button],input[type=image]',
    )
    if (form || control) {
      const text =
        n.getAttribute('aria-label')?.trim() ||
        refs(n, 'aria-labelledby').some((k) => ids.get(k)?.innerText?.trim()) ||
        n.title.trim() ||
        (form && [...((n as HTMLInputElement).labels ?? [])].some((l) => l.innerText.trim())) ||
        (control &&
          (n.innerText.trim() ||
            n.querySelector('img[alt]:not([alt=""])') ||
            n.getAttribute('value')?.trim() ||
            n.getAttribute('alt')?.trim()))
      if (!text)
        add(
          n,
          form ? 'label' : 'name',
          tag + ' · ' + (n.getAttribute('placeholder') || n.id || n.getAttribute('type') || '无名称'),
        )
    }
    if (tag === 'img' && !n.hasAttribute('alt') && n.getAttribute('role') !== 'presentation')
      add(n, 'alt', n.id || 'img')
    if (
      n.matches(':disabled,select,textarea,option') ||
      ![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent?.trim())
    )
      continue
    const st = getComputedStyle(n),
      fg = color(st.color),
      bg = background(n)
    if (!fg || !bg) {
      skipped++
      continue
    }
    tested++
    const px = parseFloat(st.fontSize),
      min = px >= 24 || (px >= 18.6667 && Number(st.fontWeight) >= 700) ? 3 : 4.5
    const actual = ratio(fg, bg)
    if (actual < min) add(n, 'contrast', actual.toFixed(3) + '∶1　建议 ≥ ' + min + '∶1')
  }
  order.sort((p, q) => (p.tabIndex || Infinity) - (q.tabIndex || Infinity))
  return { issues, order, tested, skipped }
}
export const describe = (n: HTMLElement) =>
  n.localName +
  (n.id ? '#' + n.id : '') +
  ' ' +
  (n.getAttribute('aria-label') || n.getAttribute('placeholder') || n.innerText || '')
    .trim()
    .slice(0, 42)
