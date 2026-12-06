const state = { stories: [], questions: [] };
const grid = document.querySelector("#story-grid");
const questionGrid = document.querySelector("#question-grid");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let revealObserver;
let motionFrame = 0;

async function loadStories() {
  try {
    const response = await fetch("/api/topics");
    if (!response.ok) throw new Error("Could not load scrapbook stories");
    state.stories = await response.json();
    renderStories();
  } catch (_error) {
    grid.innerHTML = '<p class="loading">The scrapbook pages could not load. Start the project with <code>npm start</code>.</p>';
  }
}

async function loadQuestions() {
  try {
    const response = await fetch("/api/questions");
    if (!response.ok) throw new Error("Could not load question pages");
    state.questions = await response.json();
    renderQuestions();
  } catch (_error) {
    questionGrid.innerHTML = '<p class="loading">The question pages could not load. Start the project with <code>npm start</code>.</p>';
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  }[character]));
}

function renderStories() {
  grid.innerHTML = state.stories.map(story => `
    <article class="story-card reveal" data-story="${escapeHtml(story.id)}">
      <span class="story-index">moment ${escapeHtml(story.number)}</span>
      <span class="story-sticker">${escapeHtml(story.sticker)}</span>
      <span class="story-photo">
        <img src="${escapeHtml(story.image)}" alt="${escapeHtml(story.alt)}" loading="lazy">
        <span class="story-caption">${escapeHtml(story.caption)}</span>
      </span>
      <div class="story-meta">
        <span class="topic-tag">${escapeHtml(story.tag)}</span>
        <h3 class="story-title">${escapeHtml(story.title)}</h3>
        <p class="story-opening">${escapeHtml(story.perspective)}</p>
      </div>
    </article>`).join("");
  observeRevealItems();
}

function renderQuestions() {
  questionGrid.innerHTML = state.questions.map((question, index) => `
    <button class="question-card question-card-${index + 1} reveal" type="button" data-question="${escapeHtml(question.id)}" aria-label="Open question: ${escapeHtml(question.title)}" aria-controls="question-detail" aria-expanded="false">
      <span class="question-card-tape" aria-hidden="true"></span>
      <span class="question-card-sticker">${escapeHtml(question.sticker)}</span>
      <span class="question-card-photo"><img src="${escapeHtml(question.image)}" alt="${escapeHtml(question.alt)}" loading="lazy"><span class="question-photo-caption">${escapeHtml(question.caption)}</span></span>
      <span class="question-card-copy"><span class="question-number">question ${escapeHtml(question.number)} <b>✳</b></span><span class="question-card-title">${escapeHtml(question.title)}</span><span class="question-card-teaser">${escapeHtml(question.teaser)}</span><span class="question-card-link">open this page <b>↗</b></span></span>
      <span class="question-card-spark" aria-hidden="true">${index === 0 ? "✦" : "♡"}</span>
    </button>`).join("");
  observeRevealItems();
}

function toggleDetail(kind, id) {
  const isQuestion = kind === "question";
  const items = isQuestion ? state.questions : state.stories;
  const container = document.querySelector(isQuestion ? "#question-detail" : "#story-detail");
  const otherContainer = document.querySelector(isQuestion ? "#story-detail" : "#question-detail");
  const selector = isQuestion ? "button[data-question]" : "button[data-story]";
  const attribute = isQuestion ? "data-question" : "data-story";
  const active = items.find(item => item.id === id);
  if (!active) return;

  const samePageIsOpen = !container.hidden && container.dataset.openPage === id;
  otherContainer.hidden = true;
  document.querySelectorAll("button[data-question], button[data-story]").forEach(card => card.setAttribute("aria-expanded", "false"));
  if (samePageIsOpen) {
    container.hidden = true;
    delete container.dataset.openPage;
    return;
  }

  renderDetailPage(container, active);
  container.dataset.openPage = id;
  document.querySelectorAll(selector).forEach(card => {
    if (card.getAttribute(attribute) === id) card.setAttribute("aria-expanded", "true");
  });
}

