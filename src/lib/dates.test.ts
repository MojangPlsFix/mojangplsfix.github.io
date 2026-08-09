import { describe, expect, it } from "vitest";
import {
  formatDateRange,
  formatLongDate,
  formatPartialDate,
  isSupportedDate,
  parseToFullDate,
  yearsSince,
} from "./dates";

describe("isSupportedDate", () => {
  it.each(["2011", "2020-02", "2000-01-15"])("accepts %s", (date) => {
    expect(isSupportedDate(date)).toBe(true);
  });

  it.each(["20", "2020-2", "2020-13", "2020-02-30", "today"])("rejects %s", (date) => {
    expect(isSupportedDate(date)).toBe(false);
  });
});

describe("parseToFullDate", () => {
  it("pads a year-only date to January 1", () => {
    expect(parseToFullDate("2011")).toBe("2011-01-01");
  });

  it("pads a year-month date to the first day", () => {
    expect(parseToFullDate("2020-02")).toBe("2020-02-01");
  });

  it("keeps a full date unchanged", () => {
    expect(parseToFullDate("2020-02-15")).toBe("2020-02-15");
  });

  it("rejects an unsupported date", () => {
    expect(() => parseToFullDate("2020-02-30")).toThrow("Unsupported date");
  });
});

describe("date labels", () => {
  it("formats each supported date precision", () => {
    expect(formatPartialDate("2019")).toBe("2019");
    expect(formatPartialDate("2020-02")).toBe("Feb 2020");
  });

  it("formats a full date for the CV", () => {
    expect(formatLongDate("2000-01-15")).toBe("15 January 2000");
  });

  it("formats a completed date range", () => {
    expect(formatDateRange("2014", "2019")).toBe("2014 – 2019");
  });

  it("collapses a date range with the same label", () => {
    expect(formatDateRange("2018-07", "2018-07")).toBe("Jul 2018");
  });

  it("formats a current date range", () => {
    expect(formatDateRange("2020-02")).toBe("Feb 2020 – Present");
  });

  it("uses Austrian German month names and the localized present label", () => {
    expect(formatPartialDate("2020-02", "de")).toBe("Feb. 2020");
    expect(formatLongDate("2000-01-15", "de")).toBe("15. Jänner 2000");
    expect(formatDateRange("2020-02", undefined, "de")).toBe("Feb. 2020 – Heute");
  });
});

describe("yearsSince", () => {
  it("counts full years with UTC arithmetic", () => {
    expect(yearsSince("2020-02", new Date("2026-06-21T00:00:00Z"))).toBe(6);
  });

  it("waits for the UTC anniversary", () => {
    expect(yearsSince("2018-12", new Date("2026-06-21T00:00:00Z"))).toBe(7);
  });
});
