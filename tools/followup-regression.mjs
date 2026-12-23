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
};
