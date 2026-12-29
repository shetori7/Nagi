import { $, WEEKDAYS, addDays, escapeHtml, formatDay, formatTime, startOfDay } from "./util.js";
import { activeChoices, store, toList } from "./store.js";
import { sampleEntries } from "./sample.js";

/** 保存しない画面の状態 */
export const ui = {
  tab: "today",
  weekOffset: 0, // 0が今週、-1が前の週
  selectedDay: null,
  demo: false,
  sheet: null, // 記録の入力中 { id?, k, c, m, day, t? }
  breath: null, // 呼吸の画面 { c, done }
};

let drawnDay = 0;

const onDay = (list, day) => list.filter((e) => startOfDay(e.t) === day);
const minutes = (list, kind) => list.reduce((sum, e) => sum + (e.k === kind ? e.m : 0), 0);

const chips = (names, current) =>
  names
    .map((name) => {
      const c = escapeHtml(name);
      return `<button type="button" data-choice="${c}" aria-pressed="${name === current}">${c}</button>`;
    })
    .join("");

function entryRow(e, readOnly) {
  const urge = e.k === "urge";
  const note = urge ? (e.ok ? " 見ずに越えた" : " 時間を決めて見た") : "";
  const label = escapeHtml(e.c) + note;
  const id = escapeHtml(e.id);
  const fixed = readOnly || urge;
  return `<li>
    <button data-edit="${id}" ${fixed ? "disabled" : ""}>
      <span>${label}<br><small>${formatTime(e.t)}${e.k === "calm" ? " 静かな時間" : ""}</small></span>
      <span>${urge ? "" : `${e.m}分`}</span>
    </button>
    ${readOnly ? "" : `<button class="link" data-delete="${id}" aria-label="${label}を削除">削除</button>`}
  </li>`;
}

const entryList = (list, readOnly = false) =>
  list.length ? `<ul>${list.map((e) => entryRow(e, readOnly)).join("")}</ul>` : "";

function wavePath(y, height, flip) {
  let d = `M-240 ${y}`;
  for (let i = 0; i < 10; i++) d += `q60 ${(i + flip) % 2 ? height * 2 : -height * 2} 120 0`;
  return `${d}V460H-240Z`;
}

function drawSea(ratio, calmCount) {
  const rough = Math.min(ratio, 1.3);
  const height = 3 + rough * 20;
  $("p1").setAttribute("d", wavePath(272, height * 0.7, 0));
  $("p2").setAttribute("d", wavePath(305, height, 1));
  $("p3").setAttribute("d", wavePath(350, height, 0));
  $("boat").style.setProperty("--r", `${2 + rough * 9}deg`);

  // 静かな時間の記録1件につき、カモメが1羽(6羽まで)
  $("gulls").innerHTML = Array.from({ length: Math.min(calmCount, 6) }, (_, i) => {
    const back = i > 2;
    const x = 90 + (i % 3) * 62 + (back ? 28 : 0);
    const y = back ? 186 : 158 + (i % 2) * 10;
    return `<path d="M${x} ${y}q9 -11 16 0q8 -11 17 0"/>`;
  }).join("");
}

function drawToday() {
  const { settings, entries } = store;
  const now = new Date();
  const list = onDay(toList(entries), startOfDay(now));
  const used = minutes(list, "use");
  const ratio = used / settings.limit;

  $("date").textContent = `${now.getMonth() + 1}月${now.getDate()}日 ${WEEKDAYS[now.getDay()]}曜日`;
  $("mood").textContent =
    ratio < 0.5 ? "今日の海はおだやか" : ratio < 1 ? "少し波が出てきました" : "今日は波が高めです";
  $("used").textContent =
    used <= settings.limit
      ? `見た時間 ${used}分、目安まであと${settings.limit - used}分`
      : `見た時間 ${used}分、目安より${used - settings.limit}分多め`;
  drawSea(ratio, list.filter((e) => e.k === "calm").length);

  $("intro").hidden = settings.seen || Object.keys(entries).length > 0;
  $("list").innerHTML =
    entryList(list) ||
    '<p class="none">まだ記録はありません。見たくなったら、上の赤いボタンで1分だけ呼吸してみてください。静かな時間を記録すると、空にカモメが飛びます。</p>';
  $("run").hidden = !settings.run;
  if (settings.run) $("rcat").textContent = `${settings.run.c}を見ています`;
}

