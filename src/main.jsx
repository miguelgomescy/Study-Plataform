import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const subjects = [
  "Biologia celular",
  "Genetica",
  "Ecologia",
  "Evolucao",
  "Anatomia",
  "Fisiologia",
  "Botanica",
  "Zoologia",
  "Quimica",
  "Simulados"
];

const eventTypes = ["Prova", "Inscricao", "Simulado", "Estudo", "Trabalho", "Pessoal"];
const priorities = ["Alta", "Media", "Baixa"];
const initialProgress = subjects.map((name, index) => ({
  id: crypto.randomUUID(),
  name,
  completion: [64, 48, 55, 32, 42, 38, 29, 35, 51, 20][index] || 25,
  studyTime: [9, 7, 8, 4, 6, 5, 3, 4, 6, 2][index] || 1,
  revisions: [3, 2, 2, 1, 2, 1, 1, 1, 2, 0][index] || 0,
  confidence: [72, 61, 68, 45, 56, 50, 43, 48, 58, 35][index] || 40
}));

const seed = {
  reminders: [
    {
      id: crypto.randomUUID(),
      title: "Revisar mitose e meiose",
      description: "Resolver questoes discursivas e montar mapa mental.",
      subject: "Biologia celular",
      priority: "Alta",
      status: "Pendente",
      date: today(1),
      time: "18:30",
      notify: true
    },
    {
      id: crypto.randomUUID(),
      title: "Simulado de genetica",
      description: "Cronometrar e revisar erros.",
      subject: "Genetica",
      priority: "Media",
      status: "Pendente",
      date: today(3),
      time: "09:00",
      notify: true
    }
  ],
  dates: [
    { id: crypto.randomUUID(), title: "Simulado Mackenzie Bio", type: "Simulado", date: today(2), time: "08:00", highlight: true, description: "Treino com tempo real de prova." },
    { id: crypto.randomUUID(), title: "Prazo de inscricao", type: "Inscricao", date: today(8), time: "23:59", highlight: true, description: "Conferir documentos e pagamento." }
  ],
  notes: [
    { id: crypto.randomUUID(), title: "Resumo: DNA e RNA", subject: "Genetica", body: "DNA: dupla fita, desoxirribose e timina. RNA: fita simples, ribose e uracila.", links: "", updatedAt: new Date().toISOString() }
  ],
  planner: [
    { id: crypto.randomUUID(), subject: "Ecologia", topic: "Ciclos biogeoquimicos", day: "Segunda", minutes: 60, goal: "Fechar teoria e 20 questoes", revision: "D+7", done: false },
    { id: crypto.randomUUID(), subject: "Genetica", topic: "Heredogramas", day: "Quarta", minutes: 75, goal: "Lista de exercicios", revision: "D+3", done: false }
  ],
  progress: initialProgress,
  pomodoroHistory: [],
  settings: { focus: 50, break: 10, longBreak: 25, dailyGoal: 4, dark: false, sound: true },
  folders: ["Revisoes", "Listas", "Simulados"],
  materials: []
};

function today(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

function useLocalState(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => localStorage.setItem(key, JSON.stringify(value)), [key, value]);
  return [value, setValue];
}

