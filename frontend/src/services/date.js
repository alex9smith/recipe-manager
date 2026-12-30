export function toIsoDate(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .split("T", 1)[0];
}

export function formatDate(date, options) {
  return date.toLocaleDateString("en-GB", options);
}

export function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

export function startOfWeek(date) {
  // .getDay() counts from Sunday, but weeks here start on Monday.
  return addDays(date, -((date.getDay() + 6) % 7));
}

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date, months) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function plural(count, unit) {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}

export function timeSince(isoDate) {
  const today = toIsoDate(new Date());
  const days = Math.round((new Date(today) - new Date(isoDate)) / 86_400_000);
  if (days <= 0) {
    return "today";
  }
  if (days === 1) {
    return "yesterday";
  }
  if (days < 14) {
    return plural(days, "day");
  }
  if (days < 61) {
    return plural(Math.floor(days / 7), "week");
  }
  if (days < 365) {
    return plural(Math.floor(days / 30.5), "month");
  }
  return plural(Math.floor(days / 365), "year");
}
