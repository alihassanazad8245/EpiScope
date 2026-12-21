// Optional end-to-end test. Start Streamlit first. See README for setup.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

async function main() {
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || "chrome",
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1366, height: 768 },
    });
    const problems = [];
    page.on("pageerror", (e) => problems.push(e.message));
    let requestedMovie = false;
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.endsWith(".mp4")) requestedMovie = true;
    });
    page.setDefaultTimeout(45000);
    const find = (s) => page.locator(s);
    const click = (s) => find(s).click();
    const read = (s) => find(s).innerText();
    const ready = () => find("#scope[aria-busy=false]").waitFor();
    const submit = async (selector = "#run") => {
      await click(selector);
      await ready();
    };
    const nav = async (n) => click('[data-page="' + n + '"]');
    const download = async (selector) => {
      const [item] = await Promise.all([page.waitForEvent("download"), click(selector)]);
      assert.equal(await item.failure(), null);
      return fs.readFile(await item.path());
    };
    const upload = async (buffer) =>
      find("#file").setInputFiles({
        name: "test.csv",
        mimeType: "text/csv",
        buffer,
      });
    const fits = async (width, height) => {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(140);
      const excess = await find("#scope").evaluate((el) => el.scrollWidth - el.clientWidth);
      assert.ok(excess <= 1, "Horizontal overflow at " + width + " px");
      assert.doesNotMatch(await read("#scope"), /NaN|undefined|Infinity/);
    };
    const url = new URL(process.env.EPISCOPE_URL || "http://127.0.0.1:8502");
    await page.goto(url.href);
    await ready();
    assert.match(await read(".stats"), /3,008/);
    await click("#theme");
    assert.equal(await find("#scope.dark").count(), 1);
    await click("#percent");
    assert.match(await read("#valueR"), /92.9%/);
    await click("#expand");
    assert.equal(await find(".expanded").count(), 1);
    await page.keyboard.press("Escape");
    await click("#people");
    await find("#sir").press("Home");
    assert.match(await read("#sir .tip"), /9,990/);
    await find("#scrub").press("Home");
    assert.equal(await read("#valueI"), "10");
    await click("#play");
    await page.waitForTimeout(400);
    await click("#play");
    assert.notEqual(await read("#day"), "Day 0");
    await click("#help");
    await find("dialog[open]").waitFor();
    await click("#close");
    await click("#help");
    assert.equal(requestedMovie, false, "The guide should load the MP4 only on demand");
    const day = await read("#day");
    await find("#watch").press("Enter");
    const film = find('[role="dialog"] video');
    await film.waitFor();
    await page.waitForFunction(() => {
      const video = document.querySelector("video");
      return video?.currentTime > 0 && video.textTracks[0]?.cues?.length > 0;
    });
    assert.equal(await film.evaluate((v) => Math.round(v.duration)), 167);
    assert.equal(await film.evaluate((v) => v.textTracks[0].label), "English");
    await film.evaluate((v) => (v.currentTime = 100));
    await page.waitForFunction(() => {
      const video = document.querySelector("video");
      return !video.seeking && video.currentTime >= 100 && video.readyState >= 2;
    });
    await page.keyboard.press("Escape");
    await film.waitFor({ state: "detached" });
    assert.equal(await read("#day"), day);
    await click("#tableview");
    assert.match(await read("#samples table"), /9,990/);
    await click("#jumphigh");
    assert.equal(await read("#samples .highday"), "38.5");
    assert.match(await read("#samples table"), /3,007.68/);
    assert.match((await download("#tablecsv")).toString(), /day,susceptible,infected,recovered/);
    await click("#laststep");
    assert.match(await read("#samples .pager"), /177–181/);
    assert.ok(await find("#nextstep").isDisabled());
    await click("#firststep");
    await fits(320, 800);
    await click("#people");
    for (let w of [320, 390, 768, 920, 1024, 1280, 1440]) await fits(w, 900);
    await find('[name="population"]').fill("5");
    assert.ok(await find("#run").isDisabled());
    await find('[name="population"]').fill("10000");
    await find("#beta").fill("0.18");
    await submit();
    assert.match(await read(".stats"), /1,185/);
    assert.match(await read(".history"), /3,008/);
    await find('select[name="method"]').selectOption("Euler");
    await find('select[name="step"]').selectOption("0.1");
    await find("#duration").fill("20");
    await submit();
    assert.match(await read(".stats"), /Pending/);
    await click("#export");
    assert.match((await download("#csv")).toString(), /# Euler beta=0.18/);
    await find('input[name="infected"]').fill("0");
    await submit();
    assert.match(await read(".stats"), /No infections/);
    await submit("#reset");
    await nav(1);
    assert.match(await read(".compare"), /3,066.52/);
    assert.equal(await read("#compareDay"), "Day 29.5");
    assert.equal(await read("#number2"), "225.19");
    await click("#gap");
    await find("#compareTime").press("Home");
    assert.equal(await read("#number2"), "0");
    await find("#methods").press("ArrowRight");
    assert.equal(await read("#compareDay"), "Day 0.5");
    await click("#largest");
    await click("#curves");
    assert.equal(await read("#number2"), "225.19");
    await click(".work summary");
    assert.match(await read(".work"), /11.04992/);
    await fits(320, 800);
    await click("#toError");
    assert.match(await read("table"), /98.27/);
    await fits(320, 800);
    await click('[data-tab="2"]');
    assert.match(await read(".dual"), /38.358/);
    await fits(390, 844);
    await click("#theme");
    await nav(2);
    await fits(390, 844);
    const sample = await download("#sample");
    const original = await fs.readFile(
      path.resolve(__dirname, "../data/sample_sir_observations.csv"),
      "utf8",
    );
    assert.equal(sample.toString(), original.replaceAll("\r\n", "\n"));
    const results = await download("#results");
    assert.equal((await download("#report")).subarray(0, 4).toString(), "%PDF");
    await click("#trySample");
    await find("#uploaded").waitFor();
    assert.match(await read("#scope main"), /3,247 on day 31/);
    await submit("#clear");
    await upload(sample);
    await find("#uploaded").waitFor();
    assert.match(await read("#scope main"), /3,247 on day 31/);
    await fits(390, 844);
    assert.match((await download("#processed")).toString(), /net_infected_change_per_day/);
    await click("#next");
    assert.match(await read(".pager"), /11–20/);
    await click("#prev");
    await upload(Buffer.from("day,susceptible,infected,recovered\n0,9,1,0\n1,9,,0"));
    await find("#fileerror").waitFor();
    assert.match(await read("#fileerror"), /missing/);
    assert.equal(await find("#uploaded").count(), 0);
    await upload(results);
    await find("#uploaded").waitFor();
    assert.match(await read("#scope main"), /181 records/);
    await submit("#clear");
    assert.equal(await find("#uploaded").count(), 0);
    await nav(0);
    await click("#edit");
    await find("#gamma").fill("0.4");
    await submit();
    assert.match(await read(".stats"), /No growth phase/);
    await nav(1);
    await click('[data-tab="0"]');
    await find("#compareTime").press("End");
    assert.equal(await read("#compareDay"), "Day 90");
    await nav(0);
    await click("#edit");
    await find('input[name="population"]').fill("500");
    await find('input[name="infected"]').fill("5");
    await find('input[name="recovered"]').fill("15");
    assert.equal(await read("#sus"), "480");
    await submit();
    await click("#tableview");
    assert.match(await read("#samples table"), /480/);
    await click("#people");
    await click("#edit");
    await find('input[name="infected"]').fill("0");
    await submit();
    await nav(1);
    await click("#gap");
    assert.equal(await read("#number2"), "0");
    await click("#toError");
    assert.match(await read(".errors"), /Near zero/);
    await fits(320, 780);
    await click('[data-tab="2"]');
    assert.match(await read(".applied"), /No one starts infected/);
    await nav(0);
    await fits(1440, 1000);
    await find('[name="population"]').fill("100");
    await find('[name="infected"]').fill("99");
    await find('[name="recovered"]').fill("0");
    await find("#beta").fill("0.555");
    assert.ok(await find("#run").isDisabled());
    await nav(2);
    await nav(0);
    assert.equal(await find("#beta").inputValue(), "0.555");
    await find("#beta").fill("1");
    await find("#gamma").fill("0.01");
    await find("#duration").fill("30");
    await find('[name="step"]').selectOption("1");
    await submit();
    await nav(1);
    await click('[data-tab="2"]');
    assert.match(await read(".applied .warn"), /integral exceeds/);
    assert.match(await read(".applied"), /1 new infections/);
    // The README link should open the player directly, even on a narrow screen.
    url.searchParams.set("watch", "presentation");
    await page.setViewportSize({ width: 375, height: 755 });
    await page.goto(url.href);
    await film.waitFor();
    await page.waitForFunction(() => document.querySelector("video")?.videoWidth > 0);
    const box = await film.boundingBox();
    assert.ok(box.x >= 0 && box.x + box.width <= 375 && box.y + box.height <= 755);
    await click('[role="dialog"] button[aria-label="Close"]');
    await film.waitFor({ state: "detached" });
    await click("#edit");
    await submit("#reset");
    assert.equal(await film.count(), 0);
    assert.deepEqual(problems, []);
    console.log("Browser checks passed");
  } finally {
    await browser.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