function barRows(rows, unit) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return rows
    .map(
      ([label, n]) =>
        `<div class="hr"><span>${escapeHtml(label)}</span><i style="width:${(n / max) * 100}%"></i><span>${n}${unit}</span></div>`,
    )
    .join("");
}

const TIME_BANDS = [
  ["朝 5〜11時", 5, 11],
  ["昼 11〜17時", 11, 17],
  ["夜 17〜23時", 17, 23],
  ["深夜 23〜5時", 23, 29],
];

const inBand = (time, from, to) => {
  const hour = new Date(time).getHours();
  const h = hour < 5 ? hour + 24 : hour;
  return h >= from && h < to;
};

function drawWeek() {
  const BAR = 128; // グラフの高さ(px)。上に数字の分として22pxあける
  const { limit } = store.settings;
  const all = toList(ui.demo ? sampleEntries() : store.entries);
  const first = addDays(startOfDay(Date.now()), -6 + ui.weekOffset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(first, i));
  const week = all.filter((e) => e.t >= first && e.t < addDays(first, 7));
  const totals = days.map((day) => minutes(onDay(week, day), "use"));
  const max = Math.max(limit * 1.25, ...totals);
  if (!days.includes(ui.selectedDay)) ui.selectedDay = days[6];

  $("wk").textContent = `${formatDay(first)}〜${formatDay(days[6])}`;
  $("next").disabled = ui.weekOffset >= 0;
  $("bars").innerHTML =
    `<div class="lim" style="top:${22 + BAR - (limit / max) * BAR}px"></div>` +
    days
      .map(
        (day, i) => `<button data-day="${day}" class="${totals[i] > limit ? "over" : ""}"
          aria-pressed="${day === ui.selectedDay}" aria-label="${formatDay(day)} ${totals[i]}分">
          <span class="t">${totals[i] || ""}<i style="height:${(totals[i] / max) * BAR}px"></i></span>
          ${WEEKDAYS[new Date(day).getDay()]}
        </button>`,
      )
      .join("");
  $("barnote").textContent =
    `${ui.demo ? "見本のデータを表示中。" : ""}数字は見た時間(分)、点線は目安の${limit}分です。`;

  const urges = week.filter((e) => e.k === "urge");
  $("big").innerHTML = `
    <div><b>${urges.filter((e) => e.ok).length} / ${urges.length}回</b>見ずに越えた波</div>
    <div><b>${minutes(week, "calm")}分</b>静かな時間</div>`;

  const byName = new Map();
  for (const e of week) if (e.k === "use") byName.set(e.c, (byName.get(e.c) ?? 0) + e.m);
  const top = [...byName].sort((a, b) => b[1] - a[1]).slice(0, 5);
  $("cats").innerHTML = top.length ? barRows(top, "分") : '<p class="sub">この週の記録はまだありません。</p>';

  const bands = TIME_BANDS.map(([label, from, to]) => [
    label,
    urges.filter((e) => inBand(e.t, from, to)).length,
  ]);
  $("bands").innerHTML = urges.length
    ? barRows(bands, "回")
    : '<p class="sub">赤いボタンを使うと、ここに時間帯の傾向が出ます。</p>';

  $("dayh").textContent = `${formatDay(ui.selectedDay)}の記録`;
  $("daylist").innerHTML =
    entryList(onDay(all, ui.selectedDay), ui.demo) || '<p class="sub">記録はありません。</p>';
  $("demo").textContent = ui.demo ? "自分の記録に戻る" : "見本のデータで見てみる";
}

