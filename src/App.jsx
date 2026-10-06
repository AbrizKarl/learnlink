import { useState } from "react";
import { NAV } from "./data";
import { Login, Register, Reset } from "./pages/Auth";
import { Home, Lessons, Lesson, Quiz, Progress, Profile } from "./pages/Student";
import { Panel, StudentDetail, Perf, EditLesson } from "./pages/Teacher";

export default function App() {
  const [view, setView] = useState("login");
  const [user, setUser] = useState(null);
  const [stu, setStu] = useState(0);
  const go = v => { setView(v); window.scrollTo(0, 0); };
  const signIn = u => { setUser(u); go(u.role === "teacher" ? "panel" : "home"); };
  const logout = () => { setUser(null); go("login"); };

  if (!user) {
    const A = { login: Login, register: Register, reset: Reset }[view] || Login;
    return <A go={go} signIn={signIn} />;
  }
  const pages = {
    home: <Home user={user} go={go} />, lessons: <Lessons go={go} />, lesson: <Lesson go={go} />,
    quiz: <Quiz go={go} />, progress: <Progress />, profile: <Profile user={user} logout={logout} />,
    panel: <Panel go={go} pick={setStu} />, student: <StudentDetail i={stu} go={go} />,
    perf: <Perf />, edit: <EditLesson />
  };
  const active = { lesson: "lessons", student: "panel" }[view] || view;
  return (
    <div id="app">
      <nav aria-label="Main">
        <div className="logo">LearnLink</div>
        <div className="mut" style={{ marginBottom: 14 }}>Grade 6 • English</div>
        {NAV[user.role].map(([id, label, icon]) => (
          <button key={id} className={active === id ? "on" : ""} onClick={() => go(id)}>
            <span aria-hidden="true">{icon}</span>{label}
          </button>
        ))}
        <div className="who"><b>{user.name}</b><div className="mut">{user.role} • Section 6-A</div></div>
      </nav>
      <main>{pages[view]}</main>
    </div>
  );
}
