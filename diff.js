// Pure functions: no DOM access. Works in browser and Node.
(function (root) {
  const MAX_INPUT_LENGTH = 100000;
  const MAX_DIFF_CELLS = 1000000;
  function checkedText(text) {
    const value = String(text || "");
    if (value.length > MAX_INPUT_LENGTH) throw new RangeError("Each input must be 100,000 characters or fewer.");
    return value;
  }
  function tokenize(text) {
    return checkedText(text).split(/(\s+)/).filter((t) => t.length > 0);
  }

  function diffTokens(a, b) {
    const A = tokenize(a), B = tokenize(b);
    const n = A.length, m = B.length;
    if ((n + 1) * (m + 1) > MAX_DIFF_CELLS) throw new RangeError("Inputs contain too many words to compare. Please shorten them.");
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    const out = [];
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { out.push({ type: "same", text: A[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: "del", text: A[i] }); i++; }
      else { out.push({ type: "add", text: B[j] }); j++; }
    }
    while (i < n) out.push({ type: "del", text: A[i++] });
    while (j < m) out.push({ type: "add", text: B[j++] });
    return out;
  }

  function extractNumbers(text) {
    const re = /\(\s*\$?-?[\d,]+(?:\.\d+)?\s*%?(?:\s*(?:million|billion|thousand))?\s*\)(?:\s*(?:million|billion|thousand))?|-?\$?-?[\d,]+(?:\.\d+)?(?:\s?%|\s*(?:million|billion|thousand))?/gi;
    const src = checkedText(text).replace(/\s+/g, " ");
    const sents = Array.from(src.matchAll(/.*?[.!?](?=\s|$)|.+$/g), (m) => ({ text: m[0].trim(), end: m.index + m[0].length }));
    const out = [];
    let match, sentenceIndex = 0;
    while ((match = re.exec(src)) !== null) {
      const raw = match[0];
      if (!/[($%]/.test(raw) && !/(?:million|billion|thousand)/i.test(raw) && !/^[\d,-]{4,}/.test(raw)) continue;
      const negative = raw.startsWith("(") || raw.includes("-");
      const isPercent = raw.includes("%");
      const mult = /billion/i.test(raw) ? 1e9 : /million/i.test(raw) ? 1e6 : /thousand/i.test(raw) ? 1e3 : 1;
      const num = parseFloat(raw.replace(/[^0-9.]/g, ""));
      if (!isFinite(num)) continue;
      while (sentenceIndex < sents.length && match.index >= sents[sentenceIndex].end) sentenceIndex++;
      const sentence = sents[sentenceIndex]?.text || "";
      out.push({
        raw, value: (negative ? -num : num) * mult, isPercent,
        sentence: sentence.trim(),
      });
    }
    return out;
  }

  function pairNumbers(prior, current) {
    const rows = [];
    const len = Math.max(prior.length, current.length);
    for (let i = 0; i < len; i++) {
      const p = prior[i], c = current[i];
      if (p && c) {
        const delta = c.value - p.value;
        rows.push({
          prior: p, current: c, delta,
          pctChange: p.value !== 0 ? (delta / Math.abs(p.value)) * 100 : null,
          changed: delta !== 0,
        });
      } else {
        rows.push({ prior: p || null, current: c || null, delta: null, pctChange: null, changed: true });
      }
    }
    return rows;
  }

  const api = { tokenize, diffTokens, extractNumbers, pairNumbers };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FootnoteDiff = api;
})(typeof window !== "undefined" ? window : globalThis);
