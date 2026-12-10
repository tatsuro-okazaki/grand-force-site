// gran.d v3 体験機能: 大会に間に合う？チェッカー / カラーシミュレーター / LINE共有 / 見積りフォーム
(() => {
  "use strict";
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const SITE = "https://grand-force.com/";

  // ─────────────────────────────────────────────
  // 共通データ
  // ─────────────────────────────────────────────
  const ITEMS = {
    "uniform-short": { name: "ユニフォーム（半袖）", motif: [50, 29, 0.72] },
    "uniform-long": { name: "ユニフォーム（長袖）", motif: [50, 29, 0.72] },
    tanktop: { name: "タンクトップ", motif: [50, 40, 1] },
    tshirt: { name: "Tシャツ", motif: [50, 40, 1] },
    shorts: { name: "ハーフパンツ", motif: [32, 60, 0.5] },
    sweat: { name: "スウェット", motif: [50, 40, 1] },
    jersey: { name: "ジャージ上下", motif: [30, 36, 0.45] },
    cap: { name: "キャップ", motif: [56, 40, 0.6] },
    bag: { name: "トートバッグ", motif: [50, 63, 0.8] },
  };
  const COLORS = {
    white: { name: "ホワイト", hex: "#FFFFFF" },
    black: { name: "ブラック", hex: "#2A2A2E" },
    navy: { name: "ネイビー", hex: "#243457" },
    royal: { name: "ロイヤルブルー", hex: "#2F55C4" },
    sky: { name: "スカイブルー", hex: "#8EC3EC" },
    red: { name: "レッド", hex: "#D12F38" },
    pink: { name: "ピンク", hex: "#EC77A3" },
    babypink: { name: "ベビーピンク", hex: "#F6C2D2" },
    purple: { name: "パープル", hex: "#7446AE" },
    lavender: { name: "ラベンダー", hex: "#C3B1E4" },
    gold: { name: "ゴールド", hex: "#D2AE4F" },
    silver: { name: "シルバー", hex: "#C3C8CF" },
    green: { name: "グリーン", hex: "#2F9360" },
    orange: { name: "オレンジ", hex: "#F08A3C" },
    yellow: { name: "イエロー", hex: "#F5CE45" },
  };
  const PROCS = {
    none: { name: "加工なし" },
    rhinestone: { name: "ラインストーン" },
    hologram: { name: "ホログラム" },
    embroidery: { name: "刺繍" },
  };
  const WEEK = ["日", "月", "火", "水", "木", "金", "土"];
  const fmt = (d) => `${d.getMonth() + 1}月${d.getDate()}日（${WEEK[d.getDay()]}）`;
  const fmtShort = (d) => `${d.getMonth() + 1}/${d.getDate()}（${WEEK[d.getDay()]}）`;
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  // 土日に当たったら直前の金曜日に寄せる（相談・確定・発送は平日に）
  const weekday = (d) => { const x = new Date(d); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() - 1); return x; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  // ─────────────────────────────────────────────
  // LINE共有: data-line-share を押すと、data-share-text と URL を入れて LINE の共有画面を開く
  // （LINE公式アカウントが無くても使える、LINEの共有機能）
  // ─────────────────────────────────────────────
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-line-share]");
    if (!b) return;
    e.preventDefault();
    const text = b.dataset.shareText || document.title;
    const url = b.dataset.shareUrl || location.href;
    window.open("https://line.me/R/share?text=" + encodeURIComponent(`${text}\n${url}`), "_blank", "noopener");
  });

  // ─────────────────────────────────────────────
  // ② 大会に間に合う？チェッカー
  //   納期の基本はウエア1か月〜／ぬいぐるみユニフォーム2か月〜。逆算は少し余裕を見て、生産 ウエア6週・ぬいぐるみ10週＋デザイン2週で行う。
  //   ARRIVAL_DAYS（届いてから大会までの余裕）は仮置き。運用に合わせてここを変える
  // ─────────────────────────────────────────────
  const PLAN = { ARRIVAL_DAYS: 7, DESIGN_DAYS: 14, PRODUCTION_DAYS: { wear: 42, plush: 70 } };
  $$("[data-deadline]").forEach((box) => {
    const input = $("[data-deadline-input]", box);
    const out = $("[data-deadline-result]", box);
    input.min = iso(addDays(today(), 1));
    const kind = () => $("[data-deadline-kind]:checked", box)?.value || "wear";
    const render = () => {
      out.replaceChildren();
      if (!input.value) { out.hidden = true; return; }
      const event = new Date(input.value + "T00:00:00");
      const now = today();
      out.hidden = false;
      if (isNaN(event) || event <= now) {
        out.append(el("p", "deadline__status deadline__status--alert", "今日より後の日付を選んでください"));
        return;
      }
      const ship = weekday(addDays(event, -PLAN.ARRIVAL_DAYS));
      const spec = weekday(addDays(ship, -(PLAN.PRODUCTION_DAYS[kind()] || PLAN.PRODUCTION_DAYS.wear)));
      const consult = weekday(addDays(spec, -PLAN.DESIGN_DAYS));
      let level, head, msg;
      if (now <= consult) {
        level = "ok"; head = "通常の流れで間に合います";
        msg = [el("strong", null, fmt(consult)), "までにご相談いただくのが目安です。早めのご相談ほど、デザインにじっくり時間をかけられます。"];
      } else if (now <= spec) {
        level = "hurry"; head = "お急ぎください";
        msg = ["ご相談の目安日を過ぎています。デザインを ", el("strong", null, fmt(spec)), " までに確定できれば間に合う可能性があります。すぐにご相談ください。"];
      } else {
        level = "alert"; head = "通常の納期では難しい日程です";
        msg = ["アイテムや数量によっては対応できる場合があります。まずは一度ご相談ください。"];
      }
      out.append(el("p", `deadline__status deadline__status--${level}`, head));
      const p = el("p", "deadline__msg"); p.append(...msg); out.append(p);
      // タイムライン（縦）
      const steps = [
        { d: consult, label: "ご相談の目安", sub: "ヒアリング・お見積り" },
        { d: spec, label: "デザイン確定", sub: "ここから生産へ" },
        { d: ship, label: "発送", sub: "全国へお届け" },
        { d: event, label: "大会・発表会", sub: "" , goal: true },
      ];
      const ol = el("ol", "timeline");
      let todayPlaced = false;
      const addToday = () => { const li = el("li", "timeline__item is-today"); li.append(el("span", "timeline__date", fmtShort(now)), el("span", "timeline__label", "今日")); ol.append(li); todayPlaced = true; };
      steps.forEach((s) => {
        if (!todayPlaced && now <= s.d) addToday();
        const li = el("li", `timeline__item${s.d < now ? " is-past" : ""}${s.goal ? " is-goal" : ""}`);
        const lab = el("span", "timeline__label", s.label);
        if (s.sub) lab.append(el("small", null, s.sub));
        li.append(el("span", "timeline__date", fmtShort(s.d)), lab);
        ol.append(li);
      });
      out.append(ol);
      const actions = el("div", "deadline__actions");
      const a = el("a", "btn btn--ink btn--block", level === "ok" ? "この日程で相談する" : "急いで相談する");
      a.href = `estimate.html?date=${iso(event)}`;
      const share = el("button", "btn btn--outline btn--block btn--share", "チームのLINEに共有");
      share.type = "button";
      share.dataset.lineShare = "";
      share.dataset.shareText = level === "ok"
        ? `【gran.d】${fmt(event)}の大会に間に合わせるには、${fmt(consult)}までに相談するのが目安だそう！`
        : `【gran.d】${fmt(event)}の大会、ユニフォームを作るなら急ぎで相談が必要そう！`;
      share.dataset.shareUrl = SITE + "#deadline";
      actions.append(a, share);
      out.append(actions);
    };
    input.addEventListener("change", render);
    input.addEventListener("input", render);
    $$("[data-deadline-kind]", box).forEach((r) => r.addEventListener("change", render));
  });

  // ─────────────────────────────────────────────
  // ① カラーシミュレーター（simulator.html）
  // ─────────────────────────────────────────────
  const sim = $("[data-sim]");
  if (sim) {
    const canvas = $("[data-sim-canvas]", sim);
    const base = $("[data-sim-base]", sim);
    const caption = $("[data-sim-caption]", sim);
    const estimate = $("[data-sim-estimate]", sim);
    const share = $("[data-sim-share]", sim);
    const params = new URLSearchParams(location.search);
    const state = {
      item: ITEMS[params.get("item")] ? params.get("item") : "tanktop",
      color: COLORS[params.get("color")] ? params.get("color") : "navy",
      proc: PROCS[params.get("proc")] ? params.get("proc") : "rhinestone",
    };
    const apply = (push) => {
      const it = ITEMS[state.item], co = COLORS[state.color], pr = PROCS[state.proc];
      base.src = `images/body/body-${state.item}.webp`;
      base.classList.toggle("is-paper-bg", state.item === "jersey");
      // CSSの変数経由だと画像の場所が css/ 基準になるため、完全なURLで渡す
      canvas.style.setProperty("--sim-mask", `url("${new URL(`images/sim/mask-${state.item}.png`, location.href).href}")`);
      canvas.style.setProperty("--sim-color", co.hex);
      canvas.style.setProperty("--motif-x", it.motif[0] + "%");
      canvas.style.setProperty("--motif-y", it.motif[1] + "%");
      canvas.style.setProperty("--motif-s", it.motif[2]);
      canvas.dataset.proc = state.proc;
      // 刺繍の文字色: 濃い色の服には白、明るい色には紺
      const h = co.hex.replace("#", "");
      const lum = (0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16)) / 255;
      canvas.style.setProperty("--emb-color", lum < 0.55 ? "#FFFFFF" : "#1A1F2B");
      caption.textContent = `${it.name} ／ ${co.name} ／ ${pr.name}`;
      $$("[data-sim-color-name]", sim).forEach((n) => (n.textContent = co.name));
      $$("input[name]", sim).forEach((r) => (r.checked = state[r.name] === r.value));
      // 見積りへ引き継ぐ / LINE共有
      const q = `item=${state.item}&color=${state.color}&proc=${state.proc}`;
      estimate.href = `estimate.html?${q}&from=simulator`;
      share.dataset.shareText = `【gran.d】${it.name}を${co.name}で、加工は${pr.name}。こんなイメージどう？`;
      share.dataset.shareUrl = `${SITE}simulator.html?${q}`;
      // このアイテムの制作例
      $$("[data-example]", sim).forEach((ex) => (ex.hidden = ex.dataset.example !== state.item));
      $("[data-example-empty]", sim).hidden = !!$(`[data-example="${state.item}"]`, sim);
      if (push) history.replaceState(null, "", `simulator.html?${q}`);
    };
    $$("input[name]", sim).forEach((r) => r.addEventListener("change", () => { state[r.name] = r.value; apply(true); }));
    apply(false);
  }

  // ─────────────────────────────────────────────
  // 見積り依頼フォーム（estimate.html）
  //   送信サーバーを使わず、①メールアプリで送る ②コピーしてLINEで送る の2通り
  //   シミュレーター・チェッカーから来たときは内容を入れた状態で開く
  // ─────────────────────────────────────────────
  const form = $("#estimateForm");
  if (form) {
    const status = $("#efStatus");
    const MAIL = "info@grand-force.com";
    const p = new URLSearchParams(location.search);
    const setStatus = (msg, isError) => { status.textContent = msg; status.classList.toggle("is-error", !!isError); };
    // 引き継ぎ
    if (ITEMS[p.get("item")]) { const c = form.querySelector(`input[name="item"][value="${ITEMS[p.get("item")].name}"]`); if (c) c.checked = true; }
    if (PROCS[p.get("proc")] && p.get("proc") !== "none") { const c = form.querySelector(`input[name="proc"][value="${PROCS[p.get("proc")].name}"]`); if (c) c.checked = true; }
    if (/^\d{4}-\d{2}-\d{2}$/.test(p.get("date") || "")) form.elements.date.value = p.get("date");
    const notes = [];
    if (COLORS[p.get("color")]) notes.push(`カラー：${COLORS[p.get("color")].name}`);
    if (p.get("from") === "simulator") notes.push("（カラーシミュレーターで選んだ内容です）");
    if (notes.length && !form.elements.note.value) form.elements.note.value = notes.join("\n");
    const carried = $("[data-carried]");
    if (carried && (p.get("item") || p.get("date"))) {
      const parts = [];
      if (ITEMS[p.get("item")]) parts.push(ITEMS[p.get("item")].name);
      if (COLORS[p.get("color")]) parts.push(COLORS[p.get("color")].name);
      if (PROCS[p.get("proc")]) parts.push(PROCS[p.get("proc")].name);
      if (p.get("date")) parts.push(`大会日 ${fmt(new Date(p.get("date") + "T00:00:00"))}`);
      carried.textContent = `選んだ内容を入力済みです：${parts.join(" ／ ")}`;
      carried.hidden = false;
    }

    const val = (n) => (form.elements[n]?.value || "").trim();
    const multi = (n) => $$(`input[name="${n}"]:checked`, form).map((i) => i.value).join("、");
    const buildText = () => [
      "【見積り依頼】gran.d", "",
      "■ チーム・団体名：" + val("team"),
      "■ ご担当者名：" + val("name"),
      "■ チームの種類：" + (val("kind") || "未選択"),
      "■ お電話番号：" + (val("tel") || "なし"),
      "■ 作りたいアイテム：" + (multi("item") || "未選択"),
      "■ ご希望の加工：" + (multi("proc") || "未選択"),
      "■ 数量（合計）：" + val("qty"),
      "■ 着用日・ご希望の納期：" + (val("date") || "未定"),
      "■ 大会・イベント名：" + (val("event") || "なし"),
      "■ ご予算：" + (val("budget") || "未定・相談したい"),
      "■ デザインのイメージ・ご要望：", val("note") || "なし",
    ].join("\n");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); setStatus("必須項目（チーム・団体名、ご担当者名、数量）をご入力ください。", true); return; }
      const text = buildText();
      if ((e.submitter?.dataset.send || "mail") === "mail") {
        location.href = `mailto:${MAIL}?subject=${encodeURIComponent("【見積り依頼】" + val("team"))}&body=${encodeURIComponent(text)}`;
        setStatus(`メールアプリが開きます。参考画像があれば添付して送信してください。開かない場合は ${MAIL} 宛にお送りください。`);
        return;
      }
      try { await navigator.clipboard.writeText(text); } catch { setStatus("コピーできませんでした。お手数ですが「メールで送る」をご利用ください。", true); return; }
      const line = $('a.btn--line[href^="http"]')?.href;
      if (!line) { setStatus("内容をコピーしました。お手数ですが「メールで送る」をご利用ください。"); return; }
      setStatus("内容をコピーしました。LINEのトーク画面に貼り付けて送信してください。");
      window.open(line, "_blank", "noopener");
    });
  }
})();
