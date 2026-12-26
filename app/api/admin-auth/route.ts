import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { code } = await req.json();
    const secret = process.env.ADMIN_ACCESS_CODE || "feroxa2627badgevermedev";

    if (code !== secret) {
      return NextResponse.json({ error: "Geçersiz yönetim kodu!" }, { status: 401 });
    }

    const res = NextResponse.json({ success: true });
    res.cookies.set("feroxa_admin_session", "verified", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 60 * 60 * 12,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Sunucu hatası." }, { status: 500 });
  }
}
