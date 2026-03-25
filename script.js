function qs(selector) {
  const el = document.querySelector(selector);
  if (!el) {
    throw new Error(`Missing element: ${selector}`);
  }
  return el;
}

function clampInt(value, min, max) {
  const n = Number.parseInt(String(value), 10);
  if (Number.isNaN(n)) return min;
  return Math.min(max, Math.max(min, n));
}

function formatMath(text) {
  return `<span class="math">${text}</span>`;
}

function fracHtml(top, bottom) {
  return `<span class="frac"><span class="frac__top">${top}</span><span class="frac__bottom">${bottom}</span></span>`;
}

function setResult(el, kind, html) {
  el.classList.remove("result--ok", "result--bad");
  if (kind === "ok") el.classList.add("result--ok");
  if (kind === "bad") el.classList.add("result--bad");
  el.innerHTML = html;
}

function normalizeMathText(text) {
  return String(text || "")
    .trim()
    .replaceAll("−", "-")
    .replaceAll("·", "*")
    .replaceAll("÷", "/")
    .replaceAll("∕", "/")
    .replaceAll("：", ":")
    .replaceAll("，", ",");
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0 ? 1 : x;
}

function reduceFraction(numer, denom) {
  if (denom === 0) {
    return { numer, denom };
  }
  const sign = denom < 0 ? -1 : 1;
  const n = numer * sign;
  const d = denom * sign;
  const g = gcd(n, d);
  return { numer: n / g, denom: d / g };
}

function formatFraction(numer, denom) {
  const f = reduceFraction(numer, denom);
  const sign = f.numer < 0 ? "−" : "";
  const absNumer = Math.abs(f.numer);
  if (f.denom === 1) return `${sign}${absNumer}`;
  return `${sign}${absNumer}/${f.denom}`;
}

function fractionToHtml(numer, denom) {
  const f = reduceFraction(numer, denom);
  const sign = f.numer < 0 ? "−" : "";
  const absNumer = Math.abs(f.numer);
  if (f.denom === 1) return `${sign}${absNumer}`;
  return fracHtml(`${sign}${absNumer}`, String(f.denom));
}

function parseNumberToken(token) {
  const cleaned = normalizeMathText(token);
  if (!cleaned) return null;

  const fracMatch = cleaned.match(/^([+-]?\d+)\s*\/\s*([+-]?\d+)$/);
  if (fracMatch) {
    const numer = Number.parseInt(fracMatch[1], 10);
    const denom = Number.parseInt(fracMatch[2], 10);
    if (!Number.isFinite(numer) || !Number.isFinite(denom) || denom === 0) return null;
    return numer / denom;
  }

  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return n;
}

function parseAnswer(input) {
  const cleaned = normalizeMathText(input);
  const noSolution = /^(无解|没有解|无)$/;
  if (noSolution.test(cleaned.replaceAll(/\s+/g, ""))) {
    return { type: "none" };
  }

  const raw = cleaned
    .split(/[，,、\s]+/g)
    .map((s) => s.trim())
    .filter(Boolean);

  const nums = raw.map((token) => parseNumberToken(token)).filter((n) => n !== null);

  const unique = [];
  for (const n of nums) {
    if (!unique.some((m) => Math.abs(m - n) < 1e-9)) {
      unique.push(n);
    }
  }
  unique.sort((a, b) => a - b);
  return { type: "values", values: unique };
}

function nearlyEqual(a, b, eps = 1e-9) {
  return Math.abs(a - b) <= eps;
}

function evaluateExpression(p, q, r, x) {
  const left = (x - p) / q;
  const right = x / r;
  return { left, right };
}

