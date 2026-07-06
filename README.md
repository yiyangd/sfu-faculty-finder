# SFU 中文背景线索教师索引

这是一个纯静态网站：页面在浏览器里读取 `data/faculty.json`，然后完成搜索、筛选和卡片渲染。

## 本地运行

在本文件夹运行：

```powershell
python -m http.server 5173
```

然后打开：

```text
http://localhost:5173
```

## 部署到 GitHub Pages

这个文件夹已经包含 `.github/workflows/pages.yml`。推送到 GitHub 后，在仓库的 Settings -> Pages 里确认 Source 使用 GitHub Actions。之后每次 push 到 `main` 分支都会自动部署。

如果使用命令行：

```powershell
git remote add origin https://github.com/<你的GitHub用户名>/sfu-faculty-finder.git
git push -u origin main
```

部署完成后，GitHub Actions 页面会显示网站 URL，通常是：

```text
https://<你的GitHub用户名>.github.io/sfu-faculty-finder/
```

## 维护数据

编辑 `data/faculty.json` 里的 `faculty` 数组即可新增、修改或删除老师。建议每条记录至少保留：

- `name`
- `title`
- `rank`
- `department`
- `discipline`
- `researchKeywords`
- `labSummary`
- `email`
- `sfuUrl`
- `courses`
- `status`
- `basis`
- `sources`

`status` 推荐只使用：

- `public-signal`：公开资料有中文名、中国大陆/香港/台湾教育或工作线索
- `candidate`：候选，需要人工确认
- `review`：资料不足，待确认

请继续避免收集年龄，也不要把姓名推断写成身份事实。
