import { test } from 'node:test';
import assert from 'node:assert/strict';
import { remainingSeconds, gradeChanges, validSubmission, correctSelections, visibleQuiz } from '../src/lib/assessment.ts';

const rows = [{ id: 'essay', question: { type: 'SUBJECTIVE', points: 5 }, score: 3 }];
const questions = [{ id: 'q', type: 'MCQ', answers: [
  { id: 'yes', isCorrect: true }, { id: 'no', isCorrect: false },
] }];

test('regrading only applies the difference', () => {
  assert.equal(gradeChanges(rows, { essay: 3 })[0].delta, 0);
  assert.equal(gradeChanges(rows, { essay: 1 })[0].delta, -2);
});
test('invalid, foreign and automatic grades are rejected as a batch', () => {
  for (const grades of [{}, [], null, { essay: 2, foreign: 1 }, { essay: -1 },
    { essay: 6 }, { essay: 1.5 }, { essay: "2" }]) assert.equal(gradeChanges(rows, grades), null);
  assert.equal(gradeChanges([{ ...rows[0], question: { type: 'MCQ', points: 5 } }], { essay: 1 }), null);
});
test('review only returns correct submitted choices', () => {
  assert.deepEqual(correctSelections(questions, { q: 'yes' }), ['yes']);
  assert.deepEqual(correctSelections(questions, { q: 'no' }), []);
  assert.deepEqual(correctSelections(questions, {}), []);
});
test('answers belong to their question and switches are nonnegative integers', () => {
  assert.ok(validSubmission(questions, { q: 'no' }, 1));
  for (const value of [null, [], { q: 'foreign' }, { other: 'yes' }])
    assert.equal(validSubmission(questions, value, 0), false);
  assert.equal(validSubmission(questions, {}, -1), false);
});
test('anonymous listings exclude unpublished and classroom quizzes', () => {
  const filter = visibleQuiz();
  assert.equal(filter.isPublished, true);
  assert.deepEqual(filter.AND[2].OR, [{ classroomId: null }]);
  assert.deepEqual(visibleQuiz('owner').OR[0], { creatorId: 'owner' });
});

test('timer follows elapsed time even after a delayed tick', () => {
  assert.equal(remainingSeconds(10000, 100), 10);
  assert.equal(remainingSeconds(10000, 7900), 3);
  assert.equal(remainingSeconds(10000, 25000), 0);
});
