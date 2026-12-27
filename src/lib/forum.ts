import "server-only";
import { db, must } from "./db";
import { family } from "./family";
import type { Person } from "./types";

export interface Review { id: string; appid: number; user_id: string; recommend: boolean; rating: number; body: string; updated_at: string; author: Person | null }
export interface Post { id: string; appid: number; user_id: string; parent_id: string | null; body: string; created_at: string; edited_at: string | null; author: Person | null }

export async function reviewsOf(appid: number): Promise<Review[]> {
  const f = await family();
  const rows = must(await db().from("reviews").select("*").eq("appid", appid).order("updated_at", { ascending: false }).limit(200)) as Review[];
  return rows.map((r) => ({ ...r, author: f.members.get(r.user_id) ?? null }));
}

export async function postsOf(appid: number): Promise<Post[]> {
  const f = await family();
  const rows = must(await db().from("posts").select("*").eq("appid", appid).order("created_at", { ascending: false }).limit(500)) as Post[];
  return rows.reverse().map((p) => ({ ...p, author: f.members.get(p.user_id) ?? null }));
}

export async function recentPosts(limit = 30): Promise<Post[]> {
  const f = await family();
  const rows = must(await db().from("posts").select("*").order("created_at", { ascending: false }).limit(limit)) as Post[];
  return rows.filter((p) => !f.blocked.has(p.appid)).map((p) => ({ ...p, author: f.members.get(p.user_id) ?? null }));
}