function drawSettings() {
  const { settings, saveFailed } = store;
  $("limv").textContent = `${settings.limit}分`;
  $("limit").value = settings.limit;
  for (const kind of ["use", "calm"]) {
    $(`set${kind}`).innerHTML = settings[kind]
      .map((name) => {
        const c = escapeHtml(name);
        return `<button data-toggle="${c}" aria-pressed="${!settings.off.includes(name)}">${c}</button>`;
      })
      .join("");
  }
  $("store").textContent = saveFailed
    ? "このブラウザには記録を保存できません。ページを閉じると記録が消えます。プライベートブラウズを使っている場合は、通常のタブで開いてください。"
    : "記録はこのブラウザだけに保存し、サイトの運営者には送りません。ブラウザのデータを消すと記録も消えます。";
  $("home").hidden = matchMedia("(display-mode: standalone)").matches || Boolean(navigator.standalone);
}

function drawSheet() {
  const { sheet } = ui;
  $("veil").hidden = !sheet;
  if (!sheet) return;

  $("sh").textContent = sheet.id
    ? "記録を直す"
    : sheet.k === "use"
      ? "何をどれくらい見ましたか"
      : "どんな静かな時間でしたか";
  const names = activeChoices(sheet.k);
  if (sheet.c && !names.includes(sheet.c)) names.push(sheet.c);
  $("scat").innerHTML = names.length
    ? chips(names, sheet.c)
    : '<p class="sub">設定で候補を選んでください。</p>';
  $("smin").textContent = `${sheet.m}分`;
  $("spre").innerHTML = [5, 10, 15, 30, 60]
    .map((m) => `<button data-minutes="${m}" aria-pressed="${m === sheet.m}">${m}分</button>`)
    .join("");
  $("sday").innerHTML = sheet.id
    ? `<span>${new Date(sheet.t).toLocaleDateString("ja-JP")} ${formatTime(sheet.t)}</span>`
    : [
        ["今日", 0],
        ["昨日", -1],
      ]
        .map(([label, n]) => `<button data-offset="${n}" aria-pressed="${sheet.day === n}">${label}</button>`)
        .join("");
}

function drawBreath() {
  const { breath } = ui;
  $("breath").hidden = !breath;
  if (!breath) return;
  $("going").hidden = breath.done;
  $("done").hidden = !breath.done;
  $("ucat").innerHTML = chips(activeChoices("use"), breath.c);
  $("utime").innerHTML = [5, 10, 15, 30]
    .map((m) => `<button data-minutes="${m}">${m}分だけ見る</button>`)
    .join("");
}

export function draw() {
  drawnDay = startOfDay(Date.now());
  for (const tab of ["today", "log", "set"]) $(`v-${tab}`).hidden = tab !== ui.tab;
  for (const button of document.querySelectorAll("nav button")) {
    if (button.dataset.tab === ui.tab) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  if (ui.tab === "today") drawToday();
  if (ui.tab === "log") drawWeek();
  if (ui.tab === "set") drawSettings();
  drawSheet();
  drawBreath();
  tick();
}

/** 1秒ごとに残り時間を進め、日付が変わったら描き直す */
export function tick() {
  const { run } = store.settings;
  if (run) {
    const left = Math.ceil((run.end - Date.now()) / 1000);
    $("rleft").textContent =
      left > 0 ? `あと ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "時間になりました";
  }
  if (startOfDay(Date.now()) !== drawnDay) draw();
}

let toastTimer = 0;

/** 下に短い知らせを出す。undo を渡すと「元に戻す」が付く */
export function toast(message, undo) {
  const [text, button] = $("toast").children;
  text.textContent = message;
  button.hidden = !undo;
  button.onclick = () => {
    undo?.();
    $("toast").hidden = true;
  };
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 6000);
}
