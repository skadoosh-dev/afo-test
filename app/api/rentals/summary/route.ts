import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    
    const summaryResult = await db.query(`
      SELECT 
        COUNT(*) as total_properties,
        COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_rentals,
        COALESCE(SUM(CASE WHEN frequency = 'Monthly' AND status = 'Active' THEN amount ELSE 0 END), 0) as monthly_income,
        COALESCE(SUM(CASE WHEN frequency = 'Annual' AND status = 'Active' THEN amount 
                          WHEN frequency = 'Monthly' AND status = 'Active' THEN amount * 12 
                          ELSE 0 END), 0) as annual_income
      FROM rentals
    `);
    
    const summary = {
      total_properties: Number(summaryResult.rows[0].total_properties),
      active_rentals: Number(summaryResult.rows[0].active_rentals),
      monthly_income: Number(summaryResult.rows[0].monthly_income),
      annual_income: Number(summaryResult.rows[0].annual_income)
    };
    
    return NextResponse.json(summary);
  } catch (error) {
    console.error("Error fetching rentals summary:", error);
    return NextResponse.json({ error: "Failed to fetch summary" }, { status: 500 });
  }
}
