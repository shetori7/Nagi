import { $, addDays } from "./util.js";
import {
  activeChoices,
  exportText,
  importText,
  newId,
  onChange,
  putEntry,
  removeEntry,
  replaceEntries,
  store,
  updateSettings,
} from "./store.js";
import { startBreathing, stopBreathing } from "./breath.js";
import { draw, tick, toast, ui } from "./views.js";

const on = (id, handler) => $(id).addEventListener("click", handler);

/** 押されたボタンの data-* を渡す */
const onButtons = (id, handler) =>
  on(id, (e) => {
    const button = e.target.closest("button");
    if (button) handler(button.dataset);
  });

const scrollToTop = () => ($("main").scrollTop = 0);

function addEntry(entry, message) {
  const id = newId();
  putEntry(id, entry);
  toast(message, () => removeEntry(id));
}

// タブ
document.querySelector("nav").addEventListener("click", (e) => {
  const tab = e.target.closest("button")?.dataset.tab;
  if (!tab) return;
  ui.tab = tab;
  scrollToTop();
  draw();
});

// 記録の入力
function openSheet(kind) {
  ui.sheet = { k: kind, c: activeChoices(kind)[0], m: kind === "use" ? 15 : 20, day: 0 };
  draw();
  $("ssave").focus();
}

function closeSheet() {
  ui.sheet = null;
  draw();
}

function changeMinutes(diff) {
  ui.sheet.m = Math.min(600, Math.max(5, ui.sheet.m + diff));
  draw();
}

function saveSheet() {
  const { id, k, c, m, day } = ui.sheet;
  if (!c) return;
  ui.sheet = null;
  if (id) {
    const before = store.entries[id];
    putEntry(id, { ...before, c, m });
    toast("直しました", () => putEntry(id, before));
  } else {
    addEntry({ t: addDays(Date.now(), day), k, c, m }, `${c} ${m}分を記録しました`);
  }
}

on("addUse", () => openSheet("use"));
on("addCalm", () => openSheet("calm"));
on("minus", () => changeMinutes(-5));
on("plus", () => changeMinutes(5));
on("scancel", closeSheet);
on("ssave", saveSheet);
on("veil", (e) => {
  if (e.target === $("veil")) closeSheet();
});
onButtons("scat", ({ choice }) => {
  ui.sheet.c = choice;
  draw();
});
onButtons("spre", (data) => {
  ui.sheet.m = Number(data.minutes);
  draw();
});
onButtons("sday", ({ offset }) => {
  ui.sheet.day = Number(offset);
  draw();
});

// 記録の一覧
for (const id of ["list", "daylist"]) {
  onButtons(id, (data) => {
    const target = data.edit ?? data.delete;
    const entry = store.entries[target];
    if (!entry) return;
    if (data.delete) {
      removeEntry(target);
      toast("削除しました", () => putEntry(target, entry));
    } else {
      ui.sheet = { id: target, ...entry };
      draw();
    }
  });
}

// 見たくなったとき
function finishBreathing() {
  stopBreathing();
  ui.breath.done = true;
  draw();
  $("pass").focus();
}

function closeBreath() {
  stopBreathing();
  ui.breath = null;
  draw();
}

/** 見ている時間を終え、実際にかかった分数を記録する */
function finishRun() {
  const { run } = store.settings;
  if (!run) return;
  const m = Math.min(600, Math.max(1, Math.round((Date.now() - run.start) / 60000)));
  updateSettings({ run: null });
  addEntry({ t: Date.now(), k: "use", c: run.c, m }, `${run.c} ${m}分を記録しました`);
}

on("urge", () => {
  ui.breath = { c: activeChoices("use")[0] ?? "その他", done: false };
  draw();
  startBreathing(finishBreathing);
  $("skip").focus();
});
on("skip", finishBreathing);
on("quit", closeBreath);
onButtons("ucat", ({ choice }) => {
  ui.breath.c = choice;
  draw();
});
on("pass", () => {
  const { c } = ui.breath;
  ui.breath = null;
  addEntry({ t: Date.now(), k: "urge", c, ok: true }, "見ずに越えました");
});
onButtons("utime", (data) => {
  const { c } = ui.breath;
  const start = Date.now();
  ui.breath = null;
  finishRun(); // 前の時間が終わっていなければ、先に記録する
  putEntry(newId(), { t: start, k: "urge", c, ok: false });
  updateSettings({ run: { c, start, end: start + Number(data.minutes) * 60000 } });
  scrollToTop();
});
on("rend", finishRun);

// ふりかえり
function moveWeek(diff) {
  ui.weekOffset = Math.min(0, ui.weekOffset + diff);
  ui.selectedDay = null;
  draw();
}

on("prev", () => moveWeek(-1));
on("next", () => moveWeek(1));
onButtons("bars", ({ day }) => {
  ui.selectedDay = Number(day);
  draw();
});
on("demo", () => {
  ui.demo = !ui.demo;
  ui.weekOffset = 0;
  ui.selectedDay = null;
  scrollToTop();
  draw();
});

// 設定
on("introx", () => updateSettings({ seen: true }));
$("limit").addEventListener("input", (e) => ($("limv").textContent = `${e.target.value}分`));
$("limit").addEventListener("change", (e) => updateSettings({ limit: Number(e.target.value) }));
for (const id of ["setuse", "setcalm"]) {
  onButtons(id, ({ toggle }) => {
    const { off } = store.settings;
    updateSettings({ off: off.includes(toggle) ? off.filter((c) => c !== toggle) : [...off, toggle] });
  });
}
$("addf").addEventListener("submit", (e) => {
  e.preventDefault();
  const kind = e.submitter?.value || "use";
  const name = $("newcat").value.trim();
  if (!name) return;
  if ([...store.settings.use, ...store.settings.calm].includes(name)) {
    toast("同じ名前の候補があります");
    return;
  }
  $("newcat").value = "";
  updateSettings({ [kind]: [...store.settings[kind], name] });
  toast(`${name}を追加しました`, () =>
    updateSettings({ [kind]: store.settings[kind].filter((c) => c !== name) }),
  );
});

on("bcopy", async () => {
  const text = exportText();
  try {
    await navigator.clipboard.writeText(text);
    toast("コピーしました。メモなどに貼って残してください");
  } catch {
    $("btext").value = text;
    $("btext").select();
    toast("下の欄に出しました。選んでコピーしてください");
  }
});
on("bload", () => {
  try {
    const count = importText($("btext").value);
    $("btext").value = "";
    toast(`${count}件の記録を戻しました`);
  } catch {
    toast("読み取れませんでした。コピーした文字を全部貼り付けてください");
  }
});

let wipeTimer = 0;
function disarmWipe() {
  clearTimeout(wipeTimer);
  wipeTimer = 0;
  $("wipe").textContent = "すべての記録を削除";
}
on("wipe", () => {
  if (!Object.keys(store.entries).length) {
    toast("記録はまだありません");
  } else if (!wipeTimer) {
    $("wipe").textContent = "もう一度押すと削除します";
    wipeTimer = setTimeout(disarmWipe, 5000);
  } else {
    disarmWipe();
    const before = store.entries;
    replaceEntries({});
    toast("すべて削除しました", () => replaceEntries({ ...before, ...store.entries }));
  }
});

addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (ui.sheet) closeSheet();
  else if (ui.breath) closeBreath();
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) draw();
});

onChange(draw);
draw();
setInterval(tick, 1000);

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
