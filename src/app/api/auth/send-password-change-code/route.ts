import { NextResponse } from "next/server";
export async function POST() {
  return NextResponse.json(
    {
      error:
        "This legacy account endpoint has been retired. Use the account flow at /en/signin.",
    },
    { status: 410 },
  );
}