function App() {
  const [users, setUsers] = useLocalState("mackbio:users", []);
  const [session, setSession] = useLocalState("mackbio:session", null);
  const [data, setData] = useLocalState("mackbio:data", seed);
  const [view, setView] = useState("Dashboard");
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", Boolean(data.settings.dark));
  }, [data.settings.dark]);

  const patchData = (patch) => setData((old) => ({ ...old, ...patch }));
  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2800);
  };

  if (!session) {
    return <Auth users={users} setUsers={setUsers} setSession={setSession} notify={notify} toast={toast} />;
  }

  return (
    <div className="app-shell">
      <Sidebar view={view} setView={setView} user={session} />
      <main className="main">
        <Topbar user={session} data={data} patchData={patchData} setSession={setSession} setView={setView} />
        {view === "Dashboard" && <Dashboard data={data} patchData={patchData} setView={setView} setModal={setModal} notify={notify} />}
        {view === "Pomodoro" && <Pomodoro data={data} patchData={patchData} notify={notify} large />}
        {view === "Lembretes" && <Reminders data={data} patchData={patchData} setModal={setModal} />}
        {view === "Calendario" && <CalendarPage data={data} patchData={patchData} setModal={setModal} />}
        {view === "Planejamento" && <Planner data={data} patchData={patchData} setModal={setModal} />}
        {view === "Materiais" && <Materials data={data} patchData={patchData} notify={notify} />}
        {view === "Notas" && <Notes data={data} patchData={patchData} setModal={setModal} />}
        {view === "Estatisticas" && <Stats data={data} />}
        {view === "Configuracoes" && <Settings data={data} patchData={patchData} user={session} setSession={setSession} users={users} setUsers={setUsers} notify={notify} />}
      </main>
      <Modal modal={modal} setModal={setModal} data={data} patchData={patchData} notify={notify} />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Auth({ users, setUsers, setSession, notify, toast }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const submit = (e) => {
    e.preventDefault();
    if (mode === "recover") return notify("Link de recuperacao simulado enviado para seu e-mail.");
    if (mode === "register") {
      if (users.some((u) => u.email === form.email)) return notify("Este e-mail ja esta cadastrado.");
      const user = { id: crypto.randomUUID(), name: form.name || "Ana Mackenzie", email: form.email, avatar: "AM" };
      setUsers([...users, { ...user, password: form.password }]);
      setSession(user);
      return;
    }
    const user = users.find((u) => u.email === form.email && u.password === form.password);
    if (user) return setSession({ id: user.id, name: user.name, email: user.email, avatar: user.avatar });
    if (!users.length && form.email && form.password) {
      const demo = { id: crypto.randomUUID(), name: "Ana Mackenzie", email: form.email, avatar: "AM", password: form.password };
      setUsers([demo]);
      setSession({ id: demo.id, name: demo.name, email: demo.email, avatar: demo.avatar });
      return;
    }
    notify("Credenciais invalidas.");
  };
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <div className="brand-mark">M</div>
        <h1>Mackenzie Bio Prep</h1>
        <p>Central de estudos para biologia: foco, revisao, simulados e progresso em uma rotina seria.</p>
        <div className="bio-visual">
          <span>DNA</span><span>Celulas</span><span>Ecologia</span><span>Microscopia</span>
        </div>
      </section>
      <form className="auth-card" onSubmit={submit}>
        <h2>{mode === "login" ? "Entrar" : mode === "register" ? "Criar conta" : "Recuperar senha"}</h2>
        {mode === "register" && <Input label="Nome" value={form.name} onChange={(name) => setForm({ ...form, name })} />}
        <Input label="E-mail" type="email" value={form.email} onChange={(email) => setForm({ ...form, email })} />
        {mode !== "recover" && <Input label="Senha" type="password" value={form.password} onChange={(password) => setForm({ ...form, password })} />}
        <button className="primary">{mode === "login" ? "Entrar" : mode === "register" ? "Registrar" : "Enviar recuperacao"}</button>
        <div className="auth-links">
          <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}>{mode === "login" ? "Criar conta" : "Ja tenho conta"}</button>
          <button type="button" onClick={() => setMode("recover")}>Esqueci a senha</button>
        </div>
      </form>
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}

function Sidebar({ view, setView, user }) {
  const items = ["Dashboard", "Pomodoro", "Lembretes", "Calendario", "Planejamento", "Materiais", "Notas", "Estatisticas", "Configuracoes"];
  return (
    <aside className="sidebar">
      <div className="logo"><b>M</b><span>Bio Prep</span></div>
      <nav>{items.map((item) => <button key={item} className={view === item ? "active" : ""} onClick={() => setView(item)}>{icon(item)} {item}</button>)}</nav>
      <div className="profile-chip"><div>{user.avatar}</div><span>{user.name}</span></div>
    </aside>
  );
}

function Topbar({ user, data, patchData, setSession, setView }) {
  const urgent = data.reminders.filter((r) => r.status !== "Concluido" && daysUntil(r.date) <= 2).length;
  return (
    <header className="topbar">
      <div>
        <p>Preparacao Mackenzie</p>
        <h1>Ola, {user.name.split(" ")[0]}</h1>
      </div>
      <div className="top-actions">
        {urgent > 0 && <button className="alert-btn" onClick={() => setView("Lembretes")}>{urgent} prazo(s) proximo(s)</button>}
        <button className="icon-btn" title="Alternar tema" onClick={() => patchData({ settings: { ...data.settings, dark: !data.settings.dark } })}>{data.settings.dark ? "☀" : "◐"}</button>
        <button className="ghost" onClick={() => setSession(null)}>Sair</button>
      </div>
    </header>
  );
}

