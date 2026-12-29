// 記録と設定。すべて端末内の localStorage に保存する。
//
// entries: { [id]: { t: 日時(ミリ秒), k: 種類, c: 候補名, m?: 分, ok?: 見ずに越えたか } }
//   k は "use"(見た時間) / "calm"(静かな時間) / "urge"(見たくなった)

const KEY = "nagi-v1";
const NAME_MAX = 12;

const DEFAULTS = {
  limit: 60,
  use: ["ショート動画", "SNS", "ゲーム", "動画配信", "ネット通販"],
  calm: ["散歩", "運動", "読書", "音楽", "人と話す", "入浴"],
  off: ["ネット通販"], // 候補に出さないもの
  run: null, // 時間を決めて見ている間だけ { c, start, end }
  seen: false, // 使い方の説明を閉じたか
};

export const store = { entries: {}, settings: { ...DEFAULTS }, saveFailed: false };

let notify = () => {};
export const onChange = (fn) => {
  notify = fn;
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    store.entries = saved?.entries ?? {};
    store.settings = { ...DEFAULTS, ...saved?.settings };
  } catch {
    // 読めないときは初期状態で始める
  }
}

function save() {
  try {
    const { entries, settings } = store;
    localStorage.setItem(KEY, JSON.stringify({ entries, settings }));
    store.saveFailed = false;
  } catch {
    store.saveFailed = true;
  }
  notify();
}

load();

// 別のタブで変更されたら読み直し、古い内容で上書きしないようにする
addEventListener("storage", (e) => {
  if (e.key === KEY || e.key === null) {
    load();
    notify();
  }
});

export const newId = () => `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function putEntry(id, entry) {
  store.entries[id] = entry;
  save();
}

export function removeEntry(id) {
  delete store.entries[id];
  save();
}

export function replaceEntries(entries) {
  store.entries = entries;
  save();
}

export function updateSettings(patch) {
  Object.assign(store.settings, patch);
  save();
}

/** 記録を新しい順の配列にする */
export const toList = (entries) =>
  Object.entries(entries)
    .map(([id, entry]) => ({ id, ...entry }))
    .sort((a, b) => b.t - a.t);

export const activeChoices = (kind) => store.settings[kind].filter((c) => !store.settings.off.includes(c));

export function exportText() {
  const { limit, use, calm, off } = store.settings;
  return JSON.stringify({ app: "nagi", v: 1, E: store.entries, S: { limit, use, calm, off } });
}

const cleanNames = (list) =>
  Array.isArray(list)
    ? [...new Set(list.filter((x) => typeof x === "string" && x).map((x) => x.slice(0, NAME_MAX)))].slice(
        0,
        60,
      )
    : [];

function cleanEntry(raw) {
  if (!raw || !["use", "calm", "urge"].includes(raw.k) || typeof raw.c !== "string") return null;
  const t = Number(raw.t);
  if (!(t > 0 && t < 8e15)) return null;
  const entry = { t, k: raw.k, c: raw.c.slice(0, NAME_MAX) };
  if (raw.k === "urge") return { ...entry, ok: Boolean(raw.ok) };
  const m = Math.round(Number(raw.m));
  return m > 0 && m <= 600 ? { ...entry, m } : null;
}

/** バックアップの文字を今の記録に足し、戻した件数を返す。形式が違えば例外を投げる */
export function importText(text) {
  const data = JSON.parse(text);
  if (data?.app !== "nagi" || !data.E) throw new Error("なぎのバックアップではありません");

  let count = 0;
  for (const [id, raw] of Object.entries(data.E)) {
    const entry = /^[a-z0-9]{1,40}$/i.test(id) && cleanEntry(raw);
    if (!entry) continue;
    store.entries[id] = entry;
    count++;
  }

  const saved = data.S ?? {};
  const patch = { seen: true };
  if (saved.limit >= 10 && saved.limit <= 240) patch.limit = Number(saved.limit);
  for (const kind of ["use", "calm"]) {
    patch[kind] = [...new Set([...store.settings[kind], ...cleanNames(saved[kind])])];
  }
  if (Array.isArray(saved.off)) patch.off = cleanNames(saved.off);
  updateSettings(patch);
  return count;
}
