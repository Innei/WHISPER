export interface Env {
  DB: D1Database;
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return json({ ok: true });
    }

    if (url.pathname === "/track" && request.method === "POST") {
      try {
        const body = (await request.json()) as Record<string, unknown>;
        const eventName = String(body.event ?? "unknown");
        const properties = JSON.stringify(body.properties ?? {});
        const sessionId = body.sessionId ? String(body.sessionId) : null;
        const pageUrl = body.url ? String(body.url) : null;
        const userAgent = request.headers.get("user-agent") ?? null;
        const ip = request.headers.get("cf-connecting-ip") ?? null;
        const createdAt = Date.now();

        await env.DB.prepare(
          `INSERT INTO events (event, properties, session_id, url, user_agent, ip, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(eventName, properties, sessionId, pageUrl, userAgent, ip, createdAt)
          .run();

        return new Response(null, { status: 204, headers: corsHeaders });
      } catch (e) {
        return json({ error: String(e) }, 500);
      }
    }

    if (url.pathname === "/api/stats" && request.method === "GET") {
      return handleStats(env, url);
    }

    if (url.pathname === "/api/events" && request.method === "GET") {
      return handleEvents(env, url);
    }

    if (url.pathname === "/" && request.method === "GET") {
      return new Response(dashboardHtml(), {
        headers: { "Content-Type": "text/html;charset=utf-8" },
      });
    }

    return json({ error: "not found" }, 404);
  },
};

async function handleStats(env: Env, url: URL): Promise<Response> {
  const days = Math.min(parseInt(url.searchParams.get("days") ?? "7", 10), 90);
  const since = Date.now() - days * 86400000;

  const [totals, daily, topCodes, topRouting, sessions] = await Promise.all([
    env.DB.prepare(
      `SELECT event, COUNT(*) as count FROM events WHERE created_at >= ? GROUP BY event ORDER BY count DESC`
    )
      .bind(since)
      .all(),

    env.DB.prepare(
      `SELECT
         CAST((created_at / 86400000) AS INTEGER) as day_epoch,
         event,
         COUNT(*) as count
       FROM events
       WHERE created_at >= ?
       GROUP BY day_epoch, event
       ORDER BY day_epoch ASC`
    )
      .bind(since)
      .all(),

    env.DB.prepare(
      `SELECT json_extract(properties, '$.code') as code, COUNT(*) as count
       FROM events
       WHERE event = 'result_view' AND created_at >= ?
       GROUP BY code ORDER BY count DESC LIMIT 20`
    )
      .bind(since)
      .all(),

    env.DB.prepare(
      `SELECT json_extract(properties, '$.routing') as routing, COUNT(*) as count
       FROM events
       WHERE event = 'quiz_start' AND created_at >= ?
       GROUP BY routing ORDER BY count DESC`
    )
      .bind(since)
      .all(),

    env.DB.prepare(
      `SELECT COUNT(DISTINCT session_id) as count FROM events WHERE created_at >= ? AND session_id IS NOT NULL`
    )
      .bind(since)
      .all(),
  ]);

  return json({
    days,
    totals: totals.results,
    daily: daily.results,
    topCodes: topCodes.results,
    topRouting: topRouting.results,
    uniqueSessions: sessions.results?.[0]?.count ?? 0,
  });
}

async function handleEvents(env: Env, url: URL): Promise<Response> {
  const limit = Math.min(parseInt(url.searchParams.get("limit") ?? "100", 10), 1000);
  const event = url.searchParams.get("event");

  let query = "SELECT * FROM events";
  const bindings: unknown[] = [];

  if (event) {
    query += " WHERE event = ?";
    bindings.push(event);
  }

  query += " ORDER BY created_at DESC LIMIT ?";
  bindings.push(limit);

  const { results } = await env.DB.prepare(query).bind(...bindings).all();
  return json({ results });
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

function dashboardHtml(): string {
  return `<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>晚风集 · 遥测</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Noto+Serif+SC:wght@400;600&display=swap');

:root {
  --paper: #F5F2EC;
  --paper-raised: #FAF8F3;
  --ink100: #1A1714;
  --ink80: #3A342C;
  --ink60: #6E665A;
  --ink40: #A59C8E;
  --ink20: #D5CEC0;
  --font-prose: 'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', ui-serif, serif;
  --font-mark: 'Cormorant Garamond', 'EB Garamond', ui-serif, serif;
  --fade: 400ms ease-out;
  --page-max: 680px;
  --px: clamp(20px, 6vw, 56px);
}
@media (prefers-color-scheme: dark) {
  :root {
    --paper: #14120E;
    --paper-raised: #1C1915;
    --ink100: #E8E2D4;
    --ink80: #C9C2B2;
    --ink60: #8E8776;
    --ink40: #5E584D;
    --ink20: #2E2B24;
  }
}
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { background: var(--paper); color: var(--ink100); font-family: var(--font-prose); line-height: 1.7; }
body { max-width: var(--page-max); margin: 0 auto; padding: 64px var(--px) 96px; }
h1 { font-family: var(--font-mark); font-size: 36px; font-weight: 400; letter-spacing: 0.04em; color: var(--ink100); margin-bottom: 8px; }
h1 small { font-size: 16px; color: var(--ink60); letter-spacing: 0; font-family: var(--font-prose); display: block; margin-top: 4px; }
h2 { font-size: 18px; font-weight: 400; color: var(--ink80); margin: 40px 0 16px; border-bottom: 1px solid var(--ink20); padding-bottom: 8px; }
.kpi-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 16px; margin: 24px 0; }
.kpi { background: var(--paper-raised); border: 1px solid var(--ink20); border-radius: 2px; padding: 16px 20px; }
.kpi-label { font-size: 12px; color: var(--ink60); text-transform: uppercase; letter-spacing: 0.08em; }
.kpi-value { font-family: var(--font-mark); font-size: 36px; color: var(--ink100); margin-top: 4px; }
.chart { position: relative; height: 200px; background: var(--paper-raised); border: 1px solid var(--ink20); border-radius: 2px; margin: 16px 0; overflow: hidden; }
.chart svg { width: 100%; height: 100%; }
.bar-group { display: flex; gap: 8px; flex-wrap: wrap; margin: 16px 0; }
.bar-item { display: flex; align-items: center; gap: 8px; min-width: 120px; }
.bar-track { height: 6px; background: var(--ink20); border-radius: 2px; flex: 1; min-width: 60px; position: relative; }
.bar-fill { height: 100%; background: var(--ink80); border-radius: 2px; transition: width var(--fade); }
.bar-label { font-size: 12px; color: var(--ink60); white-space: nowrap; min-width: 48px; }
.bar-count { font-family: var(--font-mark); font-size: 14px; color: var(--ink100); min-width: 32px; text-align: right; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
th { text-align: left; font-weight: 400; color: var(--ink60); font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; padding: 8px 12px; border-bottom: 1px solid var(--ink20); }
td { padding: 8px 12px; border-bottom: 1px solid var(--ink20); color: var(--ink80); vertical-align: top; }
td:first-child { color: var(--ink100); font-family: var(--font-mark); font-size: 15px; }
.tag { display: inline-block; font-size: 11px; padding: 2px 8px; border: 1px solid var(--ink20); border-radius: 2px; color: var(--ink60); margin-right: 4px; }
.time { font-size: 12px; color: var(--ink40); font-variant-numeric: tabular-nums; }
.controls { display: flex; gap: 8px; margin: 24px 0; }
.controls button { font-family: var(--font-prose); font-size: 14px; padding: 6px 16px; background: var(--paper-raised); border: 1px solid var(--ink20); border-radius: 2px; color: var(--ink80); cursor: pointer; transition: opacity var(--fade); }
.controls button:hover { opacity: 0.7; }
.controls button.active { background: var(--ink100); color: var(--paper); border-color: var(--ink100); }
.loading { color: var(--ink40); font-size: 14px; padding: 40px 0; text-align: center; }
.props { font-size: 12px; color: var(--ink40); max-width: 240px; word-break: break-all; }
@media (max-width: 480px) {
  .kpi-row { grid-template-columns: 1fr 1fr; }
  table { font-size: 12px; }
  td, th { padding: 6px 8px; }
}
</style>
</head>
<body>

<h1>WHISPER<small>遥测面板</small></h1>

<div class="controls" id="controls">
  <button data-days="1">今天</button>
  <button data-days="7" class="active">7 天</button>
  <button data-days="30">30 天</button>
</div>

<div id="app"><p class="loading">正在加载数据…</p></div>

<script>
(function() {
  let currentDays = 7;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => document.querySelectorAll(s);

  function fmtTime(ts) {
    const d = new Date(ts);
    const pad = (n) => String(n).padStart(2, '0');
    return pad(d.getMonth()+1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fmtDay(epochDay) {
    const d = new Date(epochDay * 86400000);
    const pad = (n) => String(n).padStart(2, '0');
    return pad(d.getMonth()+1) + '/' + pad(d.getDate());
  }

  async function load(days) {
    currentDays = days;
    $$('#controls button').forEach(b => b.classList.toggle('active', +b.dataset.days === days));
    $('#app').innerHTML = '<p class="loading">正在加载数据…</p>';

    try {
      const [statsRes, eventsRes] = await Promise.all([
        fetch('/api/stats?days=' + days),
        fetch('/api/events?limit=50')
      ]);
      const stats = await statsRes.json();
      const events = await eventsRes.json();
      render(stats, events.results || []);
    } catch(e) {
      $('#app').innerHTML = '<p class="loading">加载失败: ' + e.message + '</p>';
    }
  }

  function makeBars(items, labelKey, countKey) {
    if (!items || !items.length) return '<p style="color:var(--ink40);font-size:14px">暂无数据</p>';
    const max = Math.max(...items.map(i => i[countKey]));
    return '<div class="bar-group">' + items.map(item =>
      '<div class="bar-item" style="width:100%">' +
        '<span class="bar-label">' + esc(String(item[labelKey] || '—')) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + (max ? (item[countKey]/max*100) : 0) + '%"></span></span>' +
        '<span class="bar-count">' + item[countKey] + '</span>' +
      '</div>'
    ).join('') + '</div>';
  }

  function makeDailyChart(daily) {
    if (!daily || !daily.length) return '<div class="chart"><svg></svg></div>';

    const dayMap = {};
    daily.forEach(r => {
      const key = r.day_epoch;
      if (!dayMap[key]) dayMap[key] = 0;
      dayMap[key] += r.count;
    });

    const days = Object.keys(dayMap).sort((a,b) => a - b);
    if (!days.length) return '<div class="chart"><svg></svg></div>';

    const values = days.map(d => dayMap[d]);
    const max = Math.max(...values, 1);
    const w = 100 / days.length;

    const padT = 20, padB = 30, padL = 4, padR = 4;
    const chartH = 200 - padT - padB;

    let bars = '';
    let labels = '';
    days.forEach((d, i) => {
      const x = padL + (i / days.length) * (100 - padL - padR);
      const barW = Math.max(0.5, (100 - padL - padR) / days.length - 1);
      const h = (values[i] / max) * chartH;
      const y = padT + chartH - h;
      bars += '<rect x="' + x + '%" y="' + y + '" width="' + barW + '%" height="' + h + '" fill="var(--ink80)" rx="1"/>';
      if (days.length <= 14 || i % Math.ceil(days.length / 7) === 0) {
        labels += '<text x="' + (x + barW/2) + '%" y="' + (200 - 8) + '" text-anchor="middle" fill="var(--ink40)" font-size="10" font-family="var(--font-prose)">' + fmtDay(+d) + '</text>';
      }
    });

    return '<div class="chart"><svg viewBox="0 0 100 200" preserveAspectRatio="none">' + bars + '</svg>' +
      '<svg style="position:absolute;inset:0" viewBox="0 0 100 200">' + labels + '</svg></div>';
  }

  function esc(s) {
    const el = document.createElement('span');
    el.textContent = s;
    return el.innerHTML;
  }

  function render(stats, events) {
    const totalsMap = {};
    (stats.totals || []).forEach(t => { totalsMap[t.event] = t.count; });

    const totalEvents = Object.values(totalsMap).reduce((a, b) => a + b, 0);
    const quizStarts = totalsMap['quiz_start'] || 0;
    const quizComplete = totalsMap['quiz_complete'] || 0;
    const resultViews = totalsMap['result_view'] || 0;
    const completionRate = quizStarts > 0 ? Math.round(quizComplete / quizStarts * 100) : 0;

    let html = '';

    html += '<div class="kpi-row">';
    html += '<div class="kpi"><div class="kpi-label">Sessions</div><div class="kpi-value">' + (stats.uniqueSessions || 0) + '</div></div>';
    html += '<div class="kpi"><div class="kpi-label">Events</div><div class="kpi-value">' + totalEvents + '</div></div>';
    html += '<div class="kpi"><div class="kpi-label">Quiz Start</div><div class="kpi-value">' + quizStarts + '</div></div>';
    html += '<div class="kpi"><div class="kpi-label">Completion</div><div class="kpi-value">' + completionRate + '%</div></div>';
    html += '</div>';

    html += '<h2>每日事件</h2>';
    html += makeDailyChart(stats.daily);

    html += '<h2>事件分布</h2>';
    html += makeBars(stats.totals, 'event', 'count');

    html += '<h2>人格类型 Top</h2>';
    html += makeBars(stats.topCodes, 'code', 'count');

    html += '<h2>进入时刻</h2>';
    html += makeBars(stats.topRouting, 'routing', 'count');

    html += '<h2>最近事件</h2>';
    if (events.length) {
      html += '<table><thead><tr><th>Event</th><th>Properties</th><th>Time</th></tr></thead><tbody>';
      events.forEach(e => {
        html += '<tr><td>' + esc(e.event) + '</td><td class="props">' + esc(e.properties || '{}') + '</td><td class="time">' + fmtTime(e.created_at) + '</td></tr>';
      });
      html += '</tbody></table>';
    } else {
      html += '<p style="color:var(--ink40);font-size:14px">暂无事件</p>';
    }

    $('#app').innerHTML = html;
  }

  // Bind controls
  $$('#controls button').forEach(btn => {
    btn.addEventListener('click', () => load(+btn.dataset.days));
  });

  load(7);
})();
</script>
</body>
</html>`;
}
