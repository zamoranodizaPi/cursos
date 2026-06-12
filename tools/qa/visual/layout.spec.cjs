const { test, expect } = require("@playwright/test");

const password = process.env.TRAINING_HUB_QA_PASSWORD || "TrainingHub123!";

const users = {
  admin: "admin@traininghub.local",
  instructor: "instructor@traininghub.local",
  participant: "luis.mercado@traininghub.local"
};

async function login(page, email) {
  await page.goto("/");
  const form = page.locator("#loginForm");
  await form.locator('input[name="email"]').fill(email);
  await form.locator('input[name="password"]').fill(password);
  await form.locator("button[type='submit']").click();
  await expect(page.locator("#appShell")).toBeVisible();
  await expect(page.locator("#loginScreen")).toBeHidden();
}

async function openView(page, viewId) {
  const nav = page.locator(`.nav-item[data-view="${viewId}"]`);
  await expect(nav).toBeVisible();
  await nav.click();
  await expect(nav).toHaveClass(/is-active/);
  await expect(page.locator(`#${viewId}`)).toBeVisible();
  await page.waitForTimeout(350);
}

async function openAssessmentIfAvailable(page) {
  const start = page.locator("#startAssessmentBtn, #continueLearningBtn").first();
  if (await start.isVisible().catch(() => false)) {
    const text = ((await start.textContent()) || "").toLowerCase();
    if (text.includes("evaluación") || text.includes("iniciar")) {
      await start.click();
      await page.waitForTimeout(700);
    }
  }
}

async function captureAndAudit(page, name) {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });
  const audit = await page.evaluate(() => {
    const viewport = {
      width: document.documentElement.clientWidth,
      height: window.innerHeight
    };

    const isVisible = (element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.visibility !== "hidden" &&
        style.display !== "none" &&
        Number(style.opacity || 1) !== 0 &&
        rect.width > 1 &&
        rect.height > 1;
    };

    const describe = (element) => {
      const id = element.id ? `#${element.id}` : "";
      const classes = String(element.className || "")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 3)
        .map((item) => `.${item}`)
        .join("");
      const text = (element.innerText || element.value || element.getAttribute("aria-label") || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 70);
      return `${element.tagName.toLowerCase()}${id}${classes}${text ? ` "${text}"` : ""}`;
    };

    const rectOf = (element) => {
      const rect = element.getBoundingClientRect();
      return {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        right: Math.round(rect.right),
        bottom: Math.round(rect.bottom)
      };
    };

    const interactiveSelector = [
      "button",
      "a[href]",
      "input",
      "select",
      "textarea",
      "summary",
      "[role='button']",
      "[tabindex]:not([tabindex='-1'])"
    ].join(",");

    const interactive = Array.from(document.querySelectorAll(interactiveSelector)).filter(isVisible);
    const headings = Array.from(document.querySelectorAll("h1,h2,h3,.view-title,.lesson-title")).filter(isVisible);

    const outOfViewport = interactive
      .map((element) => ({ element, rect: element.getBoundingClientRect() }))
      .filter(({ rect }) => rect.right > viewport.width + 4 || rect.left < -4 || rect.bottom < -4)
      .slice(0, 12)
      .map(({ element }) => ({ element: describe(element), rect: rectOf(element) }));

    const clippedControls = interactive
      .filter((element) => element.scrollWidth > element.clientWidth + 3 || element.scrollHeight > element.clientHeight + 3)
      .slice(0, 12)
      .map((element) => ({ element: describe(element), rect: rectOf(element), scrollWidth: element.scrollWidth, clientWidth: element.clientWidth }));

    const overlapPairs = [];
    for (let index = 0; index < interactive.length; index += 1) {
      for (let next = index + 1; next < interactive.length; next += 1) {
        const first = interactive[index];
        const second = interactive[next];
        if (first.contains(second) || second.contains(first)) continue;
        const a = first.getBoundingClientRect();
        const b = second.getBoundingClientRect();
        const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        const area = x * y;
        if (area > 80) {
          overlapPairs.push({
            first: describe(first),
            second: describe(second),
            area: Math.round(area),
            firstRect: rectOf(first),
            secondRect: rectOf(second)
          });
        }
        if (overlapPairs.length >= 10) break;
      }
      if (overlapPairs.length >= 10) break;
    }

    const scrollContainers = Array.from(document.querySelectorAll("body, main, section, article, aside, div"))
      .filter((element) => {
        if (!isVisible(element)) return false;
        const style = window.getComputedStyle(element);
        return /(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 24 && element.clientHeight > 220;
      })
      .slice(0, 12)
      .map((element) => ({ element: describe(element), rect: rectOf(element), scrollHeight: element.scrollHeight, clientHeight: element.clientHeight }));

    const topbar = document.querySelector(".topbar");
    const topbarRect = topbar?.getBoundingClientRect();
    const coveredHeadings = topbarRect
      ? headings
          .filter((element) => {
            const rect = element.getBoundingClientRect();
            return rect.top < topbarRect.bottom && rect.bottom > topbarRect.top && rect.left < topbarRect.right && rect.right > topbarRect.left;
          })
          .slice(0, 8)
          .map((element) => ({ element: describe(element), rect: rectOf(element) }))
      : [];

    return {
      url: location.href,
      title: document.title,
      viewport,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      hasHorizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 4,
      outOfViewport,
      clippedControls,
      overlapPairs,
      scrollContainers,
      coveredHeadings
    };
  });

  test.info().attach(`${name}-layout-audit`, {
    body: JSON.stringify(audit, null, 2),
    contentType: "application/json"
  });

  expect.soft(audit.hasHorizontalOverflow, `${name}: no debe haber overflow horizontal`).toBe(false);
  expect.soft(audit.outOfViewport, `${name}: controles visibles fuera del viewport`).toHaveLength(0);
  expect.soft(audit.coveredHeadings, `${name}: header no debe tapar encabezados`).toHaveLength(0);
  expect.soft(audit.overlapPairs, `${name}: controles interactivos no deben encimarse`).toHaveLength(0);
  expect.soft(audit.clippedControls, `${name}: controles no deben recortar texto/contenido`).toHaveLength(0);

  const scrollRisk = audit.scrollContainers.filter((item) => !/workspace|main|assessment/.test(item.element)).length;
  expect.soft(scrollRisk, `${name}: revisar riesgo de scroll doble`).toBeLessThanOrEqual(2);

  return audit;
}

