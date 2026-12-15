import { getDb } from "@/db";
import { entries } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { z } from "zod";

const entry = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,80}$/),
  revision: z.number().int().nonnegative(),
  title: z.string().trim().min(1).max(160),
  topic: z.string().trim().min(1).max(60),
  date: z.string().regex(/^\d{4}-\d\d-\d\d$/),
  excerpt: z.string().trim().min(1).max(600),
  body: z.string().trim().min(1).max(120000),
  note: z.string().max(2000),
  art: z.enum(["folio","hermes","goat","pan","pillars","abyss","sea","cup","eye","head","towers","book","root","wave","mountain"]),
  draft: z.boolean()
});

export async function GET() {
  const rows = await getDb().select().from(entries);
  return Response.json(rows.map(row => JSON.parse(row.data)), {headers:{"Cache-Control":"no-store"}});
}

// The entire journal, including the editor, sits behind the owner-only Site boundary.
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json") ||
      (origin && new URL(origin).host !== new URL(request.url).host && !request.headers.get("x-journal-editor"))) {
    return new Response(null, { status: 403 });
  }
  const result = entry.safeParse(await request.json().catch(()=>null));
  if (!result.success) return new Response(null, {status:400});
  const value = result.data;
  const revision = value.revision + 1;
  const data = JSON.stringify({...value, revision});
  const db = getDb();
  const written = value.revision === 0
    ? await db.insert(entries).values({id:value.id, data, revision}).onConflictDoNothing().returning()
    : await db.update(entries).set({data, revision}).where(
        and(eq(entries.id,value.id),eq(entries.revision,value.revision))
      ).returning();
  if (!written.length) return new Response(null,{status:409});
  return Response.json(JSON.parse(data));
}
