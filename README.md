# FocusArc

[下载 v0.1.0](https://github.com/MeguminBurst/focusarc/releases/tag/v0.1.0)　·　下载单个 HTML 后可在本地浏览器离线打开。源码与预构建版本包含在 ZIP 文件中。 扩展版请单独解压 FocusArc-Chrome-v0.1.0.zip 后加载。

![FocusArc 运行界面](docs/preview.jpg)

Inspect keyboard order, accessible labels and visible text in the browser.

用活动报名页演练 6 个常见问题。选中问题可定位控件、应用示例修复并重新扫描。点击「试走 Tab」，用键盘实测，Esc 结束。可粘贴简短 HTML 结构，导出 JSON 报告。演示按钮只用于检查焦点，没有报名或支付功能。

## 在实际网页运行

1. 在 Chrome 扩展程序页面打开开发者模式，选择加载已解压的扩展程序，指定 `dist/extension`。
2. 打开普通网页，点击 FocusArc 工具栏按钮。切换问题和焦点，点击一行滚动到相应位置。页面更新后点重查，完成后关闭面板。
3. 权限只有 `activeTab` 和 `scripting`。手动触发时才运行检查。结果只在当前标签页中展示。内置页面等受限地址可能无法使用。

## 设计选择和边界

- `src/audit.ts` 同时服务实验室与扩展。依照可见 DOM、部分标签关联和名称来源检查交互名称、表单标签、图片 alt、ARIA 目标、重复 ID、正 tabindex、实色文字对比度。大号字按 3∶1，其他文字按 4.5∶1 进行初筛。阈值比较不先四舍五入。参考 [W3C 对比度说明](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)。
- 焦点序号近似估算，不模拟全部原生控件和脚本行为。跳过复杂背景、透明叠层等情形。未展开 iframe 和 Shadow DOM。无法判断文案是否准确，也不能代替读屏检查、用户测试或合规审计。
- HTML 片段在 template 内解析，然后用白名单重建，去掉链接目标、脚本和原样式。只粘贴小型、无敏感内容的片段。报告含短文本，分享前请检查。
- 可选扩展集成测试需指定支持 Extensions.triggerAction 的 Chromium 可执行文件路径 `CHROMIUM_PATH`。运行 `node test/extension.mjs` 使用一次性浏览器配置和本地临时页，触发并关闭真实 MV3 扩展。

## 开发与测试

双击 `dist/FocusArc.html` 即可离线体验。开发环境使用 Node.js 24.14+ 和本机 Chromium 系浏览器。若安装路径非常规，可指定 `CHROME_PATH`。

```sh
npm ci
npm run verify
npm run format:check
```

`verify` 顺序执行严格类型检查、打包、核心测试和浏览器测试。浏览器测试会将桌面与手机截图写入 `artifacts/`。提交前运行 `npm run fmt`。仓库内附 GitHub Actions 配置。开发依赖只用于构建与测试。

## 许可

MIT · 0.1.0 · MeguminBurst