test.describe("QA visual - participante", () => {
  test("flujo principal de aprendizaje", async ({ page }) => {
    await login(page, users.participant);
    await captureAndAudit(page, "participant-dashboard");

    await openView(page, "player");
    await captureAndAudit(page, "participant-player");

    const certificateNav = page.locator('.nav-item[data-view="certificates"]');
    if (await certificateNav.isVisible().catch(() => false)) {
      await openView(page, "certificates");
      await captureAndAudit(page, "participant-certificates");
    } else {
      test.info().annotations.push({
        type: "warning",
        description: "El módulo Certificados no está visible para este participante semilla."
      });
    }
  });
});

test.describe("QA visual - instructor", () => {
  test("operación de impartición", async ({ page }) => {
    await login(page, users.instructor);
    await captureAndAudit(page, "instructor-dashboard");

    await openView(page, "live");
    await captureAndAudit(page, "instructor-live");

    await openView(page, "course");
    await captureAndAudit(page, "instructor-course");

    await openView(page, "player");
    await captureAndAudit(page, "instructor-player");

    await openView(page, "bank");
    await captureAndAudit(page, "instructor-bank");
  });
});

test.describe("QA visual - administrador", () => {
  test("administración y evaluación", async ({ page }) => {
    await login(page, users.admin);
    await captureAndAudit(page, "admin-dashboard");

    await openView(page, "users");
    await captureAndAudit(page, "admin-users");

    await openView(page, "analytics");
    await captureAndAudit(page, "admin-analytics");

    await openView(page, "dashboard");
    await openAssessmentIfAvailable(page);
    const assessmentVisible = await page.locator("#assessmentModal, #assessment").first().isVisible().catch(() => false);
    if (assessmentVisible) {
      await captureAndAudit(page, "admin-assessment");
    }
  });
});
