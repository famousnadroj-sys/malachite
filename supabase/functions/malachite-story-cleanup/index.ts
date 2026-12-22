import { createClient } from "npm:@supabase/supabase-js@2.120.1";

const json = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const supplied = req.headers.get("x-malachite-story-cleanup") || "";
  if (supplied.length < 48 || supplied.length > 256) {
    return json({ error: "unauthorized" }, 401);
  }

  const url = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!url || !serviceKey) return json({ error: "server_configuration_missing" }, 503);

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: authorized, error: authError } = await admin.rpc(
    "verify_story_cleanup_secret",
    { p_secret: supplied },
  );
  if (authError || authorized !== true) return json({ error: "unauthorized" }, 401);

  const cutoff = new Date().toISOString();
  const { data: expired, error: readError } = await admin
    .from("stories")
    .select("id,media_path")
    .lte("expires_at", cutoff)
    .order("expires_at", { ascending: true })
    .limit(200);

  if (readError) return json({ error: "expired_story_lookup_failed" }, 503);
  if (!expired?.length) return json({ ok: true, records_removed: 0, media_objects_removed: 0, remaining_batch: false });

  const paths = expired
    .filter((row: { media_path: string | null }) => typeof row.media_path === "string" && row.media_path.length > 0)
    .map((row: { media_path: string }) => row.media_path);

  let storageRemoved = 0;
  let storageError: string | null = null;
  if (paths.length) {
    const { data, error } = await admin.storage.from("story-media").remove(paths);
    if (error) storageError = error.message;
    else storageRemoved = Array.isArray(data) ? data.length : paths.length;
  }

  const deletableIds = expired
    .filter((row: { id: string; media_path: string | null }) => !row.media_path || !storageError)
    .map((row: { id: string }) => row.id);

  let recordsRemoved = 0;
  if (deletableIds.length) {
    const { data, error } = await admin
      .from("stories")
      .delete()
      .in("id", deletableIds)
      .select("id");
    if (error) return json({
      error: "expired_story_record_cleanup_failed",
      storage_removed: storageRemoved,
    }, 503);
    recordsRemoved = data?.length || 0;
  }

  if (storageError) console.error("Expired Story media cleanup failed", storageError);

  return json({
    ok: !storageError,
    records_removed: recordsRemoved,
    media_objects_removed: storageRemoved,
    remaining_batch: expired.length === 200,
  }, storageError ? 503 : 200);
});
