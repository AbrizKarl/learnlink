import { useState } from "react";

function Shell({ title, sub, children }) {
  return (
    <div className="auth">
      <div className="logo" style={{ fontSize: "1.8em" }}>LearnLink</div>
      <p className="mut">Grade 6 English • Cause and Effect</p>
      <div className="card" style={{ marginTop: 16 }}><h2>{title}</h2><p className="mut">{sub}</p>{children}</div>
    </div>
  );
}
const Roles = ({ role, setRole }) => (
  <div className="seg" style={{ margin: "10px 0" }}>
    {["student", "teacher"].map(r => (
      <button key={r} className={"opt" + (role === r ? " sel" : "")} onClick={() => setRole(r)}>{r[0].toUpperCase() + r.slice(1)}</button>
    ))}
  </div>
);

export function Login({ go, signIn }) {
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("alex.cruz@school.edu");
  const [pw, setPw] = useState("password1");
  const submit = () => email && pw && signIn({ role, name: role === "teacher" ? "Ms. Reyes" : "Alex Cruz" });
  return (
    <Shell title="Welcome back" sub="Sign in to your LearnLink account.">
      <label htmlFor="em">Email</label><input id="em" type="email" value={email} onChange={e => setEmail(e.target.value)} />
      <label htmlFor="pw">Password</label><input id="pw" type="password" value={pw} onChange={e => setPw(e.target.value)} />
      <p><button className="link" onClick={() => go("reset")}>Forgot password?</button></p>
      <Roles role={role} setRole={setRole} />
      <button className="btn w" onClick={submit}>Log in</button>
      <p className="mut" style={{ marginTop: 14 }}>New to LearnLink?</p>
      <button className="btn s w" onClick={() => go("register")}>Create an account</button>
    </Shell>
  );
}

export function Register({ go, signIn }) {
  const [role, setRole] = useState("student");
  const [f, setF] = useState({ name: "", email: "", pw: "", pc: "" });
  const [err, setErr] = useState("");
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const submit = () => {
    if (!f.name || !f.email || f.pw.length < 8 || f.pw !== f.pc)
      return setErr("Fill in every field. Use a password of at least 8 characters that matches the confirmation.");
    signIn({ role, name: f.name });
  };
  return (
    <Shell title="Create your account" sub="Choose your role to get started.">
      <Roles role={role} setRole={setRole} />
      <label htmlFor="fn">Full name</label><input id="fn" value={f.name} onChange={set("name")} />
      <label htmlFor="em">Email</label><input id="em" type="email" value={f.email} onChange={set("email")} />
      <label htmlFor="pw">Password</label><input id="pw" type="password" value={f.pw} onChange={set("pw")} placeholder="At least 8 characters" />
      <label htmlFor="pc">Confirm password</label><input id="pc" type="password" value={f.pc} onChange={set("pc")} />
      {err && <p className="fb wrong">{err}</p>}<br />
      <button className="btn w" onClick={submit}>Create account</button>
      <p><button className="link" onClick={() => go("login")}>Already have an account? Log in</button></p>
    </Shell>
  );
}

export function Reset({ go }) {
  const [sent, setSent] = useState(false);
  return (
    <Shell title="Forgot your password?" sub="Enter your email and we'll send a link to choose a new password.">
      <label htmlFor="em">Email</label><input id="em" type="email" placeholder="you@school.edu" /><br />
      {sent && <p className="fb good">Reset link sent. Check your inbox and spam folder.</p>}
      <button className="btn w" onClick={() => setSent(true)}>Send reset link</button>
      <p><button className="link" onClick={() => go("login")}>Back to log in</button></p>
    </Shell>
  );
}
