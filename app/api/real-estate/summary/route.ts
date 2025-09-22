import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    
    const summaryResult = await db.query(`
      SELECT 
        COUNT(*) as total_properties,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_properties,
        COALESCE(SUM(estimated_price_aud), 0) as total_value_aud,
        COALESCE(SUM(estimated_price_usd), 0) as total_value_usd
      FROM real_estate
    `);
    
    const summary = {
      total_properties: Number(summaryResult.rows[0].total_properties),
      active_properties: Number(summaryResult.rows[0].active_properties),
      total_value_aud: Number(summaryResult.rows[0].total_value_aud),
      total_value_usd: Number(summaryResult.rows[0].total_value_usd)
    };
    
    return NextResponse.json(summary);
  } catch (error) {
    console.error("Error fetching real estate summary:", error);
    return NextResponse.json({ error: "Failed to fetch summary" }, { status: 500 });
  }
}
