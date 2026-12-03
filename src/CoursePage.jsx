import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight, Circle, Code2, Lightbulb, Play, RotateCcw, Sparkles, Terminal, Trophy, Zap } from "lucide-react";
import { courseLessons, practiceTables } from "./courseData";
import { getCourseDatabase, runCourseQuery } from "./sqlEngine";

const HINT_COST = 20;
const SOLUTION_COST = 45;
const LESSON_REWARD = 100;
const LEVEL_SIZE = 250;
const INITIAL_GAME = { xp: 100, totalXp: 100, hintsRevealed: {}, lessonsWon: 0 };
const levelNames = ["Query Rookie", "Data Scout", "SQL Sleuth", "Insight Builder", "Query Architect", "Analytics Pro"];
const courseUnits = [
  {title:"Query foundations", subtitle:"Choose, filter and shape rows", ids:["select-basics","filter-rows","conditions","sort-limit","expressions"]},
  {title:"Summarize and connect", subtitle:"Aggregate metrics and join tables", ids:["aggregates","group-by","conditional-aggregation","inner-joins","left-joins","case-when"]},
  {title:"Analyze with SQL", subtitle:"Subqueries, CTEs, windows and trends", ids:["subqueries","ctes","date-analysis","window-functions","running-totals","period-over-period"]},
  {title:"Portfolio capstone", subtitle:"Answer a business question end to end", ids:["capstone"]}
];

const lessonGuide = {
  "select-basics": ["SELECT chooses the columns to return; FROM names the table that contains them.", "SELECT column_a, column_b\nFROM table_name\nORDER BY column_a;"],
  "filter-rows": ["WHERE keeps only rows whose condition is true. It runs before grouping and sorting.", "SELECT column_list\nFROM table_name\nWHERE condition;"],
  conditions: ["AND, OR, IN and LIKE let you combine conditions and match sets or text patterns.", "WHERE condition_a AND condition_b\nWHERE value IN ('a', 'b')\nWHERE text_column LIKE 'prefix%';"],
  "sort-limit": ["ORDER BY arranges result rows; LIMIT caps how many rows you return. Add a tie-breaker for stable results.", "SELECT column_list\nFROM table_name\nORDER BY sort_column DESC, id\nLIMIT row_count;"],
  expressions: ["An expression calculates a value from each row. AS gives the result a clear column name.", "SELECT expression AS alias\nFROM table_name;"],
  aggregates: ["Aggregate functions summarize many rows into a value, such as COUNT, SUM or AVG.", "SELECT COUNT(*) AS row_count,\n       ROUND(AVG(value_column), 2) AS average\nFROM table_name\nWHERE condition;"],
  "group-by": ["GROUP BY makes one group per shared value. HAVING filters those groups after their metrics are calculated.", "SELECT group_column, SUM(value_column) AS total\nFROM table_name\nWHERE row_condition\nGROUP BY group_column\nHAVING SUM(value_column) > threshold;"],
  "inner-joins": ["An INNER JOIN combines rows that match a key on both sides. Qualify column names when tables share names.", "SELECT a.column, b.column\nFROM table_a AS a\nINNER JOIN table_b AS b ON b.key = a.key;"],
  "left-joins": ["A LEFT JOIN preserves every row from the left table. Unmatched right-side columns become NULL.", "SELECT a.column, COUNT(b.id) AS matches\nFROM table_a AS a\nLEFT JOIN table_b AS b ON b.key = a.key\nGROUP BY a.key, a.column;"],
  "case-when": ["CASE checks conditions in order and returns the first matching result. ELSE handles values that match none.", "CASE\n  WHEN condition_1 THEN result_1\n  WHEN condition_2 THEN result_2\n  ELSE fallback\nEND AS label"],
  subqueries: ["A subquery is a query nested inside another query. A scalar subquery can provide a benchmark such as an average.", "SELECT columns\nFROM table_name\nWHERE value_column > (\n  SELECT AVG(value_column) FROM table_name\n);"],
  ctes: ["A CTE gives an intermediate result a temporary name so later steps can reuse it and stay readable.", "WITH named_step AS (\n  SELECT columns\n  FROM table_name\n  WHERE condition\n)\nSELECT columns\nFROM named_step;"],
  "window-functions": ["Window functions calculate across related rows while preserving each row. PARTITION BY restarts a calculation for each group.", "FUNCTION() OVER (\n  PARTITION BY group_column\n  ORDER BY sort_column\n)"],
  "date-analysis": ["SQLite's strftime turns ISO date text into useful periods such as year-month for grouping and trends.", "strftime('%Y-%m', date_column) AS month\n-- then GROUP BY month and ORDER BY month"],
  "conditional-aggregation": ["Conditional aggregation puts several filtered metrics in one summary row by combining CASE with COUNT or SUM.", "COUNT(CASE WHEN condition THEN 1 END) AS matching_rows\nSUM(CASE WHEN condition THEN amount ELSE 0 END) AS matching_total"],
  "running-totals": ["A window frame defines which ordered rows feed a calculation. An unbounded-to-current frame creates a cumulative total.", "SUM(value) OVER (\n  ORDER BY sort_column\n  ROWS BETWEEN UNBOUNDED PRECEDING\n  AND CURRENT ROW\n) AS running_total"],
  "period-over-period": ["LAG reads a value from an earlier row in the ordered window, making it useful for period-over-period comparisons.", "LAG(value, 1) OVER (ORDER BY period) AS previous_value\nvalue - LAG(value, 1) OVER (ORDER BY period) AS change"],
  capstone: ["A business query is a sequence of choices: define the metric, filter the right rows, join at the right grain, aggregate, then sort.", "WITH scoped_rows AS (\n  SELECT keys, metric\n  FROM source_tables\n  WHERE business_rule\n)\nSELECT key, SUM(metric) AS result\nFROM scoped_rows\nGROUP BY key\nORDER BY result DESC\nLIMIT 2;"],
};

