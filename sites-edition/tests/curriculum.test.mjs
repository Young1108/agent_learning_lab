import test from "node:test";
import assert from "node:assert/strict";
import { bank, units, stages } from "../app/curriculum.ts";

test("lesson links are unique and prerequisites form a forward path", () => {
  assert.equal(new Set(units.map((u) => u.id)).size, units.length);
  assert.equal(stages.length * 2, units.length);
  units.forEach(({ deps }, index) => {
    if (index) assert.ok(deps.length);
    for (const dep of deps)
      assert.ok(Number.isInteger(dep) && dep >= 0 && dep < index);
  });
});
test("each lesson has four distinct questions with explanations and unambiguous choices", () => {
  assert.equal(bank.length, units.length);
  const seen = new Set();
  for (const quiz of bank) {
    assert.equal(quiz.length, 4);
    for (const fields of quiz) {
      assert.equal(fields.length, 5);
      assert.ok(fields.every((field) => field.trim()));
      assert.equal(new Set(fields.slice(1, 4)).size, 3);
      assert.ok(!seen.has(fields[0]));
      seen.add(fields[0]);
    }
  }
});
