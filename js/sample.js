import { addDays, startOfDay } from "./util.js";

const HOUR = 60 * 60 * 1000;

/** ふりかえり画面の見本。直近7日分で、保存はしない */
export function sampleEntries() {
  const now = Date.now();
  const first = addDays(startOfDay(now), -6);
  const names = ["ショート動画", "SNS", "ゲーム"];
  const entries = {};
  let n = 0;
  const add = (entry) => {
    entries[`s${n++}`] = entry;
  };

  [95, 80, 110, 55, 60, 40, 35].forEach((total, i) => {
    const day = addDays(first, i);
    const a = Math.round((total * 0.5) / 5) * 5;
    const b = Math.round((total * 0.3) / 5) * 5;
    [a, b, total - a - b].forEach((m, j) => {
      add({ t: Math.min(day + [21, 12, 18][j] * HOUR, now), k: "use", c: names[j], m });
    });
    [22, 13, 21.5].forEach((hour, j) => {
      const t = day + hour * HOUR;
      if (t <= now) add({ t, k: "urge", c: names[j % 2], ok: j < i / 2 });
    });
    if (i % 2) add({ t: Math.min(day + 7 * HOUR, now), k: "calm", c: "散歩", m: 20 });
  });
  return entries;
}