function Dashboard({ data, patchData, setView, setModal, notify }) {
  const upcoming = [...data.dates].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4);
  const pending = data.reminders.filter((r) => r.status !== "Concluido").slice(0, 4);
  const completedToday = data.pomodoroHistory.filter((h) => h.date === today() && h.type === "focus").length;
  const avg = Math.round(data.progress.reduce((a, p) => a + Number(p.completion), 0) / data.progress.length);
  return (
    <div className="page-grid">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Plano de hoje</p>
          <h2>Biologia com constancia, revisao e prova no radar.</h2>
          <p>Meta diaria: {completedToday}/{data.settings.dailyGoal} sessoes de foco concluidas.</p>
        </div>
        <DnaIllustration />
      </section>
      <div className="metric-card"><span>Progresso geral</span><b>{avg}%</b><Progress value={avg} /></div>
      <div className="metric-card"><span>Materiais</span><b>{data.materials.length}</b><small>arquivos organizados</small></div>
      <Pomodoro data={data} patchData={patchData} notify={notify} />
      <Panel title="Lembretes ativos" action="Novo" onAction={() => setModal({ type: "reminder" })}>
        {pending.map((r) => <ReminderRow key={r.id} reminder={r} compact />)}
      </Panel>
      <Panel title="Datas importantes" action="Calendario" onAction={() => setView("Calendario")}>
        {upcoming.map((d) => <DateRow key={d.id} item={d} />)}
      </Panel>
      <Panel title="Materiais recentes" action="Ver todos" onAction={() => setView("Materiais")}>
        {data.materials.slice(-4).reverse().map((f) => <FileRow key={f.id} file={f} />)}
        {!data.materials.length && <Empty text="Envie PDFs, imagens, planilhas e notas para comecar." />}
      </Panel>
      <Panel title="Progresso por assunto" action="Planejar" onAction={() => setView("Planejamento")}>
        {data.progress.slice(0, 5).map((p) => <SubjectProgress key={p.id} item={p} />)}
      </Panel>
    </div>
  );
}

function Pomodoro({ data, patchData, notify, large = false }) {
  const [mode, setMode] = useState("focus");
  const [running, setRunning] = useState(false);
  const [left, setLeft] = useState(data.settings.focus * 60);
  const cycle = useRef(0);
  const duration = mode === "focus" ? data.settings.focus : mode === "long" ? data.settings.longBreak : data.settings.break;
  useEffect(() => {
    setLeft(duration * 60);
  }, [data.settings.focus, data.settings.break, data.settings.longBreak, mode]);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setLeft((v) => {
        if (v > 1) return v - 1;
        finishSession();
        return duration * 60;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode, duration]);
  const finishSession = () => {
    setRunning(false);
    const record = { id: crypto.randomUUID(), type: mode, minutes: duration, date: today(), at: new Date().toISOString() };
    patchData({ pomodoroHistory: [...data.pomodoroHistory, record] });
    if (data.settings.sound) beep();
    notify(mode === "focus" ? "Sessao de foco concluida." : "Pausa concluida.");
    if (mode === "focus") {
      cycle.current += 1;
      setMode(cycle.current % 4 === 0 ? "long" : "break");
    } else setMode("focus");
  };
  const completed = data.pomodoroHistory.filter((h) => h.type === "focus").length;
  const total = data.pomodoroHistory.filter((h) => h.type === "focus").reduce((a, h) => a + h.minutes, 0);
  return (
    <section className={large ? "pomodoro large" : "pomodoro"}>
      <div className="section-head"><h3>Pomodoro</h3><span>{mode === "focus" ? "Foco" : mode === "long" ? "Pausa longa" : "Pausa"}</span></div>
      <div className="timer-ring" style={{ "--p": `${100 - (left / (duration * 60)) * 100}%` }}>
        <strong>{fmt(left)}</strong>
      </div>
      <div className="timer-controls">
        <button className="primary" onClick={() => setRunning(!running)}>{running ? "Pausar" : "Iniciar"}</button>
        <button onClick={() => { setRunning(false); setLeft(duration * 60); }}>Reset</button>
        <button onClick={finishSession}>Pular</button>
      </div>
      <div className="settings-grid">
        <NumberInput label="Foco" value={data.settings.focus} onChange={(focus) => patchData({ settings: { ...data.settings, focus } })} />
        <NumberInput label="Pausa" value={data.settings.break} onChange={(br) => patchData({ settings: { ...data.settings, break: br } })} />
        <NumberInput label="Longa" value={data.settings.longBreak} onChange={(longBreak) => patchData({ settings: { ...data.settings, longBreak } })} />
        <NumberInput label="Meta" value={data.settings.dailyGoal} onChange={(dailyGoal) => patchData({ settings: { ...data.settings, dailyGoal } })} />
      </div>
      <div className="mini-stats"><span>{completed} focos</span><span>{Math.round(total / 60)}h estudadas</span></div>
      {large && <History items={data.pomodoroHistory} />}
    </section>
  );
}

