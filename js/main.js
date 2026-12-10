// gran.d v3 共通スクリプト
(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ── メニュー（引き出し）
  const drawer = $("#drawer");
  if (drawer) {
    const openers = $$("[data-menu-open]");
    const panel = $(".drawer__panel", drawer);
    let lastFocus = null;
    const open = () => {
      lastFocus = document.activeElement;
      drawer.hidden = false;
      requestAnimationFrame(() => drawer.classList.add("is-open"));
      openers.forEach((b) => b.setAttribute("aria-expanded", "true"));
      document.documentElement.style.overflow = "hidden";
      setTimeout(() => $("a, button", panel)?.focus(), 50);
    };
    const close = () => {
      drawer.classList.remove("is-open");
      openers.forEach((b) => b.setAttribute("aria-expanded", "false"));
      document.documentElement.style.overflow = "";
      setTimeout(() => { drawer.hidden = true; }, 320);
      lastFocus?.focus();
    };
    openers.forEach((b) => b.addEventListener("click", open));
    $$("[data-menu-close]", drawer).forEach((b) => b.addEventListener("click", close));
    $$("a", panel).forEach((a) => a.addEventListener("click", close));
    document.addEventListener("keydown", (e) => {
      if (drawer.hidden) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { // メニューの外にフォーカスが出ないように
        const f = $$("a, button", panel);
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  // ── お知らせ（データは js/news-data.js）
  const news = (window.GRAND_NEWS || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const draftMark = () => el("span", "needs-input", "要確認");
  // いちばん上の帯: pin: true の中で一番新しいもの。無ければ細いラインのまま
  const bar = $("[data-news-bar]");
  const pinned = news.find((n) => n.pin);
  if (bar && pinned) {
    const a = el("a", "announce__link");
    a.href = "news.html#news-" + pinned.id;
    const t = el("span", "announce__title", pinned.title);
    a.append(el("span", "announce__label", "NEWS"), t);
    if (pinned.draft) a.append(draftMark());
    bar.append(a);
    bar.removeAttribute("aria-hidden");
  }
  // お知らせ一覧（news.html）
  const archive = $("[data-news-list]");
  if (archive) {
    if (!news.length) archive.append(el("p", "news-empty", "現在お知らせはありません。"));
    news.forEach((n) => {
      const item = el("article", "news-item");
      item.id = "news-" + n.id;
      item.dataset.category = n.category;
      const det = el("details");
      const sum = el("summary");
      const time = el("time", "news-item__date", n.date.replace(/-/g, "."));
      time.dateTime = n.date;
      const title = el("span", "news-item__title", n.title);
      if (n.draft) title.append(" ", draftMark());
      sum.append(time, el("span", "news-item__cat", n.category), title);
      det.append(sum, el("div", "news-item__body", n.body));
      item.append(det);
      archive.append(item);
    });
    let target = null;
    try { target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch { /* 壊れた # は無視 */ }
    const first = target?.classList.contains("news-item") ? target : $(".news-item", archive);
    if (first) $("details", first).open = true;
    const filter = $("[data-news-filter]");
    if (filter && news.length) {
      ["すべて", ...new Set(news.map((n) => n.category))].forEach((c, i) => {
        const b = el("button", "chip", c);
        b.type = "button";
        b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
        b.addEventListener("click", () => {
          $$("button", filter).forEach((x) => x.setAttribute("aria-pressed", x === b ? "true" : "false"));
          $$(".news-item", archive).forEach((it) => { it.hidden = c !== "すべて" && it.dataset.category !== c; });
        });
        filter.append(b);
      });
    }
  }

  // ── トップの動画: 一時停止ボタン／動きを減らす設定・データ節約モードでは自動再生しない
  const video = $(".hero__video");
  const toggle = $(".hero__toggle");
  if (video && toggle) {
    const setState = (paused) => {
      toggle.setAttribute("aria-pressed", paused ? "true" : "false");
      toggle.setAttribute("aria-label", paused ? "動画を再生" : "動画を一時停止");
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData) {
      video.removeAttribute("autoplay");
      video.preload = "none";
      video.pause();
      setState(true);
    }
    toggle.addEventListener("click", () => (video.paused ? video.play() : video.pause()));
    video.addEventListener("pause", () => setState(true));
    video.addEventListener("play", () => setState(false));
  }

  // ── 開閉できる項目（FAQ など）: <details> を使い、同じグループでは1つだけ開く
  $$("[data-accordion]").forEach((group) => {
    $$("details", group).forEach((d) => d.addEventListener("toggle", () => {
      if (d.open) $$("details", group).forEach((o) => { if (o !== d) o.open = false; });
    }));
  });

  // ── 下書きの印: 要入力・要確認が残っていれば件数を出す（全部埋まれば出ない）
  const marks = $$(".needs-input");
  if (marks.length) {
    const b = el("button", "draft-badge", `下書き：要入力・要確認 ${marks.length} か所`);
    b.type = "button";
    let i = 0;
    b.addEventListener("click", () => { marks[i % marks.length].scrollIntoView({ behavior: "smooth", block: "center" }); i++; });
    document.body.append(b);
  }
})();
