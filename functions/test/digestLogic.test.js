const test = require("node:test");
const assert = require("node:assert/strict");
const { mergeDigest, formatDigest } = require("../digestLogic");

test("rapid increments keep the first score and latest score", () => {
  const first = mergeDigest(null, 20, 21, "Jes", 1);
  const second = mergeDigest(first, 21, 22, "Jes", 2);
  const third = mergeDigest(second, 22, 27, "Jes", 3);
  assert.equal(third.fromScore, 20);
  assert.equal(third.toScore, 27);
  assert.equal(third.revision, 3);
  assert.equal(formatDigest(third), "Jes went from 20 to 27");
});

test("manual score changes use the actual before and after values", () => {
  const digest = mergeDigest(null, 473, 500, "thetrashkid", 1);
  assert.equal(formatDigest(digest), "thetrashkid went from 473 to 500");
});

test("a later burst starts from the score left by the previous burst", () => {
  const firstBatch = mergeDigest(null, 10, 12, "Jes", 1);
  const nextBatch = mergeDigest(null, firstBatch.toScore, 15, "Jes", 1);
  assert.equal(formatDigest(nextBatch), "Jes went from 12 to 15");
});
