import { useState } from "react";
import { LESSONS, QS } from "../data";
import { Bar, Stat } from "../ui";

const doneCount = LESSONS.filter(l => l[2] === "d").length;
const pct = Math.round(doneCount / LESSONS.length * 100);
const SCORES = [["Cause and Effect", "Oct 5", 80], ["Signal words", "Oct 3", 90], ["Spot the cause", "Oct 1", 70]];

export function Home({ user, go }) {
  return (<>
    <h1>Hi, {user.name.split(" ")[0]}!</h1>
    <p className="mut">Your Grade 6 English learning progress.</p>
    <div className="card"><h2>Overall lesson completion</h2><p className="mut">{pct}% • {doneCount} of 6 lessons</p><Bar p={pct} /></div>
    <div className="grid"><Stat label="Lessons completed" value={`${doneCount} / 6`} /><Stat label="Quiz accuracy" value="80%" /><Stat label="Quizzes taken" value="3" /></div>
    <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
      <div className="card"><div className="mut">Up next • Lesson 5</div><h2>Cause and Effect</h2>
        <p>Connect the reason something happens with its result.</p><br />
        <button className="btn w" onClick={() => go("lesson")}>Continue learning</button></div>
      <div className="card"><h2>Recent quiz scores</h2>
        {SCORES.map(([n, d, s]) => <div className="row" key={n}><div>{n}<div className="mut">{d}, 2026</div></div><b>{s / 10} / 10 • {s}%</b></div>)}</div>
    </div>
    <div className="card"><h2>Announcements</h2>
      <div className="row"><div><b>Quiz on Friday</b><div className="mut">Ms. Reyes • Review signal words.</div></div><span className="tag">New</span></div></div>
  </>);
}

export function Lessons({ go }) {
  const label = { d: "Done", c: "Continue", n: "Not started" };
  return (<>
    <h1>English lessons</h1><p className="mut">Grade 6 • Unit 1: Cause and Effect</p>
    <p className="mut">{doneCount} of 6 lessons completed • {pct}%</p><Bar p={pct} /><br />
    <div className="card">{LESSONS.map((l, i) => (
      <div className="row" key={l[0]}>
        <button className="link" style={{ textDecoration: "none", fontSize: "1em", fontWeight: 800 }} onClick={() => go("lesson")}>
          {l[0]}<div className="mut" style={{ fontWeight: 400 }}>{l[1]} min • Lesson {i + 1}</div></button>
        <span className="tag">{label[l[2]]}</span>
      </div>))}</div>
    <button className="btn w" onClick={() => go("lesson")}>Continue lesson</button>
  </>);
}

export function Lesson({ go }) {
  return (<>
    <h1>Cause and Effect</h1><p className="mut">Lesson 5 of 6 • Grade 6 English • 12 min</p>
    <div className="card"><h2>Why did it happen?</h2>
      <p>A cause is why something happens. An effect is what happens as a result.</p>
      <p>Words like <b>because</b>, <b>so</b>, and <b>as a result</b> help us connect the two ideas.</p></div>
    <div className="card"><div className="mut">Example</div><h2>It rained heavily, so the game was canceled.</h2>
      <div className="ex"><div><b>Cause • Why?</b><p>It rained heavily.</p></div><div><b>Effect • What happened?</b><p>The game was canceled.</p></div></div></div>
    <div className="card"><h2>Think about it</h2>
      <p>Mia studied every night, so she did well on her test. What is the cause? What is the effect?</p>
      <p className="mut">Hint: Ask "why?" first, then "what happened?"</p></div>
    <button className="btn" onClick={() => go("quiz")}>Take quiz</button>{" "}
    <button className="btn s" onClick={() => go("lessons")}>Back to lessons</button>
  </>);
}

export function Quiz({ go }) {
  const [i, setI] = useState(0), [sel, setSel] = useState(null), [done, setDone] = useState(false), [score, setScore] = useState(0);
  const restart = () => { setI(0); setSel(null); setDone(false); setScore(0); };
  if (i >= QS.length) {
    const p = Math.round(score / QS.length * 100);
    return (<><h1>Quiz result</h1><div className="card"><div className="big">{score} / {QS.length}</div>
      <p>{p >= 75 ? "Great work! You understand cause and effect." : "Good try. Review the lesson and retake the quiz."}</p><Bar p={p} /><br />
      <button className="btn" onClick={restart}>Retake quiz</button>{" "}<button className="btn s" onClick={() => go("home")}>Back to home</button></div></>);
  }
  const q = QS[i];
  const check = () => { setDone(true); if (sel === q.a) setScore(score + 1); };
  const next = () => { setI(i + 1); setSel(null); setDone(false); };
  const cls = k => "opt " + (done ? (k === q.a ? "good" : k === sel ? "wrong" : "") : k === sel ? "sel" : "");
  return (<>
    <h1>Cause and Effect quiz</h1><p className="mut">Choose one answer, then check it.</p>
    <p className="mut">Question {i + 1} of {QS.length}</p><Bar p={i / QS.length * 100} />
    <div className="card"><h2>{q.q}</h2>
      {q.o.map((o, k) => <button key={k} className={cls(k)} disabled={done} onClick={() => setSel(k)}>{"ABC"[k]}. {o}</button>)}
      {done ? (<><div className={"fb " + (sel === q.a ? "good" : "wrong")}>{sel === q.a ? "Correct!" : "Not quite."} {q.e}</div><br />
        <button className="btn" onClick={next}>{i === QS.length - 1 ? "See result" : "Next question"}</button></>)
        : (<><br /><button className="btn w" disabled={sel === null} onClick={check}>Check answer</button></>)}
    </div>
  </>);
}

export function Progress() {
  return (<>
    <h1>Your progress</h1>
    <div className="card"><h2>Lesson completion</h2><Bar p={pct} /><p className="mut">{pct}% • {doneCount} of 6 lessons</p></div>
    <div className="card"><h2>Quiz history</h2><table><thead><tr><th>Quiz</th><th>Date</th><th>Score</th></tr></thead>
      <tbody>{SCORES.map(([n, d, s]) => <tr key={n}><td>{n}</td><td>{d}</td><td>{s / 10} / 10</td></tr>)}</tbody></table></div>
  </>);
}

export function Profile({ user, logout }) {
  return (<>
    <h1>Profile</h1>
    <div className="card"><b>{user.name}</b><p className="mut">{user.role} • Riverside Elementary, Section 6-A</p></div>
    <div className="card"><h2>Accessibility</h2>
      <label htmlFor="th">Theme</label>
      <select id="th" onChange={e => (document.documentElement.dataset.theme = e.target.value)}><option value="light">Light</option><option value="dark">Dark</option></select>
      <label htmlFor="ts">Text size</label>
      <select id="ts" onChange={e => document.documentElement.style.setProperty("--fs", e.target.value)}>
        <option value="16px">Medium</option><option value="14px">Small</option><option value="19px">Large</option></select></div>
    <button className="btn s" onClick={logout}>Log out</button>
  </>);
}
