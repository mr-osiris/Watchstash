import puppeteer from "puppeteer";
import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR = "C:/Users/prath/.gemini/antigravity/brain/aa903ecf-f5fd-47a1-9570-71a9e3132196";

async function run() {
  console.log("Launching Chrome...");
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
    defaultViewport: { width: 1280, height: 800 },
  });

  const page = await browser.newPage();

  console.log("Navigating to http://localhost:3000 ...");
  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });

  // 1. Capture splash screen
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_a_splash_screen.png") });
  console.log("Captured splash screen screenshot.");

  // Wait for splash screen to clear (2.5s)
  await new Promise((r) => setTimeout(r, 2500));

  // 2. Main interface screenshot
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_a_main_light.png") });
  console.log("Captured main light interface screenshot.");

  // 3. Open Info modal
  const infoBtn = await page.$('button[aria-label="Info"]');
  if (infoBtn) {
    await infoBtn.click();
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_a_info_modal.png") });
    console.log("Captured info modal screenshot.");

    // Check link in modal
    const infoContent = await page.evaluate(() => {
      const modal = document.querySelector('[role="dialog"]');
      const link = modal ? modal.querySelector('a[href*="github.com"]') : null;
      return {
        text: modal ? modal.textContent : "",
        githubHref: link ? link.getAttribute("href") : null,
        githubText: link ? link.textContent.trim() : null,
      };
    });
    console.log("Info modal checks:", infoContent);

    // Close modal
    const closeBtn = await page.$('button[aria-label="Close"]');
    if (closeBtn) await closeBtn.click();
    await new Promise((r) => setTimeout(r, 300));
  } else {
    console.error("Info button not found!");
  }

  // 4. Check localStorage
  const storageData = await page.evaluate(() => {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      keys.push(localStorage.key(i));
    }
    const tubestackKeys = keys.filter((k) => k && k.toLowerCase().includes("tubestack"));
    const watchstashKeys = keys.filter((k) => k && k.toLowerCase().includes("watchstash"));
    return { keys, tubestackKeys, watchstashKeys };
  });
  console.log("LocalStorage audit:", storageData);

  // 5. Toggle dark theme
  const themeBtn = await page.$('button[aria-label*="theme" i], button[title*="theme" i]');
  if (themeBtn) {
    await themeBtn.click();
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_a_main_dark.png") });
    console.log("Captured dark theme screenshot.");
    // toggle back
    await themeBtn.click();
    await new Promise((r) => setTimeout(r, 300));
  }

  // 6. Test Memory Stats modal
  const memoryBtn = await page.$('button[aria-label="Memory usage"]');
  if (memoryBtn) {
    await memoryBtn.click();
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_a_memory_modal.png") });
    console.log("Captured memory modal screenshot.");
    const closeMemBtn = await page.$('button[aria-label="Close"]');
    if (closeMemBtn) await closeMemBtn.click();
    await new Promise((r) => setTimeout(r, 300));
  }

  // 7. Add category "Tech"
  const addCategoryInput = await page.$('input[placeholder*="folder" i], input[placeholder*="category" i], input[placeholder*="add" i]');
  if (addCategoryInput) {
    await addCategoryInput.type("Tech");
    await page.keyboard.press("Enter");
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_a_category_added.png") });
    console.log("Captured category added screenshot.");
  }

  await browser.close();
  console.log("Verification finished successfully!");
}

run().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
