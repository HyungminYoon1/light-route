// Run each check on a freshly loaded app in an isolated Playwright context.
import assert from "node:assert/strict";

export const checks = {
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
