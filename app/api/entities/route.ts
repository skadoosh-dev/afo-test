import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const { rows } = await db.query(
      "select id, name, type, status, jurisdiction, established_date, notes, created_at, updated_at from public.entities order by name asc"
    );
    return NextResponse.json(rows);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

type EntityBody = {
  id?: string;
  name: string;
  type: string;
  status?: string;
  jurisdiction?: string;
  established_date?: string | null;
  notes?: string | null;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as EntityBody;
    const db = getDb();
    const { rows } = await db.query(
      `insert into public.entities (name, type, status, jurisdiction, established_date, notes)
       values ($1,$2,$3,$4,$5,$6)
       returning *`,
      [
        body.name,
        body.type,
        body.status ?? "Active",
        body.jurisdiction ?? "Delaware",
        body.established_date ?? null,
        body.notes ?? null,
      ]
    );
    return NextResponse.json(rows[0]);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as EntityBody & { id: string };
    const db = getDb();
    const { rows } = await db.query(
      `update public.entities set
         name=$1,
         type=$2,
         status=$3,
         jurisdiction=$4,
         established_date=$5,
         notes=$6,
         updated_at=now()
       where id=$7
       returning *`,
      [
        body.name,
        body.type,
        body.status,
        body.jurisdiction,
        body.established_date ?? null,
        body.notes ?? null,
        body.id,
      ]
    );
    return NextResponse.json(rows[0]);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
    const db = getDb();
    await db.query(`delete from public.entities where id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


