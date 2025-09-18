import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const { rows } = await db.query(`
      select 
        count(*) as total_entities,
        count(case when status = 'Active' then 1 end) as active_entities,
        count(case when status = 'Pending Setup' then 1 end) as pending_setup,
        count(case when established_date >= date_trunc('month', now()) then 1 end) as this_month
      from public.entities
    `);
    return NextResponse.json(rows[0]);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
