import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Finds the table row containing `text`, going through the pages of a
 * paginated list («Pagina următoare») like a user would. Lists show 20 items
 * per page, and repeated test runs can push a new item past the first page.
 */
export async function findRow(page: Page, text: string): Promise<Locator> {
  const row = page.getByRole("row").filter({ hasText: text });
  // the page has a pager for the table and a hidden one for the phone cards
  const next = page
    .getByRole("button", { name: "Pagina următoare" })
    .filter({ visible: true });
  await expect(page.getByRole("table")).toBeVisible();
  for (;;) {
    if ((await row.count()) > 0) return row;
    const isLastPage =
      (await next.count()) === 0 ||
      (await next.getAttribute("aria-disabled")) === "true";
    if (isLastPage) break;
    const pageLabel = page
      .getByText(/^Pagina \d+ din \d+$/)
      .filter({ visible: true });
    const current = await pageLabel.textContent();
    // the label changes at once, the rows only when the next page has loaded
    // (the previous page stays on screen meanwhile): wait for both
    const firstRow = page.getByRole("row").nth(1); // 0 is the header
    const firstText = await firstRow.textContent();
    await next.click();
    await expect(pageLabel).not.toHaveText(current ?? "");
    await expect(firstRow).not.toHaveText(firstText ?? "");
  }
  throw new Error(`No row containing "${text}" on any page`);
}
