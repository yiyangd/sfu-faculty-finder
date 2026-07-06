const ALL = "全部";

const state = {
  records: [],
  coverage: [],
  meta: {},
  query: "",
  faculty: ALL,
  discipline: ALL,
  department: ALL,
  rank: ALL,
  status: ALL,
  sort: "faculty"
};

const els = {
  search: document.querySelector("#searchInput"),
  reset: document.querySelector("#resetButton"),
  tabs: document.querySelector("#disciplineTabs"),
  faculty: document.querySelector("#facultyFilter"),
  department: document.querySelector("#departmentFilter"),
  rank: document.querySelector("#rankFilter"),
  status: document.querySelector("#statusFilter"),
  sort: document.querySelector("#sortSelect"),
  cards: document.querySelector("#cards"),
  empty: document.querySelector("#emptyState"),
  resultTitle: document.querySelector("#resultTitle"),
  updated: document.querySelector("#updatedText"),
  statTotal: document.querySelector("#stat-total"),
  statPublic: document.querySelector("#stat-public"),
  statCandidate: document.querySelector("#stat-candidate"),
  statFaculties: document.querySelector("#stat-faculties"),
  statDepartments: document.querySelector("#stat-departments"),
  coverageSummary: document.querySelector("#coverageSummary"),
  coverageList: document.querySelector("#coverageList")
};

const statusLabels = {
  "public-signal": "公开资料线索",
  candidate: "候选",
  review: "待人工确认"
};

const coverageLabels = {
  directory: "总目录",
  expanded: "已扩充",
  partial: "部分检索",
  "searched-no-added-records": "已检索，无新增",
  "not-yet-reviewed": "待检索",
  "out-of-scope": "非主要收录范围"
};

const rankOrder = [
  "Distinguished Professor",
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Senior Lecturer",
  "Lecturer",
  "Teaching Professor",
  "Research Faculty"
];

const collator = new Intl.Collator("en", { sensitivity: "base" });

init();

async function init() {
  try {
    const response = await fetch("./data/faculty.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.records = Array.isArray(data.faculty) ? data.faculty : [];
    state.coverage = Array.isArray(data.coverage) ? data.coverage : [];
    state.meta = data.meta || {};
    hydrateControls();
    bindEvents();
    render();
    renderCoverage();
  } catch (error) {
    els.resultTitle.textContent = "数据载入失败";
    els.cards.innerHTML =
      '<p class="basis">请通过本地服务器打开本页面，例如在网站目录运行 <code>python -m http.server 5173</code>。</p>';
    console.error(error);
  }
}

function hydrateControls() {
  const faculties = sortedUnique(state.records.map((item) => item.faculty));
  const departments = sortedUnique(state.records.map((item) => item.department));
  const disciplines = sortedUnique(state.records.map((item) => item.discipline));
  const ranks = sortedUnique(state.records.map((item) => item.rank)).sort(compareRank);
  const statuses = sortedUnique(state.records.map((item) => item.status));

  els.statTotal.textContent = state.records.length;
  els.statPublic.textContent = countByStatus("public-signal");
  els.statCandidate.textContent = countByStatus("candidate");
  els.statFaculties.textContent = faculties.length;
  els.statDepartments.textContent = departments.length;
  els.updated.textContent = state.meta.lastUpdated ? `更新：${state.meta.lastUpdated}` : "";

  els.faculty.innerHTML = optionHtml([ALL, ...faculties]);
  els.department.innerHTML = optionHtml([ALL, ...departments]);
  els.rank.innerHTML = optionHtml([ALL, ...ranks]);
  els.status.innerHTML = optionHtml([ALL, ...statuses], (value) => statusLabels[value] || value);

  renderTabs(disciplines);
}

function bindEvents() {
  els.search.addEventListener("input", (event) => {
    state.query = event.target.value.trim();
    render();
  });

  els.faculty.addEventListener("change", (event) => {
    state.faculty = event.target.value;
    render();
  });

  els.department.addEventListener("change", (event) => {
    state.department = event.target.value;
    render();
  });

  els.rank.addEventListener("change", (event) => {
    state.rank = event.target.value;
    render();
  });

  els.status.addEventListener("change", (event) => {
    state.status = event.target.value;
    render();
  });

  els.sort.addEventListener("change", (event) => {
    state.sort = event.target.value;
    render();
  });

  els.reset.addEventListener("click", () => {
    state.query = "";
    state.faculty = ALL;
    state.discipline = ALL;
    state.department = ALL;
    state.rank = ALL;
    state.status = ALL;
    state.sort = "faculty";
    els.search.value = "";
    els.faculty.value = ALL;
    els.department.value = ALL;
    els.rank.value = ALL;
    els.status.value = ALL;
    els.sort.value = "faculty";
    renderTabs(sortedUnique(state.records.map((item) => item.discipline)));
    render();
  });
}

function renderTabs(disciplines) {
  const counts = state.records.reduce((acc, item) => {
    acc[item.discipline] = (acc[item.discipline] || 0) + 1;
    return acc;
  }, {});
  const labels = [ALL, ...disciplines];
  els.tabs.innerHTML = labels
    .map((label) => {
      const count = label === ALL ? state.records.length : counts[label] || 0;
      return `<button class="tab" type="button" aria-pressed="${label === state.discipline}" data-discipline="${escapeAttr(label)}">${escapeHtml(label)} <span class="count">${count}</span></button>`;
    })
    .join("");

  els.tabs.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      state.discipline = button.dataset.discipline;
      renderTabs(disciplines);
      render();
    });
  });
}