function comparable(value) {
  return typeof value === "number" ? Math.round(value * 100) / 100 : value;
}

function normalizeGame(saved = {}) {
  return {...INITIAL_GAME,...saved,hintsRevealed:{...INITIAL_GAME.hintsRevealed,...saved.hintsRevealed},solutionsRevealed:{...saved.solutionsRevealed}};
}

export default function CoursePage({ progress = {}, onComplete, onGameUpdate }) {
  const [activeId,setActiveId] = useState(courseLessons[0].id);
  const [query,setQuery] = useState(courseLessons[0].starterQuery);
  const [database,setDatabase] = useState(null);
  const [loading,setLoading] = useState(true);
  const [engineError,setEngineError] = useState("");
  const [queryError,setQueryError] = useState("");
  const [result,setResult] = useState(null);
  const [exampleResult,setExampleResult] = useState(null);
  const [exampleError,setExampleError] = useState("");
  const [passed,setPassed] = useState(false);
  const [running,setRunning] = useState(false);
  const [hintMessage,setHintMessage] = useState("");
  const [game,setGame] = useState(()=>normalizeGame(progress.courseGame));

  const lesson = courseLessons.find(item=>item.id===activeId)||courseLessons[0];
  const completed = progress.course||{};
  const completedCount = courseLessons.filter(item=>completed[item.id]).length;
  const percent = Math.round(completedCount/courseLessons.length*100);
  const lessonIndex = courseLessons.indexOf(lesson);
  const unitIndex = courseUnits.findIndex(unit=>unit.ids.includes(lesson.id));
  const unit = courseUnits[unitIndex]||courseUnits[0];
  const hints = Array.isArray(lesson.hints) ? lesson.hints : lesson.hint ? [lesson.hint] : [];
  const revealedHints = Math.min(game.hintsRevealed?.[lesson.id]||0,hints.length);
  const level = Math.floor(game.totalXp/LEVEL_SIZE)+1;
  const levelName = levelNames[Math.min(level-1,levelNames.length-1)];
  const levelProgress = level >= levelNames.length ? 100 : Math.round((game.totalXp%LEVEL_SIZE)/LEVEL_SIZE*100);
  const nextLesson = courseLessons[lessonIndex+1];
  const syntaxGuide = lessonGuide[lesson.id]||[lesson.objective,lesson.example];

  useEffect(()=>{
    setGame(normalizeGame(progress.courseGame));
  },[progress.courseGame]);

  useEffect(()=>{
    let active=true;
    getCourseDatabase().then(db=>{if(active){setDatabase(db);setLoading(false);}})
      .catch(error=>{if(active){setEngineError(error.message||"The SQL practice engine could not start.");setLoading(false);}});
    return ()=>{active=false;};
  },[]);

  const saveGame = next => {
    setGame(next);
    onGameUpdate?.(next);
  };

  const chooseLesson = item => {
    setActiveId(item.id);setQuery(item.starterQuery);setResult(null);setExampleResult(null);setExampleError("");setQueryError("");setPassed(false);setHintMessage("");
  };

  const runExample = () => {
    if(!database)return;
    setExampleError("");
    try{setExampleResult(runCourseQuery(database,lesson.example));}
    catch(error){setExampleResult(null);setExampleError(error.message||"This example could not run.");}
  };

  const revealHint = () => {
    if(revealedHints>=hints.length)return;
    if(game.xp<HINT_COST){setHintMessage("You need more XP for another hint. Solve the quest to earn XP, then come back.");return;}
    const next={...game,xp:game.xp-HINT_COST,hintsRevealed:{...game.hintsRevealed,[lesson.id]:revealedHints+1}};
    saveGame(next);setHintMessage(`Hint ${revealedHints+1} unlocked · −${HINT_COST} XP`);
  };

  const revealSolution = () => {
    if(game.xp<SOLUTION_COST){setHintMessage("You need more XP to reveal the full solution. Try a hint or solve the quest first.");return;}
    const next={...game,xp:game.xp-SOLUTION_COST,solutionsRevealed:{...game.solutionsRevealed,[lesson.id]:true}};
    saveGame(next);setHintMessage(`Solution unlocked · −${SOLUTION_COST} XP`);
  };

  const runChallenge = () => {
    if(!database)return;
    setRunning(true);setQueryError("");setPassed(false);setHintMessage("");
    try{
      const output=runCourseQuery(database,query);
      setResult(output);
      const rows=output.values.map(row=>row.map(comparable));
      const expected=lesson.expectedRows.map(row=>row.map(comparable));
      const isCorrect=JSON.stringify(output.columns)===JSON.stringify(lesson.expectedColumns)&&JSON.stringify(rows)===JSON.stringify(expected);
      setPassed(isCorrect);
      if(isCorrect&&!completed[lesson.id]){
        const lessonHints=game.hintsRevealed?.[lesson.id]||0;
        const solutionUsed=!!game.solutionsRevealed?.[lesson.id];
        const reward=Math.max(10,LESSON_REWARD-lessonHints*20-(solutionUsed?65:0));
        const next={...game,xp:game.xp+reward,totalXp:game.totalXp+reward,lessonsWon:game.lessonsWon+1};
        saveGame(next);onComplete?.(lesson.id,true);
        setHintMessage(`Quest complete · +${reward} XP${lessonHints?` · ${lessonHints} hint${lessonHints===1?"":"s"} used`:solutionUsed?" · solution used":" · clean solve bonus"}`);
      }
    }catch(error){setResult(null);setQueryError(error.message||"Check the query and try again.");}
    finally{setRunning(false);}
  };

  return <section className="page-section course-page">
    <div className="page-intro course-intro course-quest-intro">
      <div className="course-title-mark"><span className="course-title-emblem"><Zap size={17}/></span><span>SQL QUEST <i/> ASSOCIATE DATA ANALYST</span></div>
      <h1>Build your SQL skills.<br/><span>Level up by doing.</span></h1>
      <p>Learn the idea, study the syntax, and run a worked example to see its result. Then apply the same skill to a different challenge, with optional XP-cost hints when you need them.</p>
    </div>

    <section className="course-game-hud" aria-label="Your SQL quest stats">
      <div className="course-rank-block"><span className="course-rank-icon"><Trophy size={18}/></span><div><small>YOUR RANK</small><strong>Level {level} · {levelName}</strong><span>{completedCount} of {courseLessons.length} quests complete</span></div></div>
      <div className="course-xp-block"><div className="course-xp-line"><span><Zap size={15}/> XP BANK</span><b>{game.xp} XP</b></div><div className="course-xp-track"><span style={{width:levelProgress+"%"}}/></div><small>{game.totalXp} total XP · {level>=levelNames.length?"Max rank reached":`${LEVEL_SIZE-(game.totalXp%LEVEL_SIZE)} XP to next level`}</small></div>
      <div className="course-hud-stat"><span className="course-hud-stat-icon"><CheckCircle2 size={17}/></span><div><small>QUESTS WON</small><strong>{completedCount}<span> / {courseLessons.length}</span></strong></div></div>
      <div className="course-hud-note"><Sparkles size={16}/><span>Clean solve: <b>+{LESSON_REWARD} XP</b><br/>Hint: <b>−{HINT_COST} XP</b></span></div>
    </section>

    <div className="course-workspace">
      <aside className="course-sidebar glass-panel" aria-label="SQL quest map">
        <div className="course-sidebar-head"><div><span className="course-side-title">QUEST MAP</span><small>Pick a lesson to play</small></div><b>{courseLessons.length}</b></div>
        <div className="course-unit-stack">
          {courseUnits.map((chapter,chapterIndex)=>{
            const lessons=courseLessons.filter(item=>chapter.ids.includes(item.id));
            const done=lessons.filter(item=>completed[item.id]).length;
            return <section className="course-unit" key={chapter.title}>
              <div className="course-unit-heading"><div><small>UNIT {String(chapterIndex+1).padStart(2,"0")}</small><strong>{chapter.title}</strong><span>{chapter.subtitle}</span></div><b>{done}/{lessons.length}</b></div>
              <div className="course-lesson-list">
                {lessons.map(item=>{const index=courseLessons.indexOf(item);return <button key={item.id} className={activeId===item.id?"course-lesson-link course-lesson-active":"course-lesson-link"} onClick={()=>chooseLesson(item)} aria-current={activeId===item.id?"step":undefined}>
                  <span className={completed[item.id]?"course-lesson-check course-lesson-done":"course-lesson-check"}>{completed[item.id]?<Check size={13}/>:<span>{String(index+1).padStart(2,"0")}</span>}</span>
                  <span className="course-lesson-copy"><small>{item.level.toUpperCase()} · {item.time.toUpperCase()}</small><strong>{item.title}</strong></span>
                  {activeId===item.id&&<ChevronRight size={15}/>}
                </button>;})}
              </div>
            </section>;
          })}
        </div>
      </aside>

      <article className="course-lesson-panel glass-panel">
        <div className="course-lesson-heading"><div><span className="course-level">{lesson.level}</span><span className="course-time">{lesson.time}</span></div><span className="course-index">QUEST {String(lessonIndex+1).padStart(2,"0")} / {courseLessons.length}</span></div>
        <div className="course-quest-heading"><div><span className="course-quest-overline"><BookOpen size={14}/> UNIT {String(unitIndex+1).padStart(2,"0")} · {unit.title.toUpperCase()}</span><h2>{lesson.title}</h2></div>{completed[lesson.id]&&<span className="course-won-badge"><CheckCircle2 size={14}/> WON</span>}</div>
        <p className="course-objective"><b>MISSION</b>{lesson.objective}</p>

        <div className="course-learning-grid">
          <section className="course-learning-block"><h3>Definition</h3><p>{syntaxGuide[0]}</p></section>
          <section className="course-learning-block course-syntax-block"><h3><Code2 size={14}/> Syntax</h3><pre className="course-code"><code>{syntaxGuide[1]}</code></pre></section>
        </div>
        <div className="course-example-section"><div className="course-example-head"><div className="course-example-label"><Terminal size={14}/> WORKED EXAMPLE</div><button className="course-example-run" onClick={runExample} disabled={loading||!!engineError}><Play size={13}/>{exampleResult?"Run again":"Run example"}</button></div><pre className="course-code"><code>{lesson.example}</code></pre><p>{lesson.explanation}</p>
          {exampleError&&<p className="sql-feedback sql-feedback-error" role="alert">{exampleError}</p>}
          {exampleResult&&<div className="course-example-output"><span>EXAMPLE RESULT · {exampleResult.values.length} ROW{exampleResult.values.length===1?"":"S"}</span>{exampleResult.columns.length?<ResultTable result={exampleResult}/>:<p>This example returned no rows.</p>}</div>}
        </div>

        <div className="course-practice-divider"><span>YOUR TURN</span><i/></div>
        <div className="practice-heading"><span><Terminal size={16}/> PRACTICE QUEST</span><button className="course-reset-query" onClick={()=>{setQuery(lesson.starterQuery);setQueryError("");setResult(null);setPassed(false);}}><RotateCcw size={13}/> Reset query</button></div>
        <p className="course-challenge">{lesson.challenge}</p>
        <div className="course-query-meta"><span>SQLITE PRACTICE DATABASE</span><span>Earn <b>+{LESSON_REWARD} XP</b> for a clean solve</span></div>
        <label className="sql-editor-label" htmlFor="sql-practice-editor">Write your query</label>
        <textarea id="sql-practice-editor" className="sql-editor" spellCheck="false" autoCapitalize="off" autoCorrect="off" value={query} onChange={e=>{setQuery(e.target.value);setPassed(false);}} aria-label="SQL query editor"/>
        <div className="sql-editor-footer"><span>SQLite · SELECT-only playground</span><button className="jade-button sql-run-button" onClick={runChallenge} disabled={loading||running||!!engineError}><Play size={14}/>{loading?"Loading quest…":running?"Checking…":"Run query"}</button></div>
        <div className="practice-tables"><b>Available tables</b>{practiceTables.map(table=><span key={table.name}><code>{table.name}</code> — {table.description}</span>)}</div>
        {engineError&&<p className="sql-feedback sql-feedback-error" role="alert">{engineError}</p>}
        {queryError&&<p className="sql-feedback sql-feedback-error" role="alert">{queryError}</p>}
        {passed&&<div className="sql-feedback sql-feedback-success course-feedback-success" role="status"><CheckCircle2 size={17}/><span><b>Quest complete!</b> {completed[lesson.id]?"You solved this lesson again.":"XP added to your bank."}</span>{nextLesson&&<button onClick={()=>chooseLesson(nextLesson)}>Next quest <ArrowRight size={14}/></button>}</div>}
        {result&&!passed&&<p className="sql-feedback" role="status">Query ran and returned {result.values.length} row{result.values.length===1?"":"s"}. Compare it with the mission and try another move.</p>}
        {result&&result.columns.length>0&&<ResultTable result={result}/>}

        <section className="course-hint-zone" aria-label="Hints and solution">
          <div className="course-hint-copy"><span className="course-hint-icon"><Lightbulb size={16}/></span><div><b>Need a clue?</b><p>Hints stay hidden until you unlock one. Each costs {HINT_COST} XP.</p></div></div>
          <button className="course-hint-button" onClick={revealHint} disabled={revealedHints>=hints.length||game.xp<HINT_COST} aria-label={revealedHints>=hints.length?"All hints revealed":"Reveal next hint for 20 XP"}>
            {revealedHints>=hints.length?"All hints unlocked":<><Lightbulb size={14}/>{revealedHints?"Reveal next hint":"Reveal hint"}<span>−{HINT_COST} XP</span></>}
          </button>
          {revealedHints>0&&<ol className="course-hint-list">{hints.slice(0,revealedHints).map((hint,index)=><li key={index}><span>CLUE {index+1}</span><p>{hint}</p></li>)}</ol>}
          <div className="course-solution-row"><span>Want the full query?</span>{game.solutionsRevealed?.[lesson.id]?<pre className="course-solution"><code>{lesson.solution}</code></pre>:<button className="course-solution-button" onClick={revealSolution} disabled={game.xp<SOLUTION_COST}><Zap size={13}/>{game.xp<SOLUTION_COST?`Need ${SOLUTION_COST} XP`:`Unlock solution · −${SOLUTION_COST} XP`}</button>}</div>
          {hintMessage&&<p className="course-hint-message" role="status">{hintMessage}</p>}
        </section>
        <div className="course-completed-note"><CheckCircle2 size={15}/>{completed[lesson.id]?"Quest progress is saved with your LearnTrack progress.":"Complete this quest to add it to your saved course progress."}</div>
      </article>
    </div>
    <div className="course-bottom-note"><span><Trophy size={18}/></span><p><b>Keep the streak going.</b> Each quest builds on the last, from useful filters to real-world business analysis. Your XP and completed lessons are saved with your LearnTrack progress.</p></div>
  </section>;
}

function ResultTable({result}){
  return <div className="sql-result-wrap"><table className="sql-result-table"><thead><tr>{result.columns.map(column=><th key={column}>{column}</th>)}</tr></thead><tbody>{result.values.map((row,rowIndex)=><tr key={rowIndex}>{row.map((value,columnIndex)=><td key={columnIndex}>{value===null?"NULL":String(value)}</td>)}</tr>)}</tbody></table></div>;
}

