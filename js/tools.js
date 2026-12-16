// gran.d v3 体験機能: 大会に間に合う？チェッカー / カラーシミュレーター / LINE共有 / 料金の計算 / 公式LINEへ送る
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
  const yen = (n) => "¥" + Math.round(n).toLocaleString("ja-JP");

  // ─────────────────────────────────────────────
  // 公式LINEへ送る（お問い合わせの窓口は公式LINEだけ）
  //   文章を入れた状態で、公式LINEのトーク画面を開く。念のためコピーもしておく
  //   LINE_ID は公式アカウントのID（lin.ee/nDyA5eZb の転送先 @659elswt）
  // ─────────────────────────────────────────────
  const LINE_ID = "@659elswt";
  const LINE_ASK = ["", "①お名前：", "②チーム名：", "③案件名：", "④希望個数：", "⑤希望納期："];
  const sendLine = (text, statusEl) => {
    const url = `https://line.me/R/oaMessage/${LINE_ID}/?${encodeURIComponent(text)}`;
    try { navigator.clipboard?.writeText(text).catch(() => {}); } catch { /* コピーできなくても続ける */ }
    // スマホ: LINEアプリのトーク画面に文章を入れて開く ／ PC: この仕組みが使えないため、公式LINEのページ（QRコード）を開く
    if (matchMedia("(pointer: coarse)").matches) {
      if (statusEl) statusEl.textContent = "LINEを開きます。メッセージが入っていないときは、コピー済みの内容を貼り付けて送ってください。";
      location.href = url;
    } else {
      if (statusEl) statusEl.textContent = "内容をコピーしました。開いたページから公式LINEを友だち追加し、トークに貼り付けて送ってください。";
      window.open("https://lin.ee/nDyA5eZb", "_blank", "noopener");
    }
  };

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
      const a = el("button", "btn btn--ink btn--block", level === "ok" ? "この日程でLINE相談する" : "急いでLINEで相談する");
      a.type = "button";
      const kindName = kind() === "plush" ? "ぬいぐるみユニフォーム" : "ウエア";
      a.addEventListener("click", () => sendLine([
        "【大会に間に合う？から相談】",
        `作るもの：${kindName}`,
        `大会・発表会の日：${fmt(event)}`,
        `相談の目安日：${fmt(consult)}`,
        ...LINE_ASK.slice(0, 5),
        `⑤希望納期：${fmt(event)}の大会に間に合わせたい`,
      ].join("\n")));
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
    const toLine = $("[data-sim-line]", sim);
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
      toLine.dataset.text = [
        "【カラーシミュレーターから相談】",
        `アイテム：${it.name}`, `カラー：${co.name}`, `加工：${pr.name}`,
        `${SITE}simulator.html?${q}`,
        ...LINE_ASK,
      ].join("\n");
      share.dataset.shareText = `【gran.d】${it.name}を${co.name}で、加工は${pr.name}。こんなイメージどう？`;
      share.dataset.shareUrl = `${SITE}simulator.html?${q}`;
      // このアイテムの制作例
      $$("[data-example]", sim).forEach((ex) => (ex.hidden = ex.dataset.example !== state.item));
      $("[data-example-empty]", sim).hidden = !!$(`[data-example="${state.item}"]`, sim);
      if (push) history.replaceState(null, "", `simulator.html?${q}`);
    };
    $$("input[name]", sim).forEach((r) => r.addEventListener("change", () => { state[r.name] = r.value; apply(true); }));
    toLine.addEventListener("click", () => sendLine(toLine.dataset.text));
    apply(false);
  }

  // ─────────────────────────────────────────────
  // 料金の計算（price.html）
  //   金額は price.html の表（data-price）から読む。料金を変えるときは表だけ直せばよい
  // ─────────────────────────────────────────────
  const calc = $("[data-calc]");
  if (calc) {
    const items = $$("[data-menu][data-price]").map((r) => ({ id: r.dataset.id, name: r.dataset.name, price: +r.dataset.price, kind: r.dataset.kind, min: +(r.dataset.min || 10) }));
    const sizes = $$("[data-print-size]").map((r) => ({ size: r.dataset.size, name: r.dataset.name, price: +r.dataset.price, pos: r.dataset.pos.split(",") }));
    const sizeOf = (letter) => sizes.find((z) => z.pos.includes(letter));
    const GROUPS = [["前", "ABCDEF"], ["後ろ", "GHIJKL"], ["すそ・袖", "MNO"]];
    const itemBox = $("[data-calc-items]", calc), posBox = $("[data-calc-positions]", calc);
    const qty = $("[data-calc-qty]", calc), result = $("[data-calc-result]", calc), status = $("[data-calc-status]", calc);
    items.forEach((it, i) => {
      const lab = el("label", "pick"), input = el("input"), span = el("span", null, it.name);
      input.type = "radio"; input.name = "calc-item"; input.value = it.id; input.checked = i === 0;
      span.append(el("small", null, yen(it.price) + (it.kind === "goods" ? "/個" : "/枚")));
      lab.append(input, span); itemBox.append(lab);
    });
    GROUPS.forEach(([label, letters]) => {
      const g = el("div", "pos-group"); g.append(el("p", "pos-group__label", label));
      const row = el("div", "picks picks--pos");
      [...letters].forEach((L) => {
        const z = sizeOf(L); if (!z) return;
        const lab = el("label", "pick pick--pos"), input = el("input"), span = el("span", null, L);
        input.type = "checkbox"; input.name = "calc-pos"; input.value = L;
        span.append(el("small", null, `${z.size} ${yen(z.price)}`));
        lab.append(input, span); row.append(lab);
      });
      g.append(row); posBox.append(g);
    });
    const read = () => {
      const it = items.find((x) => x.id === $('input[name="calc-item"]:checked', calc)?.value) || items[0];
      const wear = it.kind !== "goods";
      const pos = wear ? $$('input[name="calc-pos"]:checked', calc).map((x) => x.value) : [];
      const colorInput = $('input[name="calc-colors"]:checked', calc);
      const extra = wear ? +colorInput.value : 0;
      const n = Math.max(0, Math.floor(+qty.value || 0));
      const printEach = pos.reduce((sum, L) => sum + sizeOf(L).price + extra, 0);
      return { it, wear, pos, extra, colorLabel: colorInput.dataset.label, n, unit: it.price + printEach };
    };
    const render = () => {
      const r = read();
      $("[data-calc-print-box]", calc).hidden = !r.wear;
      $("[data-calc-colors-box]", calc).hidden = !r.wear;
      result.replaceChildren();
      const row = (label, value, cls) => { const d = el("p", "calc__total" + (cls ? " " + cls : "")); d.append(el("span", null, label), el("strong", null, value)); return d; };
      result.append(row(r.wear ? "1枚あたり" : "1個あたり", yen(r.unit), "calc__total--sub"), row(`合計（${r.n}${r.wear ? "枚" : "個"}）`, yen(r.unit * r.n)));
      const lines = el("ul", "calc__lines");
      const line = (a, b) => { const li = el("li"); li.append(el("span", null, a), el("span", null, b)); lines.append(li); };
      line(r.wear ? `ボディ代（${r.it.name}）` : r.it.name, yen(r.it.price));
      r.pos.forEach((L) => { const z = sizeOf(L); line(`プリント ${L}（${z.size}・${r.colorLabel}）`, yen(z.price + r.extra)); });
      result.append(lines);
      if (r.wear && !r.pos.length) result.append(el("p", "calc__warn", "プリント位置を選ぶと、プリント代も入ります。"));
      if (r.n < r.it.min) result.append(el("p", "calc__warn", `定額メニューは${r.it.min}${r.wear ? "枚" : "個"}から承ります。少ない数はLINEでご相談ください。`));
    };
    $("[data-calc-line]", calc).addEventListener("click", () => {
      const r = read();
      const unit = r.wear ? "枚" : "個";
      sendLine([
        "【料金表から注文・相談】",
        `アイテム：${r.it.name}`,
        ...(r.wear ? [`プリント：${r.pos.length ? r.pos.map((L) => `${L}（${sizeOf(L).size}）`).join("・") + `／${r.colorLabel}` : "未定"}`] : []),
        `数量：${r.n}${unit}`,
        `目安：1${unit} ${yen(r.unit)} × ${r.n}${unit} ＝ ${yen(r.unit * r.n)}（税込・送料別）`,
        ...LINE_ASK.slice(0, 4),
        `④希望個数：${r.n}${unit}`,
        "⑤希望納期：",
      ].join("\n"), status);
    });
    calc.addEventListener("change", render);
    qty.addEventListener("input", render);
    render();
  }
})();
