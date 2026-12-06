import { useEffect, useState } from "react";
import {
  ArrowLeft, ArrowRight, BookOpenCheck, BriefcaseBusiness, Check, CheckCircle2,
  ChevronDown, ClipboardCheck, Copy, ExternalLink, Lightbulb, LockKeyhole,
  MessageSquare, RotateCcw, Sparkles, Timer, Trophy
} from "lucide-react";
import { qaLessons, qaPhases, qaSubjects, qaWeeks, questionsForDays } from "./qaCurriculum.js";

const learningDayMinutes = [45, 45, 150, 60, 30, 30];
const learningDayParts = ["Learn the concept", "Guided example", "Hands-on build", "Independent challenge", "Review & notes", "Workplace communication"];
const initialQuiz = { id: "", title: "", questions: [], passMark: 80, kind: "topic", day: 1 };
const passed = (state, day) => !!state.topicPassed?.[day];
const completeCount = state => qaLessons.filter(lesson => passed(state, lesson.day)).length;

function chooseQuestions(items, count) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export default function PlaywrightCurriculum({ progress, setProgress, notify }) {
  const saved = progress.qaCurriculum || {};
  const passedDays = completeCount(saved);
  const topicFrontier = qaLessons.findIndex(lesson => !passed(saved, lesson.day));
  const pendingSubject = qaSubjects.find(subject => subject.days.every(day => passed(saved, day)) && !saved.subjectPassed?.[subject.id]);
  const subjectGateIndex = pendingSubject ? Math.max(...pendingSubject.days) - 1 : qaLessons.length - 1;
  const firstOpenIndex = Math.min(topicFrontier < 0 ? qaLessons.length - 1 : topicFrontier, subjectGateIndex);
  const unlockedThrough = firstOpenIndex;
  const [selectedDay, setSelectedDay] = useState(Math.max(0, firstOpenIndex));
  const [quiz, setQuiz] = useState(initialQuiz);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [questionIndex, setQuestionIndex] = useState(0);
  const lesson = qaLessons[Math.min(selectedDay, qaLessons.length - 1)];

  useEffect(() => {
    if (firstOpenIndex >= 0 && selectedDay > firstOpenIndex) setSelectedDay(firstOpenIndex);
  }, [firstOpenIndex, selectedDay]);

  const updateState = patch => setProgress(current => ({
    ...current,
    qaCurriculum: { ...(current.qaCurriculum || {}), ...patch }
  }));

  const updateMap = (key, id, value) => {
    const current = progress.qaCurriculum || {};
    updateState({ [key]: { ...(current[key] || {}), [id]: value } });
  };

  const startQuiz = (spec, questionCount) => {
    const bank = questionsForDays(spec.days);
    const selected = chooseQuestions(bank, Math.min(questionCount, bank.length));
    setAnswers({});
    setResult(null);
    setQuestionIndex(0);
    setQuiz({ ...spec, questions: selected });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startTopicQuiz = day => startQuiz({ id: `topic-${day}`, title: `Day ${String(day).padStart(2, "0")} knowledge check`, kind: "topic", day, passMark: 80, days: [day] }, 10);
  const startSubjectQuiz = subject => startQuiz({ id: `subject-${subject.id}`, title: subject.title, kind: "subject", subjectId: subject.id, passMark: 80, days: subject.days }, 30);
  const startWeekQuiz = week => startQuiz({ id: `week-${week.id}`, title: week.title, kind: "weekly", weekId: week.id, passMark: null, days: week.days }, 20);
  const startFinalQuiz = () => startQuiz({ id: "final-assessment", title: "Professional assessment · 60 questions", kind: "final", passMark: 85, days: qaLessons.map(item => item.day) }, 60);

  const submitQuiz = () => {
    const score = quiz.questions.reduce((sum, question, index) => sum + (question.options[answers[index]]?.correct ? 1 : 0), 0);
    const percent = Math.round(score / quiz.questions.length * 100);
    const didPass = quiz.passMark === null ? null : percent >= quiz.passMark;
    const current = progress.qaCurriculum || {};
    if (quiz.kind === "topic" && didPass) {
      updateState({ topicPassed: { ...(current.topicPassed || {}), [quiz.day]: true }, topicBest: { ...(current.topicBest || {}), [quiz.day]: Math.max(percent, current.topicBest?.[quiz.day] || 0) } });
    } else if (quiz.kind === "subject") {
      updateMap("subjectScores", quiz.subjectId, { score, total: quiz.questions.length, percent, passed: didPass, at: new Date().toISOString() });
      if (didPass) updateMap("subjectPassed", quiz.subjectId, true);
    } else if (quiz.kind === "weekly") {
      updateMap("weeklyScores", quiz.weekId, { score, total: quiz.questions.length, percent, at: new Date().toISOString() });
    } else if (quiz.kind === "final") {
      updateState({ finalScore: { score, total: quiz.questions.length, percent, passed: didPass, at: new Date().toISOString() } });
    }
    setResult({ score, total: quiz.questions.length, percent, passed: didPass });
    if (quiz.kind === "topic" && didPass && quiz.day < qaLessons.length) setSelectedDay(quiz.day);
    if (quiz.kind === "topic" && didPass) {
      const subject = qaSubjects.find(item => item.days.includes(quiz.day));
      const subjectNeedsPass = subject?.days.at(-1) === quiz.day && !saved.subjectPassed?.[subject.id];
      notify(subjectNeedsPass ? "Topic passed. Pass the subject assessment to unlock the next subject." : "Topic passed. The next day is now available.");
    }
  };

  const copyTutorPrompt = async () => {
    const prompt = `Act as a patient senior QA Automation Engineer and teach me this LearnTrack lesson from the beginning.\n\nLesson: Day ${lesson.day} — ${lesson.title}\nFocus: ${lesson.focus}\nDefinition: ${lesson.definition}\nExample: ${lesson.example}\nPractice I must complete myself: ${lesson.practice}\n\nDo not give away the solution. First ask me one question to check my understanding. If I struggle, give one small hint at a time. When I paste my answer or code, review it for correctness, clarity, maintainability and edge cases. Be honest and explain any gap. Use clear UK workplace language.`;
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      notify("Tutor prompt copied. Paste it into ChatGPT.");
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      notify("Clipboard access is unavailable here. Select and copy the tutor prompt from the browser if needed.");
    }
  };

  const allTopicsDone = passedDays === qaLessons.length;
  const allSubjectsPassed = qaSubjects.every(subject => !!saved.subjectPassed?.[subject.id]);
  const currentQuestion = quiz.questions[questionIndex];
  const currentAnswer = answers[questionIndex];

  return <section className="page-section qa-page">
    <div className="qa-heading">
      <div>
        <h1>Playwright QA<br/><span>Automation Engineer.</span></h1>
        <p>Build from testing foundations to a production-minded automation portfolio, one proven topic at a time.</p>
      </div>
      <div className="qa-heading-stats" aria-label="Curriculum details">
        <span><Timer size={16}/> 30 days · 6 hours a day</span>
        <span><ClipboardCheck size={16}/> 300 topic questions</span>
        <span><MessageSquare size={16}/> 30 minutes of speaking practice daily</span>
      </div>
    </div>

    <div className="qa-progress-band">
      <div className="qa-progress-label"><strong>{passedDays} <small>/ 30 topics passed</small></strong><span>Progress is saved in this browser and included in LearnTrack backups.</span></div>
      <div className="qa-progress-track" role="progressbar" aria-label="QA curriculum topic progress" aria-valuenow={passedDays} aria-valuemin={0} aria-valuemax={30}><span style={{ width: `${passedDays / 30 * 100}%` }}/></div>
    </div>

    <div className="qa-study-rhythm" aria-label="Suggested six-hour daily study plan">
      {learningDayParts.map((part, index) => <div key={part}><b>{learningDayMinutes[index]}m</b><span>{part}</span></div>)}
    </div>

    {quiz.id ? <div className="qa-quiz-screen">
      <button className="qa-back-button" onClick={() => { setQuiz(initialQuiz); setResult(null); }}><ArrowLeft size={16}/> Back to curriculum</button>
      <div className="qa-quiz-heading"><div><span className="qa-small-label">{quiz.kind === "topic" ? "TOPIC CHECK" : quiz.kind === "weekly" ? "WEEKLY REVIEW" : quiz.kind === "subject" ? "SUBJECT ASSESSMENT" : "FINAL ASSESSMENT"}</span><h2>{quiz.title}</h2><p>{quiz.questions.length} questions{quiz.passMark ? ` · pass mark ${quiz.passMark}%` : " · formative review"}</p></div><span className="qa-question-count">{result ? `${result.score}/${result.total}` : `${questionIndex + 1}/${quiz.questions.length}`}</span></div>
      {result ? <div className={result.passed === false ? "qa-result qa-result-retry" : "qa-result qa-result-pass"}>
        <div className="qa-result-top"><span>{result.passed === null ? <BookOpenCheck size={24}/> : result.passed ? <Trophy size={24}/> : <RotateCcw size={24}/>}</span><div><strong>{result.percent}%</strong><p>{result.passed === null ? "Review complete. Use missed answers to choose what to revisit." : result.passed ? "Pass. Your evidence is recorded." : `Not passed yet. Review the explanations and try again; ${quiz.passMark}% is needed.`}</p></div></div>
        <div className="qa-review-list">{quiz.questions.map((question, index) => <article key={question.id} className={question.options[answers[index]]?.correct ? "qa-review-item qa-review-correct" : "qa-review-item qa-review-missed"}><strong>{index + 1}. {question.prompt}</strong><p><b>Your answer:</b> {question.options[answers[index]]?.text || "Not answered"}</p>{!question.options[answers[index]]?.correct && <p><b>Review:</b> {question.explanation}</p>}</article>)}</div>
        <div className="qa-result-actions"><button className="outline-button" onClick={() => setQuiz(initialQuiz)}>Return to lesson list</button>{result.passed === false && <button className="jade-button" onClick={() => quiz.kind === "topic" ? startTopicQuiz(quiz.day) : quiz.kind === "subject" ? startSubjectQuiz(qaSubjects.find(item => item.id === quiz.subjectId)) : startFinalQuiz()}>Try again <RotateCcw size={15}/></button>}</div>
      </div> : <div className="qa-question-panel">
        <div className="qa-question-progress"><span style={{ width: `${(questionIndex + 1) / quiz.questions.length * 100}%` }}/></div>
        <span className="qa-question-kicker">QUESTION {String(questionIndex + 1).padStart(2, "0")}</span>
        <h3>{currentQuestion?.prompt}</h3>
        <div className="qa-answer-list">
          {currentQuestion?.options.map((option, index) => <button key={index} type="button" aria-pressed={currentAnswer === index} className={currentAnswer === index ? "qa-answer-option qa-answer-selected" : "qa-answer-option"} onClick={() => setAnswers(value => ({ ...value, [questionIndex]: index }))}><span>{String.fromCharCode(65 + index)}</span>{option.text}</button>)}
        </div>
        <div className="qa-question-actions"><button className="outline-button" disabled={questionIndex === 0} onClick={() => setQuestionIndex(value => value - 1)}><ArrowLeft size={15}/> Previous</button><span>{Object.keys(answers).length} answered</span>{questionIndex < quiz.questions.length - 1 ? <button className="jade-button" disabled={currentAnswer === undefined} onClick={() => setQuestionIndex(value => value + 1)}>Next <ArrowRight size={15}/></button> : <button className="jade-button" disabled={currentAnswer === undefined} onClick={submitQuiz}>Submit assessment <Check size={15}/></button>}</div>
      </div>}
    </div> : <>
      <div className="qa-content-grid">
        <aside className="qa-curriculum-nav" aria-label="Curriculum lessons">
          <div className="qa-nav-heading"><span>CURRICULUM</span><b>{passedDays}/30 passed</b></div>
          {qaPhases.map(phase => <section className="qa-phase" key={phase.id}><div className="qa-phase-title"><span>{phase.title}</span><small>{phase.range}</small></div><ol>
            {phase.days.map(day => {
              const item = qaLessons[day - 1];
              const isLocked = day - 1 > unlockedThrough;
              return <li key={day}><button disabled={isLocked} aria-current={selectedDay === day - 1 ? "step" : undefined} className={`${selectedDay === day - 1 ? "qa-day-selected" : ""} ${passed(saved, day) ? "qa-day-passed" : ""}`} onClick={() => { setSelectedDay(day - 1); setHintOpen(false); }}><span className="qa-day-marker">{passed(saved, day) ? <Check size={13}/> : isLocked ? <LockKeyhole size={11}/> : String(day).padStart(2, "0")}</span><span className="qa-day-name">{item.title}</span></button></li>;
            })}
          </ol></section>)}
        </aside>

        <article className="qa-lesson-panel">
          <div className="qa-lesson-meta"><span>DAY {String(lesson.day).padStart(2, "0")} · {lesson.focus}</span><span>{passed(saved, lesson.day) ? <><CheckCircle2 size={14}/> PASSED</> : "ONE TOPIC AT A TIME"}</span></div>
          <h2>{lesson.title}</h2>
          <p className="qa-definition">{lesson.definition}</p>
          <section className="qa-lesson-section"><h3>Definition in practice</h3><p>{lesson.definition} Use this idea to explain what evidence you need and why the check matters to a user or the delivery team.</p></section>
          <section className="qa-example-section"><div className="qa-section-heading"><h3>Worked example</h3><span>Read the reasoning before you practise</span></div><pre><code>{lesson.syntax}</code></pre><p>{lesson.example}</p></section>
          <section className="qa-practice-section"><div className="qa-section-heading"><h3>Your independent practice</h3><span>Complete this before the topic check</span></div><p>{lesson.practice}</p><button className={saved.practice?.[lesson.day] ? "qa-practice-done" : "qa-practice-button"} onClick={() => updateMap("practice", lesson.day, !saved.practice?.[lesson.day])} aria-pressed={!!saved.practice?.[lesson.day]}>{saved.practice?.[lesson.day] ? <><CheckCircle2 size={16}/> Practice completed</> : <><Check size={16}/> I completed this practice</>}</button><div className="qa-hint-wrap"><button className="qa-hint-toggle" aria-expanded={hintOpen} onClick={() => setHintOpen(open => !open)}><Lightbulb size={16}/>{hintOpen ? "Hide hint" : "Reveal a hint"}<ChevronDown size={15}/></button>{hintOpen && <p className="qa-hint-text">{lesson.hint}</p>}</div></section>

          <section className="qa-communication-section"><div className="qa-section-heading"><h3>Speak like a QA teammate</h3><span>30 minutes · every study day</span></div><div className="qa-communication-grid"><div><b>10 min · vocabulary</b><p>{lesson.vocabulary.length} terms to learn and use:</p><div className="qa-vocabulary-list">{lesson.vocabulary.map(word => <span key={word}>{word}</span>)}</div></div><div><b>10 min · technical speaking</b><p>{lesson.speak}</p></div><div><b>5 min · UK workplace role-play</b><p>{lesson.roleplay}</p></div><div><b>5 min · pronunciation & confidence</b><p>{lesson.pronunciation}</p></div></div></section>

          <section className="qa-tutor-strip"><span><Sparkles size={18}/></span><div><b>Want a patient explanation or code review?</b><p>Copy this lesson’s prompt into ChatGPT. It will ask before revealing help; ChatGPT availability follows your own plan and limits.</p></div><button className="outline-button" onClick={copyTutorPrompt}>{copied ? <Check size={15}/> : <Copy size={15}/>} {copied ? "Prompt copied" : "Copy tutor prompt"}</button><a href="https://chatgpt.com/" target="_blank" rel="noreferrer" aria-label="Open ChatGPT in a new tab">Open ChatGPT <ExternalLink size={13}/></a></section>

          <div className="qa-lesson-footer"><div><b>{saved.topicBest?.[lesson.day] ? `Best topic score: ${saved.topicBest[lesson.day]}%` : "Topic check · 10 questions"}</b><span>{saved.practice?.[lesson.day] ? "Practice marked complete. Pass with 8/10 to unlock the next topic." : "Finish your own practice before starting the knowledge check."}</span></div><button className="jade-button" disabled={!saved.practice?.[lesson.day]} onClick={() => startTopicQuiz(lesson.day)}>{passed(saved, lesson.day) ? "Retake topic check" : "Start topic check"} <ArrowRight size={15}/></button></div>
        </article>
      </div>

      <section className="qa-assessments-section"><div><span className="qa-small-label">CHECK YOUR RETENTION</span><h2>Weekly and subject assessments</h2><p>Topic checks gate each new day. Pass each 30-question subject assessment with 80% before the next subject unlocks. Weekly reviews have 20 questions and are formative.</p></div>
        <div className="qa-assessment-groups"><div className="qa-assessment-group"><h3>Weekly review</h3>{qaWeeks.map(week => { const ready = week.days.every(day => passed(saved, day)); const score = saved.weeklyScores?.[week.id]; return <button className="qa-assessment-row" key={week.id} disabled={!ready} onClick={() => startWeekQuiz(week)}><span><b>{week.title}</b><small>{ready ? score ? `Latest: ${score.percent}% · 20 questions` : "20 questions · unlocked" : `${week.days.filter(day => passed(saved, day)).length}/${week.days.length} topics passed`}</small></span>{ready ? <ArrowRight size={16}/> : <LockKeyhole size={14}/>}</button>; })}</div>
          <div className="qa-assessment-group"><h3>Subject assessment</h3>{qaSubjects.map(subject => { const ready = subject.days.every(day => passed(saved, day)); const score = saved.subjectScores?.[subject.id]; return <button className="qa-assessment-row" key={subject.id} disabled={!ready} onClick={() => startSubjectQuiz(subject)}><span><b>{subject.title}</b><small>{ready ? score ? `Latest: ${score.percent}% · ${score.passed ? "passed" : "retry needed"}` : "30 questions · pass with 24/30" : `${subject.days.filter(day => passed(saved, day)).length}/${subject.days.length} topics passed`}</small></span>{ready ? <ArrowRight size={16}/> : <LockKeyhole size={14}/>}</button>; })}</div>
          <div className="qa-final-assessment"><span><Trophy size={21}/></span><div><h3>Professional final · 60 questions</h3><p>{progress.qaCurriculum?.finalScore ? `Latest result: ${progress.qaCurriculum.finalScore.percent}%${progress.qaCurriculum.finalScore.passed ? " · passed" : " · 85% required"}` : "Mixed theory and judgement · pass with 51/60 (85%)."}</p>{allTopicsDone && !allSubjectsPassed && <small>Pass all five subject assessments to unlock the final.</small>}</div><button className="jade-button" disabled={!allTopicsDone || !allSubjectsPassed} onClick={startFinalQuiz}>{progress.qaCurriculum?.finalScore ? "Retake final" : "Start final"} <ArrowRight size={15}/></button></div>
        </div>
      </section>

      <section className="qa-competency-note"><BriefcaseBusiness size={19}/><p><strong>Experienced-level target, stated honestly.</strong> This curriculum assesses competencies expected of an experienced QA Automation Engineer. Completing 30 days does not automatically equal five years of professional experience; your portfolio and demonstrated judgement are the evidence.</p></section>
    </>}
  </section>;
}

