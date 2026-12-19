const poster =
  '<svg xmlns="http://www.w3.org/2000/svg" width="850" height="420" viewBox="0 0 850 420"><rect width="850" height="420" fill="#f6c759"/><circle cx="662" cy="77" r="228" fill="#f66c46"/><circle cx="202" cy="418" r="269" fill="#7252db"/><g fill="#161629" transform="translate(481 222)">' +
  Array.from(
    { length: 24 },
    (_, i) => '<ellipse ry="139" rx="15" transform="rotate(' + i * 15 + ') translate(0 -92)"/>',
  ).join('') +
  '</g><circle cx="481" cy="222" r="77" fill="#fff7e3"/><circle cx="481" cy="222" r="19" fill="#141423"/><text x="41" y="96" font-family="Arial" font-weight="900" font-size="74" letter-spacing="-5">FORM</text><text x="41" y="133" font-family="monospace" font-size="18" letter-spacing="4">PRINT LAB</text><text x="42" y="377" font-family="Arial" font-size="97" fill="white">06</text></svg>'
export const event = `<div class="brandline"><strong>✳　造物工房</strong><button class="heart" id="like"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C-7 9 5 -1 12 6C19 -1 31 9 12 21Z" fill="none" stroke="currentColor" stroke-width="2"/></svg></button></div>
<img id="poster" src="data:image/svg+xml,${encodeURIComponent(poster)}">
<h2>丝网印刷体验课</h2>
<p class="hint">周六 14:00 至 16:30　·　河岸工作室　·　余 6 席</p>
<div class="form"><input type="email" placeholder="接收确认信的邮箱"><button class="book" tabindex="3" aria-describedby="gone">预约席位 ↗</button></div>
<a href="#policy" id="policy">查看退改说明</a>`
export const starter =
  '<h2>订阅一份周报</h2>\n<p>每周五更新设计与开发文章。</p>\n<input placeholder="电子邮箱">\n<button tabindex="2">订阅</button>\n<button></button>'
export function sanitized(input: string) {
  if (input.length > 60000) throw Error('最多支持 60000 个字符')
  const template = document.createElement('template')
  template.innerHTML = input
  let count = 0
  const rebuild = (from: Node, into: Node, depth: number) => {
    if (depth > 40) throw Error('嵌套过深')
    for (const node of from.childNodes) {
      if (++count > 1500) throw Error('最多支持 1500 个节点')
      if (node.nodeType === 3) {
        into.appendChild(document.createTextNode(node.textContent ?? ''))
        continue
      }
      if (
        !(node instanceof HTMLElement) ||
        node.matches('style,script,link,iframe,object,embed,template')
      )
        continue
      const el = document.createElement(
        /^(p|div|span|h[1-6]|ul|ol|li|main|section|img|button|a|label|input|select|option|textarea|b|strong|em)$/.test(
          node.localName,
        )
          ? node.localName
          : 'div',
      )
      for (const a of node.attributes) {
        if (
          /^(id|for|placeholder|role|tabindex|aria-(label|labelledby|describedby|hidden|controls)|disabled|alt|title)$/.test(
            a.name,
          )
        )
          el.setAttribute(a.name, a.value)
      }
      if (el.localName === 'a' && node.hasAttribute('href')) el.setAttribute('href', '#')
      if (el.localName === 'img')
        el.setAttribute(
          'src',
          'data:image/svg+xml,' +
            encodeURIComponent(
              '<svg xmlns="http://www.w3.org/2000/svg" width="90" height="60"><rect width="90" height="60" fill="#dad8e2"/></svg>',
            ),
        )
      if (
        el.localName === 'input' &&
        /^(text|email|checkbox|radio|number|search|hidden)$/.test(node.getAttribute('type') ?? '')
      )
        el.setAttribute('type', node.getAttribute('type')!)
      into.appendChild(el)
      rebuild(node, el, depth + 1)
    }
  }
  const fragment = document.createDocumentFragment()
  rebuild(template.content, fragment, 0)
  return fragment
}
