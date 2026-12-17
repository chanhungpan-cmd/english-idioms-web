(function () {
  const IDIOMS = window.IDIOMS_DATA || [];
  const MASTER_KEY = "idiomverse_mastered_v1";
  const NOTES_KEY = "idiomverse_notes_v1";

  let mastered = new Set(JSON.parse(localStorage.getItem(MASTER_KEY) || "[]"));
  let notes = JSON.parse(localStorage.getItem(NOTES_KEY) || "{}");

  let currentMode = "gallery";
  let activeCat = "all";
  let onlyUnmastered = false;
  let visibleLimit = 60;

  let fcList = [...IDIOMS];
  let fcIndex = 0;

  let quizScore = 0;
  let quizStreak = 0;
  let currentQuizItem = null;

  // Match state
  let matchSelected = [];
  let matchMatched = 0;
  let matchMoves = 0;

  const idiomsGrid = document.getElementById("idiomsGrid");
  const resultsMeta = document.getElementById("resultsMeta");
  const searchInput = document.getElementById("searchInput");
  const loadMoreBtn = document.getElementById("loadMoreBtn");
  const onlyUnmasteredBtn = document.getElementById("onlyUnmasteredBtn");
  const masteredCountEl = document.getElementById("masteredCount");
  const totalCountEl = document.getElementById("totalCount");

  const flashcardEl = document.getElementById("flashcard");
  const fcFront = document.getElementById("fcFront");
  const fcBack = document.getElementById("fcBack");
  const fcCounter = document.getElementById("fcCounter");
  const fcMasterBtn = document.getElementById("fcMasterBtn");
  const fcCatFilter = document.getElementById("fcCatFilter");

  const quizCatFilter = document.getElementById("quizCatFilter");
  const matchCatFilter = document.getElementById("matchCatFilter");
  const idiomModal = document.getElementById("idiomModal");
  const modalContent = document.getElementById("modalContent");

  function saveState() {
    localStorage.setItem(MASTER_KEY, JSON.stringify([...mastered]));
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    masteredCountEl.textContent = mastered.size;
    totalCountEl.textContent = IDIOMS.length;
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  }

  function getFiltered() {
    const q = searchInput.value.trim().toLowerCase();
    return IDIOMS.filter((it) => {
      if (activeCat !== "all" && it.category !== activeCat) return false;
      if (onlyUnmastered && mastered.has(it.id)) return false;
      if (!q) return true;
      const note = (notes[it.id] || "").toLowerCase();
      return (
        it.idiom.toLowerCase().includes(q) ||
        (it.zh || "").toLowerCase().includes(q) ||
        (it.ex_en || "").toLowerCase().includes(q) ||
        (it.ex_zh || "").includes(q) ||
        it.category_en.toLowerCase().includes(q) ||
        note.includes(q)
      );
    });
  }

  function renderGallery() {
    const list = getFiltered();
    resultsMeta.textContent = `Showing ${Math.min(visibleLimit, list.length)} of ${list.length} idioms`;
    idiomsGrid.innerHTML = "";

    const slice = list.slice(0, visibleLimit);
    const frag = document.createDocumentFragment();
    slice.forEach((it) => {
      const isM = mastered.has(it.id);
      const userNote = notes[it.id] || "";
      const card = document.createElement("article");
      card.className = "idiom-card" + (isM ? " mastered" : "");
      card.innerHTML = `
        <div class="idiom-img-box">
          <img src="${it.image}" alt="${it.idiom}" loading="lazy" />
          <span class="cat-badge">${it.emoji} #${it.num}</span>
          ${isM ? `<span class="master-badge">✓ Mastered</span>` : ""}
        </div>
        <div class="idiom-card-body">
          <div class="idiom-title">${it.idiom}</div>
          ${it.ipa ? `<div class="idiom-ipa">${it.ipa}</div>` : ""}
          ${it.zh ? `<div class="idiom-zh">${it.zh}</div>` : ""}
          ${it.ex_en ? `<div class="idiom-ex-preview"><div class="ex-p-en">💬 ${it.ex_en}</div><div class="ex-p-zh">${it.ex_zh || ""}</div></div>` : ""}
          ${userNote ? `<div class="idiom-note-preview">📝 ${userNote}</div>` : ""}
        </div>
      `;
      card.addEventListener("click", () => openModal(it));
      frag.appendChild(card);
    });
    idiomsGrid.appendChild(frag);
    loadMoreBtn.classList.toggle("hidden", visibleLimit >= list.length);
  }

  function openModal(it) {
    const isM = mastered.has(it.id);
    const noteVal = notes[it.id] || "";
    modalContent.innerHTML = `
      <div style="font-size:0.82rem;font-weight:700;color:var(--teal);margin-bottom:0.4rem;">
        ${it.emoji} ${it.category_en} (${it.category_zh}) · #${it.num}
      </div>
      <h2 style="font-family:'Fraunces',serif;font-size:1.75rem;margin-bottom:0.2rem;color:var(--ink);">${it.idiom}</h2>
      ${it.ipa ? `<div class="idiom-ipa" style="font-size:0.95rem;margin-bottom:0.35rem;">${it.ipa}</div>` : ""}
      ${it.zh ? `<div style="font-size:1.1rem;font-weight:600;color:var(--coral);margin-bottom:1rem;">${it.zh}</div>` : ""}
      ${it.ex_en ? `<div class="example-box"><div class="example-label">💬 Example 例句 <button class="speak-mini" id="modalExSpeak">🔊</button></div><div class="example-en">${it.ex_en}</div><div class="example-zh">${it.ex_zh || ""}</div></div>` : ""}
      <div class="modal-img-wrap">
        <img src="${it.image}" alt="${it.idiom}" />
      </div>
      <div style="display:flex;gap:0.65rem;flex-wrap:wrap;margin-bottom:1.1rem;">
        <button class="btn btn-outline" id="modalSpeakBtn">🔊 Pronounce</button>
        <button class="btn btn-success ${isM ? "is-mastered" : ""}" id="modalMasterBtn">
          ${isM ? "✓ Mastered (Undo)" : "✓ Mark as Mastered"}
        </button>
      </div>
      <div>
        <label style="font-size:0.86rem;font-weight:700;color:var(--ink-muted);">📝 Your Personal Memory Hook / Meaning Note:</label>
        <textarea class="note-textarea" id="modalNoteInput" placeholder="Write a funny story, Chinese meaning, or example sentence to help remember this idiom...">${noteVal}</textarea>
      </div>
    `;

    document.getElementById("modalSpeakBtn").addEventListener("click", () => speak(it.idiom));
    const exBtn = document.getElementById("modalExSpeak");
    if (exBtn) exBtn.addEventListener("click", () => speak(it.ex_en));
    document.getElementById("modalMasterBtn").addEventListener("click", (e) => {
      if (mastered.has(it.id)) mastered.delete(it.id);
      else mastered.add(it.id);
      saveState();
      const nowM = mastered.has(it.id);
      e.target.textContent = nowM ? "✓ Mastered (Undo)" : "✓ Mark as Mastered";
      e.target.classList.toggle("is-mastered", nowM);
      renderGallery();
    });
    document.getElementById("modalNoteInput").addEventListener("input", (e) => {
      notes[it.id] = e.target.value;
      saveState();
      renderGallery();
    });

    idiomModal.classList.remove("hidden");
  }

  // Flashcards
  function rebuildFc() {
    const cat = fcCatFilter.value;
    fcList = cat === "all" ? [...IDIOMS] : IDIOMS.filter((x) => x.category === cat);
    fcIndex = 0;
    renderFc();
  }

  function renderFc() {
    if (!fcList.length) return;
    const it = fcList[fcIndex];
    flashcardEl.classList.remove("flipped");
    fcFront.innerHTML = `
      <div style="font-size:0.8rem;font-weight:700;color:var(--teal);margin-bottom:0.5rem;">${it.emoji} ${it.category_en}</div>
      <img src="${it.image}" alt="Guess the idiom" class="fc-pic" />
      <div class="muted">What idiom is this? Click or press Space to flip!</div>
    `;
    fcBack.innerHTML = `
      <div style="font-size:0.82rem;font-weight:700;color:var(--coral);">${it.emoji} ${it.category_en} · #${it.num}</div>
      <div class="fc-idiom-big">${it.idiom}</div>
      ${it.ipa ? `<div class="idiom-ipa" style="font-size:0.95rem;">${it.ipa}</div>` : ""}
      ${it.zh ? `<div style="font-size:1.15rem;font-weight:600;color:var(--coral);">${it.zh}</div>` : ""}
      ${it.ex_en ? `<div class="example-box" style="text-align:left;width:100%;"><div class="example-en">💬 ${it.ex_en}</div><div class="example-zh">${it.ex_zh || ""}</div></div>` : ""}
      ${notes[it.id] ? `<div style="background:var(--surface-alt);padding:0.6rem 1rem;border-radius:10px;font-size:0.9rem;">📝 ${notes[it.id]}</div>` : ""}
      <button class="btn btn-outline" id="fcSpeakBtn">🔊 Listen to Pronunciation</button>
    `;
    document.getElementById("fcSpeakBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      speak(it.idiom);
    });
    fcCounter.textContent = `${fcIndex + 1} / ${fcList.length}`;
    const isM = mastered.has(it.id);
    fcMasterBtn.textContent = isM ? "✓ Mastered" : "✓ Mark Mastered";
    fcMasterBtn.classList.toggle("is-mastered", isM);
  }

  // Quiz
  function loadQuiz() {
    const cat = quizCatFilter.value;
    const pool = cat === "all" ? IDIOMS : IDIOMS.filter((x) => x.category === cat);
    if (pool.length < 4) return;
    const target = pool[Math.floor(Math.random() * pool.length)];
    currentQuizItem = target;

    const distractors = [];
    while (distractors.length < 3) {
      const c = pool[Math.floor(Math.random() * pool.length)];
      if (c.id !== target.id && !distractors.some((d) => d.id === c.id)) distractors.push(c);
    }
    const choices = [target, ...distractors].sort(() => Math.random() - 0.5);

    document.getElementById("quizImg").src = target.image;
    document.getElementById("quizCatTag").textContent = `${target.emoji} ${target.category_en}`;
    document.getElementById("quizFeedback").textContent = "";
    document.getElementById("quizNextBtn").classList.add("hidden");

    const wrap = document.getElementById("quizOptions");
    wrap.innerHTML = "";
    choices.forEach((c) => {
      const btn = document.createElement("button");
      btn.className = "quiz-opt";
      btn.textContent = c.idiom;
      btn.addEventListener("click", () => {
        wrap.querySelectorAll(".quiz-opt").forEach((b) => (b.disabled = true));
        const fb = document.getElementById("quizFeedback");
        if (c.id === target.id) {
          btn.classList.add("correct");
          quizScore += 10;
          quizStreak += 1;
          fb.style.color = "#1e7e4f";
          fb.textContent = `🎉 Spot on! "${target.idiom}" — ${target.zh || ""}`;
          speak(target.idiom);
        } else {
          btn.classList.add("wrong");
          quizStreak = 0;
          fb.style.color = "#cc5c42";
          fb.textContent = `Almost! The correct idiom is "${target.idiom}" (${target.zh || ""}).`;
          wrap.querySelectorAll(".quiz-opt").forEach((b) => {
            if (b.textContent === target.idiom) b.classList.add("correct");
          });
        }
        document.getElementById("quizScore").textContent = quizScore;
        document.getElementById("quizStreak").textContent = quizStreak;
        document.getElementById("quizNextBtn").classList.remove("hidden");
      });
      wrap.appendChild(btn);
    });
  }

  // Match Game
  function startMatchRound() {
    const cat = matchCatFilter.value;
    const pool = cat === "all" ? IDIOMS : IDIOMS.filter((x) => x.category === cat);
    const picked = [...pool].sort(() => Math.random() - 0.5).slice(0, 4);
    matchSelected = [];
    matchMatched = 0;
    matchMoves = 0;
    document.getElementById("matchStatus").textContent = "Matches: 0 / 4 · Moves: 0";

    const tiles = [];
    picked.forEach((it) => {
      tiles.push({ id: it.id, type: "img", idiom: it.idiom, zh: it.zh || "", image: it.image });
      tiles.push({ id: it.id, type: "text", idiom: it.idiom, zh: it.zh || "", image: it.image });
    });
    tiles.sort(() => Math.random() - 0.5);

    const grid = document.getElementById("matchGrid");
    grid.innerHTML = "";
    tiles.forEach((t) => {
      const el = document.createElement("div");
      el.className = "match-tile";
      el.innerHTML =
        t.type === "img"
          ? `<img src="${t.image}" alt="Idiom" />`
          : `<div><div class="match-tile-text">${t.idiom}</div>${t.zh ? `<div style="font-size:0.8rem;color:var(--coral);margin-top:0.25rem;">${t.zh}</div>` : ""}</div>`;
      el.addEventListener("click", () => {
        if (el.classList.contains("matched") || el.classList.contains("selected") || matchSelected.length >= 2) return;
        el.classList.add("selected");
        matchSelected.push({ el, tile: t });
        if (matchSelected.length === 2) {
          matchMoves += 1;
          const [a, b] = matchSelected;
          if (a.tile.id === b.tile.id && a.tile.type !== b.tile.type) {
            a.el.classList.remove("selected");
            b.el.classList.remove("selected");
            a.el.classList.add("matched");
            b.el.classList.add("matched");
            matchMatched += 1;
            speak(a.tile.idiom);
            matchSelected = [];
          } else {
            setTimeout(() => {
              a.el.classList.remove("selected");
              b.el.classList.remove("selected");
              matchSelected = [];
            }, 650);
          }
          document.getElementById("matchStatus").textContent =
            matchMatched === 4
              ? `🎉 Board Cleared in ${matchMoves} moves! Click "New Round" to play again.`
              : `Matches: ${matchMatched} / 4 · Moves: ${matchMoves}`;
        }
      });
      grid.appendChild(el);
    });
  }

  function switchMode(mode) {
    currentMode = mode;
    document.querySelectorAll(".mode-tab").forEach((t) => t.classList.toggle("active", t.dataset.mode === mode));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === `view-${mode}`));
    document.getElementById("heroSection").classList.toggle("hidden", mode !== "gallery");
    if (mode === "flashcards") renderFc();
    if (mode === "quiz" && !currentQuizItem) loadQuiz();
    if (mode === "match" && !document.getElementById("matchGrid").children.length) startMatchRound();
  }

  document.querySelectorAll(".mode-tab").forEach((t) => t.addEventListener("click", () => switchMode(t.dataset.mode)));
  document.getElementById("heroFlashBtn").addEventListener("click", () => switchMode("flashcards"));
  document.getElementById("heroQuizBtn").addEventListener("click", () => switchMode("quiz"));
  document.getElementById("heroMatchBtn").addEventListener("click", () => switchMode("match"));

  document.querySelectorAll(".cat-pill").forEach((p) => {
    p.addEventListener("click", () => {
      document.querySelectorAll(".cat-pill").forEach((x) => x.classList.remove("active"));
      p.classList.add("active");
      activeCat = p.dataset.cat;
      visibleLimit = 60;
      renderGallery();
    });
  });

  searchInput.addEventListener("input", () => {
    visibleLimit = 60;
    renderGallery();
  });
  onlyUnmasteredBtn.addEventListener("click", () => {
    onlyUnmastered = !onlyUnmastered;
    onlyUnmasteredBtn.dataset.active = String(onlyUnmastered);
    renderGallery();
  });
  loadMoreBtn.addEventListener("click", () => {
    visibleLimit += 60;
    renderGallery();
  });

  flashcardEl.addEventListener("click", () => flashcardEl.classList.toggle("flipped"));
  document.getElementById("fcPrevBtn").addEventListener("click", () => {
    fcIndex = (fcIndex - 1 + fcList.length) % fcList.length;
    renderFc();
  });
  document.getElementById("fcNextBtn").addEventListener("click", () => {
    fcIndex = (fcIndex + 1) % fcList.length;
    renderFc();
  });
  document.getElementById("fcShuffleBtn").addEventListener("click", () => {
    fcList.sort(() => Math.random() - 0.5);
    fcIndex = 0;
    renderFc();
  });
  fcCatFilter.addEventListener("change", rebuildFc);
  fcMasterBtn.addEventListener("click", () => {
    const it = fcList[fcIndex];
    if (!it) return;
    if (mastered.has(it.id)) mastered.delete(it.id);
    else mastered.add(it.id);
    saveState();
    renderFc();
    renderGallery();
  });

  quizCatFilter.addEventListener("change", loadQuiz);
  document.getElementById("quizNextBtn").addEventListener("click", loadQuiz);
  matchCatFilter.addEventListener("change", startMatchRound);
  document.getElementById("newMatchBtn").addEventListener("click", startMatchRound);

  document.getElementById("modalCloseBtn").addEventListener("click", () => idiomModal.classList.add("hidden"));
  idiomModal.addEventListener("click", (e) => {
    if (e.target === idiomModal) idiomModal.classList.add("hidden");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") idiomModal.classList.add("hidden");
    if (currentMode === "flashcards") {
      if (e.code === "Space") {
        e.preventDefault();
        flashcardEl.classList.toggle("flipped");
      } else if (e.key === "ArrowRight") {
        fcIndex = (fcIndex + 1) % fcList.length;
        renderFc();
      } else if (e.key === "ArrowLeft") {
        fcIndex = (fcIndex - 1 + fcList.length) % fcList.length;
        renderFc();
      }
    }
  });

  saveState();
  renderGallery();
})();
