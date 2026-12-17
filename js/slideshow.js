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
    dot.setAttribute("aria-label", "Show " + slide.alt);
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

function schedule() {
    clearInterval(timer);
    toggle.textContent = paused ? "▶" : "❚❚";
    toggle.setAttribute("aria-label", paused ? "Play slideshow" : "Pause slideshow");
    if (!paused && !document.hidden) {
        timer = setInterval(() => show((current + 1) % slides.length), 6000);
    }
}

document.addEventListener("visibilitychange", schedule);
show(0);
schedule();
