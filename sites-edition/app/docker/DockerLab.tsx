"use client";

import { type FormEvent, useEffect, useState } from "react";

type ScenarioId = "host" | "dockerV1" | "dockerV2" | "rollback" | "prod";

type Scenario = {
  title: string;
  shortTitle: string;
  command: string;
  version: "v1" | "v2";
  place: string;
  hostname: string;
  appEnv: string;
  shopName: string;
  takeaway: string;
};

type Note = {
  id: string;
  text: string;
  at: string;
  version: "v1" | "v2";
};

type Lesson = {
  number: string;
  title: string;
  detail: string;
  scenarioId?: ScenarioId;
  action?: "note";
};

const noteStorageKey = "docker-deploy-demo:notes";

const scenarios: Record<ScenarioId, Scenario> = {
  host: {
    title: "实验 0：不用 Docker，先在本机跑",
    shortTitle: "本机直接跑",
    command: "make host",
    version: "v1",
    place: "你的电脑上（没用容器）",
    hostname: "你的 Mac 主机名",
    appEnv: "host",
    shopName: "本机直接跑（对照现在的 PM2）",
    takeaway: "此时程序、Python 和运行环境都直接在你的电脑上。",
  },
  dockerV1: {
    title: "实验 1：用 Docker 跑 v1 测试店",
    shortTitle: "Docker v1",
    command: "make docker-v1",
    version: "v1",
    place: "Docker 容器里",
    hostname: "容器 ID（示意）",
    appEnv: "test",
    shopName: "测试店",
    takeaway: "程序和 Python 已打包进镜像；本机不再需要为它单独安装运行环境。",
  },
  dockerV2: {
    title: "实验 3：升级到 v2",
    shortTitle: "升级 v2",
    command: "make docker-v2",
    version: "v2",
    place: "Docker 容器里",
    hostname: "新的容器 ID（示意）",
    appEnv: "test",
    shopName: "测试店",
    takeaway: "升级是换装有 v2 的新箱子，外部挂载的留言数据不随箱子消失。",
  },
  rollback: {
    title: "实验 4：回滚到 v1",
    shortTitle: "回滚 v1",
    command: "make rollback",
    version: "v1",
    place: "Docker 容器里",
    hostname: "新的容器 ID（示意）",
    appEnv: "test",
    shopName: "测试店",
    takeaway: "回滚不是重新安装依赖，而是重新启动已打好的 v1 镜像。",
  },
  prod: {
    title: "实验 5：同一程序，换生产店说明书",
    shortTitle: "切换生产配置",
    command: "make prod",
    version: "v1",
    place: "Docker 容器里",
    hostname: "容器 ID（示意）",
    appEnv: "prod",
    shopName: "生产店",
    takeaway: "版本仍是 v1；只换 .env 配置，就能把同一镜像切换为生产店。",
  },
};

const lessons: Lesson[] = [
  {
    number: "0",
    title: "本机直接跑",
    detail: "make host",
    scenarioId: "host",
  },
  {
    number: "1",
    title: "Docker 跑 v1",
    detail: "make docker-v1",
    scenarioId: "dockerV1",
  },
  {
    number: "2",
    title: "写下一句留言",
    detail: "保存后再升级",
    action: "note",
  },
  {
    number: "3",
    title: "升级到 v2",
    detail: "make docker-v2",
    scenarioId: "dockerV2",
  },
  {
    number: "4",
    title: "回滚到 v1",
    detail: "make rollback",
    scenarioId: "rollback",
  },
  {
    number: "5",
    title: "切换生产配置",
    detail: "make prod",
    scenarioId: "prod",
  },
];

function formatChinaTime(): string {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date());
}

function readStoredNotes(): Note[] {
  if (typeof globalThis.localStorage === "undefined") {
    return [];
  }

  const value = globalThis.localStorage.getItem(noteStorageKey);
  if (!value) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(
        (item): item is Note =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as Note).id === "string" &&
          typeof (item as Note).text === "string" &&
          typeof (item as Note).at === "string" &&
          ((item as Note).version === "v1" || (item as Note).version === "v2"),
      )
      .slice(0, 30);
  } catch {
    return [];
  }
}

