import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    
    const summaryResult = await db.query(`
      SELECT 
        COALESCE(SUM(CASE WHEN type = 'Cash' THEN amount ELSE 0 END), 0) as total_cash_value,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_distributions,
        COUNT(*) as total_distributions
      FROM distributions
    `);
    
    const summary = {
      total_cash_value: Number(summaryResult.rows[0].total_cash_value),
      active_distributions: Number(summaryResult.rows[0].active_distributions),
      total_distributions: Number(summaryResult.rows[0].total_distributions),
      next_distribution: null
    };
    
    return NextResponse.json(summary);
  } catch (error) {
    console.error("Error fetching distributions summary:", error);
    return NextResponse.json({ error: "Failed to fetch summary" }, { status: 500 });
  }
}
