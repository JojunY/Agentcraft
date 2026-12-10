# agentcraft

AI agent 从入门到工程实践的中文站点：首页是 7 个可以动手试的图解，后面是完整指南的 25 章和附录。

内容截至 2026-12-10。

## 本地运行

```bash
npm install
npm run dev        # http://localhost:4321/agentcraft/
npm run build      # 输出到 dist/
```

## 改内容

指南原文在 `content/guide.md`。改完后运行：

```bash
npm run split
```

它会按章节拆成 `src/content/chapters/*.md`（拆分规则在 `scripts/split-guide.mjs`）。不要直接改 `src/content/chapters/` 里的文件，下次拆分会被覆盖。

首页的图解在 `src/pages/index.astro`（结构）、`src/scripts/home.ts`（交互）、`src/styles/home.css`（样式）。

## 部署

推到 `main` 后，`.github/workflows/deploy.yml` 会构建并发布到 GitHub Pages。base 路径跟随仓库名，改名后不用改配置。

第一次需要在仓库 Settings → Pages 里把 Source 设为 GitHub Actions。
