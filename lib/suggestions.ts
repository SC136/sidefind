import { createHash } from "node:crypto";
import { get, head, put } from "@vercel/blob";

type Suggestion = {
  name: string;
  url: string;
  note: string;
  submittedAt: string;
  discord?: string;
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

export async function reviewStatus(id: string): Promise<string | undefined> {
  const blob = await get(`reviews/${id}.json`, { access: "private", useCache: false });
  if (blob?.statusCode !== 200) return;
  return (await new Response(blob.stream).json() as { status?: string }).status;
}
