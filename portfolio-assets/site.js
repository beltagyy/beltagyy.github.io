const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const navLinks = [...document.querySelectorAll(".site-header a[href^='#']")].filter(
  (link) => link.hash !== "#top",
);
const sections = navLinks.map((link) => document.querySelector(link.hash));
const progress = document.querySelector(".scroll-progress");
const header = document.querySelector(".site-header");
const timeline = document.querySelector(".timeline");
const timelineRoles = [...timeline.querySelectorAll(":scope > li")];
let scrollFrame = 0;

function updateNavigation() {
  const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
  const scrollable = scrollHeight - clientHeight;
  progress.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, scrollTop / scrollable) : 0})`;

  const marker = header.offsetHeight + 120;
  const current = sections.findLast((section) => section.getBoundingClientRect().top <= marker);
  const active = scrollable > 0 && scrollTop >= scrollable - 2 ? sections.at(-1) : current;
  for (const link of navLinks) {
    if (link.hash === `#${active?.id}`) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  const readingLine = clientHeight * 0.65;
  const bounds = timeline.getBoundingClientRect();
  const careerProgress = Math.min(1, Math.max(0, (readingLine - bounds.top) / bounds.height));
  timeline.style.setProperty("--timeline-progress", careerProgress);
  for (const role of timelineRoles) {
    role.classList.toggle("reached", role.getBoundingClientRect().top <= readingLine);
  }
  scrollFrame = 0;
}

function scheduleNavigation() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateNavigation);
}

window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation);
scheduleNavigation();

const revealObserver = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("visible");
    observer.unobserve(entry.target);
  }
}, { threshold: 0.06, rootMargin: "0px 0px 24px" });

document.querySelectorAll(".reveal").forEach((section) => revealObserver.observe(section));
document.documentElement.classList.add("reveal-ready");

const projectFilters = document.querySelector(".filters");
const filterButtons = [...projectFilters.querySelectorAll("button")];
const projects = [...document.querySelectorAll(".project")];
const results = document.querySelector("#project-results");
projectFilters.hidden = false;

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    const { filter } = button.dataset;
    for (const option of filterButtons) option.setAttribute("aria-pressed", String(option === button));

    let count = 0;
    for (const project of projects) {
      const show = filter === "all" || project.dataset.category === filter;
      project.hidden = !show;
      if (!show) continue;

      count++;
      project.classList.add("visible");
      project.classList.remove("flash");
      requestAnimationFrame(() => project.classList.add("flash"));
    }
    results.textContent = `${count} projects shown.`;
    scheduleNavigation();
  });
}

const photo = document.querySelector(".photo-frame");
const heroMotion = document.querySelector("#hero-motion");
let photoInView = false;
let heroPaused = false;

function syncHeroMotion() {
  const reduced = motionPreference.matches;
  const enabled = !heroPaused && !reduced;
  photo.classList.toggle("motion-ready", !reduced);
  photo.classList.toggle("motion-running", enabled && photoInView && !document.hidden);
  heroMotion.hidden = reduced;
  heroMotion.textContent = heroPaused ? "Play motion" : "Pause motion";
  heroMotion.setAttribute("aria-label", heroPaused ? "Play terminal animation" : "Pause terminal animation");
  if (!enabled) resetPhotoPosition();
}

function resetPhotoPosition() {
  photo.style.removeProperty("--image-x");
  photo.style.removeProperty("--image-y");
}

const photoObserver = new IntersectionObserver(([entry]) => {
  photoInView = entry.isIntersecting;
  syncHeroMotion();
}, { threshold: 0.15 });
photoObserver.observe(photo);
heroMotion.addEventListener("click", () => {
  heroPaused = !heroPaused;
  syncHeroMotion();
});
motionPreference.addEventListener("change", syncHeroMotion);
document.addEventListener("visibilitychange", syncHeroMotion);
syncHeroMotion();

if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
  photo.addEventListener("pointermove", (event) => {
    if (heroPaused || motionPreference.matches) return;
    const bounds = photo.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    photo.style.setProperty("--image-x", `${x * -29}px`);
    photo.style.setProperty("--image-y", `${y * -23}px`);
  });
  photo.addEventListener("pointerleave", resetPhotoPosition);
}

function lorenzPath() {
  const points = [];
  const step = 0.006;
  let x = 0.1;
  let y = 0;
  let z = 0;
  for (let index = 0; index < 3900; index++) {
    const dx = 10 * (y - x);
    const dy = x * (28 - z) - y;
    const dz = x * y - (8 / 3) * z;
    x += dx * step;
    y += dy * step;
    z += dz * step;
    if (index >= 750) points.push([x, y, z - 25]);
  }
  return points;
}

function setupAttractor(canvas) {
  const context = canvas.getContext("2d");
  if (!context) return;

  const points = lorenzPath();
  const toggle = document.querySelector("#motion-toggle");
  let paused = motionPreference.matches;
  let inView = false;
  let frame = 0;
  let lastTime = 0;
  let timeVisible = 0;
  let angle = -0.28;

  function render(rotation) {
    const { width, height } = canvas;
    const cosine = Math.cos(rotation);
    const sine = Math.sin(rotation);
    const scale = height / 57;
    context.clearRect(0, 0, width, height);
    for (let index = 0; index < points.length - 1; index += 26) {
      context.beginPath();
      const end = Math.min(index + 26, points.length - 1);
      for (let offset = index; offset <= end; offset++) {
        const [x, y, z] = points[offset];
        const horizontal = (x * cosine - y * sine) * scale;
        const depth = x * sine + y * cosine;
        const px = width / 2 + horizontal;
        const py = height * 0.51 + (-z + 0.18 * depth) * scale;
        if (offset === index) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.strokeStyle = `rgba(200, 250, 119, ${0.22 + index / points.length * 0.53})`;
      context.lineWidth = width / 580;
      context.stroke();
    }
  }

  function animate(now) {
    frame = 0;
    if (paused || !inView || document.hidden) return;
    const elapsed = lastTime ? Math.min(now - lastTime, 75) : 0;
    lastTime = now;
    timeVisible += elapsed;
    angle = -0.28 + 0.36 * Math.sin(timeVisible / 2750);
    render(angle);
    frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    toggle.textContent = paused ? "Play" : "Pause";
    toggle.setAttribute("aria-label", paused ? "Play Lorenz attractor animation" : "Pause Lorenz attractor animation");
    if (paused || !inView || document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    } else if (!frame) {
      frame = requestAnimationFrame(animate);
    }
  }

  render(angle);
  toggle.hidden = false;
  toggle.addEventListener("click", () => {
    paused = !paused;
    syncMotion();
  });
  motionPreference.addEventListener("change", ({ matches }) => {
    paused = matches;
    syncMotion();
  });
  document.addEventListener("visibilitychange", syncMotion);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncMotion();
  });
  observer.observe(canvas);
  syncMotion();
}

setupAttractor(document.querySelector("#attractor"));
