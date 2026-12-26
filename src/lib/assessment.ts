export function availableQuiz(userId?: string, now = new Date()) {
  return {
    isPublished: true,
    AND: [
      { OR: [{ startTime: null }, { startTime: { lte: now } }] },
      { OR: [{ endTime: null }, { endTime: { gt: now } }] },
      { OR: [
        { classroomId: null },
        ...(userId ? [{ classroom: { members: { some: { userId } } } }] : []),
      ] },
    ],
  };
}

export function visibleQuiz(userId?: string) {
  const available = availableQuiz(userId);
  return userId ? { OR: [{ creatorId: userId }, available] } : available;
}

type ResponseRow = {
  id: string;
  score: number | null;
  question: { type: string; points: number };
};

export function gradeChanges(rows: ResponseRow[], grades: unknown) {
  if (!grades || typeof grades !== "object" || Array.isArray(grades)) return null;
  const changes = [];
  for (const [id, score] of Object.entries(grades)) {
    const row = rows.find(answer => answer.id === id);
    if (!row || row.question.type !== "SUBJECTIVE" ||
        typeof score !== "number" || !Number.isInteger(score) ||
        score < 0 || score > row.question.points) return null;
    changes.push({ id, score, delta: score - (row.score ?? 0) });
  }
  return changes.length ? changes : null;
}

type Question = { id: string; type: string; answers: { id: string; isCorrect: boolean }[] };

export function validSubmission(questions: Question[], answers: unknown, switches: number) {
  if (!questions.length || !Number.isSafeInteger(switches) || switches < 0 || switches > 2147483647 ||
      !answers || typeof answers !== "object" || Array.isArray(answers)) return false;
  return Object.entries(answers).every(([id, value]) => {
    const question = questions.find(q => q.id === id);
    return question && typeof value === "string" &&
      (question.type === "SUBJECTIVE" || question.answers.some(a => a.id === value));
  });
}

export function correctSelections(questions: Question[], answers: Record<string, string>) {
  return questions.filter(q => q.type === "MCQ" &&
    q.answers.some(a => a.id === answers[q.id] && a.isCorrect)).map(q => answers[q.id]);
}

export function remainingSeconds(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
