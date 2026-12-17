const titles = {
  overview: ["System Overview", "A clear view of local system health and the current security picture."],
  recon: ["Network Reconnaissance", "Review the example asset inventory and its scope."],
  scanner: ["Vulnerability Scanner", "Review and prioritize sample vulnerability findings."],
  threats: ["Threat Assessment", "Explore a sample risk posture and analyst context."],
  events: ["Live Event Monitoring", "Follow the example event timeline in replay mode."],
  logs: ["Security Logs", "Search the sample security event records."],
  reports: ["Field Reports", "Browse example analyst summaries and field notes."]
};
const severityColors = {Critical: "#c76d61", High: "#c38c54", Medium: "#c4a05a", Low: "#8da477", Info: "#8da477"};
let demo = null;
let activeView = "overview";

const byId = (id) => document.getElementById(id);
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const fmt = (number) => new Intl.NumberFormat().format(number ?? 0);
const humanBytes = (bytes) => {
  if (!Number.isFinite(bytes)) return "—";
  const units = ["B", "KB", "GB", "TB"];
  let value = bytes, unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
};
const duration = (seconds) => {
  const hours = Math.floor(seconds / 3600), minutes = Math.floor((seconds % 3600) / 60), remainder = seconds % 60;
  return `${hours}h ${minutes}m ${remainder}s`;
};

