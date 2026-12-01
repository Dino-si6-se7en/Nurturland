import assert from "node:assert/strict";
import { activities, mathTopics, ageGroups } from "../src/data.js";
import { questionBank, makeResult } from "../src/learning.js";

for (const activity of activities) {
  const questions=questionBank(activity,activity.age);
  assert.equal(questions.length,15,`${activity.id} must have 15 questions`);
  assert.equal(new Set(questions.map(q=>q.prompt)).size,15,`${activity.id} questions must be distinct`);
}
for (const topic of mathTopics) {
  const questions=questionBank(topic,topic.age,"math");
  assert.equal(questions.length,15,`${topic.id} must have 15 questions`);
  assert.equal(new Set(questions.map(q=>q.prompt)).size,15,`${topic.id} questions must be distinct`);
}

const values = new Map();
globalThis.localStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
globalThis.window = { dispatchEvent() {} };
const store = await import("../src/store.js");
store.register({ parent: "Test Parent", email: "test@example.invalid", passwordHash: "demo", child: "Learner", age: ageGroups[0] });
const { learningActivityView } = await import("../src/session-ui.js");
assert.match(learningActivityView("number-garden"),/Start Adventure/);

for (const [correct, expected] of [[15, 100], [12, 80], [10, 66.67], [5, 33.33], [0, 0]]) {
  const session = { id: `score-${correct}`, activityId: "number-garden", answers: Array.from({ length: 15 }, (_, i) => ({ submitted: true, correct: i < correct })) };
  assert.equal(makeResult(session).score, expected);
  assert.equal(makeResult(session).answered, 15);
}

const qset = questionBank(activities.find(x => x.id === "number-garden"), ageGroups[0]);
const first = { id: "persist-test-1", activityId: "number-garden", title: "Number garden", category: "Maths", ageCategory: ageGroups[0], questions: qset, current: 2, answers: [{ value: "3", submitted: true, correct: true }, { value: "5", submitted: true, correct: true }, null, ...Array(12).fill(null)], status: "in-progress" };
store.saveLearningSession(first);
assert.equal(store.getSession().learningSessions[first.id].current, 2, "unfinished position restores");
assert.equal(store.getSession().learningSessions[first.id].answers[0].value, "3", "answers restore");
const resumedMarkup=learningActivityView("number-garden");
assert.match(resumedMarkup,/Question 3 of 15/);
assert.equal((resumedMarkup.match(/class="checkpoint /g)||[]).length,15,"progress map renders 15 checkpoints");

const finished = { ...first, current: 14, answers: qset.map((q, i) => ({ value: q.answer, submitted: true, correct: i < 12 })) };
const result = makeResult(finished);
store.finishLearningSession(finished, { ...result, achievements: [{ id: "done:number-garden", title: "Adventure Completed" }] });
const coinsAfterFinish = store.getSession().coins;
store.finishLearningSession(finished, { ...result, achievements: [{ id: "done:number-garden", title: "Adventure Completed" }] });
assert.equal(store.getSession().coins, coinsAfterFinish, "duplicate finish does not award coins again");
assert.equal(store.getSession().learningRecords.length, 1, "duplicate finish does not duplicate history");
assert.equal(store.getSession().completed.filter(x=>x.id===finished.id).length, 1, "Passport completion is appended once");
assert.equal(store.getSession().achievements.length, 1, "achievements are idempotent");
const completionMarkup=learningActivityView("number-garden");
assert.match(completionMarkup,/Adventure Treasure/);
assert.match(completionMarkup,/View certificate/);
assert.match(completionMarkup,/Try all 15 questions again/);
assert.match(completionMarkup,/Practise 3 missed questions/);

const revision = { id: "revision-test", activityId: finished.activityId, parentSessionId: finished.id, mode: "revision", status: "in-progress", questions: [qset[14]], answers: [{ value: qset[14].answer, submitted: true, correct: true }] };
store.saveLearningSession(revision);
store.finishRevisionSession(revision, { total: 1, correct: 1, score: 100 });
const coinsAfterRevision=store.getSession().coins;
store.finishRevisionSession(revision, { total: 1, correct: 1, score: 100 });
assert.equal(store.getSession().learningSessions[finished.id].score, 80, "revision does not overwrite original score");
assert.equal(store.getSession().learningSessions[finished.id].revisionHistory.length, 1, "revision history is recorded");
assert.equal(store.getSession().coins,coinsAfterRevision,"duplicate revision does not claim its bonus twice");

const retake={...finished,id:"persist-test-2",sessionId:"persist-test-2",mode:"original",answers:qset.map(q=>({value:q.answer,submitted:true,correct:true}))};
store.finishLearningSession(retake,{...makeResult(retake),achievements:[{id:"perfect:number-garden",title:"Perfect Adventure"}]});
assert.equal(store.getSession().learningRecords.length,2,"full retry becomes a separate original attempt");
assert.equal(store.getSession().learningSessions[finished.id].score,80,"earlier attempt remains unchanged");
assert.match(learningActivityView("number-garden"),/Latest: 100%/);
assert.match(learningActivityView("math-addition"),/MATHS ADVENTURE/);

const shapeQuestions=questionBank(activities.find(x=>x.id==="shape-hunt"),ageGroups[0]);
store.saveLearningSession({id:"legacy-five",activityId:"shape-hunt",title:"Shape hunt",questions:shapeQuestions.slice(0,5),answers:Array(5).fill(null),current:0,status:"in-progress"});
const migratedMarkup=learningActivityView("shape-hunt");
assert.equal(store.getSession().learningSessions["legacy-five"].questions.length,15,"old five-question drafts migrate to 15 questions");
assert.match(migratedMarkup,/Explorer <small>1-5<\/small>/);
assert.match(migratedMarkup,/Champion <small>11-15<\/small>/);

console.log(`PASS: ${activities.length} Learn activities and ${mathTopics.length} Maths topics have 15 questions; score cases, save/restore, idempotent rewards, achievements, and separate revision history verified.`);