function render() {
  const filtered = sortRecords(state.records.filter(matchesFilters));
  els.resultTitle.textContent = `${filtered.length} / ${state.records.length} 位教师`;
  els.empty.hidden = filtered.length !== 0;
  els.cards.innerHTML = filtered.map(cardHtml).join("");
}

function renderCoverage() {
  if (!state.coverage.length) {
    els.coverageSummary.textContent = "尚未建立 coverage 清单。";
    els.coverageList.innerHTML = "";
    return;
  }

  const counts = state.coverage.reduce((acc, item) => {
    acc[item.status] = (acc[item.status] || 0) + 1;
    return acc;
  }, {});
  els.coverageSummary.innerHTML = Object.entries(counts)
    .map(([status, count]) => `<span>${escapeHtml(coverageLabels[status] || status)}：${count}</span>`)
    .join("");

  els.coverageList.innerHTML = state.coverage
    .map(
      (item) => `
        <article class="coverage-row">
          <div>
            <p class="coverage-faculty">${escapeHtml(item.faculty)}</p>
            <h3>${escapeHtml(item.department)}</h3>
            <p>${escapeHtml(item.notes)}</p>
          </div>
          <div class="coverage-actions">
            <span class="coverage-pill status-${escapeAttr(item.status)}">${escapeHtml(coverageLabels[item.status] || item.status)}</span>
            ${item.source ? `<a href="${escapeAttr(item.source)}" target="_blank" rel="noreferrer">来源</a>` : ""}
          </div>
        </article>
      `
    )
    .join("");
}

function matchesFilters(item) {
  if (state.faculty !== ALL && item.faculty !== state.faculty) return false;
  if (state.discipline !== ALL && item.discipline !== state.discipline) return false;
  if (state.department !== ALL && item.department !== state.department) return false;
  if (state.rank !== ALL && item.rank !== state.rank) return false;
  if (state.status !== ALL && item.status !== state.status) return false;
  if (!state.query) return true;

  const terms = state.query.toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = [
    item.name,
    item.title,
    item.rank,
    item.department,
    item.faculty,
    item.discipline,
    item.email,
    item.labSummary,
    item.basis,
    item.sfuUrl,
    item.labUrl,
    item.personalUrl,
    ...(item.researchKeywords || []),
    ...(item.courses || []),
    ...(item.sources || []).flatMap((source) => [source.label, source.url])
  ]
    .join(" ")
    .toLowerCase();

  return terms.every((term) => haystack.includes(term));
}

