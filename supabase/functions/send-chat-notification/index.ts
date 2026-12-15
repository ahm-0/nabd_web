// إشعارات دفع OneSignal لرسائل الدردشة الخاصة/العامة والدعم.
// الأسرار المطلوبة في Supabase:
//   ONESIGNAL_APP_ID
//   ONESIGNAL_REST_API_KEY أو الاسم الحالي في مشروع نبض ONESIGNAL_APP_API_KEY
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, apikey",
};
const json = (payload: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(payload), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });

const uniqueIds = (ids: unknown[]) => [
  ...new Set(ids.map((id) => String(id || "").trim()).filter(Boolean)),
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);

  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "auth" }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const osApp = Deno.env.get("ONESIGNAL_APP_ID");
  const osKey = Deno.env.get("ONESIGNAL_REST_API_KEY") ||
    Deno.env.get("ONESIGNAL_APP_API_KEY");
  if (!url || !anon || !svc) return json({ error: "supabase env" }, 500);
  if (!osApp || !osKey) {
    return json({ error: "onesignal env missing", push_sent: false }, 200);
  }

  const userClient = createClient(url, anon, {
    global: { headers: { Authorization: auth } },
  });
  const admin = createClient(url, svc);
  const { data: userData } = await userClient.auth.getUser();
  const user = userData?.user;
  if (!user) return json({ error: "session" }, 401);

  let payload: Record<string, unknown> = {};
  try {
    payload = await req.json();
  } catch {
    // A malformed body is handled by the kind validation below.
  }

  const kind = String(payload.kind || "");
  const body = String(payload.body || "").slice(0, 200) || "رسالة جديدة";
  const threadId = payload.thread_id ? String(payload.thread_id) : null;

  let recipients: string[] = [];
  let title = "نبض التفوق";

  if (kind === "private" && threadId) {
    title = "رسالة خاصة جديدة — نبض التفوق";
    const { data } = await admin
      .from("private_chat_threads")
      .select("user_a,user_b")
      .eq("id", threadId)
      .maybeSingle();
    if (data && (data.user_a === user.id || data.user_b === user.id)) {
      const other = data.user_a === user.id ? data.user_b : data.user_a;
      if (other && other !== user.id) recipients = [other];
    }
  } else if (kind === "public") {
    title = "رسالة جديدة في الدردشة العامة";
    const ids: string[] = [];

    // Devices that already synced a OneSignal subscription.
    const { data: subscriptions } = await admin
      .from("user_push_subscriptions")
      .select("user_id")
      .neq("user_id", user.id)
      .limit(5000);
    ids.push(...(subscriptions || []).map((row: { user_id: string }) => row.user_id));

    // Also target every registered account by external_id. This covers a
    // phone that completed OneSignal.login(uid) before its subscription row
    // was synced, while OneSignal simply ignores accounts with no device.
    for (let page = 1; page <= 5; page += 1) {
      const { data, error } = await admin.auth.admin.listUsers({
        page,
        perPage: 1000,
      });
      if (error || !data?.users?.length) break;
      ids.push(...data.users.map((account) => account.id));
      if (data.users.length < 1000) break;
    }

    recipients = uniqueIds(ids).filter((id) => id !== user.id);
  } else if (kind === "support") {
    title = "رسالة دعم جديدة من طالب";
    const { data } = await admin
      .from("admin_users")
      .select("user_id")
      .eq("is_active", true);
    recipients = uniqueIds((data || []).map((row: { user_id: string }) => row.user_id))
      .filter((id) => id !== user.id);
  } else if (kind === "support_reply" && threadId) {
    title = "رد جديد من الدعم — نبض التفوق";
    const { data: adminRecord } = await admin
      .from("admin_users")
      .select("user_id,is_active")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .maybeSingle();
    if (adminRecord) {
      const { data } = await admin
        .from("support_threads")
        .select("user_id")
        .eq("id", threadId)
        .maybeSingle();
      if (data?.user_id && data.user_id !== user.id) recipients = [data.user_id];
    }
  } else {
    return json({ error: "kind", push_sent: false }, 400);
  }

  recipients = uniqueIds(recipients).filter((id) => id !== user.id);
  if (!recipients.length) return json({ push_sent: false, recipients: 0 });

  const results: Record<string, unknown>[] = [];
  let sent = false;

  // OneSignal accepts a bounded alias list per request, so send in chunks.
  for (let index = 0; index < recipients.length; index += 1000) {
    const chunk = recipients.slice(index, index + 1000);
    const response = await fetch("https://api.onesignal.com/notifications", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `key ${osKey}`,
      },
      body: JSON.stringify({
        app_id: osApp,
        target_channel: "push",
        include_aliases: { external_id: chunk },
        headings: { en: title, ar: title },
        contents: { en: body, ar: body },
        android_channel_id: "nabd_chat",
        priority: 10,
        ttl: 86400,
        data: { kind, thread_id: threadId },
      }),
    });
    const output = await response.json().catch(() => ({}));
    const notificationId = typeof output?.id === "string" ? output.id : "";
    if (response.ok && notificationId) sent = true;
    results.push({
      status: response.status,
      id: notificationId || null,
      recipients: chunk.length,
      errors: output?.errors || null,
    });
  }

  return json({
    push_sent: sent,
    recipients: recipients.length,
    onesignal: results,
  });
});
