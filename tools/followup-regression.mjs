// Run each check from the app root in a fresh Playwright browser context.
import assert from "node:assert/strict";

export const checks = {
  async N01(page) {
    const code = async (p, value) => {
      await p.locator("#seed").fill(value);
      await p.locator("#seed").press("Enter");
      await p.evaluate(() => navigator.locks.request("light-route-session-v1", () => {}));
    };
    await code(page, "REALM-1");
    const peer = await page.context().newPage();
    await peer.goto(page.url());
    await peer.locator("#continue").click();
    await code(peer, "REALM-2");
    await peer.locator('[data-stage="15"]').click();
    for (let i = 0; i < 5; i++) await peer.locator("[data-piece]:enabled").first().click();
    const resume = async () => {
      await peer.evaluate(() => navigator.locks.request("light-route-session-v1", () => {}));
      await peer.reload();
      return peer.locator("#resume-label").textContent();
    };
    assert.match(await resume(), /REALM-2.*15단계.*조작 5회/);
    await page.locator("#hint").click();
    assert.match(await resume(), /REALM-2.*15단계.*조작 5회/);
    await page.reload();
    await page.locator("#continue").click();
    peer.once("dialog", d => d.accept());
    await peer.locator("details:has(#clear) summary").click();
    await peer.locator("#clear").click();
    await resume();
    await page.locator("#hint").click();
    await resume();
    assert.ok(await peer.locator("#resume-panel").isHidden());
    await page.locator("#save-current").click();
    assert.match(await resume(), /REALM-2.*힌트 1회/);
  },
  async G05(page) {
    const stage = page.locator('[data-stage="10"]');
    const saved = async () => {
      await page.evaluate(() => navigator.locks.request("light-route-session-v1", () => {}));
      await page.reload();
      return page.locator("#resume-label").innerText();
    };
    await page.locator("#seed").fill("LAMP2026");
    await page.locator("#seed").press("Enter");
    await page.locator("#mode").selectOption("practice");
    await stage.click();
    for(let j=0;j<3;j++) await page.locator("[data-piece]:enabled").first().click();
    assert.match(await saved(), /10단계.*조작 3회/);
    const prompts = [];
    page.removeAllListeners("dialog");
    let accept = false;
    page.on("dialog", d => { prompts.push(d.message()); return accept ? d.accept() : d.dismiss(); });
    await stage.click();
    assert.equal(prompts.length, 1);
    assert.match(await saved(), /조작 3회/);
    await page.locator("#continue").click();
    assert.equal(await page.locator("#moves").innerText(), "03");
    await page.locator("#mode").selectOption("limited");
    assert.equal(await page.locator("#mode").inputValue(), "practice");
    assert.match(await saved(), /조작 3회/);
    accept = true;
    await stage.click();
    assert.match(await saved(), /10단계.*조작 0회/);
  },
};
