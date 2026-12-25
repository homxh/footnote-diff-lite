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

  function extractNumbers(text) {
    const re = /\(\$?[\d,]+(?:\.\d+)?%?\)(?:\s?(?:million|billion|thousand))?|\$[\d,]+(?:\.\d+)?(?:\s?(?:million|billion|thousand))?|[\d,]+(?:\.\d+)?\s?%|[\d,]{4,}(?:\.\d+)?/gi;
    const out = [];
    let match;
    const src = String(text || "");
    const dateRanges = [];
    const dateRe = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Sept\.?|Oct\.?|Nov\.?|Dec\.?)\s+\d{1,2}(?:,\s*\d{4})?|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b/gi;
    while ((match = dateRe.exec(src)) !== null) dateRanges.push([match.index, dateRe.lastIndex]);
    while ((match = re.exec(src)) !== null) {
      const raw = match[0];
      if (dateRanges.some(([start, end]) => match.index < end && re.lastIndex > start)) continue;
      const negative = raw.startsWith("(");
      const isPercent = raw.includes("%");
      const isMoney = raw.includes("$");
      const bare = raw.replace(/[^\d]/g, "");
      if (!isMoney && !isPercent && /^\d{4}$/.test(bare) && +bare >= 1900 && +bare <= 2099) continue;
      const mult = /billion/i.test(raw) ? 1e9 : /million/i.test(raw) ? 1e6 : /thousand/i.test(raw) ? 1e3 : 1;
      const num = parseFloat(raw.replace(/[^0-9.]/g, ""));
      if (!isFinite(num)) continue;
      const before = src.slice(0, match.index);
      const after = src.slice(re.lastIndex);
      const boundary = Math.max(before.lastIndexOf(". "), before.lastIndexOf("! "), before.lastIndexOf("? "));
      const start = boundary < 0 ? 0 : boundary + 2;
      const next = after.search(/[.!?](?:\s|$)/);
      const sentence = src.slice(start, next < 0 ? src.length : re.lastIndex + next + 1).trim();
      const nearby = before.slice(Math.max(start, match.index - 65)).toLowerCase();
      const context = [...new Set((nearby.match(/[a-z]+/g) || []).filter((word) =>
        !/^(a|an|and|as|at|by|for|from|in|is|of|on|or|the|to|was|were|with|million|billion|thousand|usd|percent|total|company)$/.test(word)))];
      const countUnit = /^\s*(shares?|units?|barrels?|tons?)\b/i.exec(after);
      out.push({
        raw, value: (negative ? -num : num) * mult, isPercent,
        kind: isPercent ? "percent" : isMoney ? "currency" : "count",
        unit: isPercent ? "%" : isMoney ? "USD" : countUnit ? countUnit[1].toLowerCase().replace(/s$/, "") : "count",
        context, sentence,
      });
    }
    return out;
  }

  function pairNumbers(prior, current) {
    // Align compatible metrics by context while preserving their order. An insertion
    // becomes a one-sided row instead of shifting all subsequent comparisons.
    const n = prior.length, m = current.length;
    const score = (p, c) => {
      if (p.kind !== c.kind || p.unit !== c.unit) return -Infinity;
      const shared = p.context.filter((word) => c.context.includes(word)).length;
      return shared ? 2 + shared : (n === 1 && m === 1 ? 1 : -Infinity);
    };
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--)
      for (let j = m - 1; j >= 0; j--)
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1], score(prior[i], current[j]) + dp[i + 1][j + 1]);
    const rows = [];
    let i = 0, j = 0;
    while (i < n || j < m) {
      const p = prior[i], c = current[j];
      if (p && c && score(p, c) > 0 && dp[i][j] === score(p, c) + dp[i + 1][j + 1]) {
        const delta = c.value - p.value;
        rows.push({
          prior: p, current: c, delta,
          pctChange: p.value !== 0 ? (delta / Math.abs(p.value)) * 100 : null,
          changed: delta !== 0,
        });
        i++; j++;
      } else {
        const removePrior = p && (!c || dp[i + 1][j] >= dp[i][j + 1]);
        rows.push({ prior: removePrior ? p : null, current: removePrior ? null : c, delta: null, pctChange: null, changed: true });
        if (removePrior) i++; else j++;
      }
    }
    return rows;
  }

  const api = { tokenize, diffTokens, extractNumbers, pairNumbers };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.FootnoteDiff = api;
})(typeof window !== "undefined" ? window : globalThis);
