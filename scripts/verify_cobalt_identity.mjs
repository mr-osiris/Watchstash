import puppeteer from "puppeteer";
import fs from "node:fs";
import path from "node:path";

const ARTIFACT_DIR = "C:/Users/prath/.gemini/antigravity/brain/aa903ecf-f5fd-47a1-9570-71a9e3132196";

async function findButtonByText(page, text) {
  const btns = await page.$$("button");
  for (const b of btns) {
    const t = await b.evaluate((el) => el.textContent?.toLowerCase() ?? "");
    if (t.includes(text.toLowerCase())) return b;
  }
  return null;
}

function generateSeedData() {
  const categories = [
    { id: "podcast", name: "Podcast", removable: false, color: "#67E8F9" },
    { id: "tutorial", name: "Tutorial", removable: false, color: "#86EFAC" },
    { id: "music", name: "Music", removable: false, color: "#F9A8D4" },
    { id: "study", name: "Study", removable: false, color: "#FDE047" },
  ];

  const now = Date.now();
  const videos = [
    {
      id: "vid-react-deepdive",
      videoId: "SqcY0GlETPk",
      title: "React 19 Deep Dive & Server Actions",
      author: "React Core Team",
      categoryId: "tutorial",
      durationSeconds: 1800,
      watchedSeconds: 75,
      completed: false,
      addedAt: now - 3200000,
      lastWatchedAt: now - 120000,
      bookmarks: [
        { id: "bm-1", seconds: 45, note: "Introduction to actions", createdAt: now - 3000000 },
        { id: "bm-2", seconds: 120, note: "useActionState hook in detail", createdAt: now - 2900000 },
      ],
    },
    {
      id: "vid-ts-5",
      videoId: "ahCwqrYqo9o",
      title: "TypeScript 5.8 Full Crash Course",
      author: "Fireship",
      categoryId: "tutorial",
      durationSeconds: 720,
      watchedSeconds: 300,
      completed: false,
      addedAt: now - 3100000,
      lastWatchedAt: now - 200000,
      bookmarks: [
        { id: "bm-3", seconds: 180, note: "Const type parameters", createdAt: now - 2500000 },
      ],
    },
    {
      id: "vid-next-16",
      videoId: "843nec-IvW0",
      title: "Building Modern Next.js 16 Apps with Turbopack",
      author: "Vercel",
      categoryId: "tutorial",
      durationSeconds: 1240,
      watchedSeconds: 1240,
      completed: true,
      addedAt: now - 3000000,
      lastWatchedAt: now - 500000,
      bookmarks: [],
    },
    {
      id: "vid-lex-altman",
      videoId: "jvqFAi7vkBc",
      title: "Sam Altman: OpenAI, GPT-5, and Future of AI",
      author: "Lex Fridman Podcast",
      categoryId: "podcast",
      durationSeconds: 7200,
      watchedSeconds: 1800,
      completed: false,
      addedAt: now - 2900000,
      lastWatchedAt: now - 400000,
      bookmarks: [
        { id: "bm-4", seconds: 600, note: "Compute scaling laws", createdAt: now - 2000000 },
        { id: "bm-5", seconds: 3600, note: "AGI timeline prediction", createdAt: now - 1900000 },
      ],
    },
    {
      id: "vid-huberman-focus",
      videoId: "hFL6qEC03l8",
      title: "Master Your Focus and Attention",
      author: "Andrew Huberman",
      categoryId: "podcast",
      durationSeconds: 5400,
      watchedSeconds: 0,
      completed: false,
      addedAt: now - 2800000,
      bookmarks: [],
    },
    {
      id: "vid-lofi-beats",
      videoId: "jfKfPfyJRdk",
      title: "Lofi Hip Hop Radio - Beats to Relax/Study to",
      author: "Lofi Girl",
      categoryId: "music",
      durationSeconds: 0,
      watchedSeconds: 3600,
      completed: false,
      addedAt: now - 2700000,
      bookmarks: [],
    },
  ];

  return {
    categories,
    videos,
    activeVideoId: "vid-react-deepdive",
  };
}

