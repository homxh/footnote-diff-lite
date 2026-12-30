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
    const re = /\(\s*\$?-?\d+(?:,\d+)*(?:\.\d+)?\s*%?(?:\s*(?:million|billion|thousand))?\s*\)(?:\s*(?:million|billion|thousand))?|-?\$?-?\d+(?:,\d+)*(?:\.\d+)?(?:\s?%|\s*(?:million|billion|thousand))?/gi;
    const src = checkedText(text).replace(/\s+/g, " ");
    const sents = Array.from(src.matchAll(/.*?[.!?](?=\s|$)|.+$/g), (m) => ({ text: m[0].trim(), start: m.index, end: m.index + m[0].length }));
    const out = [];
    let match, sentenceIndex = 0, dateIndex = 0;
    const dateRanges = [];
    const dateRe = /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Sept\.?|Oct\.?|Nov\.?|Dec\.?)\s+\d{1,2}(?:,\s*\d{4})?|\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b|\b\d{4}[/-]\d{1,2}[/-]\d{1,2}\b/gi;
    while ((match = dateRe.exec(src)) !== null) dateRanges.push([match.index, dateRe.lastIndex]);
    while ((match = re.exec(src)) !== null) {
      const raw = match[0];
      while (dateIndex < dateRanges.length && dateRanges[dateIndex][1] <= match.index) dateIndex++;
      if (dateIndex < dateRanges.length && match.index < dateRanges[dateIndex][1] && re.lastIndex > dateRanges[dateIndex][0]) continue;
      if (!/[($%]/.test(raw) && !/(?:million|billion|thousand)/i.test(raw) && !/^[\d,-]{4,}/.test(raw)) continue;
      const negative = raw.startsWith("(") || raw.includes("-");
      const isPercent = raw.includes("%");
      const isMoney = raw.includes("$");
      if (/^\d{4}$/.test(raw) && +raw >= 1900 && +raw <= 2099) continue;
      const mult = /billion/i.test(raw) ? 1e9 : /million/i.test(raw) ? 1e6 : /thousand/i.test(raw) ? 1e3 : 1;
      const num = parseFloat(raw.replace(/[^0-9.]/g, ""));
      if (!isFinite(num)) continue;
      while (sentenceIndex < sents.length && match.index >= sents[sentenceIndex].end) sentenceIndex++;
      const sentence = sents[sentenceIndex]?.text || "";
      const after = src.slice(re.lastIndex);
      const nearby = src.slice(Math.max(sents[sentenceIndex]?.start || 0, match.index - 65), match.index).toLowerCase();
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
    if ((n + 1) * (m + 1) > MAX_DIFF_CELLS) throw new RangeError("Inputs contain too many numbers to compare. Please shorten them.");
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
