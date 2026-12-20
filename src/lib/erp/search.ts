export function phoneDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0094")) return `0${digits.slice(4)}`;
  if (digits.startsWith("94") && digits.length >= 11) return `0${digits.slice(2)}`;
  return digits;
}

export function phonesMatch(left: string, right: string) {
  const a = phoneDigits(left);
  const b = phoneDigits(right);
  return a.length > 0 && a === b;
}

export function matchesSearch(query: string, fields: Array<string | undefined>, phone = "") {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  if (fields.some((field) => (field ?? "").toLowerCase().includes(term))) return true;
  const queryDigits = phoneDigits(term).replace(/^0+/, "");
  if (!/\d/.test(term) || queryDigits.length < 3 || /[a-z]/i.test(term)) return false;
  return phoneDigits(phone).replace(/^0+/, "").includes(queryDigits);
}

export function colomboDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function colomboDateTime(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function nextSequentialId(prefix: string, ids: string[], width = 3) {
  const pattern = new RegExp(`^${prefix}-(\\d+)$`);
  const highest = ids.reduce((max, id) => {
    const match = pattern.exec(id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `${prefix}-${String(highest + 1).padStart(width, "0")}`;
}