export default function DockerLab() {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("host");
  const [notes, setNotes] = useState<Note[]>([]);
  useEffect(() => setNotes(readStoredNotes()), []);
  const [noteText, setNoteText] = useState("");
  const [notice, setNotice] = useState("从实验 0 开始，逐个点击体验变化。");
  const [copyNotice, setCopyNotice] = useState("");
  const current = scenarios[scenarioId];

  function selectScenario(id: ScenarioId) {
    setScenarioId(id);
    setCopyNotice("");
    setNotice(`已切换：${scenarios[id].title}`);
  }

  function goToNotes() {
    setNotice("现在写一句留言；随后切换到 v2，确认它仍在。 ");
    document.getElementById("notes-title")?.scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("note")?.focus({ preventScroll: true });
  }

  function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = noteText.trim().slice(0, 200);
    if (!text) {
      setNotice("先写一句留言，再保存。 ");
      return;
    }

    const entry: Note = {
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      text,
      at: formatChinaTime(),
      version: current.version,
    };
    const nextNotes = [entry, ...notes].slice(0, 30);
    setNotes(nextNotes);
    window.localStorage.setItem(noteStorageKey, JSON.stringify(nextNotes));
    setNoteText("");
    setNotice("留言已保留在当前浏览器。接着切换版本，确认它仍在。 ");
  }

  function resetDemo() {
    setScenarioId("host");
    setNotes([]);
    setNoteText("");
    setCopyNotice("");
    window.localStorage.removeItem(noteStorageKey);
    setNotice("已恢复初始演示：本机 v1、没有留言。 ");
  }

  async function copyCommand() {
    try {
      await navigator.clipboard.writeText(current.command);
      setCopyNotice("命令已复制");
    } catch {
      setCopyNotice("复制失败，请手动选择命令");
    }
  }

  return (
    <main className="lab-shell" data-version={current.version}>
      <nav aria-label="课程导航"><a href="/#courses">AI Learning Lab · 深入课程</a> / Docker 学习实验室</nav>
      <section className="hero" aria-labelledby="page-title">
        <div className="hero-copy">

          <h1 id="page-title">换箱子，不换数据。</h1>
          <p className="hero-summary">
            用六个小实验，亲眼看见版本、配置和数据如何分开。
          </p>
        </div>
        <div className="hero-seal" aria-label={`当前模拟版本 ${current.version}`}>
          <span>当前箱子</span>
          <strong>{current.version}</strong>
          <small>{current.appEnv === "prod" ? "生产说明书" : "测试说明书"}</small>
        </div>
      </section>

      <section className="browser-note" aria-label="托管版说明">
        <strong>浏览器学习模拟，不是真实 Docker。</strong>
        <span>本页按钮只展示预期变化；真正的构建、健康检查与容器操作仍需在本地项目执行。</span>
      </section>

      <section className="lesson-layout" aria-label="Docker 学习实验">
        <aside className="experiment-panel">
          <p className="section-kicker">按顺序试一遍</p>
          <h2>六个小实验</h2>
          <div className="experiment-list">
            {lessons.map((lesson) => {
              const isActive = lesson.scenarioId === scenarioId;
              return (
                <button
                  className={`experiment-button${isActive ? " is-active" : ""}`}
                  key={lesson.number}
                  onClick={() => {
                    if (lesson.scenarioId) {
                      selectScenario(lesson.scenarioId);
                    } else {
                      goToNotes();
                    }
                  }}
                  type="button"
                  aria-current={isActive ? "step" : undefined}
                >
                  <span className="experiment-index">{lesson.number}</span>
                  <span>
                    <strong>{lesson.title}</strong>
                    <small>{lesson.detail}</small>
                  </span>
                </button>
              );
            })}
          </div>
          <p className="panel-hint">
            点击任一实验即可查看它会改变什么；真正运行时请在本地项目执行对应命令。
          </p>
        </aside>

        <section className="counter-panel" aria-labelledby="counter-title">
          <div className="counter-heading">
            <div>
              <p className="section-kicker">模拟中的迷你知识库柜台</p>
              <h2 id="counter-title">{current.shopName}</h2>
            </div>
            <span className="version-pill">镜像 {current.version}</span>
          </div>

          <p className="status-notice" role="status">
            {notice}
          </p>

          <div className="state-cards">
            <article className="state-card">
              <p>1. 我在哪运行</p>
              <strong>{current.place}</strong>
              <small>主机名：{current.hostname}</small>
            </article>
            <article className="state-card">
              <p>2. 环境配置（.env）</p>
              <strong>{current.appEnv}</strong>
              <small>{current.shopName}</small>
            </article>
            <article className="state-card state-card-version">
              <p>3. 版本（镜像）</p>
              <strong>{current.version}</strong>
              <small>打包时写进箱子</small>
            </article>
          </div>

          <section className="command-panel" aria-labelledby="command-title">
            <div>
              <p className="section-kicker">本机要运行的命令</p>
              <h3 id="command-title">{current.title}</h3>
            </div>
            <div className="command-line">
              <code>{current.command}</code>
              <button onClick={copyCommand} type="button">
                复制命令
              </button>
            </div>
            <p>{copyNotice || current.takeaway}</p>
          </section>
        </section>
      </section>

      <section className="notes-section" aria-labelledby="notes-title">
        <div>
          <p className="section-kicker">数据卷实验</p>
          <h2 id="notes-title">先留一句话，再换箱子</h2>
          <p>
            在本地 Docker Demo 中，留言会写到 <code>data/notes.json</code>；换版本或重启容器后仍会保留。
          </p>
        </div>
        <form onSubmit={saveNote}>
          <label htmlFor="note">试着写：这是升级前留下的</label>
          <div className="note-form-row">
            <input
              id="note"
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              maxLength={200}
              placeholder="写一句给下一次升级看的话"
            />
            <button type="submit">写下并保留</button>
          </div>
          <small>托管学习版仅保存到当前浏览器；它不连接或替代本地 Docker 数据卷。</small>
        </form>
        <ul className="notes-list" aria-label="已保存的模拟留言">
          {notes.length === 0 ? (
            <li className="empty-note">还没有留言。先写一句，再切换到“升级 v2”。</li>
          ) : (
            notes.map((note) => (
              <li key={note.id}>
                <strong>{note.text}</strong>
                <span>写于 {note.at} · 当时版本 {note.version}</span>
              </li>
            ))
          )}
        </ul>
        <button className="reset-button" onClick={resetDemo} type="button">
          恢复初始演示
        </button>
      </section>

      <section className="mapping-section" aria-labelledby="mapping-title">
        <div className="mapping-heading">
          <p className="section-kicker">把它映射到真实项目</p>
          <h2 id="mapping-title">这三个东西，各自负责什么？</h2>
        </div>
        <div className="mapping-grid">
          <article>
            <span className="mapping-number">01</span>
            <h3>镜像</h3>
            <p>装着某次代码和运行环境。升级与回滚，主要就是换它。</p>
            <code>docker-deploy-demo:v1</code>
          </article>
          <article>
            <span className="mapping-number">02</span>
            <h3>配置</h3>
            <p>告诉同一镜像现在是测试店还是生产店，不必重新打包代码。</p>
            <code>env/test.env · env/prod.env</code>
          </article>
          <article>
            <span className="mapping-number">03</span>
            <h3>数据卷</h3>
            <p>容器外的持久数据。换箱子时，它应该留在原地。</p>
            <code>./data:/data</code>
          </article>
        </div>
      </section>

      <footer className="site-footer">
        <p>
          这是浏览器里的交互学习版，不能替代本地 Docker 实验。真正执行前，先在项目目录运行 <code>make check</code>。
        </p>
      </footer>
    </main>
  );
}
