import { useEffect, useState, FormEvent } from "react";
import { generateClient } from "aws-amplify/data";
import type { Schema } from "../amplify/data/resource";

const client = generateClient<Schema>();
type Tab = "patients" | "doctors" | "appointments" | "beds";
type Patient = Schema["Patient"]["type"];
type Doctor = Schema["Doctor"]["type"];
type Appt = Schema["Appointment"]["type"];
type Bed = Schema["Bed"]["type"];

export default function App({ signOut, email }: { signOut?: () => void; email: string }) {
  const [tab, setTab] = useState<Tab>("patients");
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appts, setAppts] = useState<Appt[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);

  useEffect(() => {
    const subs = [
      client.models.Patient.observeQuery().subscribe(({ items }) => setPatients([...items])),
      client.models.Doctor.observeQuery().subscribe(({ items }) => setDoctors([...items])),
      client.models.Appointment.observeQuery().subscribe(({ items }) => setAppts([...items])),
      client.models.Bed.observeQuery().subscribe(({ items }) => setBeds([...items])),
    ];
    return () => subs.forEach((s) => s.unsubscribe());
  }, []);

  const today = new Date().toDateString();
  const todays = appts.filter((x) => new Date(x.scheduledAt).toDateString() === today && x.status !== "CANCELLED");
  const free = beds.filter((b) => !b.occupied).length;

  return (
    <div className="shell">
      <aside>
        <h1>Ward Desk</h1>
        <nav>
          {(["patients", "doctors", "appointments", "beds"] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
              {t[0].toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <div className="who">{email}<button onClick={signOut}>Sign out</button></div>
      </aside>
      <main>
        <section className="summary">
          <div><b>{patients.length}</b> patients registered</div>
          <div><b>{todays.length}</b> appointments today</div>
          <div><b>{free}</b> of {beds.length} beds free</div>
        </section>
        {tab === "patients" && <Patients rows={patients} />}
        {tab === "doctors" && <Doctors rows={doctors} />}
        {tab === "appointments" && <Appointments rows={appts} patients={patients} doctors={doctors} />}
        {tab === "beds" && <Beds rows={beds} />}
      </main>
    </div>
  );
}

function Patients({ rows }: { rows: Patient[] }) {
  const [q, setQ] = useState("");
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await client.models.Patient.create({
      fullName: String(f.get("fullName")),
      age: Number(f.get("age")) || undefined,
      gender: (f.get("gender") as "FEMALE" | "MALE" | "OTHER") || undefined,
      phone: String(f.get("phone") || ""),
      notes: String(f.get("notes") || ""),
    });
    e.currentTarget.reset();
  }
  const shown = rows.filter((p) => p.fullName.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <form onSubmit={add} className="row">
        <input name="fullName" placeholder="Full name" required />
        <input name="age" type="number" min="0" placeholder="Age" />
        <select name="gender" defaultValue="FEMALE"><option value="FEMALE">Female</option><option value="MALE">Male</option><option value="OTHER">Other</option></select>
        <input name="phone" placeholder="Phone" />
        <input name="notes" placeholder="Notes" />
        <button className="primary">Register patient</button>
      </form>
      <input className="search" placeholder="Search patients by name" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table head={["Name", "Age", "Gender", "Phone", "Notes", ""]} empty="No patients yet. Register the first one above.">
        {shown.map((p) => (
          <tr key={p.id}><td>{p.fullName}</td><td>{p.age}</td><td>{p.gender}</td><td>{p.phone}</td><td>{p.notes}</td>
            <td><button onClick={() => confirm(`Delete ${p.fullName}?`) && client.models.Patient.delete({ id: p.id })}>Delete</button></td></tr>
        ))}
      </Table>
    </>
  );
}

function Doctors({ rows }: { rows: Doctor[] }) {
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await client.models.Doctor.create({ fullName: String(f.get("fullName")), department: String(f.get("department")), phone: String(f.get("phone") || "") });
    e.currentTarget.reset();
  }
  return (
    <>
      <form onSubmit={add} className="row">
        <input name="fullName" placeholder="Doctor name" required />
        <input name="department" placeholder="Department" required />
        <input name="phone" placeholder="Phone" />
        <button className="primary">Add doctor</button>
      </form>
      <Table head={["Name", "Department", "Phone", ""]} empty="No doctors added yet.">
        {rows.map((d) => (
          <tr key={d.id}><td>{d.fullName}</td><td>{d.department}</td><td>{d.phone}</td>
            <td><button onClick={() => client.models.Doctor.delete({ id: d.id })}>Delete</button></td></tr>
        ))}
      </Table>
    </>
  );
}

