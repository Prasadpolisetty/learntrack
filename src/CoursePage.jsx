import { useEffect, useState } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronRight, Circle, Code2, Play, RotateCcw, Terminal } from "lucide-react";
import { courseLessons, practiceTables } from "./courseData";
import { getCourseDatabase, runCourseQuery } from "./sqlEngine";

function comparable(value) {
  return typeof value === "number" ? Math.round(value * 100) / 100 : value;
}

export default function CoursePage({ progress = {}, onComplete }) {
  const [activeId,setActiveId] = useState(courseLessons[0].id);
  const [query,setQuery] = useState(courseLessons[0].starterQuery);
  const [database,setDatabase] = useState(null);
  const [loading,setLoading] = useState(true);
  const [engineError,setEngineError] = useState("");
  const [queryError,setQueryError] = useState("");
  const [result,setResult] = useState(null);
  const [passed,setPassed] = useState(false);
  const [showSolution,setShowSolution] = useState(false);
  const [running,setRunning] = useState(false);

  const lesson = courseLessons.find(item=>item.id===activeId)||courseLessons[0];
  const completed = progress.course||{};
  const completedCount = courseLessons.filter(item=>completed[item.id]).length;
  const percent = Math.round(completedCount/courseLessons.length*100);

  useEffect(()=>{
    let active=true;
    getCourseDatabase().then(db=>{if(active){setDatabase(db);setLoading(false);}})
      .catch(error=>{if(active){setEngineError(error.message||"The SQL practice engine could not start.");setLoading(false);}});
    return ()=>{active=false;};
  },[]);

  const chooseLesson = item => {
    setActiveId(item.id);setQuery(item.starterQuery);setResult(null);setQueryError("");setPassed(false);setShowSolution(false);
  };

  const runChallenge = () => {
    if(!database)return;
    setRunning(true);setQueryError("");setPassed(false);
    try{
      const output=runCourseQuery(database,query);
      setResult(output);
      const rows=output.values.map(row=>row.map(comparable));
      const expected=lesson.expectedRows.map(row=>row.map(comparable));
      const isCorrect=JSON.stringify(output.columns)===JSON.stringify(lesson.expectedColumns)&&JSON.stringify(rows)===JSON.stringify(expected);
      setPassed(isCorrect);
      if(isCorrect)onComplete?.(lesson.id,true);
    }catch(error){setResult(null);setQueryError(error.message||"Check the query and try again.");}
    finally{setRunning(false);}
  };

  return <section className="page-section course-page">
    <div className="page-intro course-intro">
      <span className="eyebrow">LEARN SQL BY DOING</span>
      <h1>From first query<br/><span>to advanced analysis.</span></h1>
      <p>An end-to-end SQL course that moves from essential query skills into business analytics, CTEs and advanced window functions. Practice in the live SQL playground; no DataCamp account is needed.</p>
    </div>
    <div className="course-summary glass-panel">
      <div className="course-summary-copy"><span className="eyebrow">ASSOCIATE DATA ANALYST · SQL</span><strong>{completedCount} of {courseLessons.length} lessons complete</strong><span>Foundations through advanced analytics · {practiceTables.length} sample tables · about 7 hours</span></div>
      <div className="course-summary-meter"><b>{percent}%</b><div className="progress-line"><span style={{width:percent+"%"}}/></div></div>
    </div>
    <div className="course-workspace">
      <aside className="course-sidebar glass-panel" aria-label="Course lessons">
        <div className="course-sidebar-head"><span className="eyebrow">COURSE CONTENT</span><b>{courseLessons.length} lessons</b></div>
        <div className="course-lesson-list">
          {courseLessons.map((item,index)=><button key={item.id} className={activeId===item.id?"course-lesson-link course-lesson-active":"course-lesson-link"} onClick={()=>chooseLesson(item)}>
            <span className={completed[item.id]?"course-lesson-check course-lesson-done":"course-lesson-check"}>{completed[item.id]?<Check size={13}/>:<Circle size={12}/>}</span>
            <span className="course-lesson-copy"><small>{String(index+1).padStart(2,"0")} · {item.level.toUpperCase()} · {item.time.toUpperCase()}</small><strong>{item.title}</strong></span>
            {activeId===item.id&&<ChevronRight size={15}/>}
          </button>)}
        </div>
      </aside>
      <article className="course-lesson-panel glass-panel">
        <div className="course-lesson-heading"><div><span className="course-level">{lesson.level}</span><span className="course-time">{lesson.time}</span></div><span className="course-index">LESSON {String(courseLessons.indexOf(lesson)+1).padStart(2,"0")} / {courseLessons.length}</span></div>
        <h2>{lesson.title}</h2>
        <p className="course-objective"><b>In this lesson</b>{lesson.objective}</p>
        <div className="course-explanation"><p>{lesson.explanation}</p></div>
        <div className="course-example-label"><Code2 size={15}/> A SQL pattern to remember</div>
        <pre className="course-code"><code>{lesson.example}</code></pre>
        <div className="practice-heading"><span><Terminal size={16}/> YOUR PRACTICE</span><button className="course-reset-query" onClick={()=>{setQuery(lesson.starterQuery);setQueryError("");setResult(null);setPassed(false);}}><RotateCcw size={13}/> Reset</button></div>
        <p className="course-challenge">{lesson.challenge}</p>
        <label className="sql-editor-label" htmlFor="sql-practice-editor">Write a query</label>
        <textarea id="sql-practice-editor" className="sql-editor" spellCheck="false" autoCapitalize="off" autoCorrect="off" value={query} onChange={e=>{setQuery(e.target.value);setPassed(false);}} aria-label="SQL query editor"/>
        <div className="sql-editor-footer"><span>SQLite · SELECT-only playground</span><button className="jade-button sql-run-button" onClick={runChallenge} disabled={loading||running||!!engineError}><Play size={14}/>{loading?"Starting…":running?"Running…":"Run query"}</button></div>
        <div className="practice-tables"><b>Available tables</b>{practiceTables.map(table=><span key={table.name}><code>{table.name}</code> — {table.description}</span>)}</div>
        {engineError&&<p className="sql-feedback sql-feedback-error" role="alert">{engineError}</p>}
        {queryError&&<p className="sql-feedback sql-feedback-error" role="alert">{queryError}</p>}
        {passed&&<p className="sql-feedback sql-feedback-success" role="status"><CheckCircle2 size={16}/> Correct. This lesson is marked complete.</p>}
        {result&&!passed&&<p className="sql-feedback" role="status">Query ran and returned {result.values.length} row{result.values.length===1?"":"s"}. Compare the result with the challenge and adjust your query.</p>}
        {result&&result.columns.length>0&&<div className="sql-result-wrap"><table className="sql-result-table"><thead><tr>{result.columns.map(column=><th key={column}>{column}</th>)}</tr></thead><tbody>{result.values.map((row,rowIndex)=><tr key={rowIndex}>{row.map((value,columnIndex)=><td key={columnIndex}>{value===null?"NULL":String(value)}</td>)}</tr>)}</tbody></table></div>}
        <div className="course-hint-row"><span><b>Need a nudge?</b> {lesson.hint}</span><button className="text-action" onClick={()=>setShowSolution(value=>!value)}>{showSolution?"Hide solution":"Show solution"} <ArrowRight size={13}/></button></div>
        {showSolution&&<pre className="course-solution"><code>{lesson.solution}</code></pre>}
        {completed[lesson.id]&&<div className="course-completed-note"><CheckCircle2 size={15}/> Completed lesson · progress is saved with your LearnTrack account when signed in.</div>}
      </article>
    </div>
    <div className="course-bottom-note"><span><CheckCircle2 size={18}/></span><p><b>Built to teach, not to gate.</b> Every lesson, example dataset and practice challenge is included here. The DataCamp track remains optional if you want their separate course and certification.</p></div>
  </section>;
}
