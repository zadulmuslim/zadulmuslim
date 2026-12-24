import { type NextRequest } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/auth/core";
import { ai, gather, MODEL, systemPrompt } from "@/lib/assistant";

export const dynamic = "force-dynamic";

const schema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).min(1).max(30),
  path: z.string().max(300).default("/"),
});
const DAILY_TOTAL = 200; // keeps the assistant inside Workers AI's free daily allocation
const enc = new TextEncoder();
const line = (o: unknown) => enc.encode(JSON.stringify(o) + "\n");
const plain = (o: unknown, status = 200) => new Response(JSON.stringify(o) + "\n", { status, headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" } });

/** POST { messages, path } – streams NDJSON: {sources}, then {t} text chunks, then {done}. */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return plain({ error: "অনুরোধটি সঠিক নয়।" }, 400);
  const { messages, path } = parsed.data;
  const question = messages[messages.length - 1]!;
  if (question.role !== "user" || !question.content.trim()) return plain({ error: "প্রশ্ন লিখুন।" }, 400);

  const user = await getSessionUser();
  const who = user ? `u:${user.id}` : `ip:${await clientIp()}`;
  const day = new Date().toISOString().slice(0, 10);
  if (!(await rateLimit(`assist:${who}:${day}`, user ? 40 : 12, 86400))) {
    return plain({ error: user ? "আজকের প্রশ্নের সীমা শেষ হয়েছে। আগামীকাল আবার জিজ্ঞেস করুন।" : "আজকের প্রশ্নের সীমা শেষ। লগইন করলে আরও বেশি প্রশ্ন করা যায়।" }, 429);
  }
  if (!(await rateLimit(`assist:all:${day}`, DAILY_TOTAL, 86400))) return plain({ error: "আজ সহকারী অনেক প্রশ্নের উত্তর দিয়েছে। আগামীকাল আবার চেষ্টা করুন, অথবা সার্চ ব্যবহার করুন।" }, 429);

  const model = await ai();
  if (!model) return plain({ error: "সহকারী এই মুহূর্তে চালু নেই।" }, 503);

  const history = messages.slice(0, -1).slice(-8);
  const stream = new ReadableStream<Uint8Array>({
    async start(ctrl) {
      try {
        const sources = await gather(model, question.content, history, path);
        ctrl.enqueue(line({ sources: sources.map(({ n, title, href, kind }) => ({ n, title, href, kind })) }));
        const out = await model.run(MODEL, {
          messages: [
            { role: "system", content: systemPrompt(sources, user?.displayName?.split(" ")[0] ?? null) },
            ...history.map((m) => ({ role: m.role, content: m.content.slice(0, 1500) })),
            { role: "user", content: question.content },
          ],
          stream: true,
          max_tokens: 1200,
          temperature: 0.3,
          chat_template_kwargs: { enable_thinking: false },
        });
        if (out instanceof ReadableStream) {
          const reader = out.pipeThrough(new TextDecoderStream()).getReader();
          let buf = "";
          for (;;) {
            const { value, done } = await reader.read();
            if (done) break;
            buf += value;
            const lines = buf.split("\n");
            buf = lines.pop() ?? "";
            for (const l of lines) {
              const d = l.replace(/^data:\s*/, "").trim();
              if (!d || d === "[DONE]") continue;
              try {
                const j = JSON.parse(d) as { response?: string; choices?: { delta?: { content?: string } }[] };
                const t = j.response ?? j.choices?.[0]?.delta?.content;
                if (t) ctrl.enqueue(line({ t }));
              } catch {}
            }
          }
        } else {
          const o = out as { response?: string; choices?: { message?: { content?: string } }[] };
          const t = o?.response ?? o?.choices?.[0]?.message?.content;
          if (t) ctrl.enqueue(line({ t }));
        }
        ctrl.enqueue(line({ done: true }));
      } catch (e) {
        console.error("assistant", e);
        ctrl.enqueue(line({ error: "উত্তর তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন।" }));
      }
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}