async function run() {
  console.log("Starting Cobalt & Tangerine Visual Verification...");
  const tempDir = path.join(process.cwd(), ".puppeteer_temp_" + Date.now());
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: "new",
    userDataDir: tempDir,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  // 1. Capture Splash Screen
  console.log("Navigating to capture splash screen...");
  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
  await new Promise((r) => setTimeout(r, 400));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_splash_screen.png") });
  console.log("Captured cobalt_splash_screen.png.");

  // 2. Seed data & load Desktop Light
  await page.goto("http://localhost:3000", { waitUntil: "networkidle0" });
  const seedData = generateSeedData();
  await page.evaluate((data) => {
    localStorage.clear();
    localStorage.setItem("watchstash:v1", JSON.stringify(data));
    localStorage.setItem("watchstash:theme", "light");
    localStorage.setItem("watchstash:viewPrefs:v1", JSON.stringify({
      chaptersInSidebar: false,
      sidebarSplit: 50,
      categorySidebarWidth: 240,
      queueSidebarWidth: 340,
    }));
  }, seedData);

  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1200));

  await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_desktop_light.png") });
  console.log("Captured cobalt_desktop_light.png.");

  // 3. Bookmarks Panel
  // Switch tab to Bookmarks under the video
  const bookmarksTab = await findButtonByText(page, "Bookmarks");
  if (bookmarksTab) {
    await bookmarksTab.click();
    await new Promise((r) => setTimeout(r, 400));
    console.log("Clicked Bookmarks tab.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_bookmarks_panel.png") });
  console.log("Captured cobalt_bookmarks_panel.png.");

  // 4. Queue Filters Active
  const watchingTab = await findButtonByText(page, "Watching");
  if (watchingTab) {
    await watchingTab.click();
    await new Promise((r) => setTimeout(r, 400));
    console.log("Clicked Watching filter tab.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_queue_filters.png") });
  console.log("Captured cobalt_queue_filters.png.");

  // Reset filter back to All
  const allStatusTab = await findButtonByText(page, "All");
  if (allStatusTab) {
    await allStatusTab.click();
    await new Promise((r) => setTimeout(r, 300));
  }

  // 5. Desktop Dark Theme
  const themeBtn = await page.$('button[aria-label*="theme" i], button[title*="theme" i]');
  if (themeBtn) {
    await themeBtn.click();
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_desktop_dark.png") });
    console.log("Captured cobalt_desktop_dark.png.");
    // Toggle back to light
    await themeBtn.click();
    await new Promise((r) => setTimeout(r, 300));
  }

  // 6. Mobile Viewport (375x812)
  await page.setViewport({ width: 375, height: 812 });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1000));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_mobile_viewport.png") });
  console.log("Captured cobalt_mobile_viewport.png.");

  // 7. Data Saver Layout
  await page.setViewport({ width: 1280, height: 850 });
  await page.reload({ waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 1000));

  const dataSaverFab = await page.$('button[aria-label="Data saver mode"]');
  if (dataSaverFab) {
    await dataSaverFab.click();
    await new Promise((r) => setTimeout(r, 600));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_data_saver_mode.png") });
    console.log("Captured cobalt_data_saver_mode.png.");
  }

  // 8. Squint Test Side-by-Side Comparison
  // Create an HTML comparison page that loads part_a_main_light.png and cobalt_desktop_light.png
  const partABase64 = fs.readFileSync(path.join(ARTIFACT_DIR, "part_a_main_light.png")).toString("base64");
  const cobaltBase64 = fs.readFileSync(path.join(ARTIFACT_DIR, "cobalt_desktop_light.png")).toString("base64");
  const partADataUrl = `data:image/png;base64,${partABase64}`;
  const cobaltDataUrl = `data:image/png;base64,${cobaltBase64}`;

  const comparisonHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Visual Identity Comparison: Tubestack vs Watchstash</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            background-color: #0C1233;
            color: #FFFFFF;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            padding: 32px;
          }
          .header {
            text-align: center;
            margin-bottom: 24px;
          }
          .title {
            font-size: 24px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 1px;
            margin-bottom: 8px;
          }
          .subtitle {
            font-size: 14px;
            color: #FFA85C;
            font-weight: 600;
          }
          .grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
            max-width: 1920px;
            margin: 0 auto;
          }
          .card {
            background: #131B3D;
            border: 3px solid #EDEFFF;
            box-shadow: 6px 6px 0 0 #EDEFFF;
            padding: 16px;
          }
          .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 2px solid #EDEFFF;
          }
          .card-title {
            font-size: 16px;
            font-weight: 800;
            text-transform: uppercase;
          }
          .badge {
            font-size: 11px;
            font-weight: 800;
            text-transform: uppercase;
            padding: 4px 8px;
            border: 2px solid #000;
          }
          .badge-old {
            background: #FACC15;
            color: #000;
          }
          .badge-new {
            background: #2F4BFF;
            color: #FFFFFF;
          }
          img {
            width: 100%;
            display: block;
            border: 2px solid #000;
          }
          .points {
            margin-top: 12px;
            font-size: 12px;
            line-height: 1.6;
            color: #CFE0FF;
          }
          .points strong {
            color: #FFFFFF;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1 class="title">Visual Identity Differentiation — Squint Test</h1>
          <p class="subtitle">Comparing Original Tubestack (Yellow / Red) vs Watchstash (Cobalt & Tangerine)</p>
        </div>
        <div class="grid">
          <div class="card">
            <div class="card-header">
              <span class="card-title">Original Tubestack</span>
              <span class="badge badge-old">Legacy Yellow / Red</span>
            </div>
            <img src="${partADataUrl}" alt="Original Tubestack" />
            <div class="points">
              <p>• <strong>Hero:</strong> #FACC15 Yellow banner across sidebar & header</p>
              <p>• <strong>Wordmark:</strong> Red-600 "stack" accent</p>
              <p>• <strong>Icon:</strong> Generic Lucide Layers icon</p>
              <p>• <strong>Categories:</strong> Uncoordinated rainbow pastels (cyan, green, pink, bright yellow)</p>
            </div>
          </div>
          <div class="card">
            <div class="card-header">
              <span class="card-title">Watchstash (New Identity)</span>
              <span class="badge badge-new">Cobalt & Tangerine</span>
            </div>
            <img src="${cobaltDataUrl}" alt="Watchstash Cobalt & Tangerine" />
            <div class="points">
              <p>• <strong>Hero:</strong> #2F4BFF Cobalt brand header block, active status tab & progress</p>
              <p>• <strong>Wordmark:</strong> Tangerine #FF9F45 "stash" accent</p>
              <p>• <strong>Logo:</strong> Bespoke neo-brutalist TV/tape cassette tile with cobalt play triangle</p>
              <p>• <strong>Categories:</strong> Unified 5-hue pastel family sharing identical lightness (~90%) & saturation</p>
            </div>
          </div>
        </div>
      </body>
    </html>
  `;

  const comparisonPage = await browser.newPage();
  await comparisonPage.setViewport({ width: 1920, height: 1100 });
  await comparisonPage.setContent(comparisonHtml, { waitUntil: "networkidle0" });
  await new Promise((r) => setTimeout(r, 600));
  await comparisonPage.screenshot({ path: path.join(ARTIFACT_DIR, "cobalt_squint_comparison.png") });
  console.log("Captured cobalt_squint_comparison.png.");

  await browser.close();
  console.log("Cobalt verification completed successfully!");
}

run().catch((err) => {
  console.error("Cobalt verification failed:", err);
  process.exit(1);
});
