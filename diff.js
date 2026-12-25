// Pure functions: no DOM access. Works in browser and Node.
(function (root) {
  function tokenize(text) {
    return String(text || "").split(/(\s+)/).filter((t) => t.length > 0);
  }

  function diffTokens(a, b) {
    const A = tokenize(a), B = tokenize(b);
    const n = A.length, m = B.length;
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

  function sentences(text) {
    return String(text || "").replace(/\s+/g, " ").match(/[^.!?]+[.!?]+|\S[^.!?]*$/g) || [];
  }

  function extractNumbers(text) {
    const re = /\(\$?[\d,]+(?:\.\d+)?%?\)(?:\s?(?:million|billion|thousand))?|\$[\d,]+(?:\.\d+)?(?:\s?(?:million|billion|thousand))?|[\d,]+(?:\.\d+)?\s?%|[\d,]{4,}(?:\.\d+)?/gi;
    const sents = sentences(text);
    const out = [];
    let match;
    const src = String(text || "");
    while ((match = re.exec(src)) !== null) {
      const raw = match[0];
      const negative = raw.startsWith("(");
      const isPercent = raw.includes("%");
      const mult = /billion/i.test(raw) ? 1e9 : /million/i.test(raw) ? 1e6 : /thousand/i.test(raw) ? 1e3 : 1;
      const num = parseFloat(raw.replace(/[^0-9.]/g, ""));
      if (!isFinite(num)) continue;
      const sentence = sents.find((s) => s.includes(raw.replace(/\s+/g, " "))) ||
        sents.find((s) => s.includes(raw)) || "";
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
