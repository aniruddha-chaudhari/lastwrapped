import assert from "node:assert/strict";
import { parseRepositoryLanguages } from "../lib/github";
const result = parseRepositoryLanguages({ TypeScript: 75, CSS: 20, HTML: 5 });
assert.equal(result[0]?.name, "TypeScript");
assert.equal(result[0]?.percentage, 75);
console.log("Parser tests passed.");
