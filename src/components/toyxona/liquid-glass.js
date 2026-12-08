// Shisha ustida sichqoncha/barmoq yurganda yorug'lik dog'i ergashadi (--mx, --my).
const SEL = ".btn,.chip,.opt,.cc,.card,.ex>div,.why>div,.faq details,.x,.fab,.d,.map";
export function initLiquidGlass() {
  if (typeof document === "undefined") return () => {};
  let raf = 0, last = null;
  const on = (e) => {
    const el = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!el) return;
    last = { el, x: e.clientX, y: e.clientY };
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = last.el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      last.el.style.setProperty("--mx", (((last.x - r.left) / r.width) * 100).toFixed(1) + "%");
      last.el.style.setProperty("--my", (((last.y - r.top) / r.height) * 100).toFixed(1) + "%");
    });
  };
  document.addEventListener("pointermove", on, { passive: true });
  document.addEventListener("pointerdown", on, { passive: true });
  return () => {
    document.removeEventListener("pointermove", on);
    document.removeEventListener("pointerdown", on);
    if (raf) cancelAnimationFrame(raf);
  };
}