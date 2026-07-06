# SFU 中文/华语背景线索教师索引

这是一个静态网站，用来汇总 SFU 全校范围内公开资料中带有中文/华语背景线索的教师信息。页面会读取 `data/faculty.json`，并在浏览器里完成搜索、筛选、统计和卡片渲染。

## 本地运行

在本文件夹运行：

```powershell
python -m http.server 5173
```

然后打开：

```text
http://localhost:5173
```

## 数据维护

主要数据在 `data/faculty.json`：

- `faculty`：教师卡片数据。
- `coverage`：学院/部门检索覆盖清单。
- `meta`：数据说明、更新时间和状态定义。

新增老师时建议至少填写：

- `name`
- `title`
- `rank`
- `faculty`
- `department`
- `discipline`
- `researchKeywords`
- `labSummary`
- `email`
- `sfuUrl`
- `labUrl` 或 `personalUrl`
- `courses`
- `status`
- `basis`
- `sources`
- `lastChecked`

`status` 推荐只使用：

- `public-signal`：公开资料有中文名/拼音名、中国大陆/香港/台湾教育经历，或明确中文/华语/中国相关研究、履历线索。
- `candidate`：公开姓名或页面信息提示可能相关，但需要人工复核。
- `review`：资料不足或页面结构不完整，待人工确认。

请继续避免收集年龄，也不要把姓名推断写成身份事实。

## GitHub Pages

当前仓库使用 GitHub Pages 的 branch 模式发布：

- Branch: `main`
- Folder: `/ (root)`
- Live URL: `https://yiyangd.github.io/sfu-faculty-finder/`

因此推送到 `main` 后，GitHub Pages 会从仓库根目录更新静态网站。
