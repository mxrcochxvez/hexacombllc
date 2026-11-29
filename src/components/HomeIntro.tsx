import HomeIntroCanvas from "./HomeIntroCanvas";

// Runs synchronously during HTML parsing so the warm-paper sheet & hook appear
// immediately on first paint (zero flash of the hero AND zero React hydration
// mismatch because we only tag our own suppressHydrationWarning wrapper div).
const bootIntroScript = `(() => {
  try {
    const stage = document.getElementById("hex-home-intro");
    if (
      !stage ||
      location.hash ||
      document.hidden ||
      window.scrollY > 40 ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      navigator.connection?.saveData
    ) return;
    stage.setAttribute("data-state", "pending");
    window.__hexIntroFailsafe = window.setTimeout(() => {
      if (stage.getAttribute("data-state") === "pending") {
        stage.removeAttribute("data-state");
      }
    }, 4000);
  } catch {}
})();`;

export default function HomeIntro() {
  return (
    <>
      <HomeIntroCanvas />
      <script dangerouslySetInnerHTML={{ __html: bootIntroScript }} />
    </>
  );
}
