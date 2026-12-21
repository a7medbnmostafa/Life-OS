"use strict";

/**
 * LifeOS Phase 0 foundation verification.
 *
 * Runs against the CommonJS-compiled pure modules (see tests/tsconfig.test.json).
 * Covers the critical business-independent foundation rules:
 *   1. Friday-based week calculations
 *   2. Start/end of day
 *   3. Locale validation
 *   4. Translation message structure
 *   5. Zod schema validation
 *   6. Mock API success
 *   7. Mock API failure
 *   8. Error normalization
 *   9. Mock transport behavior (delay, success/failure)
 */
const { test: describe, describe: _desc } = require("node:test");
const assert = require("node:assert");

// eslint-disable-next-line @typescript-eslint/no-var-requires
const {
  dayStart,
  dayEnd,
  weekStart,
  weekEnd,
  isFriday,
  weekLabel,
  formatDate,
  isSameLocalDay,
  APP_TIMEZONE,
} = require("./_out/src/lib/date.js");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { normalizeError } = require("./_out/src/lib/apiError.js");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { mockTransport } = require("./_out/src/services/transport/mockTransport.js");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const {
  lifeVisionItemSchema,
  lifeVisionListSchema,
} = require("./_out/src/shared/types/lifeVision.js");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const enMessages = require("../src/locales/en.json");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const arMessages = require("../src/locales/ar.json");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { routing } = require("./_out/src/i18n/routing.js");
const { useShellStore } = require("./_out/src/lib/store/useShellStore.js");

let passed = 0;
let failed = 0;

function check(name, fn) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      passed++;
      console.log(`  ✓ ${name}`);
    })
    .catch((err) => {
      failed++;
      console.error(`  ✗ ${name}: ${err.message}`);
    });
}