function renderDetailPage(container, item) {
  const connections = item.scriptureConnections || (item.scripture ? [{
    reference: item.scripture,
    url: scriptureUrl(item.scripture),
    note: item.scriptureNote || ""
  }] : []);
  const connectionMarkup = connections.map(connection => {
    const href = safeHttpUrl(connection.url || scriptureUrl(connection.reference));
    const reference = href === "#"
      ? escapeHtml(connection.reference)
      : `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(connection.reference)} <span aria-hidden="true">↗</span></a>`;
    return `<div class="detail-scripture-note"><div class="detail-scripture-reference">${reference}</div><p>${escapeHtml(connection.note || "")}</p></div>`;
  }).join("");
  const extras = (item.extraImages || []).map((src, index) => `
    <figure class="detail-extra-photo"><img src="${escapeHtml(src)}" alt="${escapeHtml((item.extraAlt || [])[index] || "Another photo from this moment.")}"><figcaption>${escapeHtml((item.extraCaptions || [])[index] || "another little memory")}</figcaption></figure>`).join("");

  container.innerHTML = `
    <article class="detail-sheet">
      <span class="detail-tape" aria-hidden="true"></span>
      <div class="detail-copy">
        <p class="detail-kicker">${escapeHtml(item.subtitle || "")}</p>
        <h3>${escapeHtml(item.title || "")}</h3>
        <section class="detail-block"><span class="detail-label">MY PERSPECTIVE</span><p>${escapeHtml(item.perspective || "")}</p></section>
        <section class="detail-scripture"><span class="detail-label">A BOOK OF MORMON CONNECTION</span>${connectionMarkup}</section>
        <section class="detail-block detail-reflection"><span class="detail-label">PAUSE & WONDER</span><p>${escapeHtml(item.question || "")}</p></section>
        <section class="detail-block detail-invitation"><span class="detail-label">SOMETHING TO TRY</span><p>${escapeHtml(item.practice || "")}</p></section>
        ${extras ? `<div class="detail-extra-photos">${extras}</div>` : ""}
        <button class="detail-close" type="button" data-close-detail data-detail-kind="${container.id === "question-detail" ? "question" : "story"}" data-detail-id="${escapeHtml(item.id)}" aria-label="Close this expanded page">close page <span aria-hidden="true">×</span></button>
      </div>
    </article>`;
  container.hidden = false;
  container.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
}

function scriptureUrl(reference) {
  const match = String(reference).match(/^((?:[1-3]\s)?[A-Za-z ]+?)\s+(\d+)/);
  if (!match) return "#";
  const book = match[1].trim().toLowerCase().replace(/\s+/g, "-");
  return `https://www.churchofjesuschrist.org/study/scriptures/bofm/${book}/${match[2]}?lang=eng`;
}

function safeHttpUrl(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) ? url.href : "#";
  } catch (_error) {
    return "#";
  }
}

function observeRevealItems() {
  const items = document.querySelectorAll(".reveal:not(.is-visible)");
  if (reduceMotion.matches || !("IntersectionObserver" in window)) {
    items.forEach(item => item.classList.add("is-visible"));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: .13, rootMargin: "0px 0px -35px 0px" });
  }
  items.forEach(item => revealObserver.observe(item));
}

function updateParallax() {
  motionFrame = 0;
  const elements = document.querySelectorAll("[data-parallax]");
  if (reduceMotion.matches) {
    elements.forEach(element => element.style.removeProperty("--parallax-y"));
    return;
  }
  elements.forEach(element => {
    const bounds = element.getBoundingClientRect();
    const distance = bounds.top + bounds.height / 2 - window.innerHeight / 2;
    const speed = Number(element.dataset.parallax) || .05;
    const offset = Math.max(-17, Math.min(17, -distance * speed));
    element.style.setProperty("--parallax-y", `${offset.toFixed(1)}px`);
  });
}

function requestMotionFrame() {
  if (!motionFrame) motionFrame = window.requestAnimationFrame(updateParallax);
}

