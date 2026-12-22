import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isAdminAuthenticated } from "@/lib/auth";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const codes = await prisma.voterCode.findMany({
    orderBy: { id: "asc" },
  });

  const header = [
    "Id",
    "Code",
    "King",
    "Prince",
    "MrPopular",
    "Queen",
    "Princess",
    "MsPopular",
    "CreatedAt",
  ].join(",");

  const rows = codes.map((c) =>
    [
      c.id,
      `"${c.code.replace(/"/g, '""')}"`,
      c.isUsedForKing,
      c.isUsedForPrince,
      c.isUsedForMrPopular,
      c.isUsedForQueen,
      c.isUsedForPrincess,
      c.isUsedForMsPopular,
      c.createdAt.toISOString(),
    ].join(",")
  );

  const csv = [header, ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="voter-codes.csv"',
    },
  });
}
