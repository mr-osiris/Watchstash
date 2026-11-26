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

// 32 Seeded videos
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
      title: "lofi hip hop radio 📚 - beats to relax/study to",
      author: "Lofi Girl",
      categoryId: "music",
      durationSeconds: 36000,
      watchedSeconds: 600,
      completed: false,
      addedAt: now - 2700000,
      bookmarks: [],
    },
    {
      id: "vid-synthwave-mix",
      videoId: "4xDzrJKXOOY",
      title: "Synthwave Radio - Chill Cyberpunk Beats",
      author: "Lofi Girl",
      categoryId: "music",
      durationSeconds: 7200,
      watchedSeconds: 7200,
      completed: true,
      addedAt: now - 2600000,
      bookmarks: [],
    },
    {
      id: "vid-pomodoro-timer",
      videoId: "WPni755-Krg",
      title: "50-Minute Deep Work Timer with Ambient Noise",
      author: "Study With Me",
      categoryId: "study",
      durationSeconds: 3000,
      watchedSeconds: 0,
      completed: false,
      addedAt: now - 2500000,
      bookmarks: [],
    },
    {
      id: "vid-library-ambience",
      videoId: "CHFif_y2Ty8",
      title: "Rainy Night in University Library Ambience",
      author: "Study Ambience",
      categoryId: "study",
      durationSeconds: 10800,
      watchedSeconds: 120,
      completed: false,
      addedAt: now - 2400000,
      bookmarks: [],
    },
  ];

  // Add 23 more videos to reach 32 videos
  const topics = [
    { title: "React Performance Optimization Tips", cat: "tutorial", author: "Jack Herrington", dur: 950 },
    { title: "Understanding Tailwind 4 Cascading Rules", cat: "tutorial", author: "Tailwind Labs", dur: 540 },
    { title: "State Management in 2026: Zustand vs Signals", cat: "tutorial", author: "Theo - t3.gg", dur: 1100 },
    { title: "Full Stack System Design Architecture", cat: "tutorial", author: "NeetCode", dur: 1650 },
    { title: "Docker Containerization From Scratch", cat: "tutorial", author: "NetworkChuck", dur: 890 },
    { title: "Linux CLI Mastery for Developers", cat: "tutorial", author: "ThePrimeagen", dur: 2100 },
    { title: "Andrej Karpathy: Software 2.0 & LLM Architecture", cat: "podcast", author: "Dwarkesh Patel", dur: 6300 },
    { title: "Demis Hassabis: AlphaFold 3 and Biology Revolution", cat: "podcast", author: "Hard Fork", dur: 3600 },
    { title: "Yann LeCun: Why Autoregressive LLMs Need World Models", cat: "podcast", author: "Lex Fridman", dur: 7800 },
    { title: "Jensen Huang: The Future of GPU Acceleration", cat: "podcast", author: "Acquired Podcast", dur: 9200 },
    { title: "Ilya Sutskever: Thoughts on Next Generation Reasoning", cat: "podcast", author: "No Priors", dur: 4100 },
    { title: "Coffee Shop Acoustic Guitar Beats", cat: "music", author: "Chillhop Music", dur: 5400 },
    { title: "Coding in the Rain: Dark Synth Ambience", cat: "music", author: "Astral Throb", dur: 3600 },
    { title: "Classical Piano for Deep Concentration", cat: "music", author: "Halidon Music", dur: 7200 },
    { title: "Tokyo Night Drive: Chill Electronic Waves", cat: "music", author: "ChilledCow", dur: 4800 },
    { title: "Ambient Space Odyssey for Problem Solving", cat: "music", author: "Space Ambient", dur: 6000 },
    { title: "2-Hour Cal Newport Deep Work Session", cat: "study", author: "Cal Newport", dur: 7200 },
    { title: "Cornell Note-Taking System Guide", cat: "study", author: "Ali Abdaal", dur: 820 },
    { title: "Active Recall & Spaced Repetition Mastery", cat: "study", author: "Thomas Frank", dur: 940 },
    { title: "White Noise for Focus (10 Hours)", cat: "study", author: "Relaxing White Noise", dur: 36000 },
    { title: "Forest Rain Storm for Sleep and Reading", cat: "study", author: "Calm Sounds", dur: 14400 },
    { title: "PostgreSQL Indexing Explained Visually", cat: "tutorial", author: "Hussein Nasser", dur: 1420 },
    { title: "Clean Architecture in Practice", cat: "tutorial", author: "CodeAesthetic", dur: 780 },
  ];

  topics.forEach((t, idx) => {
    const isCompleted = idx % 4 === 0;
    const isWatching = idx % 3 === 0 && !isCompleted;
    videos.push({
      id: `vid-extra-${idx}`,
      videoId: `extraVid${idx}123`,
      title: t.title,
      author: t.author,
      categoryId: t.cat,
      durationSeconds: t.dur,
      watchedSeconds: isCompleted ? t.dur : isWatching ? Math.floor(t.dur * 0.4) : 0,
      completed: isCompleted,
      addedAt: now - (2300000 - idx * 50000),
      lastWatchedAt: isWatching ? now - idx * 10000 : undefined,
      bookmarks: idx === 0 ? [{ id: "bm-extra-1", seconds: 120, note: "Important architecture concept", createdAt: now - 10000 }] : [],
    });
  });

  return {
    categories,
    videos,
    activeCategoryId: "__all__",
    activeVideoId: "vid-react-deepdive",
    layout: { sidebarWidth: 280, queueWidth: 420 },
  };
}

