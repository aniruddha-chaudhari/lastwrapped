import { NextResponse } from "next/server";
import { getWrappedData } from "@/lib/github";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  if (!code) return NextResponse.json({ error: "Missing GitHub OAuth code." }, { status: 400 });
  try {
    const data = await getWrappedData(code);
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to generate your Wrapped.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