function Reminders({ data, patchData, setModal }) {
  const [filter, setFilter] = useState({ status: "Todos", priority: "Todas", subject: "Todos", deadline: "Todos" });
  const list = data.reminders.filter((r) =>
    (filter.status === "Todos" || r.status === filter.status) &&
    (filter.priority === "Todas" || r.priority === filter.priority) &&
    (filter.subject === "Todos" || r.subject === filter.subject) &&
    (filter.deadline === "Todos" || (filter.deadline === "Proximos" ? daysUntil(r.date) <= 3 : daysUntil(r.date) < 0))
  );
  const update = (item) => patchData({ reminders: data.reminders.map((r) => r.id === item.id ? item : r) });
  return (
    <Page title="Lembretes" action="Novo lembrete" onAction={() => setModal({ type: "reminder" })}>
      <Filters>
        <Select value={filter.status} onChange={(status) => setFilter({ ...filter, status })} options={["Todos", "Pendente", "Concluido"]} />
        <Select value={filter.priority} onChange={(priority) => setFilter({ ...filter, priority })} options={["Todas", ...priorities]} />
        <Select value={filter.subject} onChange={(subject) => setFilter({ ...filter, subject })} options={["Todos", ...subjects]} />
        <Select value={filter.deadline} onChange={(deadline) => setFilter({ ...filter, deadline })} options={["Todos", "Proximos", "Atrasados"]} />
      </Filters>
      <div className="cards-list">
        {list.map((r) => <article className="task-card" key={r.id}>
          <ReminderRow reminder={r} />
          <p>{r.description}</p>
          <div className="card-actions">
            <button onClick={() => update({ ...r, status: r.status === "Concluido" ? "Pendente" : "Concluido" })}>{r.status === "Concluido" ? "Reabrir" : "Concluir"}</button>
            <button onClick={() => setModal({ type: "reminder", item: r })}>Editar</button>
            <button className="danger" onClick={() => patchData({ reminders: data.reminders.filter((x) => x.id !== r.id) })}>Excluir</button>
          </div>
        </article>)}
      </div>
    </Page>
  );
}

