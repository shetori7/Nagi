import { $ } from "./util.js";

const LENGTH = 60; // 全体の秒数
const INHALE = 4;
const EXHALE = 6;

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0;

/** 1分間の呼吸を始め、終わったら onDone を呼ぶ */
export function startBreathing(onDone) {
  stopBreathing();
  const startedAt = Date.now();
  let shownCue = "";

  const step = () => {
    const seconds = (Date.now() - startedAt) / 1000;
    if (seconds >= LENGTH) return onDone();

    const phase = seconds % (INHALE + EXHALE);
    const inhaling = phase < INHALE;
    const level = inhaling
      ? (1 - Math.cos((phase / INHALE) * Math.PI)) / 2
      : (1 + Math.cos(((phase - INHALE) / EXHALE) * Math.PI)) / 2;

    // 読み上げが繰り返されないよう、変わったときだけ書き換える
    const cue = inhaling ? "吸って" : "ゆっくり吐いて";
    if (cue !== shownCue) $("cue").textContent = shownCue = cue;
    $("left").textContent = `あと${Math.ceil(LENGTH - seconds)}秒`;
    $("tide").style.transform = `translateY(${reducedMotion.matches ? 60 : 82 - level * 50}%)`;
    frame = requestAnimationFrame(step);
  };
  step();
}

export function stopBreathing() {
  cancelAnimationFrame(frame);
}