function setView(view) {
  if (!titles[view]) return;
  activeView = view;
  document.querySelectorAll(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  document.querySelectorAll(".view").forEach((section) => section.classList.toggle("active", section.id === `view-${view}`));
  byId("breadcrumb-current").textContent = titles[view][0].toUpperCase();
  byId("page-title").textContent = titles[view][0];
  byId("page-description").textContent = titles[view][1];
  byId("sidebar").classList.remove("open");
  history.replaceState(null, "", `#${view}`);
}

function severityMarkup(severity) {
  return `<span class="severity-label ${esc(severity)}">${esc(severity)}</span>`;
}

function renderDemo() {
  if (!demo) return;
  byId("metric-events").textContent = fmt(demo.summary.events_24h);
  byId("metric-findings").textContent = fmt(demo.summary.active_findings);
  byId("metric-assets").textContent = fmt(demo.summary.systems_observed);
  const critical = demo.vulnerabilities.find((item) => item.severity === "Critical")?.count ?? 0;
  byId("critical-copy").textContent = `${critical} critical · demo records`;
  byId("risk-score").textContent = demo.summary.risk_score;

  const severityMax = Math.max(...demo.vulnerabilities.map((item) => item.count), 1);
  byId("severity-list").innerHTML = demo.vulnerabilities.map((item) => `
    <div class="severity-row" data-severity="${esc(item.severity)}"><span>${esc(item.severity)}</span>
      <div class="severity-track"><span style="width:${Math.round(item.count / severityMax * 100)}%"></span></div><strong>${fmt(item.count)}</strong></div>`).join("");
  byId("recent-events").innerHTML = demo.events.slice(0, 4).map((event) => `<tr><td>${esc(event.time)}</td><td>${severityMarkup(event.severity)}</td><td>${esc(event.source)}</td><td>${esc(event.event)}</td></tr>`).join("");
  byId("hosts-table").innerHTML = demo.hosts.map((host) => `<tr><td>${esc(host.name)}</td><td>${esc(host.address)}</td><td>${esc(host.status)}</td><td>${esc(host.detail)}</td></tr>`).join("");
  byId("findings-table").innerHTML = demo.findings.map((finding) => `<tr><td>${esc(finding.id)}</td><td>${severityMarkup(finding.severity)}</td><td>${esc(finding.title)}</td><td>${esc(finding.asset)}</td><td>${esc(finding.status)}</td></tr>`).join("");
  byId("event-table").innerHTML = demo.events.map((event) => `<tr><td>${esc(event.time)}</td><td>${severityMarkup(event.severity)}</td><td>${esc(event.category)}</td><td>${esc(event.source)}</td><td>${esc(event.event)}</td></tr>`).join("");
  byId("logs-table").innerHTML = demo.events.map((event) => `<tr data-search="${esc(`${event.time} ${event.severity} ${event.category} ${event.source} ${event.event}`.toLowerCase())}"><td>${esc(event.time)}</td><td>${severityMarkup(event.severity)}</td><td>${esc(event.source)}</td><td>${esc(event.category)}</td><td>${esc(event.event)}</td></tr>`).join("");
  byId("report-grid").innerHTML = demo.reports.map((report) => `<article class="report-card"><div class="report-date">${esc(report.date)}</div><h3>${esc(report.title)}</h3><p>${esc(report.detail)}</p><span class="report-status">${esc(report.status)}</span></article>`).join("");
  byId("scanner-metrics").innerHTML = demo.vulnerabilities.map((item) => `<article class="metric-card"><div class="metric-top"><span>${esc(item.severity.toUpperCase())}<small>DEMO FINDINGS</small></span><span class="metric-symbol">◈</span></div><div class="metric-value" style="color:${severityColors[item.severity] || "inherit"}">${fmt(item.count)}</div></article>`).join("");
  byId("threat-cards").innerHTML = demo.vulnerabilities.map((item) => `<article class="threat-card"><span>${esc(item.severity.toUpperCase())} FINDINGS</span><strong style="color:${severityColors[item.severity] || "inherit"}">${fmt(item.count)}</strong><p>Sample records in this severity group</p></article>`).join("");
  drawChart();
}

function renderStatus(status) {
  byId("header-state").textContent = status.state;
  byId("health-state").textContent = status.state;
  byId("sidebar-platform").textContent = status.platform;
  byId("python-copy").textContent = `Python ${status.python}`;
  byId("uptime-copy").textContent = `LEVI uptime ${duration(status.uptime_seconds)}`;
  byId("last-updated").textContent = status.updated_at;
  const usedPercent = status.disk_total_bytes ? Math.round((status.disk_total_bytes - status.disk_free_bytes) / status.disk_total_bytes * 100) : 0;
  byId("disk-label").textContent = `${humanBytes(status.disk_free_bytes)} free`;
  byId("disk-bar").style.width = `${Math.max(0, Math.min(100, usedPercent))}%`;
  byId("system-details").innerHTML = [
    ["OPERATING SYSTEM", status.platform], ["PROCESSORS", `${status.cpu_count ?? "—"} logical`],
    ["NETWORK INTERFACES", status.interface_count ?? "Unavailable"], ["LOAD AVERAGE · 1M", status.load_average_1m ?? "Unavailable"]
  ].map(([label, value]) => `<div class="status-cell"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join("");
}

function drawChart() {
  const canvas = byId("traffic-chart");
  const context = canvas?.getContext("2d");
  if (!canvas || !context || !demo) { byId("chart-empty").style.display = "grid"; return; }
  byId("chart-empty").style.display = "none";
  const bounds = canvas.getBoundingClientRect(), ratio = window.devicePixelRatio || 1;
  canvas.width = Math.max(1, Math.round(bounds.width * ratio));
  canvas.height = Math.max(1, Math.round(bounds.height * ratio));
  context.scale(ratio, ratio);
  const width = bounds.width, height = bounds.height, pad = {left: 29, right: 8, top: 12, bottom: 10};
  const plotWidth = width - pad.left - pad.right, plotHeight = height - pad.top - pad.bottom;
  const values = [...demo.traffic.inbound, ...demo.traffic.outbound], max = Math.ceil(Math.max(...values) / 20) * 20;
  context.font = "9px IBM Plex Mono, monospace";
  context.strokeStyle = "#323a30"; context.fillStyle = "#707a6b"; context.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const y = pad.top + plotHeight * i / 3;
    context.beginPath(); context.moveTo(pad.left, y); context.lineTo(width - pad.right, y); context.stroke();
    context.fillText(String(Math.round(max * (1 - i / 3))), 0, y + 3);
  }
  const drawLine = (data, color) => {
    context.beginPath();
    data.forEach((value, index) => {
      const x = pad.left + (plotWidth * index / Math.max(1, data.length - 1));
      const y = pad.top + plotHeight * (1 - value / max);
      if (index === 0) context.moveTo(x, y); else context.lineTo(x, y);
    });
    context.strokeStyle = color; context.lineWidth = 2; context.stroke();
  };
  drawLine(demo.traffic.inbound, "#9aaa76");
  drawLine(demo.traffic.outbound, "#b29a5b");
}

async function refreshStatus() {
  try {
    const response = await fetch("/api/status", {cache: "no-store"});
    if (!response.ok) throw new Error("Status request failed");
    renderStatus(await response.json());
  } catch (error) {
    byId("header-state").textContent = "OFFLINE";
    byId("health-state").textContent = "OFFLINE";
    byId("system-details").innerHTML = '<div class="loading-row">Local status is unavailable. Check that the LEVI server is running.</div>';
  }
}

async function start() {
  byId("clock").textContent = new Date().toLocaleTimeString([], {hour12: false});
  byId("heading-date").textContent = new Date().toLocaleDateString([], {year: "numeric", month: "short", day: "2-digit"}).toUpperCase();
  setInterval(() => { byId("clock").textContent = new Date().toLocaleTimeString([], {hour12: false}); }, 1000);
  try {
    const response = await fetch("/api/demo", {cache: "no-store"});
    if (!response.ok) throw new Error("Demo feed unavailable");
    demo = await response.json();
    renderDemo();
  } catch (error) {
    byId("recent-events").innerHTML = '<tr><td colspan="4">Demo feed unavailable.</td></tr>';
  }
  await refreshStatus();
  setInterval(refreshStatus, 5000);
  const requestedView = location.hash.slice(1);
  if (titles[requestedView]) setView(requestedView);
  requestAnimationFrame(() => byId("app-shell").classList.add("ready"));
  window.setTimeout(() => byId("boot-screen").classList.add("done"), 1650);
}

document.querySelectorAll(".nav-item").forEach((button) => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => setView(button.dataset.go)));
byId("mobile-menu").addEventListener("click", () => byId("sidebar").classList.toggle("open"));
byId("skip-boot").addEventListener("click", () => byId("boot-screen").classList.add("done"));
byId("log-search").addEventListener("input", (event) => {
  const query = event.target.value.trim().toLowerCase();
  document.querySelectorAll("#logs-table tr").forEach((row) => { row.hidden = !row.dataset.search.includes(query); });
});
window.addEventListener("resize", () => { if (activeView === "overview") drawChart(); });
start();
