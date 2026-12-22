import { createClient } from "npm:@supabase/supabase-js@2.45.4";

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

function safeEqual(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const url = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const expected = Deno.env.get("MALACHITE_STORY_CLEANUP_SECRET") || "";
  const supplied = req.headers.get("x-malachite-story-cleanup") || "";
  if (!url || !serviceKey || !expected) return json({ error: "server_configuration_missing" }, 503);
  if (!safeEqual(supplied, expected)) return json({ error: "invalid_internal_hook" }, 401);

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const cutoff = new Date().toISOString();
  const { data: expired, error: readError } = await admin.from("malachite_stories")
    .select("id,media_path").lte("expires_at", cutoff).order("expires_at", { ascending: true }).limit(200);
  if (readError) {
    console.error("Story expiry query failed", readError.message);
    return json({ error: "expired_story_lookup_failed" }, 503);
  }
  if (!expired?.length) return json({ ok: true, expired: 0, removed_media: 0 });

  const paths = expired.map((row: any) => row.media_path).filter((path: unknown): path is string => typeof path === "string" && path.length > 0);
  let removedPaths = new Set<string>();
  if (paths.length) {
    const batch = await admin.storage.from("malachite-stories").remove(paths);
    if (!batch.error) {
      // A successful Storage remove response confirms the batch was accepted.
      for (const path of paths) removedPaths.add(path);
    } else {
      console.warn("Story media batch cleanup failed; retrying paths individually", batch.error.message);
      for (const path of paths) {
        const single = await admin.storage.from("malachite-stories").remove([path]);
        if (!single.error) removedPaths.add(path);
        else console.warn("Story media cleanup deferred", path, single.error.message);
      }
    }
  }

  const removable = expired.filter((row: any) => !row.media_path || removedPaths.has(String(row.media_path))).map((row: any) => row.id);
  if (removable.length) {
    const { error: deleteError } = await admin.from("malachite_stories").delete().in("id", removable);
    if (deleteError) {
      console.error("Expired story row cleanup failed", deleteError.message);
      return json({ error: "expired_story_delete_failed", media_removed: removedPaths.size }, 503);
    }
  }
  return json({ ok: true, expired: removable.length, removed_media: removedPaths.size, deferred: expired.length - removable.length });
});