async function run() {
  console.log("Launching Chrome for Part B verification...");
  const browser = await puppeteer.launch({
    executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
    defaultViewport: { width: 1280, height: 850 },
  });

  const page = await browser.newPage();

  // Seed localStorage before navigation
  const seed = generateSeedData();
  await page.evaluateOnNewDocument((data) => {
    localStorage.setItem("watchstash:v1", JSON.stringify(data));
    localStorage.setItem("watchstash:viewPrefs:v1", JSON.stringify({ status: "all", sort: "added-desc" }));
    // Skip splash wait for testing
    const orig = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => {
      if (ms === 2000) return orig(fn, 50, ...args);
      return orig(fn, ms, ...args);
    };
  }, seed);

  console.log("Navigating to http://localhost:3000 ...");
  await page.goto("http://localhost:3000", { waitUntil: "domcontentloaded" });
  await new Promise((r) => setTimeout(r, 800));

  // ==========================================
  // 1. Desktop Initial View with 32 videos
  // ==========================================
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_desktop_initial_32_videos.png") });
  console.log("Captured initial desktop view with 32 videos.");

  // ==========================================
  // 2. Feature 1: Bookmarks Verification
  // ==========================================
  // Click Bookmarks tab below player
  const bookmarksTab = await findButtonByText(page, "Bookmarks");
  if (bookmarksTab) {
    await bookmarksTab.click();
    await new Promise((r) => setTimeout(r, 400));
    console.log("Clicked Bookmarks tab.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_bookmarks_tab_opened.png") });
  console.log("Captured bookmarks tab opened.");

  // Click "+ Add Bookmark" or quick "+ Note (B)"
  const addBookmarkBtn = await findButtonByText(page, "Add Bookmark") || await findButtonByText(page, "+ Note");
  if (addBookmarkBtn) {
    await addBookmarkBtn.click();
    await new Promise((r) => setTimeout(r, 300));

    // Type note into inline form
    const noteInput = await page.$('input[placeholder*="Enter to save"]');
    if (noteInput) {
      await noteInput.type("Server Actions mutate data and revalidate paths");
      await page.keyboard.press("Enter");
      await new Promise((r) => setTimeout(r, 500));
      console.log("Saved new bookmark.");
    }
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_bookmark_added.png") });
  console.log("Captured bookmark added screenshot.");

  // Reload page to verify persistence in watchstash:v1
  await page.reload({ waitUntil: "domcontentloaded" });
  await new Promise((r) => setTimeout(r, 800));

  // Re-open bookmarks tab
  const bookmarksTabAfterReload = await findButtonByText(page, "Bookmarks");
  if (bookmarksTabAfterReload) {
    await bookmarksTabAfterReload.click();
    await new Promise((r) => setTimeout(r, 400));
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_bookmark_persisted_after_reload.png") });
  console.log("Captured bookmark persisted after reload screenshot.");

  // ==========================================
  // 3. Feature 2: Smart Filters & Sorting
  // ==========================================
  // 3a. Status Tab: Watching
  const watchingTab = await findButtonByText(page, "watching");
  if (watchingTab) {
    await watchingTab.click();
    await new Promise((r) => setTimeout(r, 400));
    console.log("Clicked watching status tab.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_filter_watching.png") });
  console.log("Captured watching filter screenshot.");

  // 3b. Search Input: "React"
  const searchInput = await page.$('input[placeholder*="title or channel"]');
  if (searchInput) {
    await searchInput.type("React");
    await new Promise((r) => setTimeout(r, 350)); // allow debounce
    console.log("Typed search query 'React'.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_filter_search_react.png") });
  console.log("Captured search React filter screenshot.");

  // 3c. Sort by Duration (longest)
  const sortSelect = await page.$('select[aria-label="Sort queue by"]');
  if (sortSelect) {
    await sortSelect.select("duration-desc");
    await new Promise((r) => setTimeout(r, 300));
    console.log("Selected sort duration-desc.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_sort_duration_locked_drag.png") });
  console.log("Captured duration sort & locked drag screenshot.");

  // 3d. Click "Clear filters"
  const clearFiltersBtn = await findButtonByText(page, "Clear filters");
  if (clearFiltersBtn) {
    await clearFiltersBtn.click();
    await new Promise((r) => setTimeout(r, 300));
    console.log("Clicked Clear filters button.");
  }
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_filters_cleared.png") });
  console.log("Captured filters cleared screenshot.");

  // ==========================================
  // 4. Dark Theme Verification
  // ==========================================
  const themeBtn = await page.$('button[aria-label*="theme" i], button[title*="theme" i]');
  if (themeBtn) {
    await themeBtn.click();
    await new Promise((r) => setTimeout(r, 400));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_desktop_dark_theme.png") });
    console.log("Captured desktop dark theme screenshot.");
    // Toggle back to light
    await themeBtn.click();
    await new Promise((r) => setTimeout(r, 300));
  }

  // ==========================================
  // 5. Mobile Viewport (375x750)
  // ==========================================
  await page.setViewport({ width: 375, height: 750 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await new Promise((r) => setTimeout(r, 800));
  await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_mobile_viewport.png") });
  console.log("Captured mobile viewport screenshot.");

  // ==========================================
  // 6. Data Saver Layout
  // ==========================================
  await page.setViewport({ width: 1280, height: 850 });
  await page.reload({ waitUntil: "domcontentloaded" });
  await new Promise((r) => setTimeout(r, 800));

  // Click feather FAB button
  const dataSaverFab = await page.$('button[aria-label="Data saver mode"]');
  if (dataSaverFab) {
    await dataSaverFab.click();
    await new Promise((r) => setTimeout(r, 500));
    await page.screenshot({ path: path.join(ARTIFACT_DIR, "part_b_data_saver_mode.png") });
    console.log("Captured data saver mode screenshot.");
  }

  await browser.close();
  console.log("Part B verification completed successfully!");
}

run().catch((err) => {
  console.error("Part B verification failed:", err);
  process.exit(1);
});
