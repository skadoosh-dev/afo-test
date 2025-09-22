import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const result = await db.query(`
      SELECT id, property_name, location, rental_type, amount, frequency, status, 
             tenant, next_payment_date, notes, created_at, updated_at
      FROM rentals
      ORDER BY created_at DESC
    `);
    
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("Error fetching rentals:", error);
    return NextResponse.json({ error: "Failed to fetch rentals" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const db = getDb();
    
    const result = await db.query(`
      INSERT INTO rentals (property_name, location, rental_type, amount, frequency, status, 
                          tenant, next_payment_date, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING id, property_name, location, rental_type, amount, frequency, status, 
                tenant, next_payment_date, notes, created_at, updated_at
    `, [
      body.property_name || "",
      body.location || "",
      body.rental_type || "",
      Number(body.amount) || 0,
      body.frequency || "Monthly",
      body.status || "Active",
      body.tenant || null,
      body.next_payment_date || null,
      body.notes || null
    ]);
    
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("Error creating rental:", error);
    return NextResponse.json({ error: "Failed to create rental" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...updateData } = body;
    const db = getDb();
    
    const result = await db.query(`
      UPDATE rentals 
      SET property_name = $1, location = $2, rental_type = $3, amount = $4, 
          frequency = $5, status = $6, tenant = $7, next_payment_date = $8, 
          notes = $9, updated_at = now()
      WHERE id = $10
      RETURNING id, property_name, location, rental_type, amount, frequency, status, 
                tenant, next_payment_date, notes, created_at, updated_at
    `, [
      updateData.property_name || "",
      updateData.location || "",
      updateData.rental_type || "",
      Number(updateData.amount) || 0,
      updateData.frequency || "Monthly",
      updateData.status || "Active",
      updateData.tenant || null,
      updateData.next_payment_date || null,
      updateData.notes || null,
      id
    ]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Rental not found" }, { status: 404 });
    }
    
    return NextResponse.json(result.rows[0]);
  } catch (error) {
    console.error("Error updating rental:", error);
    return NextResponse.json({ error: "Failed to update rental" }, { status: 500 });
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
      DELETE FROM rentals 
      WHERE id = $1
      RETURNING id
    `, [id]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Rental not found" }, { status: 404 });
    }
    
    return NextResponse.json({ message: "Rental deleted successfully" });
  } catch (error) {
    console.error("Error deleting rental:", error);
    return NextResponse.json({ error: "Failed to delete rental" }, { status: 500 });
  }
}
