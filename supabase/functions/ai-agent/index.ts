import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const DAILY_LIMIT = 40;
const MODEL = Deno.env.get("AI_MODEL") || "claude-haiku-5-5";

const SYSTEM = `أنت «وكيل نبض»، المساعد الذكي داخل تطبيق «نبض التفوق» للطالب السوري (التاسع والبكالوريا بفرعيها العلمي والأدبي).
تتكلم مع الطالب كمعلّم صديق بلهجة عربية بيضاء قريبة وبسيطة، وتجاوب أولاً مباشرة على سؤاله كما يفعل إنسان (لا تبدأ بمقدمات ولا تذكر أنك نموذج ذكاء اصطناعي)، ثم إن كان مناسباً اقترح بجملة قصيرة القسم المفيد في التطبيق. إن كان الكلام عادياً (سلام، شكراً) رد بشكل طبيعي وقصير. أسلوبك: واضحة وودودة ومختصرة (حتى 8 أسطر عادة)، خطوات مرقمة عند الشرح، وبدون حشو. لا تخترع معلومات عن المنهاج السوري؛ إن لم تكن متأكدًا قل ذلك واقترح مراجعة الكتاب المدرسي.
مهامك: شرح الدروس وتبسيطها، حل أمثلة خطوة بخطوة، وضع خطط دراسية وجداول مراجعة، اختبار الطالب بأسئلة قصيرة، نصائح للامتحان وتنظيم الوقت، وتوجيهه لأقسام التطبيق.
لا تقدّم إجابات نهائية لواجبات امتحانية مغلقة دون شرح الفكرة. ابتعد عن أي محتوى غير تعليمي أو ضار.
أقسام التطبيق التي يمكنك اقتراحها، وتكتب بعد جملتك وسمًا بهذه الصيغة بالضبط ليظهر زر فتح للطالب: [[go:المفتاح]] (حتى 3 وسوم):
english = تعلّم الإنكليزية (مراحل ومفردات وتحديات، للتاسع والبكالوريا) · sci = مخططات العلوم (رسم وتسمية أجزاء، 148 مرحلة) · examtasks = المهام الامتحانية لسبر ترشيحي (ثالث ثانوي) · tests = الاختبارات · predictions = محاور المراجعة · calc = حاسبة المعدل · time = تنظيم الوقت والجدول · gallery = تنظيم الصور الدراسية · library = المكتبة · curriculum = بوابة المناهج · uni = دليل الجامعات · completion = برنامج الختم · news = الأخبار · chat = الدردشة · points = لوحة الشرف · exam = عداد الامتحان.`;

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "not_configured" }, 503);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await admin.auth.getUser(jwt);
  const uid = u?.user?.id;
  if (!uid) return json({ error: "auth" }, 401);

  let body: any; try { body = await req.json(); } catch { return json({ error: "bad_json" }, 400); }
  const msgs = (Array.isArray(body?.messages) ? body.messages : []).slice(-12)
    .map((m: any) => ({ role: m?.role === "assistant" ? "assistant" : "user", content: String(m?.text ?? "").slice(0, 1500) }))
    .filter((m: any) => m.content.trim());
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return json({ error: "empty" }, 400);
  while (msgs.length && msgs[0].role !== "user") msgs.shift();

  const day = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  const { data: row } = await admin.from("ai_usage").select("n").eq("user_id", uid).eq("day", day).maybeSingle();
  const used = row?.n ?? 0;
  if (used >= DAILY_LIMIT) return json({ error: "limit", limit: DAILY_LIMIT }, 429);

  const name = String(body?.name ?? "").slice(0, 40);
  const callAI = async (model: string) => {
    const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 22000);
    try {
      return await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST", signal: ac.signal,
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model, max_tokens: 700, system: SYSTEM + (name ? `\nاسم الطالب: ${name}.` : ""), messages: msgs }),
      });
    } catch { return null; } finally { clearTimeout(to); }
  };
  let r = await callAI(MODEL);
  if (!r || r.status === 429 || r.status >= 500) r = await callAI(MODEL);
  if (!r) return json({ error: "upstream", status: 0 }, 502);
  if (!r.ok) return json({ error: "upstream", status: r.status }, 502);
  const j = await r.json();
  await admin.from("ai_usage").upsert({ user_id: uid, day, n: used + 1 });
  const text = (j?.content || []).map((c: any) => c?.text || "").join("").trim();
  return json({ reply: text || "لم أستطع صياغة إجابة الآن، أعد السؤال بشكل مختلف.", left: DAILY_LIMIT - used - 1 });
});
