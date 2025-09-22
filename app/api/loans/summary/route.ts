import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const { rows } = await db.query(`
      select 
        sum(outstanding_amount) as total_outstanding,
        count(*) as active_loans,
        avg(interest_rate) as avg_interest_rate,
        min(due_date) as next_due_date
      from public.loans 
      where status = 'Current'
    `);
    
    const summary = rows[0] || {
      total_outstanding: 0,
      active_loans: 0,
      avg_interest_rate: 0,
      next_due_date: null
    };
    
    return NextResponse.json(summary);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
