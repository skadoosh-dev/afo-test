import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const { rows } = await db.query(
      `select * from public.loans order by created_at desc`
    );
    return NextResponse.json(rows);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

type LoanBody = {
  id?: string;
  borrower: string;
  outstanding_amount: number;
  original_amount: number;
  interest_rate: number;
  due_date: string;
  status?: string;
  last_payment_date?: string | null;
  notes?: string | null;
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as LoanBody;
    const db = getDb();
    const { rows } = await db.query(
      `insert into public.loans (borrower, outstanding_amount, original_amount, interest_rate, due_date, status, last_payment_date, notes)
       values ($1,$2,$3,$4,$5,$6,$7,$8)
       returning *`,
      [
        body.borrower,
        body.outstanding_amount,
        body.original_amount,
        body.interest_rate,
        body.due_date,
        body.status ?? "Current",
        body.last_payment_date ?? null,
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
    const body = (await req.json()) as LoanBody & { id: string };
    const db = getDb();
    const { rows } = await db.query(
      `update public.loans set
         borrower=$1,
         outstanding_amount=$2,
         original_amount=$3,
         interest_rate=$4,
         due_date=$5,
         status=$6,
         last_payment_date=$7,
         notes=$8,
         updated_at=now()
       where id=$9
       returning *`,
      [
        body.borrower,
        body.outstanding_amount,
        body.original_amount,
        body.interest_rate,
        body.due_date,
        body.status,
        body.last_payment_date ?? null,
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
    await db.query(`delete from public.loans where id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