function CalendarPage({ data, patchData, setModal }) {
  const [month, setMonth] = useState(new Date().toISOString().slice(0, 7));
  const days = calendarDays(month);
  return (
    <Page title="Calendario" action="Nova data" onAction={() => setModal({ type: "date" })}>
      <div className="calendar-toolbar">
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        <div>{eventTypes.map((t) => <span className="legend" key={t}>{t}</span>)}</div>
      </div>
      <div className="calendar-grid">
        {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"].map((d) => <b key={d}>{d}</b>)}
        {days.map((d, i) => {
          const dayEvents = data.dates.filter((x) => x.date === d.date);
          return <div className={`calendar-day ${!d.inMonth ? "muted" : ""}`} key={i}>
            <span>{d.day}</span>
            {dayEvents.map((ev) => <button key={ev.id} className={ev.highlight ? "event highlight" : "event"} onClick={() => setModal({ type: "date", item: ev })}>{ev.title}</button>)}
          </div>;
        })}
      </div>
      <div className="cards-list compact">
        {data.dates.map((d) => <DateRow key={d.id} item={d} actions={<><button onClick={() => setModal({ type: "date", item: d })}>Editar</button><button className="danger" onClick={() => patchData({ dates: data.dates.filter((x) => x.id !== d.id) })}>Excluir</button></>} />)}
      </div>
    </Page>
  );
}

function Planner({ data, patchData, setModal }) {
  const updateProgress = (id, key, value) => patchData({ progress: data.progress.map((p) => p.id === id ? { ...p, [key]: value } : p) });
  return (
    <Page title="Planejamento de Biologia" action="Nova sessao" onAction={() => setModal({ type: "plan" })}>
      <div className="planner-grid">
        <Panel title="Ciclos semanais">
          {data.planner.map((p) => <article className="plan-item" key={p.id}>
            <div><b>{p.subject}</b><span>{p.topic} · {p.day} · {p.minutes} min · revisao {p.revision}</span><p>{p.goal}</p></div>
            <div className="card-actions"><button onClick={() => patchData({ planner: data.planner.map((x) => x.id === p.id ? { ...x, done: !x.done } : x) })}>{p.done ? "Feito" : "Marcar"}</button><button onClick={() => setModal({ type: "plan", item: p })}>Editar</button></div>
          </article>)}
        </Panel>
        <Panel title="Progresso por materia">
          {data.progress.map((p) => <article className="progress-editor" key={p.id}>
            <SubjectProgress item={p} />
            <div className="range-row"><label>Conclusao</label><input type="range" min="0" max="100" value={p.completion} onChange={(e) => updateProgress(p.id, "completion", Number(e.target.value))} /></div>
            <div className="range-row"><label>Confianca</label><input type="range" min="0" max="100" value={p.confidence} onChange={(e) => updateProgress(p.id, "confidence", Number(e.target.value))} /></div>
          </article>)}
        </Panel>
      </div>
    </Page>
  );
}

function Materials({ data, patchData, notify }) {
  const [folder, setFolder] = useState("Todos");
  const [category, setCategory] = useState("Todas");
  const [preview, setPreview] = useState(null);
  const files = data.materials.filter((f) => (folder === "Todos" || f.folder === folder) && (category === "Todas" || f.category === category));
  const upload = async (fileList) => {
    const added = await Promise.all([...fileList].map(fileToMaterial));
    patchData({ materials: [...data.materials, ...added] });
    notify(`${added.length} arquivo(s) enviado(s).`);
  };
  const rename = (file) => {
    const name = prompt("Novo nome do arquivo", file.name);
    if (name) patchData({ materials: data.materials.map((f) => f.id === file.id ? { ...f, name } : f) });
  };
  return (
    <Page title="Materiais" action="Nova pasta" onAction={() => {
      const name = prompt("Nome da pasta");
      if (name) patchData({ folders: [...data.folders, name] });
    }}>
      <label className="upload-zone">
        <input type="file" multiple onChange={(e) => upload(e.target.files)} accept=".pdf,.png,.jpg,.jpeg,.ppt,.pptx,.xls,.xlsx,.doc,.docx,.txt,.md" />
        <b>Enviar materiais de estudo</b>
        <span>PDFs, imagens, apresentacoes, planilhas, documentos e notas.</span>
      </label>
      <Filters>
        <Select value={folder} onChange={setFolder} options={["Todos", ...data.folders]} />
        <Select value={category} onChange={setCategory} options={["Todas", ...subjects]} />
      </Filters>
      <div className="file-grid">
        {files.map((file) => <article className="file-card" key={file.id}>
          <div className="file-icon">{file.type.includes("image") ? "IMG" : file.name.split(".").pop().toUpperCase()}</div>
          <h3>{file.name}</h3>
          <p>{file.category} · {file.folder}</p>
          <div className="card-actions">
            <button onClick={() => setPreview(file)}>Preview</button>
            <a className="button" href={file.data} download={file.name}>Baixar</a>
            <button onClick={() => rename(file)}>Renomear</button>
            <button className="danger" onClick={() => patchData({ materials: data.materials.filter((f) => f.id !== file.id) })}>Excluir</button>
          </div>
        </article>)}
      </div>
      {preview && <div className="modal-backdrop" onClick={() => setPreview(null)}><div className="modal wide" onClick={(e) => e.stopPropagation()}><button className="close" onClick={() => setPreview(null)}>×</button><h2>{preview.name}</h2>{preview.type.includes("image") ? <img className="preview-img" src={preview.data} /> : preview.type.includes("pdf") ? <iframe title="preview" src={preview.data} /> : <pre>{preview.text || "Preview indisponivel para este formato. Use o download."}</pre>}</div></div>}
    </Page>
  );
}

function Notes({ data, patchData, setModal }) {
  const [q, setQ] = useState("");
  const list = data.notes.filter((n) => `${n.title} ${n.subject} ${n.body}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Page title="Notas" action="Nova nota" onAction={() => setModal({ type: "note" })}>
      <input className="search" placeholder="Buscar por titulo, assunto ou conteudo" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="notes-grid">
        {list.map((n) => <article className="note-card" key={n.id}>
          <span>{n.subject}</span><h3>{n.title}</h3><p>{n.body}</p><small>Vinculos: {n.links || "nenhum"}</small>
          <div className="card-actions"><button onClick={() => setModal({ type: "note", item: n })}>Editar</button><button className="danger" onClick={() => patchData({ notes: data.notes.filter((x) => x.id !== n.id) })}>Excluir</button></div>
        </article>)}
      </div>
    </Page>
  );
}

function Stats({ data }) {
  const focus = data.pomodoroHistory.filter((h) => h.type === "focus");
  const totalMin = focus.reduce((a, h) => a + h.minutes, 0);
  const completedTopics = data.planner.filter((p) => p.done).length;
  const goalRate = Math.min(100, Math.round((focus.filter((h) => h.date === today()).length / data.settings.dailyGoal) * 100));
  const streak = calcStreak(focus);
  const bars = lastDays(7).map((d) => ({ date: d, minutes: focus.filter((h) => h.date === d).reduce((a, h) => a + h.minutes, 0) }));
  return (
    <Page title="Estatisticas">
      <div className="stats-grid">
        <Metric label="Tempo total" value={`${Math.round(totalMin / 60)}h`} />
        <Metric label="Sessoes" value={focus.length} />
        <Metric label="Topicos concluidos" value={completedTopics} />
        <Metric label="Meta de hoje" value={`${goalRate}%`} />
        <Metric label="Sequencia" value={`${streak} dias`} />
      </div>
      <Panel title="Estudo diario">
        <div className="bar-chart">{bars.map((b) => <div key={b.date}><span style={{ height: `${Math.max(8, b.minutes * 2)}px` }} /><small>{b.date.slice(5)}</small></div>)}</div>
      </Panel>
      <Panel title="Progresso mensal por assunto">
        {data.progress.map((p) => <SubjectProgress key={p.id} item={p} />)}
      </Panel>
    </Page>
  );
}

function Settings({ data, patchData, user, setSession, users, setUsers, notify }) {
  const [profile, setProfile] = useState(user);
  return (
    <Page title="Configuracoes">
      <div className="settings-page">
        <Panel title="Perfil">
          <Input label="Nome" value={profile.name} onChange={(name) => setProfile({ ...profile, name })} />
          <Input label="E-mail" value={profile.email} onChange={(email) => setProfile({ ...profile, email })} />
          <button className="primary" onClick={() => {
            setSession(profile);
            setUsers(users.map((u) => u.id === user.id ? { ...u, ...profile } : u));
            notify("Perfil atualizado.");
          }}>Salvar perfil</button>
        </Panel>
        <Panel title="Preferencias">
          <label className="toggle"><input type="checkbox" checked={data.settings.sound} onChange={(e) => patchData({ settings: { ...data.settings, sound: e.target.checked } })} /> Sons de notificacao</label>
          <label className="toggle"><input type="checkbox" checked={data.settings.dark} onChange={(e) => patchData({ settings: { ...data.settings, dark: e.target.checked } })} /> Modo escuro</label>
        </Panel>
      </div>
    </Page>
  );
}

function Modal({ modal, setModal, data, patchData, notify }) {
  const [form, setForm] = useState({});
  useEffect(() => setForm(modal?.item || {}), [modal]);
  if (!modal) return null;
  const save = () => {
    const id = form.id || crypto.randomUUID();
    if (modal.type === "reminder") upsert("reminders", { title: "", description: "", subject: subjects[0], priority: "Media", status: "Pendente", date: today(), time: "08:00", notify: false, ...form, id });
    if (modal.type === "date") upsert("dates", { title: "", type: "Estudo", date: today(), time: "08:00", highlight: false, description: "", ...form, id });
    if (modal.type === "note") upsert("notes", { title: "", subject: subjects[0], body: "", links: "", updatedAt: new Date().toISOString(), ...form, id });
    if (modal.type === "plan") upsert("planner", { subject: subjects[0], topic: "", day: "Segunda", minutes: 60, goal: "", revision: "D+7", done: false, ...form, id });
    notify("Salvo com sucesso.");
    setModal(null);
  };
  const upsert = (key, item) => patchData({ [key]: form.id ? data[key].map((x) => x.id === form.id ? item : x) : [...data[key], item] });
  return (
    <div className="modal-backdrop" onClick={() => setModal(null)}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close" onClick={() => setModal(null)}>×</button>
        <h2>{modal.item ? "Editar" : "Criar"} {modalLabel(modal.type)}</h2>
        {modal.type === "reminder" && <><Input label="Titulo" value={form.title} onChange={(title) => setForm({ ...form, title })} /><Textarea label="Descricao" value={form.description} onChange={(description) => setForm({ ...form, description })} /><Select label="Materia" value={form.subject || subjects[0]} onChange={(subject) => setForm({ ...form, subject })} options={subjects} /><Select label="Prioridade" value={form.priority || "Media"} onChange={(priority) => setForm({ ...form, priority })} options={priorities} /><Select label="Status" value={form.status || "Pendente"} onChange={(status) => setForm({ ...form, status })} options={["Pendente", "Concluido"]} /><Input label="Data limite" type="date" value={form.date || today()} onChange={(date) => setForm({ ...form, date })} /><Input label="Horario" type="time" value={form.time || "08:00"} onChange={(time) => setForm({ ...form, time })} /><label className="toggle"><input type="checkbox" checked={!!form.notify} onChange={(e) => setForm({ ...form, notify: e.target.checked })} /> Notificar</label></>}
        {modal.type === "date" && <><Input label="Titulo" value={form.title} onChange={(title) => setForm({ ...form, title })} /><Select label="Tipo" value={form.type || "Estudo"} onChange={(type) => setForm({ ...form, type })} options={eventTypes} /><Input label="Data" type="date" value={form.date || today()} onChange={(date) => setForm({ ...form, date })} /><Input label="Horario" type="time" value={form.time || "08:00"} onChange={(time) => setForm({ ...form, time })} /><Textarea label="Descricao" value={form.description} onChange={(description) => setForm({ ...form, description })} /><label className="toggle"><input type="checkbox" checked={!!form.highlight} onChange={(e) => setForm({ ...form, highlight: e.target.checked })} /> Destacar</label></>}
        {modal.type === "note" && <><Input label="Titulo" value={form.title} onChange={(title) => setForm({ ...form, title })} /><Select label="Materia" value={form.subject || subjects[0]} onChange={(subject) => setForm({ ...form, subject })} options={subjects} /><Textarea label="Nota" value={form.body} onChange={(body) => setForm({ ...form, body })} /><Input label="Vinculos" value={form.links} onChange={(links) => setForm({ ...form, links })} /></>}
        {modal.type === "plan" && <><Select label="Materia" value={form.subject || subjects[0]} onChange={(subject) => setForm({ ...form, subject })} options={subjects} /><Input label="Topico" value={form.topic} onChange={(topic) => setForm({ ...form, topic })} /><Select label="Dia" value={form.day || "Segunda"} onChange={(day) => setForm({ ...form, day })} options={["Segunda", "Terca", "Quarta", "Quinta", "Sexta", "Sabado", "Domingo"]} /><NumberInput label="Minutos" value={form.minutes || 60} onChange={(minutes) => setForm({ ...form, minutes })} /><Input label="Meta" value={form.goal} onChange={(goal) => setForm({ ...form, goal })} /><Input label="Ciclo de revisao" value={form.revision || "D+7"} onChange={(revision) => setForm({ ...form, revision })} /></>}
        <button className="primary" onClick={save}>Salvar</button>
      </div>
    </div>
  );
}

function Panel({ title, action, onAction, children }) {
  return <section className="panel"><div className="section-head"><h3>{title}</h3>{action && <button onClick={onAction}>{action}</button>}</div>{children}</section>;
}
function Page({ title, action, onAction, children }) {
  return <div className="page"><div className="page-title"><h2>{title}</h2>{action && <button className="primary" onClick={onAction}>{action}</button>}</div>{children}</div>;
}
function Filters({ children }) { return <div className="filters">{children}</div>; }
function Input({ label, value = "", onChange, type = "text" }) { return <label className="field"><span>{label}</span><input type={type} value={value} onChange={(e) => onChange(e.target.value)} required={label !== "Vinculos"} /></label>; }
function Textarea({ label, value = "", onChange }) { return <label className="field"><span>{label}</span><textarea value={value} onChange={(e) => onChange(e.target.value)} /></label>; }
function Select({ label, value, onChange, options }) { const el = <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o}>{o}</option>)}</select>; return label ? <label className="field"><span>{label}</span>{el}</label> : el; }
function NumberInput({ label, value, onChange }) { return <label className="mini-field"><span>{label}</span><input type="number" min="1" value={value} onChange={(e) => onChange(Number(e.target.value))} /></label>; }
function Progress({ value }) { return <div className="progress"><span style={{ width: `${value}%` }} /></div>; }
function Metric({ label, value }) { return <div className="metric-card"><span>{label}</span><b>{value}</b></div>; }
function Empty({ text }) { return <p className="empty">{text}</p>; }
function ReminderRow({ reminder, compact }) { return <div className="row"><div><b>{reminder.title}</b><span>{reminder.subject} · {reminder.date} {reminder.time}</span></div><em className={`priority ${reminder.priority}`}>{reminder.priority}</em>{!compact && <em>{reminder.status}</em>}</div>; }
function DateRow({ item, actions }) { return <div className="row"><div><b>{item.title}</b><span>{item.type} · {item.date} {item.time} {daysUntil(item.date) <= 2 ? "· proximo" : ""}</span></div>{actions}</div>; }
function FileRow({ file }) { return <div className="row"><div><b>{file.name}</b><span>{file.category} · {file.folder}</span></div></div>; }
function SubjectProgress({ item }) { return <div className="subject-progress"><div><b>{item.name}</b><span>{item.studyTime}h · {item.revisions} revisoes · confianca {item.confidence}%</span></div><Progress value={item.completion} /></div>; }
function History({ items }) { return <div className="history"><h4>Historico</h4>{items.slice(-8).reverse().map((h) => <span key={h.id}>{h.date} · {h.type} · {h.minutes} min</span>)}</div>; }
function DnaIllustration() { return <div className="dna"><i /><i /><i /><i /><i /></div>; }

function icon(item) {
  return ({ Dashboard: "▦", Pomodoro: "◴", Lembretes: "✓", Calendario: "□", Planejamento: "◇", Materiais: "▤", Notas: "✎", Estatisticas: "▥", Configuracoes: "⚙" }[item]);
}
function fmt(s) { return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
function daysUntil(date) { return Math.ceil((new Date(date) - new Date(today())) / 86400000); }
function beep() { const ctx = new AudioContext(); const o = ctx.createOscillator(); const g = ctx.createGain(); o.connect(g); g.connect(ctx.destination); o.frequency.value = 740; g.gain.value = 0.05; o.start(); setTimeout(() => { o.stop(); ctx.close(); }, 180); }
function fileToMaterial(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ id: crypto.randomUUID(), name: file.name, type: file.type || "application/octet-stream", size: file.size, folder: "Revisoes", category: subjects[0], data: reader.result, text: typeof reader.result === "string" ? reader.result.slice(0, 2000) : "", createdAt: new Date().toISOString() });
    reader.readAsDataURL(file);
  });
}
function calendarDays(month) {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return { day: d.getDate(), date: d.toISOString().slice(0, 10), inMonth: d.getMonth() === m - 1 };
  });
}
function lastDays(n) { return Array.from({ length: n }, (_, i) => today(i - n + 1)); }
function calcStreak(focus) {
  let streak = 0;
  for (let i = 0; i < 60; i++) {
    if (focus.some((h) => h.date === today(-i))) streak += 1;
    else if (i > 0) break;
  }
  return streak;
}
function modalLabel(type) { return { reminder: "lembrete", date: "data", note: "nota", plan: "sessao" }[type]; }

createRoot(document.getElementById("root")).render(<App />);
