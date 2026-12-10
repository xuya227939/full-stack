import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Legacy subscription checkout is retired. Use /api/checkout for vehicle orders.",
    },
    { status: 410 },
  );
}
