import { useCallback, useEffect, useState, FormEvent, ReactNode } from "react";
import { backend, configured } from "./backend";

type Tab = "patients" | "doctors" | "appointments" | "beds";

function useTable(name: string) {
  const [rows, setRows] = useState<any[]>([]);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error } = await backend.from(name).select("*").order("id", { ascending: true });
    if (error) setError(error.message || "Could not load data");
    else { setRows(data ?? []); setError(""); }
  }, [name]);
  useEffect(() => {
    load();
    const t = setInterval(load, 10000); // the Data API has no live updates, so refresh every 10s
    return () => clearInterval(t);
  }, [load]);
  return { rows, error, load };
}

export default function App() {
  const [session, setSession] = useState<any>(undefined);
  useEffect(() => {
    if (!configured) { setSession(null); return; }
    backend.auth.getSession().then(({ data }: any) => setSession(data?.session ?? null));
  }, []);
  if (!configured) return <Notice title="Backend not connected" body="AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY were not available during the build. Check that this app has a backend, then redeploy." />;
  if (session === undefined) return <p className="center">Loading...</p>;
  if (!session) return <Login onDone={async () => { const { data } = await backend.auth.getSession(); setSession(data?.session ?? null); }} />;
  return <Desk email={session.user?.email ?? ""} onSignOut={async () => { await backend.auth.signOut(); setSession(null); }} />;
}

function Notice({ title, body, children }: { title: string; body: string; children?: ReactNode }) {
  return <div className="login"><h1>{title}</h1><p>{body}</p>{children}</div>;
}

function Login({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [msg, setMsg] = useState("");
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    const res = mode === "in"
      ? await backend.auth.signIn.email({ email, password })
      : await backend.auth.signUp.email({ email, password, name: email.split("@")[0] });
    if (res.error) { setMsg(res.error.message || res.error.code || "Something went wrong"); return; }
    onDone();
  }
  return (
    <form className="login" onSubmit={submit}>
      <h1>Ward Desk</h1>
      <p>{mode === "in" ? "Sign in to the hospital system." : "Create your account. An admin must approve it before you can see data."}</p>
      <input name="email" type="email" placeholder="Email" required autoComplete="username" />
      <input name="password" type="password" placeholder="Password" required minLength={8} autoComplete={mode === "in" ? "current-password" : "new-password"} />
      {msg && <div className="err" role="alert">{msg}</div>}
      <button className="primary">{mode === "in" ? "Sign in" : "Create account"}</button>
      <button type="button" className="link" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(""); }}>
        {mode === "in" ? "Need an account? Create one" : "Have an account? Sign in"}
      </button>
    </form>
  );
}

function Desk({ email, onSignOut }: { email: string; onSignOut: () => void }) {
  const [tab, setTab] = useState<Tab>("patients");
  const [role, setRole] = useState<string | null | undefined>(undefined);
  const patients = useTable("patients");
  const doctors = useTable("doctors");
  const appts = useTable("appointments");
  const beds = useTable("beds");

  useEffect(() => {
    backend.from("staff").select("role").limit(1).then(({ data }: any) => setRole(data?.[0]?.role ?? null));
  }, []);

  if (role === undefined) return <p className="center">Loading...</p>;
  if (role === null)
    return (
      <Notice title="Waiting for approval" body={`You are signed in as ${email}, but this account has not been added to the hospital staff yet. Ask an admin to approve it.`}>
        <button className="primary" onClick={onSignOut}>Sign out</button>
      </Notice>
    );

  const isAdmin = role === "ADMIN";
  const today = new Date().toDateString();
  const todays = appts.rows.filter((a) => new Date(a.scheduled_at).toDateString() === today && a.status !== "CANCELLED");
  const free = beds.rows.filter((b) => !b.occupied).length;
  const guard = (r: any) => { if (r?.error) alert(r.error.message || "That action was not allowed for your role."); };

  return (
    <div className="shell">
      <aside>
        <h1>Ward Desk</h1>
        <nav>
          {(["patients", "doctors", "appointments", "beds"] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
          ))}
        </nav>
        <div className="who">{email}<br />Role: {role}<button onClick={onSignOut}>Sign out</button></div>
      </aside>
      <main>
        <section className="summary">
          <div><b>{patients.rows.length}</b> patients registered</div>
          <div><b>{todays.length}</b> appointments today</div>
          <div><b>{free}</b> of {beds.rows.length} beds free</div>
        </section>
        {tab === "patients" && <Patients t={patients} isAdmin={isAdmin} guard={guard} />}
        {tab === "doctors" && <Doctors t={doctors} isAdmin={isAdmin} guard={guard} />}
        {tab === "appointments" && <Appointments t={appts} patients={patients.rows} doctors={doctors.rows} isAdmin={isAdmin} guard={guard} />}
        {tab === "beds" && <Beds t={beds} isAdmin={isAdmin} guard={guard} />}
      </main>
    </div>
  );
}

type P = { t: { rows: any[]; error: string; load: () => void }; isAdmin: boolean; guard: (r: any) => void };

