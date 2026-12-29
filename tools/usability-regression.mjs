// Run each check on a freshly loaded app in an isolated Playwright context.
import assert from "node:assert/strict";

export const checks = {
  async J11(page) {
    const code = "MIRROR125";
    await page.fill("#seed",code);
    await page.locator("[data-piece]").first().click();
    assert.equal(await page.innerText("#moves"), "01");
    assert.equal(await page.inputValue("#seed"),code);
    page.removeAllListeners("dialog");
    page.on("dialog", d => d.accept());
    await page.click("#apply-seed");
    assert.equal(await page.innerText("#moves"), "00");
    assert.equal((await page.inputValue("#seed")).toUpperCase(),code);
  },
  async J03(page) {
    const key = "light-route-session-v1";
    await page.locator("[data-piece]").first().click();
    await page.waitForFunction(k => !!localStorage.getItem(k), key);
    await page.click("details:has(#clear) summary");
    // Change the underlying snapshot during confirmation without a timing race.
    const updated = await page.evaluate(k => {
      const raw = localStorage.getItem(k) + " ";
      window.confirm = () => {
        localStorage.setItem(k, raw);
        window.confirm = () => true;
        return true;
      };
      return raw;
    }, key);
    const clear = page.locator("#clear");
    await clear.click();
    await page.waitForFunction(k => localStorage.getItem(k) === null || /삭제를 (취소|중단)/.test(document.body.innerText), key);
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), updated);
    await clear.click();
    await page.waitForFunction(k => localStorage.getItem(k) === null, key);
  },
  async H12(page) {
    const visible = () => page.evaluate(() => {
      const el = document.activeElement;
      const region = el.closest("#levels, #track-list");
      if (!region) return false;
      const a = el.getBoundingClientRect(), b = region.getBoundingClientRect();
      return a.left >= b.left - 1 && a.right <= b.right + 1;
    });
    for (const width of [390, 320]) {
      await page.setViewportSize({width, height:720});
      await page.focus('[data-stage="1"]');
      for (let i = 2; i <= 18; i++) {
        await page.keyboard.press("Tab");
        assert.equal(await page.locator(":focus").getAttribute("data-stage"), String(i));
        assert(await visible(), "Stage " + i + " clipped at " + width);
      }
      await page.keyboard.press("Enter");
      assert(await visible());
    }
  },
};
