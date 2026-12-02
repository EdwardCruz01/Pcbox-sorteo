// Recortes visuales de la lámina proporcionada, sin alterar el contenido del sitio.
const scenes = [
  ["inicio", [["corner left top", "0 760 380 320"], ["corner right top", "1060 760 388 320"]]],
  ["sorteos", [["pine left top", "1170 0 278 220"], ["gift right bottom", "25 406 260 235"]]],
  ["como-participar", [["star right bottom", "1050 430 260 185"]]],
  ["pagos", [["pine left bottom", "1170 0 278 220"]]],
  ["tienda", [["gift right bottom", "25 406 260 235"]]],
  ["mis-tickets", [["star left bottom", "1050 430 260 185"]]],
  ["ganadores", [["corner right top", "1060 760 388 320"], ["gift left bottom", "25 406 260 235"]]],
  ["soporte", [["pine right bottom", "1170 0 278 220"]]],
];

const svgNamespace = "http://www.w3.org/2000/svg";

function ornament(className, viewBox, source) {
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("viewBox", viewBox);
  svg.setAttribute("class", `christmas-ornament ${className}`);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const image = document.createElementNS(svgNamespace, "image");
  image.setAttribute("href", source);
  image.setAttribute("width", "1448");
  image.setAttribute("height", "1086");
  svg.append(image);
  return svg;
}

function boundedCount(value, fallback, max) {
  return Number.isFinite(value) ? Math.max(0, Math.min(max, Math.floor(value))) : fallback;
}

export function mountChristmasDecor({ config, asset }) {
  if (!config.christmasEnabled) return () => {};

  const layer = document.createElement("div");
  layer.className = "christmas-snow";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);

  const sections = [];
  const source = asset("christmas/ornamentos.webp");
  scenes.forEach(([id, decorations]) => {
    const section = document.getElementById(id);
    if (!section) return;
    section.classList.add("christmas-scene-host");
    const scene = document.createElement("div");
    scene.className = `christmas-scene${config.animationsEnabled ? "" : " is-visible"}`;
    scene.setAttribute("aria-hidden", "true");
    decorations.forEach(([name, viewBox]) => scene.append(ornament(name, viewBox, source)));
    section.append(scene);
    sections.push({ section, scene });
  });

  const smallScreen = window.matchMedia("(max-width: 700px)");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function updateSnow() {
    layer.replaceChildren();
    if (!config.animationsEnabled || reducedMotion.matches) return;
    const density = config.snowDensity || {};
    const small = smallScreen.matches
      ? boundedCount(density.mobile, 14, 35)
      : boundedCount(density.desktop, 30, 60);
    const medium = smallScreen.matches
      ? boundedCount(density.mediumMobile, 2, 6)
      : boundedCount(density.mediumDesktop, 4, 10);
    const flakes = document.createDocumentFragment();
    for (let i = 0; i < small + medium; i += 1) {
      const flake = document.createElement("span");
      const isMedium = i >= small;
      flake.className = isMedium ? "christmas-flake medium" : "christmas-flake small";
      if (isMedium) flake.textContent = "❄";
      // Se distribuyen en los márgenes para no competir con formularios ni títulos.
      const edge = 0.6 + ((i * 37) % 85) / 10;
      flake.style.left = `${i % 2 ? 100 - edge : edge}%`;
      flake.style.setProperty("--snow-duration", `${isMedium ? 22 + (i % 3) * 4 : 8 + (i % 7) * 1.4}s`);
      flake.style.setProperty("--snow-delay", `${isMedium ? -(i % 6) * 4 : -(i % 12) * 1.3}s`);
      flake.style.setProperty("--snow-drift", `${(i % 2 ? -1 : 1) * (8 + (i % 5) * 4)}px`);
      flakes.append(flake);
    }
    layer.append(flakes);
  }

  function updateVisibility() {
    layer.classList.toggle("is-paused", document.hidden);
  }

  let observer;
  if (config.animationsEnabled && !reducedMotion.matches && "IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.querySelector(".christmas-scene")?.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.02 });
    sections.forEach(({ section }) => observer.observe(section));
  } else {
    sections.forEach(({ scene }) => scene.classList.add("is-visible"));
  }

  function onMotionChange() {
    if (reducedMotion.matches) sections.forEach(({ scene }) => scene.classList.add("is-visible"));
    updateSnow();
  }

  updateSnow();
  updateVisibility();
  smallScreen.addEventListener("change", updateSnow);
  reducedMotion.addEventListener("change", onMotionChange);
  document.addEventListener("visibilitychange", updateVisibility);

  return () => {
    observer?.disconnect();
    smallScreen.removeEventListener("change", updateSnow);
    reducedMotion.removeEventListener("change", onMotionChange);
    document.removeEventListener("visibilitychange", updateVisibility);
    sections.forEach(({ section, scene }) => {
      section.classList.remove("christmas-scene-host");
      scene.remove();
    });
    layer.remove();
  };
}
