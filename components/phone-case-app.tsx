"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ClassRow = { id: string; name: string };
type StudentRow = { id: string; name: string; position: number };
type SlotRow = { id: string; position: number; student_id: string | null; phone_in: boolean };

const demoSlots = [
  { id: "demo-1", position: 1, student_id: null, phone_in: true },
  { id: "demo-2", position: 2, student_id: null, phone_in: false },
  { id: "demo-3", position: 3, student_id: null, phone_in: true },
];

export default function PhoneCaseApp() {
  const supabase = useMemo(() => createClient(), []);
  const [configured] = useState(Boolean(supabase));
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [user, setUser] = useState<string | null>(null);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [classId, setClassId] = useState("");
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [slots, setSlots] = useState<SlotRow[]>(demoSlots);
  const [closed, setClosed] = useState(false);
  const [roster, setRoster] = useState("Анударь\nБилгүүн\nГэрэлмаа");

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUser(data.user?.id ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.from("classes").select("id,name").order("name").then(({ data }) => {
      setClasses((data as ClassRow[]) ?? []);
      if (data?.length) setClassId(data[0].id);
    });
  }, [supabase, user]);

  useEffect(() => {
    if (!supabase || !classId) return;
    loadClass(classId);
    // eslint-disable-next-line react-hooks/exhaustive-hooks
  }, [classId]);

  async function loadClass(id: string) {
    if (!supabase) return;
    const { data: studentRows } = await supabase
      .from("students")
      .select("id,name,position")
      .eq("class_id", id)
      .order("position");
    setStudents((studentRows as StudentRow[]) ?? []);

    const today = new Date().toISOString().slice(0, 10);
    let { data: session } = await supabase
      .from("phone_sessions")
      .select("id,closed")
      .eq("class_id", id)
      .eq("session_date", today)
      .maybeSingle();

    if (!session) {
      const created = await supabase
        .from("phone_sessions")
        .insert({ class_id: id, session_date: today })
        .select("id,closed")
        .single();
      session = created.data;
    }
    if (!session) return;

    setClosed(session.closed);
    const { data: slotRows } = await supabase
      .from("phone_slots")
      .select("id,position,student_id,phone_in")
      .eq("session_id", session.id)
      .order("position");

    if (slotRows?.length) {
      setSlots(slotRows as SlotRow[]);
    } else {
      const count = Math.max((studentRows as StudentRow[])?.length ?? 0, 24);
      const { data: createdSlots } = await supabase
        .from("phone_slots")
        .insert(Array.from({ length: count }, (_, i) => ({
          session_id: session!.id,
          position: i + 1,
          phone_in: false,
        })))
        .select("id,position,student_id,phone_in")
        .order("position");
      setSlots((createdSlots as SlotRow[]) ?? []);
    }
  }

  async function signIn() {
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setMessage(error ? error.message : "Нэвтрэх холбоос имэйл рүү илгээгдлээ.");
  }

  async function signOut() {
    await supabase?.auth.signOut();
  }

  async function toggleSlot(slot: SlotRow) {
    if (closed) return;
    const phoneIn = !slot.phone_in;
    setSlots((current) => current.map((item) => item.id === slot.id ? { ...item, phone_in: phoneIn } : item));
    await supabase?.from("phone_slots").update({ phone_in: phoneIn }).eq("id", slot.id);
  }

  async function saveRoster() {
    if (!supabase || !classId) return;
    const names = roster.split("\n").map((name) => name.trim()).filter(Boolean).slice(0, 60);

    await supabase.from("students").delete().eq("class_id", classId);
    const { data: created } = await supabase
      .from("students")
      .insert(names.map((name, i) => ({ class_id: classId, name, position: i + 1 })))
      .select("id,name,position");

    const studentRows = (created as StudentRow[]) ?? [];
    setStudents(studentRows);

    const session = await supabase.from("phone_sessions").select("id").eq("class_id", classId).order("session_date", { ascending: false }).limit(1).maybeSingle();
    if (session.data?.id) {
      await supabase.from("phone_slots").delete().eq("session_id", session.data.id);
      const { data: createdSlots } = await supabase
        .from("phone_slots")
        .insert(Array.from({ length: Math.max(24, names.length) }, (_, i) => ({
          session_id: session.data!.id,
          position: i + 1,
          student_id: studentRows[i]?.id ?? null,
          phone_in: false,
        })))
        .select("id,position,student_id,phone_in")
        .order("position");
      setSlots((createdSlots as SlotRow[]) ?? []);
    }
  }

  async function toggleClosed() {
    if (!supabase || !classId) {
      setClosed((value) => !value);
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const next = !closed;
    await supabase.from("phone_sessions").update({ closed: next }).eq("class_id", classId).eq("session_date", today);
    setClosed(next);
  }

  async function returnAll() {
    setSlots((current) => current.map((slot) => ({ ...slot, phone_in: false })));
    if (supabase) {
      const today = new Date().toISOString().slice(0, 10);
      const { data: session } = await supabase.from("phone_sessions").select("id").eq("class_id", classId).eq("session_date", today).maybeSingle();
      if (session) await supabase.from("phone_slots").update({ phone_in: false }).eq("session_id", session.id);
    }
  }

  const namesById = new Map(students.map((student) => [student.id, student.name]));
  const collected = slots.filter((slot) => slot.phone_in).length;
  const namedSlotCount = slots.filter((slot) => slot.student_id).length;
  const missing = slots
    .filter((slot) => slot.student_id && !slot.phone_in)
    .map((slot) => namesById.get(slot.student_id as string))
    .filter((name): name is string => Boolean(name));

  if (!configured) {
    return (
      <main className="setup-page">
        <section className="setup-card">
          <span className="eyebrow">Supabase тохиргоо</span>
          <h1>Утасны хайрцаг</h1>
          <p><code>.env.local</code> файлд Supabase URL болон anon key тохируулна уу.</p>
          <pre>NEXT_PUBLIC_SUPABASE_URL=...{`\n`}NEXT_PUBLIC_SUPABASE_ANON_KEY=...</pre>
          <p>Дараа нь Supabase SQL Editor дээр migration файлыг ажиллуулна.</p>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="setup-page">
        <section className="login-card">
          <div className="logo" aria-hidden="true">▣</div>
          <span className="eyebrow">Багшийн портал</span>
          <h1>Утасны хайрцаг</h1>
          <label htmlFor="email">Имэйл</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="teacher@school.mn" />
          <button className="primary-button" onClick={signIn}>Нэвтрэх холбоос авах</button>
          {message && <p className="message">{message}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <span className="eyebrow">Утасны хайрцаг</span>
          <h1>Анги удирдах</h1>
        </div>
        <button className="secondary-button" onClick={signOut}>Гарах</button>
      </header>

      <section className="summary-card">
        <div className="summary-head">
          <div>
            <strong>{collected}</strong><span> / {namedSlotCount || slots.length}</span>
            <p>утас хайрцагт байна</p>
          </div>
          <span className={closed ? "status closed" : "status"}>{closed ? "Хаалттай" : "Нээлттэй"}</span>
        </div>
        <div className="progress"><span style={{ width: `${namedSlotCount ? Math.round(collected / namedSlotCount * 100) : 0}%` }} /></div>
        <div className="toolbar">
          {classes.length > 0 && (
            <select value={classId} onChange={(event) => setClassId(event.target.value)} aria-label="Анги сонгох">
              {classes.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          )}
          <button className="secondary-button" onClick={returnAll} disabled={closed}>Бүгдийг буцаах</button>
          <button className="primary-button" onClick={toggleClosed}>{closed ? "Хайрцгийг нээх" : "Хайрцгийг хаах"}</button>
        </div>
      </section>

      <section className="panel">
        <h2>Нэрсийн жагсаалт</h2>
        <textarea value={roster} onChange={(event) => setRoster(event.target.value)} rows={5} />
        <button className="primary-button small" onClick={saveRoster} disabled={closed || !classId}>Хадгалах</button>
      </section>

      <section className="grid" aria-label="Утасны хайрцагийн слотууд">
        {slots.map((slot) => {
          const name = slot.student_id ? namesById.get(slot.student_id) : null;
          return (
            <button
              key={slot.id}
              className={`slot ${slot.phone_in ? "collected" : ""}`}
              onClick={() => toggleSlot(slot)}
              disabled={closed}
            >
              <span className="slot-number">{slot.position}</span>
              <strong>{name ?? "Хоосон"}</strong>
              <small>{slot.phone_in ? "Утас байна" : name ? "Утас өгөөгүй" : "Нэр оруулах"}</small>
            </button>
          );
        })}
      </section>

      <section className="panel">
        <h2>Утсаа өгөөгүй сурагчид</h2>
        <div className="chips">
          {missing.map((name) => <span className="chip" key={name}>{name}</span>)}
        </div>
        {missing.length === 0 && <p className="muted">Бүх сурагч утсаа өгсөн байна.</p>}
      </section>
    </main>
  );
}
