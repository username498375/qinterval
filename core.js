/* Civil-date arithmetic. A date is {y,m,d}; ordinals are UTC day numbers,
   independent of the browser's local DST transitions. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QIntervalCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const DAY = 86400000;
  const MAX_WEEKS = 999;
  const isInt = Number.isInteger;
  const validYear = y => isInt(y) && y >= 1900 && y <= 9999;
  function monthLength(y, m) {
    if (!validYear(y) || !isInt(m) || m < 1 || m > 12) return 0;
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }
  function validDate(date) {
    return !!date && validYear(date.y) && isInt(date.m) && isInt(date.d) && date.d >= 1 && date.d <= monthLength(date.y, date.m);
  }
  function ordinal(date) {
    if (!validDate(date)) throw new RangeError('Invalid civil date');
    return Date.UTC(date.y, date.m - 1, date.d) / DAY;
  }
  function fromOrdinal(n) {
    if (!Number.isSafeInteger(n)) throw new RangeError('Invalid day ordinal');
    const date = new Date(n * DAY);
    const out = {y: date.getUTCFullYear(), m: date.getUTCMonth() + 1, d: date.getUTCDate()};
    if (!validDate(out)) throw new RangeError('Date outside supported range');
    return out;
  }
  function localToday(now = new Date()) {
    return {y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate()};
  }
  function difference(start, end) { return ordinal(end) - ordinal(start); }
  function addDays(start, days) {
    if (!Number.isSafeInteger(days)) throw new RangeError('Invalid number of days');
    return fromOrdinal(ordinal(start) + days);
  }
  function mondayIndex(date) { return (new Date(ordinal(date) * DAY).getUTCDay() + 6) % 7; }
  function inferYear(month, today) { return month > today.m ? today.y - 1 : today.y; }
  function parseDate(raw, today) {
    const s = String(raw).trim();
    if (!s) return {state:'empty'};
    let match = s.match(/^(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}))?$/);
    if (!match && /^\d{4}(\d{4})?$/.test(s)) match = [s, s.slice(0,2), s.slice(2,4), s.length === 8 ? s.slice(4) : undefined];
    if (!match) return {state:'invalid'};
    const d = Number(match[1]), m = Number(match[2]);
    const date = {y: match[3] ? Number(match[3]) : inferYear(m, today), m, d};
    if (!validDate(date)) return {state:'invalid'};
    if (difference(today, date) > 0) return {state:'future'};
    return {state:'valid', date};
  }
  function parseInterval(raw) {
    const s = String(raw).trim();
    if (!s) return {state:'empty'};
    const match = s.match(/^q?\s*(\d{1,3})(?:\s*\+\s*([0-6]))?$/i);
    if (!match) return {state:'invalid'};
    const weeks = Number(match[1]), days = Number(match[2] || 0);
    if (weeks > MAX_WEEKS) return {state:'invalid'};
    return {state:'valid', weeks, days, total:weeks * 7 + days};
  }
  function notation(totalDays) {
    if (!Number.isSafeInteger(totalDays) || totalDays < 0) throw new RangeError('Invalid interval');
    const weeks = Math.floor(totalDays / 7), days = totalDays % 7;
    return `Q${weeks}${days ? '+' + days : ''}`;
  }
  function iso(date) { if (!validDate(date)) throw new RangeError('Invalid civil date'); return `${date.y}-${pad(date.m)}-${pad(date.d)}`; }
  const pad = n => String(n).padStart(2, '0');
  function shortDate(date, full = true) { return `${pad(date.d)}/${pad(date.m)}${full ? '/' + date.y : ''}`; }
  function displayDate(date, locale, options) {
    return new Intl.DateTimeFormat(locale, {...options, timeZone:'UTC'}).format(new Date(ordinal(date) * DAY));
  }
  return {MAX_WEEKS, validDate, monthLength, ordinal, fromOrdinal, localToday, difference, addDays, mondayIndex, inferYear, parseDate, parseInterval, notation, iso, shortDate, displayDate};
});
