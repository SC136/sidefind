import { createHash } from "node:crypto";
import { head, put } from "@vercel/blob";

type Suggestion = {
  name: string;
  url: string;
  note: string;
  submittedAt: string;
};

export async function saveSuggestion(suggestion: Suggestion) {
  const id = createHash("sha256").update(suggestion.url).digest("hex");
  const path = `suggestions/${id}.json`;
  try {
    await put(path, JSON.stringify(suggestion), {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: false,
    });
  } catch (error) {
    // A retry after a successful write keeps the original suggestion.
    const existing = await head(path).catch(() => null);
    if (existing?.pathname !== path) throw error;
  }
}
