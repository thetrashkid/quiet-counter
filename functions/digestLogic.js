function mergeDigest(existing, beforeScore, afterScore, actorName, revision) {
  return {
    actorName: actorName || (existing && existing.actorName) || "Someone",
    fromScore: existing && Number.isInteger(existing.fromScore) ? existing.fromScore : beforeScore,
    toScore: afterScore,
    revision,
  };
}

function formatDigest(digest) {
  return digest.actorName + " went from " + digest.fromScore + " to " + digest.toScore;
}

module.exports = { mergeDigest, formatDigest };
