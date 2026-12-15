// إشعارات دفع OneSignal لرسائل الدردشة الخاصة/العامة والدعم.
// يتطلب نشر الدالة على Supabase وضبط السرين:
//   ONESIGNAL_APP_ID, ONESIGNAL_REST_API_KEY
// يقبل أيضاً الاسم الحالي في مشروع نبض: ONESIGNAL_APP_API_KEY
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "authorization, content-type, apikey" };
const json = (p: Record<string, unknown>, s = 200) => new Response(JSON.stringify(p), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return json({ error: "auth" }, 401);
  const url = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY"), svc = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const osApp = Deno.env.get("ONESIGNAL_APP_ID");
  const osKey = Deno.env.get("ONESIGNAL_REST_API_KEY") || Deno.env.get("ONESIGNAL_APP_API_KEY");
  if (!url || !anon || !svc) return json({ error: "supabase env" }, 500);
  if (!osApp || !osKey) return json({ error: "onesignal env missing", push_sent: false }, 200);

  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const admin = createClient(url, svc);
  const { data: ud } = await userClient.auth.getUser();
  const user = ud?.user;
  if (!user) return json({ error: "session" }, 401);

  let payload: Record<string, unknown> = {};
  try { payload = await req.json(); } catch { /* */ }
  const kind = String(payload.kind || "");
  const body = String(payload.body || "").slice(0, 200) || "رسالة جديدة";
  const threadId = payload.thread_id ? String(payload.thread_id) : null;

  let recipients: string[] = [];
  let title = "نبض التفوق";
  if (kind === "private" && threadId) {
    title = "رسالة خاصة جديدة";
    const { data } = await admin.from("private_chat_threads").select("user_a,user_b").eq("id", threadId).maybeSingle();
    const other = data ? (data.user_a === user.id ? data.user_b : data.user_a) : null;
    if (other && other !== user.id) recipients = [other];
  } else if (kind === "public") {
    title = "رسالة جديدة في الدردشة العامة";
    const { data } = await admin.from("user_push_subscriptions").select("user_id").neq("user_id", user.id).limit(500);
    recipients = [...new Set((data || []).map((r: { user_id: string }) => r.user_id))];
  } else if (kind === "support") {
    title = "رسالة دعم جديدة من طالب";
    const { data } = await admin.from("admin_users").select("user_id").eq("is_active", true);
    recipients = (data || []).map((r: { user_id: string }) => r.user_id).filter((id: string) => id !== user.id);
  } else if (kind === "support_reply" && threadId) {
    title = "رد جديد من الدعم";
    const { data } = await admin.from("support_threads").select("user_id").eq("id", threadId).maybeSingle();
    if (data?.user_id && data.user_id !== user.id) recipients = [data.user_id];
  }
  if (!recipients.length) return json({ push_sent: false, recipients: 0 });

  const res = await fetch("https://api.onesignal.com/notifications", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Key ${osKey}` },
    body: JSON.stringify({
      app_id: osApp,
      target_channel: "push",
      include_aliases: { external_id: recipients },
      headings: { en: title, ar: title },
      contents: { en: body, ar: body },
      data: { kind, thread_id: threadId },
    }),
  });
  const out = await res.json().catch(() => ({}));
  return json({ push_sent: res.ok, recipients: recipients.length, onesignal: out });
});
