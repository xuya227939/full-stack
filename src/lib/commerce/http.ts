import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { siteOrigin } from "./config";
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function assertOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== siteOrigin())
    throw new HttpError(403, "Invalid request origin");
}
export async function readJson(request: Request) {
  const raw = await request.text();
  if (raw.length > 100000) throw new HttpError(413, "Request too large");
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "Invalid JSON");
  }
}
export function api(handler: (request: Request) => Promise<Response>) {
  return async (request: Request) => {
    try {
      return await handler(request);
    } catch (e) {
      if (e instanceof ZodError)
        return NextResponse.json(
          { error: "Please check the form", fields: e.flatten().fieldErrors },
          { status: 400 },
        );
      if (e instanceof HttpError)
        return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(
        "[Commerce]",
        e instanceof Error ? e.message : "Unknown error",
      );
      return NextResponse.json(
        { error: "Service temporarily unavailable. Please try again shortly." },
        { status: 503 },
      );
    }
  };
}
