import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const result = await db.query(`
      SELECT id, address, location, status, estimated_price_aud, estimated_price_usd, 
             heathers_share, property_type, notes, created_at, updated_at
      FROM real_estate
      ORDER BY created_at DESC
    `);
    
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Error fetching real estate:", error);
    return NextResponse.json({ error: "Failed to fetch real estate" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const db = getDb();
    
    const result = await db.query(`
      INSERT INTO real_estate (address, location, status, estimated_price_aud, estimated_price_usd, 
                              heathers_share, property_type, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id, address, location, status, estimated_price_aud, estimated_price_usd, 
                heathers_share, property_type, notes, created_at, updated_at
    `, [
      body.address || "",
      body.location || "",
      body.status || "",
      body.estimated_price_aud || null,
      body.estimated_price_usd || null,
      Number(body.heathers_share) || 100,
      body.property_type || null,
      body.notes || null
    ]);
    
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Error creating real estate:", error);
    return NextResponse.json({ error: "Failed to create real estate" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;
    const db = getDb();
    
    const result = await db.query(`
      UPDATE real_estate 
      SET address = $1, location = $2, status = $3, estimated_price_aud = $4, 
          estimated_price_usd = $5, heathers_share = $6, property_type = $7, 
          notes = $8, updated_at = now()
      WHERE id = $9
      RETURNING id, address, location, status, estimated_price_aud, estimated_price_usd, 
                heathers_share, property_type, notes, created_at, updated_at
    `, [
      updateData.address || "",
      updateData.location || "",
      updateData.status || "",
      updateData.estimated_price_aud || null,
      updateData.estimated_price_usd || null,
      Number(updateData.heathers_share) || 100,
      updateData.property_type || null,
      updateData.notes || null,
      id
    ]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Real estate not found" }, { status: 404 });
    }
    
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("Error updating real estate:", error);
    return NextResponse.json({ error: "Failed to update real estate" }, { status: 500 });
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
      DELETE FROM real_estate 
      WHERE id = $1
      RETURNING id
    `, [id]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Real estate not found" }, { status: 404 });
    }
    
    return NextResponse.json({ message: "Real estate deleted successfully" });
  } catch (error) {
    console.error("Error deleting real estate:", error);
    return NextResponse.json({ error: "Failed to delete real estate" }, { status: 500 });
  }
}
