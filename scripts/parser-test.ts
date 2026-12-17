// Run: npx tsx scripts/parser-test.ts  (checks the calendar parser on GitHub-shaped markup)
import assert from "node:assert";
import { getWrapped, parseCalendarHtml } from "../lib/github";

const html = `
<table class="ContributionCalendar-grid js-calendar-graph-table"><tbody>
<tr style="height: 10px">
  <td tabindex="0" data-ix="0" aria-selected="false" aria-describedby="contribution-graph-legend-level-0" style="width: 10px" data-date="2025-12-28" id="contribution-day-component-0-0" data-level="0" role="gridcell" data-view-component="true" class="ContributionCalendar-day"></td>
  <td tabindex="-1" data-ix="1" aria-selected="false" style="width: 10px" data-date="2026-01-04" id="contribution-day-component-0-1" data-level="2" role="gridcell" data-view-component="true" class="ContributionCalendar-day"></td>
</tr>
<tr style="height: 10px">
  <td tabindex="-1" data-ix="0" style="width: 10px" data-date="2026-01-05" id="contribution-day-component-1-0" data-level="4" role="gridcell" class="ContributionCalendar-day"></td>
  <td tabindex="-1" data-ix="1" style="width: 10px" data-date="2026-01-12" id="contribution-day-component-1-1" data-level="0" role="gridcell" class="ContributionCalendar-day"></td>
</tr>
</tbody></table>
<tool-tip id="tooltip-a" for="contribution-day-component-0-0" popover="manual" data-direction="n" data-type="label" data-view-component="true" class="sr-only position-absolute">No contributions on December 28th.</tool-tip>
<tool-tip id="tooltip-b" for="contribution-day-component-0-1" popover="manual" data-direction="n" data-type="label" data-view-component="true" class="sr-only position-absolute">3 contributions on January 4th.</tool-tip>
<tool-tip id="tooltip-c" for="contribution-day-component-1-0" popover="manual" data-direction="n" data-type="label" data-view-component="true" class="sr-only position-absolute">1,204 contributions on January 5th.</tool-tip>
<tool-tip id="tooltip-d" for="contribution-day-component-1-1" popover="manual" data-direction="n" data-type="label" data-view-component="true" class="sr-only position-absolute">No contributions on January 12th.</tool-tip>
`;
const days = parseCalendarHtml(html, 2026);
assert.deepStrictEqual(days, [
  { date: "2026-01-04", count: 3 },
  { date: "2026-01-05", count: 1204 },
  { date: "2026-01-12", count: 0 },
]);
const old = `<rect width="11" height="11" x="16" y="0" class="ContributionCalendar-day" data-date="2026-02-01" data-count="7" data-level="2"></rect><td data-date="2026-02-02" data-count="2" data-level="1"></td>`;
assert.deepStrictEqual(parseCalendarHtml(old, 2026), [{ date: "2026-02-02", count: 2 }]);
console.log("parser ok");

async function main() {
  for (let year = 2008; year <= 2040; year++) {
    assert.strictEqual((await getWrapped("demo-quiet", year)).persona.id, "quiet", `demo-quiet ${year}`);
  }
  process.env.GITHUB_TOKEN = "test";
  const reply = { errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded" }] };
  globalThis.fetch = async () => new Response(JSON.stringify(reply));
  await assert.rejects(getWrapped("octocat", 2026), { status: 429 });
  console.log("data ok");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