const photoBooth = document.querySelector(".photo-booth-track");
if (photoBooth) {
  document.querySelectorAll("[data-booth-direction]").forEach(button => {
    button.addEventListener("click", () => {
      const photo = photoBooth.querySelector(".booth-photo");
      if (!photo) return;
      const gap = Number.parseFloat(getComputedStyle(photoBooth).columnGap) || 16;
      photoBooth.scrollBy({ left: (photo.getBoundingClientRect().width + gap) * Number(button.dataset.boothDirection), behavior: reduceMotion.matches ? "auto" : "smooth" });
    });
  });
  photoBooth.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const photo = photoBooth.querySelector(".booth-photo");
    const gap = Number.parseFloat(getComputedStyle(photoBooth).columnGap) || 16;
    photoBooth.scrollBy({ left: (photo?.getBoundingClientRect().width + gap || 280) * direction, behavior: reduceMotion.matches ? "auto" : "smooth" });
  });
}

questionGrid.addEventListener("click", event => {
  const card = event.target.closest("button[data-question]");
  if (card) toggleDetail("question", card.dataset.question);
});

document.addEventListener("click", event => {
  const closeButton = event.target.closest("button[data-close-detail]");
  if (!closeButton) return;
  const kind = closeButton.dataset.detailKind;
  const id = closeButton.dataset.detailId;
  const container = document.querySelector(kind === "question" ? "#question-detail" : "#story-detail");
  container.hidden = true;
  delete container.dataset.openPage;
  document.querySelectorAll("button[data-question], button[data-story]").forEach(card => card.setAttribute("aria-expanded", "false"));
  const cardKey = kind === "question" ? "question" : "story";
  [...document.querySelectorAll(`button[data-${cardKey}]`)].find(card => card.dataset[cardKey] === id)?.focus();
});

document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const openDetail = document.querySelector(".detail-page:not([hidden])");
  openDetail?.querySelector("[data-close-detail]")?.click();
});

const coverCollage = document.querySelector("#cover-collage");
coverCollage.addEventListener("pointermove", event => {
  if (reduceMotion.matches || event.pointerType === "touch") return;
  const bounds = coverCollage.getBoundingClientRect();
  const x = ((event.clientX - bounds.left) / bounds.width - .5) * 2;
  const y = ((event.clientY - bounds.top) / bounds.height - .5) * 2;
  coverCollage.style.setProperty("--pointer-x", x.toFixed(2));
  coverCollage.style.setProperty("--pointer-y", y.toFixed(2));
});
coverCollage.addEventListener("pointerleave", () => {
  coverCollage.style.setProperty("--pointer-x", "0");
  coverCollage.style.setProperty("--pointer-y", "0");
});

window.addEventListener("scroll", requestMotionFrame, { passive: true });
window.addEventListener("resize", requestMotionFrame, { passive: true });
reduceMotion.addEventListener?.("change", requestMotionFrame);
observeRevealItems();
requestMotionFrame();
loadStories();
loadQuestions();


const friendsSlideshow = document.querySelector("[data-friends-slideshow]");
if (friendsSlideshow) {
  const friendSlides = [...friendsSlideshow.querySelectorAll(".friend-slide")];
  const count = friendsSlideshow.querySelector(".friend-slide-count");
  let activeFriendSlide = 0;
  const showFriendSlide = index => {
    activeFriendSlide = (index + friendSlides.length) % friendSlides.length;
    friendSlides.forEach((slide, slideIndex) => { slide.hidden = slideIndex !== activeFriendSlide; });
    if (count) count.textContent = `${activeFriendSlide + 1} / ${friendSlides.length}`;
  };
  friendsSlideshow.querySelectorAll("[data-friend-step]").forEach(button => {
    button.addEventListener("click", () => showFriendSlide(activeFriendSlide + Number(button.dataset.friendStep)));
  });
  friendsSlideshow.addEventListener("keydown", event => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showFriendSlide(activeFriendSlide + (event.key === "ArrowRight" ? 1 : -1));
  });
}
