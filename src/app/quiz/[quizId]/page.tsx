import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { visibleQuiz } from "@/lib/assessment";
import { notFound, redirect } from "next/navigation";
import db from "@/lib/prisma";
import QuizTaker from "./QuizTaker";

type Props = { params: Promise<{ quizId: string }> };

export async function generateMetadata({ params }: Props) {
  const { quizId } = await params;
  const session = await getServerSession(authOptions);
  const quiz = await db.quiz.findFirst({
    where: { id: quizId, ...visibleQuiz(session?.user?.id) },
    select: { title: true, description: true },
  });
  return {
    title: quiz ? `${quiz.title} | Aetheria Quiz` : "Quiz Not Found | Aetheria Quiz",
    description: quiz?.description ?? "Take an interactive quiz on Aetheria Quiz.",
  };
}

export default async function QuizPage({ params }: Props) {
  const { quizId } = await params;
  const session = await getServerSession(authOptions);
  const quiz = await db.quiz.findFirst({
    where: { id: quizId, ...visibleQuiz(session?.user?.id) },
    include: {
      questions: {
        orderBy: { order: "asc" },
        include: { answers: { select: { id: true, text: true } } },
      },
      _count: { select: { attempts: true } },
    },
  });

  if (!session?.user?.id) redirect("/login");
  if (!quiz || quiz.questions.length === 0) {
    notFound();
  }

  return <QuizTaker quiz={quiz} />;
}
