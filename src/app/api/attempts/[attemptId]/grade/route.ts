import { gradeChanges } from "@/lib/assessment";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import db from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ attemptId: string }> }
) {
  try {
    const { attemptId } = await params;
    const session = await getServerSession(authOptions);

    if (!session?.user?.id || session.user.role !== "TEACHER") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const teacherId = session.user.id;
    return await db.$transaction(async tx => {
      const attempt = await tx.attempt.findFirst({
        where: { id: attemptId, quiz: { creatorId: teacherId } },
        include: { attemptAnswers: { include: { question: true } } },
      });
      if (!attempt) return NextResponse.json({ error: "Attempt unavailable" }, { status: 404 });
      const changes = gradeChanges(attempt.attemptAnswers, body?.grades);
      if (!changes) return NextResponse.json({ error: "Invalid grades" }, { status: 400 });
      let delta = 0;
      for (const change of changes) {
        await tx.attemptAnswer.update({ where: { id: change.id }, data: { score: change.score } });
        delta += change.delta;
      }
      const updated = await tx.attempt.update({
        where: { id: attemptId },
        data: { score: { increment: delta } },
      });
      return NextResponse.json({ success: true, newTotalScore: updated.score });
    });
  } catch (error) {
    console.error("Error grading attempt:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
