import { NextResponse, type NextRequest } from "next/server";

export function GET(request: NextRequest) {
  const topic = request.nextUrl.searchParams.get("topic")?.trim().slice(0, 350);
  const params = new URLSearchParams({ topic: topic || "" });
  for (const name of ["platform", "framework"]) {
    const value = request.nextUrl.searchParams.get(name);
    if (value) params.set(name, value);
  }
  const location = topic ? `/new?${params}` : "/#topic";
  return new NextResponse(null, { status: 303, headers: { Location: location } });
}