function generateProblem() {
  const kind = Math.random() < 0.5 ? "fraction" : "ratio";

  const noSolutionMode = Math.random() < 0.25;
  if (noSolutionMode) {
    const makeExample = Math.random() < 0.35;
    const p = makeExample ? 2 : clampInt(1 + Math.floor(Math.random() * 9), 1, 9);
    const q = makeExample ? 3 : clampInt(2 + Math.floor(Math.random() * 11), 2, 12);
    const r = q;
    return { kind, p, q, r, hasSolution: false };
  }

  const p = clampInt(1 + Math.floor(Math.random() * 9), 1, 9);
  const q = clampInt(2 + Math.floor(Math.random() * 11), 2, 12);
  const rOptions = [32, 32, 32, 10, 12, 15, 16, 18, 20, 24, 25, 30, 36, 40];
  const bump = clampInt(1 + Math.floor(Math.random() * 19), 1, 20);
  const r = Math.random() < 0.35 ? rOptions[Math.floor(Math.random() * rOptions.length)] : q + bump;
  const denom = r - q;
  const numer = r * p;
  const reduced = reduceFraction(numer, denom);
  return {
    kind,
    p,
    q,
    r,
    hasSolution: true,
    solution: reduced,
    solutionValue: reduced.numer / reduced.denom,
  };
}

function renderExampleStepper() {
  const container = qs("#example-stepper");
  const nextBtn = qs("#example-next");
  const resetBtn = qs("#example-reset");

  const steps = [
    {
      title: "写限制",
      tag: "先写！",
      body: `因为分母里有 ${formatMath("x")}，所以必须先写：${formatMath("x ≠ 0")}。`,
    },
    {
      title: "同乘分母去分式",
      tag: "同乘 4x",
      body: `原式：${formatMath(`${fracHtml("2−x", "4·x")} = ${fracHtml("1", "2")}`)}。两边同乘 ${formatMath("4·x")}：<br/>
      ${formatMath("2−x = 2·x")}`,
    },
    {
      title: "解一元一次方程",
      tag: "移项",
      body: `${formatMath("2−x = 2·x")} → ${formatMath("2 = 3·x")} → ${formatMath(`x = ${fracHtml("2", "3")}`)}`,
    },
    {
      title: "验算并检查限制",
      tag: "别忘了",
      body: `限制是 ${formatMath("x ≠ 0")}，而 ${formatMath(fracHtml("2", "3"))} 符合。代回原式也成立，所以解就是 ${formatMath(`x = ${fracHtml("2", "3")}`)}。`,
    },
    {
      title: "回到情景解释",
      tag: "意义",
      body: `当杯子容量是 ${formatMath(fracHtml("2", "3"))} 升时，四个同学平均分到的果汁“刚好是半杯”。<br/>
      学习重点是：限制 → 同乘分母 → 化简 → 验算。`,
    },
  ];

  let shown = 0;

  function redraw() {
    container.innerHTML = "";
    for (let i = 0; i < shown; i += 1) {
      const step = steps[i];
      const wrapper = document.createElement("div");
      wrapper.className = "step";
      wrapper.innerHTML = `
        <div class="step__header">
          <div class="step__title">${i + 1}. ${step.title}</div>
          <div class="step__tag">${step.tag}</div>
        </div>
        <div class="step__body">${step.body}</div>
      `;
      container.appendChild(wrapper);
    }

    nextBtn.disabled = shown >= steps.length;
  }

  nextBtn.addEventListener("click", () => {
    shown = Math.min(steps.length, shown + 1);
    redraw();
  });

  resetBtn.addEventListener("click", () => {
    shown = 0;
    redraw();
  });

  shown = 1;
  redraw();
}

