const slideshow = document.querySelector("#home-slideshow");
const slides = slideshow.querySelectorAll(".slide");
const controls = document.createElement("div");
controls.className = "slide-dots";
slideshow.append(controls);

let current = 0;
let timer;
let paused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const dots = Array.from(slides, (slide, index) => {
    const dot = document.createElement("button");
    dot.className = "slide-dot";
    dot.addEventListener("click", () => {
        show(index);
        schedule();
    });
    controls.append(dot);
    return dot;
});

const toggle = document.createElement("button");
controls.append(toggle);
toggle.addEventListener("click", () => {
    paused = !paused;
    schedule();
});

function show(index) {
    current = index;
    slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
        dots[i].classList.toggle("is-active", active);
        dots[i].setAttribute("aria-pressed", String(active));
    });
}

function updateLabels() {
    dots.forEach((dot, i) => {
        dot.setAttribute("aria-label", RR.t("home.show", {name: slides[i].alt}));
    });
    controls.lang = RR.lang === 'zh' ? 'zh' : 'en';
    toggle.textContent = paused ? "▶" : "❚❚";
    // The toggle keeps its name as its pressed state changes.
    toggle.setAttribute("aria-label", RR.t("home.play"));
    toggle.setAttribute("aria-pressed", String(!paused));
}

function schedule() {
    clearInterval(timer);
    updateLabels();
    if (!paused && !document.hidden) {
        timer = setInterval(() => show((current + 1) % slides.length), 6000);
    }
}

document.addEventListener("visibilitychange", schedule);
RR.apply(slideshow);
RR.onChange(updateLabels);
show(0);
schedule();