function Patients({ t, isAdmin, guard }: P) {
  const [q, setQ] = useState("");
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    guard(await backend.from("patients").insert({
      full_name: String(f.get("full_name")), age: Number(f.get("age")) || null,
      gender: String(f.get("gender")), phone: String(f.get("phone") || ""), notes: String(f.get("notes") || ""),
    }));
    form.reset(); t.load();
  }
  const shown = t.rows.filter((p) => p.full_name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <form onSubmit={add} className="row">
        <input name="full_name" placeholder="Full name" required />
        <input name="age" type="number" min="0" placeholder="Age" />
        <select name="gender" defaultValue="Female"><option>Female</option><option>Male</option><option>Other</option></select>
        <input name="phone" placeholder="Phone" />
        <input name="notes" placeholder="Notes" />
        <button className="primary">Register patient</button>
      </form>
      <input className="search" placeholder="Search patients by name" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table error={t.error} head={["Name", "Age", "Gender", "Phone", "Notes", ""]} count={shown.length} empty="No patients yet. Register the first one above.">
        {shown.map((p) => (
          <tr key={p.id}><td>{p.full_name}</td><td>{p.age}</td><td>{p.gender}</td><td>{p.phone}</td><td>{p.notes}</td>
            <td>{isAdmin && <button onClick={async () => { if (confirm(`Delete ${p.full_name}?`)) { guard(await backend.from("patients").delete().eq("id", p.id)); t.load(); } }}>Delete</button>}</td></tr>
        ))}
      </Table>
    </>
  );
}

function Doctors({ t, isAdmin, guard }: P) {
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    guard(await backend.from("doctors").insert({ full_name: String(f.get("full_name")), department: String(f.get("department")), phone: String(f.get("phone") || "") }));
    form.reset(); t.load();
  }
  return (
    <>
      <form onSubmit={add} className="row">
        <input name="full_name" placeholder="Doctor name" required />
        <input name="department" placeholder="Department" required />
        <input name="phone" placeholder="Phone" />
        <button className="primary">Add doctor</button>
      </form>
      <Table error={t.error} head={["Name", "Department", "Phone", ""]} count={t.rows.length} empty="No doctors added yet.">
        {t.rows.map((d) => (
          <tr key={d.id}><td>{d.full_name}</td><td>{d.department}</td><td>{d.phone}</td>
            <td>{isAdmin && <button onClick={async () => { guard(await backend.from("doctors").delete().eq("id", d.id)); t.load(); }}>Delete</button>}</td></tr>
        ))}
      </Table>
    </>
  );
}

function Appointments({ t, patients, doctors, isAdmin, guard }: P & { patients: any[]; doctors: any[] }) {
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    guard(await backend.from("appointments").insert({
      patient_id: Number(f.get("patient_id")), doctor_id: Number(f.get("doctor_id")),
      scheduled_at: new Date(String(f.get("when"))).toISOString(), reason: String(f.get("reason") || ""), status: "BOOKED",
    }));
    form.reset(); t.load();
  }
  const name = (list: any[], id: number) => list.find((x) => x.id === id)?.full_name ?? "Unknown";
  const sorted = [...t.rows].sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  return (
    <>
      <form onSubmit={add} className="row">
        <select name="patient_id" required defaultValue=""><option value="" disabled>Patient</option>{patients.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</select>
        <select name="doctor_id" required defaultValue=""><option value="" disabled>Doctor</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.full_name} ({d.department})</option>)}</select>
        <input name="when" type="datetime-local" required />
        <input name="reason" placeholder="Reason" />
        <button className="primary">Book appointment</button>
      </form>
      <Table error={t.error} head={["When", "Patient", "Doctor", "Reason", "Status", ""]} count={sorted.length} empty="No appointments booked yet.">
        {sorted.map((a) => (
          <tr key={a.id}><td>{new Date(a.scheduled_at).toLocaleString()}</td><td>{name(patients, a.patient_id)}</td><td>{name(doctors, a.doctor_id)}</td><td>{a.reason}</td>
            <td><select value={a.status} onChange={async (e) => { guard(await backend.from("appointments").update({ status: e.target.value }).eq("id", a.id)); t.load(); }}>
              <option value="BOOKED">Booked</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></td>
            <td>{isAdmin && <button onClick={async () => { guard(await backend.from("appointments").delete().eq("id", a.id)); t.load(); }}>Delete</button>}</td></tr>
        ))}
      </Table>
    </>
  );
}

function Beds({ t, isAdmin, guard }: P) {
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    guard(await backend.from("beds").insert({ ward: String(f.get("ward")), bed_number: String(f.get("bed_number")) }));
    form.reset(); t.load();
  }
  const setBed = async (id: number, occupied: boolean, patient_name: string) => { guard(await backend.from("beds").update({ occupied, patient_name }).eq("id", id)); t.load(); };
  return (
    <>
      <form onSubmit={add} className="row">
        <input name="ward" placeholder="Ward (e.g. General, ICU)" required />
        <input name="bed_number" placeholder="Bed number" required />
        <button className="primary">Add bed</button>
      </form>
      <Table error={t.error} head={["Ward", "Bed", "Status", "Patient", ""]} count={t.rows.length} empty="No beds added yet.">
        {t.rows.map((b) => (
          <tr key={b.id}><td>{b.ward}</td><td>{b.bed_number}</td><td className={b.occupied ? "busy" : "free"}>{b.occupied ? "Occupied" : "Free"}</td><td>{b.patient_name}</td>
            <td>{b.occupied
              ? <button onClick={() => setBed(b.id, false, "")}>Discharge</button>
              : <button onClick={() => { const n = prompt("Patient name"); if (n) setBed(b.id, true, n); }}>Admit</button>}
              {isAdmin && <button onClick={async () => { guard(await backend.from("beds").delete().eq("id", b.id)); t.load(); }}>Delete</button>}</td></tr>
        ))}
      </Table>
    </>
  );
}

function Table({ head, count, empty, error, children }: { head: string[]; count: number; empty: string; error: string; children: ReactNode }) {
  return (
    <div className="scroll">
      {error && <div className="err" role="alert">{error}</div>}
      <table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>
      {count === 0 && !error && <p className="empty">{empty}</p>}
    </div>
  );
}