function renderPractice() {
  const problemEl = qs("#practice-problem");
  const newBtn = qs("#practice-new");
  const hintBtn = qs("#practice-hint");
  const solutionBtn = qs("#practice-solution");
  const hintBox = qs("#practice-hint-box");
  const solutionBox = qs("#practice-solution-box");
  const answerInput = qs("#practice-answer");
  const checkBtn = qs("#practice-check");
  const clearBtn = qs("#practice-clear");
  const resultEl = qs("#practice-result");

  let current = generateProblem();
  let hintIndex = 0;

  function showProblem() {
    const { kind, p, q, r } = current;
    if (kind === "ratio") {
      problemEl.innerHTML = `解方程：${formatMath(`(x−${p}):${q} = x:${r}`)}`;
      return;
    }
    problemEl.innerHTML = `解方程：${formatMath(`${fracHtml(`x−${p}`, String(q))} = ${fracHtml("x", String(r))}`)}`;
  }

  function resetPanels() {
    hintIndex = 0;
    hintBox.style.display = "none";
    hintBox.innerHTML = "";
    solutionBox.style.display = "none";
    solutionBox.innerHTML = "";
    answerInput.value = "";
    setResult(resultEl, "neutral", "输入你的解（可用分数如 64÷29，或输入“无解”）并点击“检查”。");
  }

  function makeHints() {
    const { kind, p, q, r, hasSolution, solution } = current;
    const base = [];
    if (kind === "ratio") {
      base.push(
        `先把比写成分数：${formatMath(`(x−${p}):${q} = x:${r}`)} 等价于 ${formatMath(
          `${fracHtml(`x−${p}`, String(q))} = ${fracHtml("x", String(r))}`
        )}。`
      );
    }

    if (!hasSolution) {
      base.push(`因为两边分母相同，所以只看分子：${formatMath(`x−${p} = x`)}。`);
      base.push(`移项：${formatMath(`−${p} = 0`)}，不可能成立，所以结论是 ${formatMath("无解")}。`);
      return base;
    }

    const finalAnswerHtml = fractionToHtml(solution.numer, solution.denom);
    base.push(`两边同乘 ${formatMath(`${q}·${r}`)}：得到 ${formatMath(`${r}·(x−${p}) = ${q}·x`)}。`);
    base.push(`展开并移项：${formatMath(`${r}·x − ${r * p} = ${q}·x`)} → ${formatMath(`${r - q}·x = ${r * p}`)}。`);
    base.push(`解出：${formatMath(`x = ${fracHtml(String(r * p), String(r - q))}`)} → ${formatMath(`x = ${finalAnswerHtml}`)}。`);
    return base;
  }

  function showNextHint() {
    const hints = makeHints();
    hintBox.style.display = "block";
    hintIndex = Math.min(hints.length, hintIndex + 1);
    hintBox.innerHTML = hints.slice(0, hintIndex).map((h) => `<div>${h}</div>`).join("");
  }

  function showSolution() {
    solutionBox.style.display = "block";
    const { kind, p, q, r, hasSolution, solution, solutionValue } = current;
    const problemText =
      kind === "ratio"
        ? `${formatMath(`(x−${p}):${q} = x:${r}`)}`
        : `${formatMath(`${fracHtml(`x−${p}`, String(q))} = ${fracHtml("x", String(r))}`)}`;

    if (!hasSolution) {
      solutionBox.innerHTML = `
        <div>题目：${problemText}</div>
        <div>因为两边分母相同，所以只看分子：${formatMath(`x−${p} = x`)}</div>
        <div>移项：${formatMath(`−${p} = 0`)}</div>
        <div>结论：${formatMath("无解")}</div>
      `;
      return;
    }

    const finalAnswerHtml = fractionToHtml(solution.numer, solution.denom);
    solutionBox.innerHTML = `
      <div>题目：${problemText}</div>
      <div>两边同乘 ${formatMath(`${q}·${r}`)}：${formatMath(`${r}·(x−${p}) = ${q}·x`)}</div>
      <div>展开并移项：${formatMath(`${r}·x − ${r * p} = ${q}·x`)} → ${formatMath(`${r - q}·x = ${r * p}`)}</div>
      <div>解：${formatMath(`x = ${finalAnswerHtml}`)}</div>
      <div>验算：代回两边相等（约为 ${formatMath(String(solutionValue.toFixed(6)))}）。</div>
    `;
  }

  function checkAnswer() {
    const answer = parseAnswer(answerInput.value);

    if (answer.type === "values" && answer.values.length === 0) {
      setResult(resultEl, "bad", "没有识别到有效输入。可以输入 64÷29 或 0.5，或者输入“无解”。");
      return;
    }

    const validSolutions = [];
    const invalidSolutions = [];

    if (!current.hasSolution) {
      if (answer.type === "none") {
        setResult(resultEl, "ok", `正确！本题 ${formatMath("无解")}。`);
        return;
      }

      for (const x of answer.values) {
        const { left, right } = evaluateExpression(current.p, current.q, current.r, x);
        if (Number.isFinite(left) && Number.isFinite(right) && nearlyEqual(left, right, 1e-9)) {
          validSolutions.push(x);
        } else {
          invalidSolutions.push({ x, reason: `代回不成立：左边=${left.toFixed(6)}，右边=${right.toFixed(6)}` });
        }
      }

      const lines = [];
      if (validSolutions.length > 0) {
        lines.push(`你输入中成立的值：${formatMath(validSolutions.join(", "))}`);
      }
      if (invalidSolutions.length > 0) {
        const details = invalidSolutions
          .map((item) => `${formatMath(String(item.x))}（${item.reason}）`)
          .join("<br/>");
        lines.push(`需要调整的值：<br/>${details}`);
      }
      lines.push(`本题参考答案：${formatMath("无解")}`);
      setResult(resultEl, "bad", lines.join("<br/>"));
      return;
    }

    const expectedValue = current.solutionValue;
    const expectedText = formatFraction(current.solution.numer, current.solution.denom);
    const expectedHtml = fractionToHtml(current.solution.numer, current.solution.denom);

    if (answer.type === "none") {
      setResult(resultEl, "bad", `本题有解，参考答案是 ${formatMath(`x = ${expectedHtml}`)}。`);
      return;
    }

    for (const x of answer.values) {
      const { left, right } = evaluateExpression(current.p, current.q, current.r, x);
      if (Number.isFinite(left) && Number.isFinite(right) && nearlyEqual(left, right, 1e-9)) {
        validSolutions.push(x);
      } else {
        invalidSolutions.push({ x, reason: `代回不成立：左边=${left.toFixed(6)}，右边=${right.toFixed(6)}` });
      }
    }

    const hasExpected = validSolutions.some((x) => nearlyEqual(x, expectedValue, 1e-9));
    const ok = hasExpected && invalidSolutions.length === 0 && validSolutions.length === 1;

    if (ok) {
      setResult(resultEl, "ok", `正确！解为 ${formatMath(`x = ${expectedHtml}`)}。`);
      return;
    }

    const lines = [];
    if (validSolutions.length > 0) {
      lines.push(`你输入中成立的值：${formatMath(validSolutions.join(", "))}`);
    }
    if (invalidSolutions.length > 0) {
      const details = invalidSolutions
        .map((item) => `${formatMath(String(item.x))}（${item.reason}）`)
        .join("<br/>");
      lines.push(`需要调整的值：<br/>${details}`);
    }
    lines.push(`本题参考答案：${formatMath(`x = ${expectedHtml}`)}`);
    setResult(resultEl, "bad", lines.join("<br/>"));
  }

  newBtn.addEventListener("click", () => {
    current = generateProblem();
    showProblem();
    resetPanels();
  });

  hintBtn.addEventListener("click", () => {
    showNextHint();
  });

  solutionBtn.addEventListener("click", () => {
    showSolution();
  });

  checkBtn.addEventListener("click", () => {
    checkAnswer();
  });

  clearBtn.addEventListener("click", () => {
    resetPanels();
  });

  answerInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      checkAnswer();
    }
  });

  showProblem();
  resetPanels();
}

document.addEventListener("DOMContentLoaded", () => {
  renderExampleStepper();
  renderPractice();
});
