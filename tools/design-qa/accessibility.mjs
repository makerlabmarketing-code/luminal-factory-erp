import { AxeBuilder } from "@axe-core/playwright";

export async function inspectAccessibility(page, selector) {
  const scan = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
  if (selector) scan.include(selector);

  const { violations, incomplete } = await scan.analyze();
  return {
    violations: violations.map(({ id, impact, nodes }) => ({ id, impact, count: nodes.length })),
    needsReview: incomplete.map(({ id, nodes }) => ({ id, count: nodes.length })),
  };
}
