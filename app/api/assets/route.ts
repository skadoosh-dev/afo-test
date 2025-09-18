import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const { rows } = await db.query(
      `select a.*, e.name as entity_name from public.assets a
       left join public.entities e on e.id = a.entity_id
       order by a.created_at desc`
    );
    return NextResponse.json(rows);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

type AssetBody = {
  id?: string;
  name: string;
  asset_type: string;
  status?: string;
  current_value?: number;
  initial_value?: number | null;
  agreement_url?: string | null;
  notes?: string | null;
  entity_id?: string | null;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AssetBody;
    const db = getDb();
    const { rows } = await db.query(
      `insert into public.assets (name, asset_type, status, current_value, initial_value, agreement_url, notes, entity_id)
       values ($1,$2,$3,$4,$5,$6,$7,$8)
       returning *`,
      [
        body.name,
        body.asset_type,
        body.status ?? "Active",
        body.current_value ?? 0,
        body.initial_value ?? null,
        body.agreement_url ?? null,
        body.notes ?? null,
        body.entity_id ?? null,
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
    const body = (await req.json()) as AssetBody & { id: string };
    const db = getDb();
    const { rows } = await db.query(
      `update public.assets set
         name=$1,
         asset_type=$2,
         status=$3,
         current_value=$4,
         initial_value=$5,
         agreement_url=$6,
         notes=$7,
         entity_id=$8,
         updated_at=now()
       where id=$9
       returning *`,
      [
        body.name,
        body.asset_type,
        body.status,
        body.current_value,
        body.initial_value ?? null,
        body.agreement_url ?? null,
        body.notes ?? null,
        body.entity_id ?? null,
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
    await db.query(`delete from public.assets where id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}


