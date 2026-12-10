import { NextRequest, NextResponse } from "next/server"
import { createUserAuthClient } from "@/lib/server/user-auth"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code")
  const client = await createUserAuthClient()
  if (code && client) {
    const { error } = await client.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL("/compte?confirmation=ok", request.url))
  }
  return NextResponse.redirect(new URL("/compte?confirmation=erreur", request.url))
}
