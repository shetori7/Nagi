export const $ = (id) => document.getElementById(id);

export const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** その日の0時(端末の時刻)をミリ秒で返す */
export const startOfDay = (time) => new Date(time).setHours(0, 0, 0, 0);

/** 夏時間のある地域でもずれないよう、日付として加算する */
export const addDays = (time, days) => {
  const d = new Date(time);
  d.setDate(d.getDate() + days);
  return d.getTime();
};

export const WEEKDAYS = "日月火水木金土";

export const formatTime = (time) =>
  new Date(time).toLocaleTimeString("ja-JP", { hour: "numeric", minute: "2-digit" });

export const formatDay = (time) => {
  const d = new Date(time);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};