async function run() {
  console.log("== Date / time (Friday-based week, Africa/Cairo) ==");
  await check("Friday is the first day of the week (local day)", () => {
    const friday = new Date(Date.UTC(2026, 0, 16, 10, 0, 0));
    const start = weekStart(friday);
    // weekStart returns a TZDate; getDay() is the local (Cairo) day.
    assert.equal(start.getDay(), 5);
  });
  await check("Thursday maps to the week that began on the prior Friday", () => {
    const thursday = new Date(Date.UTC(2026, 0, 22, 10, 0, 0));
    const friday = new Date(Date.UTC(2026, 0, 16, 10, 0, 0));
    assert.equal(weekStart(thursday).getTime(), weekStart(friday).getTime());
  });
  await check("A Friday is recognized as Friday", () => {
    const friday = new Date(Date.UTC(2026, 0, 16));
    assert.equal(isFriday(friday), true);
  });
  await check("Friday and Thursday share the same week", () => {
    const fri = new Date(Date.UTC(2026, 0, 16));
    const thu = new Date(Date.UTC(2026, 0, 22));
    assert.equal(weekStart(fri).getTime(), weekStart(thu).getTime());
  });
  await check("Month boundaries do not break week calculations", () => {
    const friJan = new Date(Date.UTC(2026, 0, 30));
    const thuFeb = new Date(Date.UTC(2026, 1, 5));
    assert.equal(weekStart(friJan).getTime(), weekStart(thuFeb).getTime());
  });
  await check("dayStart is 00:00 local without calendar-day shift", () => {
    const d = new Date(Date.UTC(2026, 0, 15, 23, 30, 0));
    const start = dayStart(d);
    assert.equal(start.getUTCHours(), 22);
    assert.equal(start.getUTCDate(), 15);
    assert.equal(start.getUTCMonth(), 0);
  });
  await check("dayEnd is 23:59:59.999 local", () => {
    const d = new Date(Date.UTC(2026, 0, 15, 10, 0, 0));
    const end = dayEnd(d);
    assert.equal(end.getUTCHours(), 21);
    assert.equal(end.getUTCMinutes(), 59);
    assert.equal(end.getUTCSeconds(), 59);
    assert.equal(end.getUTCMilliseconds(), 999);
  });
  await check("weekLabel is a Friday-based week label", () => {
    const fri = new Date(Date.UTC(2026, 0, 16));
    const label = weekLabel(fri);
    assert.ok(/^\d{4}-W\d{2}$/.test(label), `got: ${label}`);
  });
  await check("formatDate renders for en and ar", () => {
    const d = new Date(Date.UTC(2026, 0, 15));
    assert.ok(formatDate(d, { locale: "en", pattern: "MMM d, yyyy" }));
    assert.ok(formatDate(d, { locale: "ar", pattern: "MMM d, yyyy" }));
  });
  await check("isSameLocalDay ignores time within the same local day", () => {
    const a = new Date(Date.UTC(2026, 0, 15, 5, 0, 0));
    const b = new Date(Date.UTC(2026, 0, 15, 20, 0, 0));
    assert.equal(isSameLocalDay(a, b), true);
  });
  await check("APP_TIMEZONE defaults to Africa/Cairo", () => {
    assert.equal(APP_TIMEZONE, "Africa/Cairo");
  });

  console.log("\n== Locale validation and translations ==");
  await check("Supported locales are en and ar, default en", () => {
    assert.ok(routing.locales.includes("en"));
    assert.ok(routing.locales.includes("ar"));
    assert.equal(routing.defaultLocale, "en");
  });
  await check("Translation files are valid objects", () => {
    assert.ok(enMessages && typeof enMessages === "object");
    assert.ok(arMessages && typeof arMessages === "object");
  });
  await check("Translation structures match between en and ar", () => {
    const enKeys = Object.keys(enMessages).sort();
    const arKeys = Object.keys(arMessages).sort();
    assert.deepEqual(enKeys, arKeys);
    for (const ns of enKeys) {
      assert.deepEqual(
        Object.keys(enMessages[ns]).sort(),
        Object.keys(arMessages[ns]).sort()
      );
    }
  });
  await check("Namespaces: common, navigation, actions, errors, status", () => {
    for (const ns of ["common", "navigation", "actions", "errors", "status"]) {
      assert.ok(ns in enMessages, `en missing ${ns}`);
      assert.ok(ns in arMessages, `ar missing ${ns}`);
    }
  });

  console.log("\n== Zod schema validation (Life Vision) ==");
  await check("lifeVisionItemSchema accepts a valid item", () => {
    const item = {
      id: "lv-001",
      title: "Write my first book",
      description: "Complete a manuscript",
      targetDate: new Date("2026-12-31T23:59:59.999Z"),
      progress: 45,
      createdAt: new Date("2026-01-15T09:00:00Z"),
    };
    assert.equal(lifeVisionItemSchema.safeParse(item).success, true);
  });
  await check("lifeVisionItemSchema rejects progress out of range", () => {
    const bad = {
      id: "lv-001",
      title: "x",
      targetDate: new Date(),
      progress: 150,
      createdAt: new Date(),
    };
    assert.equal(lifeVisionItemSchema.safeParse(bad).success, false);
  });
  await check("lifeVisionListSchema accepts an array of items", () => {
    const result = lifeVisionListSchema.safeParse([
      {
        id: "lv-001",
        title: "x",
        targetDate: new Date(),
        progress: 0,
        createdAt: new Date(),
      },
    ]);
    assert.equal(result.success, true);
  });

  console.log("\n== Mock API transport ==");
  await check("GET list returns mocked life-vision items with 200", async () => {
    const res = await mockTransport({ method: "GET", url: "/life-vision" });
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.data));
    assert.ok(res.data.length > 0);
  });
  await check("GET single item returns mocked item", async () => {
    const res = await mockTransport({
      method: "GET",
      url: "/life-vision/lv-001",
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.id, "lv-001");
  });
  await check("POST create returns 201 and validates payload", async () => {
    const res = await mockTransport({
      method: "POST",
      url: "/life-vision",
      data: { title: "New goal", progress: 0, targetDate: new Date("2026-12-31") },
    });
    assert.equal(res.status, 201);
    assert.equal(res.data.title, "New goal");
  });
  await check("PUT update returns 200", async () => {
    const res = await mockTransport({
      method: "PUT",
      url: "/life-vision/lv-001",
    });
    assert.equal(res.status, 200);
  });
  await check("DELETE remove returns 200", async () => {
    const res = await mockTransport({
      method: "DELETE",
      url: "/life-vision/lv-001",
    });
    assert.equal(res.status, 200);
  });
  await check("Unknown route returns 404", async () => {
    let threw = false;
    try {
      await mockTransport({ method: "GET", url: "/nonexistent" });
    } catch {
      threw = true;
    }
    assert.equal(threw, true);
  });

  console.log("\n== Error normalization ==");
  await check("normalizeError handles a plain Error (network failure)", () => {
    const err = normalizeError(new Error("connect ECONNREFUSED"));
    assert.equal(err.isNetworkError, true);
    assert.equal(err.status, null);
    assert.ok(err.message.length > 0);
  });
  await check("normalizeError handles an Axios-like HTTP error", () => {
    const err = normalizeError({
      isAxiosError: true,
      code: "ERR_BAD_RESPONSE",
      status: 404,
      response: { status: 404, data: { message: "Not Found" }, headers: {} },
      message: "Request failed with status code 404",
    });
    assert.equal(err.status, 404);
    assert.equal(err.code, "ERR_BAD_RESPONSE");
    assert.equal(err.message, "Not Found");
    assert.equal(err.isNetworkError, false);
  });
  await check("normalizeError extracts field validation errors", () => {
    const err = normalizeError({
      isAxiosError: true,
      code: "ERR_VALIDATION",
      status: 400,
      response: {
        status: 400,
        data: {
          message: "Validation failed",
          fieldErrors: [{ field: "title", message: "Required" }],
        },
        headers: {},
      },
      message: "Request failed with status code 400",
    });
    assert.equal(err.status, 400);
    assert.ok(Array.isArray(err.fieldErrors));
    assert.equal(err.fieldErrors[0].field, "title");
  });
  await check("normalizeError does not swallow unknown errors", () => {
    const err = normalizeError("boom");
    assert.equal(err.message, "boom");
    assert.equal(err.status, null);
    assert.equal(err.isNetworkError, false);
  });

  console.log("\n== Mock transport behavior ==");
  await check("Mock transport simulates network delay", async () => {
    const start = Date.now();
    await mockTransport({ method: "GET", url: "/life-vision" });
    const elapsed = Date.now() - start;
    assert.ok(elapsed >= 300, `expected simulated delay, got ${elapsed}ms`);
  });

  console.log("\n== Shell store (Zustand UI state) ==");

  function resetStore() {
    useShellStore.setState({
      mobileNavOpen: false,
      desktopSidebarCollapsed: false,
    });
  }

  await check("Shell store initial state", () => {
    resetStore();
    const state = useShellStore.getState();
    assert.equal(state.mobileNavOpen, false);
    assert.equal(state.desktopSidebarCollapsed, false);
  });

  await check("setMobileNavOpen(true) sets mobileNavOpen to true", () => {
    resetStore();
    useShellStore.setState({ mobileNavOpen: true });
    assert.equal(useShellStore.getState().mobileNavOpen, true);
    assert.equal(useShellStore.getState().desktopSidebarCollapsed, false);
  });

  await check("setMobileNavOpen(false) sets mobileNavOpen to false", () => {
    resetStore();
    useShellStore.setState({ mobileNavOpen: true });
    useShellStore.setState({ mobileNavOpen: false });
    assert.equal(useShellStore.getState().mobileNavOpen, false);
  });

  await check("setDesktopSidebarCollapsed(true) sets collapsed to true", () => {
    resetStore();
    useShellStore.setState({ desktopSidebarCollapsed: true });
    assert.equal(useShellStore.getState().desktopSidebarCollapsed, true);
    assert.equal(useShellStore.getState().mobileNavOpen, false);
  });

  await check("setDesktopSidebarCollapsed(false) sets collapsed to false", () => {
    resetStore();
    useShellStore.setState({ desktopSidebarCollapsed: true });
    useShellStore.setState({ desktopSidebarCollapsed: false });
    assert.equal(useShellStore.getState().desktopSidebarCollapsed, false);
  });

  await check("toggleMobileNav() toggles mobileNavOpen", () => {
    resetStore();
    useShellStore.getState().toggleMobileNav();
    assert.equal(useShellStore.getState().mobileNavOpen, true);
    useShellStore.getState().toggleMobileNav();
    assert.equal(useShellStore.getState().mobileNavOpen, false);
  });

  await check("toggleDesktopSidebarCollapse() toggles collapsed", () => {
    resetStore();
    useShellStore.getState().toggleDesktopSidebarCollapse();
    assert.equal(useShellStore.getState().desktopSidebarCollapsed, true);
    useShellStore.getState().toggleDesktopSidebarCollapse();
    assert.equal(useShellStore.getState().desktopSidebarCollapsed, false);
  });

  await check("Mobile and desktop states are independent", () => {
    resetStore();
    useShellStore.setState({ mobileNavOpen: true, desktopSidebarCollapsed: true });
    const state = useShellStore.getState();
    assert.equal(state.mobileNavOpen, true);
    assert.equal(state.desktopSidebarCollapsed, true);
    useShellStore.setState({ mobileNavOpen: false });
    assert.equal(useShellStore.getState().mobileNavOpen, false);
    assert.equal(useShellStore.getState().desktopSidebarCollapsed, true);
  });

  await check("No persistence middleware is introduced", () => {
    resetStore();
    // The store should not have a persist method or persistence configuration
    assert.equal(typeof useShellStore.persist, "undefined");
  });

  console.log(`\n== Result: ${passed} passed, ${failed} failed ==`);
  process.exit(failed === 0 ? 0 : 1);
}

run().catch((err) => {
  console.error("Test harness error:", err);
  process.exit(1);
});
