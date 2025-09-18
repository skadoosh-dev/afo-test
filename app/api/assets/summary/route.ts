import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const { rows } = await db.query<{ total_active_value: string | number }>(
      `select coalesce(sum(current_value),0) as total_active_value
       from public.assets
       where status = 'Active'`
    );
    const raw = rows[0]?.total_active_value ?? 0;
    const total = typeof raw === "string" ? Number(raw) : raw;
    return NextResponse.json({ total_active_value: total });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


