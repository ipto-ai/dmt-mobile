const modalities = new Map([
  ["Photo", "image"],
  ["Video", "video"],
  ["Audio", "speech"],
  ["Text", "text"],
]);

// Only a scored table has a row count. Never copy profile fields into the URL.
export function contribution({ scores, count, type }) {
  if (scores && Number.isSafeInteger(count) && count > 0)
    return { modality: "tabular", volume: count };
  return { modality: modalities.get(type) ?? "other", volume: 1 };
}
