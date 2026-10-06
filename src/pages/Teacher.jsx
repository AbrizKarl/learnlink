import { useState } from "react";
import { STUDENTS } from "../data";
import { Bar, Stat } from "../ui";

export function Panel({ go, pick }) {
  const [q, setQ] = useState("");
  const list = STUDENTS.filter(s => s[0].toLowerCase().includes(q.toLowerCase()));
  const avg = Math.round(STUDENTS.reduce((a, s) => a + s[2], 0) / STUDENTS.length);
  return (<>
    <h1>Class panel</h1><p className="mut">Section 6-A • Grade 6 English</p>
    <div className="grid"><Stat label="Students" value="6" /><Stat label="Lesson completion" value="67%" /><Stat label="Average quiz score" value={avg + "%"} /></div>
    <div className="card">
      <label htmlFor="sq" style={{ marginTop: 0 }}>Search student</label>
      <input id="sq" placeholder="Type a name" value={q} onChange={e => setQ(e.target.value)} />
      <table style={{ marginTop: 10 }}><thead><tr><th>Name</th><th>Lessons</th><th>Average</th><th></th></tr></thead>
        <tbody>{list.length ? list.map(s => (
          <tr key={s[0]}><td>{s[0]}</td><td>{s[1]} / 6</td><td>{s[2]}%</td>
            <td><button className="link" onClick={() => { pick(STUDENTS.indexOf(s)); go("student"); }}>View student</button></td></tr>))
          : <tr><td colSpan="4" className="mut">No student found.</td></tr>}</tbody></table>
    </div>
  </>);
}

export function StudentDetail({ i, go }) {
  const s = STUDENTS[i];
  return (<>
    <h1>{s[0]}</h1><p className="mut">Student detail • Section 6-A</p>
    <div className="grid"><Stat label="Lessons completed" value={`${s[1]} / 6`} /><Stat label="Average score" value={s[2] + "%"} /></div>
    <div className="card"><h2>Quiz history</h2><table><thead><tr><th>Quiz</th><th>Score</th></tr></thead>
      <tbody><tr><td>Cause and Effect</td><td>{s[2] / 10} / 10</td></tr><tr><td>Signal words</td><td>9 / 10</td></tr></tbody></table></div>
    <button className="btn s" onClick={() => go("panel")}>Back to class panel</button>
  </>);
}

export function Perf() {
  const d = [["Spot the cause", 77], ["Signal words", 85], ["Cause and Effect", 78]];
  return (<>
    <h1>Class performance</h1><p className="mut">Section 6-A • All 6 students</p>
    <div className="card"><h2>Average score by quiz</h2>
      {d.map(([n, v]) => <div key={n}><div className="mut">{n} • {v}%</div><Bar p={v} /></div>)}</div>
    <div className="card"><h2>Where to focus</h2>
      <p><b>Needs support:</b> Eli Ramos (60%), Carlo Lim (70%)</p>
      <p><b>Practice next:</b> Spot the cause. Revisit "why did it happen?" with short examples.</p></div>
  </>);
}

export function EditLesson() {
  const [msg, setMsg] = useState(""), [pub, setPub] = useState(false);
  return (<>
    <h1>Edit lesson</h1><p className="mut">Grade 6 English • Lesson 5 • {pub ? "Published" : "Draft"}</p>
    <div className="card">
      <label htmlFor="lt" style={{ marginTop: 0 }}>Lesson title</label><input id="lt" defaultValue="Cause and Effect" />
      <label htmlFor="lc">Content</label>
      <textarea id="lc" rows="6" defaultValue={"A cause is why something happens. An effect is what happens as a result.\n\nExample: It rained heavily, so the game was canceled."} />
      <label htmlFor="lk">PDF / video link</label><input id="lk" defaultValue="https://school.edu/english/lesson-5" /></div>
    {msg && <p className="fb good">{msg}</p>}
    <button className="btn s" onClick={() => setMsg("Saved as draft.")}>Save</button>{" "}
    <button className="btn" onClick={() => { setPub(true); setMsg("Published. Students can now see this lesson."); }}>Publish</button>
  </>);
}