function Appointments({ rows, patients, doctors }: { rows: Appt[]; patients: Patient[]; doctors: Doctor[] }) {
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await client.models.Appointment.create({
      patientId: String(f.get("patientId")),
      doctorId: String(f.get("doctorId")),
      scheduledAt: new Date(String(f.get("when"))).toISOString(),
      reason: String(f.get("reason") || ""),
      status: "BOOKED",
    });
    e.currentTarget.reset();
  }
  const name = (list: { id: string; fullName: string }[], id: string) => list.find((x) => x.id === id)?.fullName ?? "Unknown";
  const sorted = [...rows].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  return (
    <>
      <form onSubmit={add} className="row">
        <select name="patientId" required defaultValue=""><option value="" disabled>Patient</option>{patients.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}</select>
        <select name="doctorId" required defaultValue=""><option value="" disabled>Doctor</option>{doctors.map((d) => <option key={d.id} value={d.id}>{d.fullName} ({d.department})</option>)}</select>
        <input name="when" type="datetime-local" required />
        <input name="reason" placeholder="Reason" />
        <button className="primary">Book appointment</button>
      </form>
      <Table head={["When", "Patient", "Doctor", "Reason", "Status", ""]} empty="No appointments booked yet.">
        {sorted.map((a) => (
          <tr key={a.id}><td>{new Date(a.scheduledAt).toLocaleString()}</td><td>{name(patients, a.patientId)}</td><td>{name(doctors, a.doctorId)}</td><td>{a.reason}</td>
            <td><select value={a.status ?? "BOOKED"} onChange={(e) => client.models.Appointment.update({ id: a.id, status: e.target.value as "BOOKED" | "COMPLETED" | "CANCELLED" })}>
              <option value="BOOKED">Booked</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></td>
            <td><button onClick={() => client.models.Appointment.delete({ id: a.id })}>Delete</button></td></tr>
        ))}
      </Table>
    </>
  );
}

function Beds({ rows }: { rows: Bed[] }) {
  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await client.models.Bed.create({ ward: String(f.get("ward")), bedNumber: String(f.get("bedNumber")), occupied: false });
    e.currentTarget.reset();
  }
  return (
    <>
      <form onSubmit={add} className="row">
        <input name="ward" placeholder="Ward (e.g. General, ICU)" required />
        <input name="bedNumber" placeholder="Bed number" required />
        <button className="primary">Add bed</button>
      </form>
      <Table head={["Ward", "Bed", "Status", "Patient", ""]} empty="No beds added yet.">
        {rows.map((b) => (
          <tr key={b.id}><td>{b.ward}</td><td>{b.bedNumber}</td><td className={b.occupied ? "busy" : "free"}>{b.occupied ? "Occupied" : "Free"}</td><td>{b.patientName}</td>
            <td>{b.occupied
              ? <button onClick={() => client.models.Bed.update({ id: b.id, occupied: false, patientName: "" })}>Discharge</button>
              : <button onClick={() => { const n = prompt("Patient name"); if (n) client.models.Bed.update({ id: b.id, occupied: true, patientName: n }); }}>Admit</button>}</td></tr>
        ))}
      </Table>
    </>
  );
}

function Table({ head, empty, children }: { head: string[]; empty: string; children: React.ReactNode }) {
  const has = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="scroll">
      <table><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table>
      {!has && <p className="empty">{empty}</p>}
    </div>
  );
}