function sortRecords(records) {
  return [...records].sort((a, b) => {
    if (state.sort === "name") return collator.compare(a.name, b.name);
    if (state.sort === "rank") {
      const rankDelta = compareRank(a.rank, b.rank);
      return rankDelta || collator.compare(a.name, b.name);
    }
    if (state.sort === "status") {
      return collator.compare(statusLabels[a.status] || a.status, statusLabels[b.status] || b.status) || collator.compare(a.name, b.name);
    }
    return (
      collator.compare(a.faculty, b.faculty) ||
      collator.compare(a.department, b.department) ||
      collator.compare(a.discipline, b.discipline) ||
      collator.compare(a.name, b.name)
    );
  });
}

function cardHtml(item) {
  const initials = item.name
    .replace(/["()]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const courses = item.courses?.length
    ? item.courses.slice(0, 4).map((course) => `<li>${escapeHtml(course)}</li>`).join("")
    : "<li>公开页面暂未列出近期课程</li>";
  const keywords = (item.researchKeywords || [])
    .slice(0, 7)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join("");
  const extraUrl = item.labUrl || item.personalUrl;
  const extraLabel = item.labUrl ? "实验室/研究主页" : "个人主页";
  const sourceLinks = (item.sources || [])
    .slice(0, 3)
    .map((source) => `<a class="card-link" href="${escapeAttr(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.label || "来源")}</a>`)
    .join("");

  return `
    <article class="faculty-card">
      <div class="card-top">
        <div class="avatar" aria-hidden="true">${escapeHtml(initials)}</div>
        <div class="card-meta">
          <span class="pill">${escapeHtml(item.faculty)}</span>
          <span class="pill status-${escapeAttr(item.status)}">${escapeHtml(statusLabels[item.status] || item.status)}</span>
        </div>
      </div>
      <h3>${escapeHtml(item.name)}</h3>
      <p class="title">${escapeHtml(item.title || item.rank)}</p>
      <p class="department">${escapeHtml(item.department)} · ${escapeHtml(item.discipline)}</p>
      <p class="summary">${escapeHtml(item.labSummary)}</p>
      <div class="tags">${keywords}</div>
      <div class="card-section">
        <p class="section-label">近期课程</p>
        <ul class="course-list">${courses}</ul>
      </div>
      <p class="basis">${escapeHtml(item.basis)}</p>
      <div class="card-actions">
        ${item.email ? `<a class="card-link" href="mailto:${escapeAttr(item.email)}">${escapeHtml(item.email)}</a>` : ""}
        ${item.sfuUrl ? `<a class="card-link" href="${escapeAttr(item.sfuUrl)}" target="_blank" rel="noreferrer">SFU 官方页</a>` : ""}
        ${extraUrl ? `<a class="card-link" href="${escapeAttr(extraUrl)}" target="_blank" rel="noreferrer">${escapeHtml(extraLabel)}</a>` : ""}
        ${sourceLinks}
      </div>
      <p class="checked">Last checked: ${escapeHtml(item.lastChecked || "未记录")}</p>
    </article>
  `;
}

function optionHtml(values, labeler = (value) => value) {
  return values
    .map((value) => `<option value="${escapeAttr(value)}">${escapeHtml(labeler(value))}</option>`)
    .join("");
}

function sortedUnique(values) {
  return [...new Set(values.filter(Boolean))].sort(collator.compare);
}

function countByStatus(status) {
  return state.records.filter((item) => item.status === status).length;
}

function compareRank(a, b) {
  const ai = rankOrder.indexOf(a);
  const bi = rankOrder.indexOf(b);
  const ar = ai === -1 ? rankOrder.length : ai;
  const br = bi === -1 ? rankOrder.length : bi;
  return ar - br || collator.compare(a, b);
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value = "") {
  return escapeHtml(value);
}
