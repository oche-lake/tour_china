const slideshow = document.querySelector("#home-slideshow");
const slides = slideshow.querySelectorAll(".slide");
const INTERVAL = 4000;

// Build one dot per slide
const dotsWrap = document.createElement("div");
dotsWrap.className = "slide-dots";
slideshow.appendChild(dotsWrap);

const dots = [...slides].map((_, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slide-dot";
    dot.setAttribute("aria-label", `Show slide ${i + 1}`);
    dot.addEventListener("click", () => {
        show(i);
        restart();
    });
    dotsWrap.appendChild(dot);
    return dot;
});

let current = 0;
let timer;

function show(i) {
    current = i;
    slides.forEach((s, n) => s.classList.toggle("is-active", n === i));
    dots.forEach((d, n) => d.classList.toggle("is-active", n === i));
}

function start() {
    timer = setInterval(() => show((current + 1) % slides.length), INTERVAL);
}

function restart() {
    clearInterval(timer);
    start();
}

show(0);
start();

// Pause while the mouse is over the slideshow
slideshow.addEventListener("mouseenter", () => clearInterval(timer));
slideshow.addEventListener("mouseleave", restart);