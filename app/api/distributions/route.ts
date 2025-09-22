import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const result = await db.query(`
      SELECT id, name, type, amount, status, date, description, created_at, updated_at
      FROM distributions
      ORDER BY created_at DESC
    `);
    
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Error fetching distributions:", error);
    return NextResponse.json({ error: "Failed to fetch distributions" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const db = getDb();
    
    const result = await db.query(`
      INSERT INTO distributions (name, type, amount, status, date, description)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING id, name, type, amount, status, date, description, created_at, updated_at
    `, [
      body.name || "",
      body.type || "",
      Number(body.amount) || 0,
      body.status || "",
      body.date || "",
      body.description || null
    ]);
    
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Error creating distribution:", error);
    return NextResponse.json({ error: "Failed to create distribution" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;
    const db = getDb();
    
    const result = await db.query(`
      UPDATE distributions 
      SET name = $1, type = $2, amount = $3, status = $4, date = $5, description = $6, updated_at = now()
      WHERE id = $7
      RETURNING id, name, type, amount, status, date, description, created_at, updated_at
    `, [
      updateData.name || "",
      updateData.type || "",
      Number(updateData.amount) || 0,
      updateData.status || "",
      updateData.date || "",
      updateData.description || null,
      id
    ]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Distribution not found" }, { status: 404 });
    }
    
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("Error updating distribution:", error);
    return NextResponse.json({ error: "Failed to update distribution" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    
    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const db = getDb();
    const result = await db.query(`
      DELETE FROM distributions 
      WHERE id = $1
      RETURNING id
    `, [id]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Distribution not found" }, { status: 404 });
    }
    
    return NextResponse.json({ message: "Distribution deleted successfully" });
  } catch (error) {
    console.error("Error deleting distribution:", error);
    return NextResponse.json({ error: "Failed to delete distribution" }, { status: 500 });
  }
}
