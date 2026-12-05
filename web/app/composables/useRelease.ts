import data from "~/generated/release.json";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2026-12-05" -> parts for the diary-style date block; the day may be unknown ("2026-12"). */
export function dateParts(date: string) {
  const [year = "", month = "1", day] = date.split("-");
  const name = MONTHS[Number(month) - 1] ?? "";
  return {
    year,
    month: name,
    monthShort: name.slice(0, 3),
    day: day ? String(Number(day)) : "",
    long: day ? `${Number(day)} de ${name} de ${year}` : `${name} de ${year}`,
  };
}

/** Data written by scripts/prepare-release.mjs. */
export function useRelease() {
  return {
    ...data,
    size: `${Math.round(data.bytes / 1024)} kB`,
    dateLong: dateParts(data.date).long,
  };
}
