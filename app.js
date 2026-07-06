const state = {
  records: [],
  meta: {},
  query: "",
  discipline: "全部",
  rank: "全部",
  status: "全部",
  sort: "discipline"
};

const els = {
  search: document.querySelector("#searchInput"),
  reset: document.querySelector("#resetButton"),
  tabs: document.querySelector("#disciplineTabs"),
  rank: document.querySelector("#rankFilter"),
  status: document.querySelector("#statusFilter"),
  sort: document.querySelector("#sortSelect"),
  cards: document.querySelector("#cards"),
  empty: document.querySelector("#emptyState"),
  resultTitle: document.querySelector("#resultTitle"),
  updated: document.querySelector("#updatedText"),
  statTotal: document.querySelector("#stat-total"),
  statPublic: document.querySelector("#stat-public"),
  statDisciplines: document.querySelector("#stat-disciplines")
};

const statusLabels = {
  "public-signal": "已公开确认",
  candidate: "候选",
  review: "待人工确认"
};

const rankOrder = [
  "Distinguished Professor",
  "Professor",
  "Associate Professor",
  "Assistant Professor",
  "Lecturer"
];

const collator = new Intl.Collator("en", { sensitivity: "base" });

init();

async function init() {
  try {
    const response = await fetch("./data/faculty.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    state.records = data.faculty;
    state.meta = data.meta || {};
    hydrateControls();
    bindEvents();
    render();
  } catch (error) {
    els.resultTitle.textContent = "数据载入失败";
    els.cards.innerHTML = `<p class="basis">请通过本地服务器打开本页面，例如在网站目录运行 <code>python -m http.server 5173</code>。</p>`;
    console.error(error);
  }
}

function hydrateControls() {
  const disciplines = unique(state.records.map((item) => item.discipline)).sort(collator.compare);
  const ranks = unique(state.records.map((item) => item.rank)).sort(
    (a, b) => rankOrder.indexOf(a) - rankOrder.indexOf(b)
  );
  const statuses = unique(state.records.map((item) => item.status));

  const publicCount = state.records.filter((item) => item.status === "public-signal").length;
  els.statTotal.textContent = state.records.length;
  els.statPublic.textContent = publicCount;
  els.statDisciplines.textContent = disciplines.length;
  els.updated.textContent = state.meta.lastUpdated ? `更新：${state.meta.lastUpdated}` : "";

  els.rank.innerHTML = optionHtml(["全部", ...ranks]);
  els.status.innerHTML = optionHtml(["全部", ...statuses], (value) => statusLabels[value] || value);

  renderTabs(disciplines);
}

function bindEvents() {
  els.search.addEventListener("input", (event) => {
    state.query = event.target.value.trim();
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
    state.discipline = "全部";
    state.rank = "全部";
    state.status = "全部";
    state.sort = "discipline";
    els.search.value = "";
    els.rank.value = "全部";
    els.status.value = "全部";
    els.sort.value = "discipline";
    renderTabs(unique(state.records.map((item) => item.discipline)).sort(collator.compare));
    render();
  });
}

function renderTabs(disciplines) {
  const counts = state.records.reduce((acc, item) => {
    acc[item.discipline] = (acc[item.discipline] || 0) + 1;
    return acc;
  }, {});
  const labels = ["全部", ...disciplines];
  els.tabs.innerHTML = labels
    .map((label) => {
      const count = label === "全部" ? state.records.length : counts[label] || 0;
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
  els.resultTitle.textContent = `${filtered.length} / ${state.records.length} 位匹配`;
  els.empty.hidden = filtered.length !== 0;
  els.cards.innerHTML = filtered.map(cardHtml).join("");
}

function matchesFilters(item) {
  if (state.discipline !== "全部" && item.discipline !== state.discipline) return false;
  if (state.rank !== "全部" && item.rank !== state.rank) return false;
  if (state.status !== "全部" && item.status !== state.status) return false;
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
    ...(item.researchKeywords || []),
    ...(item.courses || [])
  ]
    .join(" ")
    .toLowerCase();

  return terms.every((term) => haystack.includes(term));
}

function sortRecords(records) {
  return [...records].sort((a, b) => {
    if (state.sort === "name") return collator.compare(a.name, b.name);
    if (state.sort === "rank") {
      const rankDelta = rankOrder.indexOf(a.rank) - rankOrder.indexOf(b.rank);
      return rankDelta || collator.compare(a.name, b.name);
    }
    return collator.compare(a.discipline, b.discipline) || collator.compare(a.name, b.name);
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
    ? item.courses.slice(0, 3).map((course) => `<li>${escapeHtml(course)}</li>`).join("")
    : "<li>公开页面暂未列出近期课程</li>";
  const keywords = (item.researchKeywords || [])
    .slice(0, 6)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join("");
  const labLink = item.labUrl
    ? `<a class="card-link" href="${escapeAttr(item.labUrl)}" target="_blank" rel="noreferrer">实验室/主页</a>`
    : "";
  const sourceLink = item.sources?.[0]?.url
    ? `<a class="card-link" href="${escapeAttr(item.sources[0].url)}" target="_blank" rel="noreferrer">数据来源</a>`
    : "";

  return `
    <article class="faculty-card">
      <div class="card-top">
        <div class="avatar" aria-hidden="true">${escapeHtml(initials)}</div>
        <div class="card-meta">
          <span class="pill discipline">${escapeHtml(item.discipline)}</span>
          <span class="pill status-${escapeAttr(item.status)}">${escapeHtml(statusLabels[item.status] || item.status)}</span>
        </div>
      </div>
      <h3>${escapeHtml(item.name)}</h3>
      <p class="title">${escapeHtml(item.title)}</p>
      <p class="department">${escapeHtml(item.department)} · ${escapeHtml(item.faculty)}</p>
      <p class="summary">${escapeHtml(item.labSummary)}</p>
      <div class="tags">${keywords}</div>
      <div class="card-section">
        <p class="section-label">近期课程</p>
        <ul class="course-list">${courses}</ul>
      </div>
      <p class="basis">${escapeHtml(item.basis)}</p>
      <div class="card-actions">
        <a class="card-link" href="mailto:${escapeAttr(item.email)}">${escapeHtml(item.email)}</a>
        <a class="card-link" href="${escapeAttr(item.sfuUrl)}" target="_blank" rel="noreferrer">SFU 官方页</a>
        ${labLink}
        ${sourceLink}
      </div>
    </article>
  `;
}

function optionHtml(values, labeler = (value) => value) {
  return values
    .map((value) => `<option value="${escapeAttr(value)}">${escapeHtml(labeler(value))}</option>`)
    .join("");
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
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
