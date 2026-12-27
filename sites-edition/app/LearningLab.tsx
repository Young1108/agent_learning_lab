"use client";

import { useMemo, useState, useEffect } from "react";
import {
  runGraphDemo,
  runHarnessDemo,
  runLoopDemo,
  type GraphResult,
  type HarnessConfig,
  type HarnessResult,
  type LoopResult,
} from "./lab-model.mjs";

import { Workbench, Frontier } from "./Workbench";
import { grade, restoreCards, type Card } from "./recall";
import { units, bank, stages } from "./curriculum";
import {
  Tool,
  Context,
  Retrieval,
  Memory,
  Eval,
  checks,
  type Report,
} from "./Practice";
const sources = [
  {
    label: "Harness Engineering",
    publisher: "OpenAI",
    date: "2026-02-11",
    maturity: "emerging",
    url: "https://openai.com/index/harness-engineering/",
    note: "Agent-first 团队如何设计可见环境、仓库知识、结构约束与反馈回路。",
  },
  {
    label: "Loop Engineering",
    publisher: "IBM",
    date: "2026-07-17",
    maturity: "emerging",
    url: "https://www.ibm.com/think/topics/loop-engineering",
    note: "目标、行动、观察、调整，以及调度、状态、工具和人工门禁。",
  },
  {
    label: "Graph Engineering",
    publisher: "Eigent",
    date: "2026-07-21",
    maturity: "proposed",
    url: "https://www.eigent.ai/blog/graph-engineering-ai-agents",
    note: "多个反馈循环之间的权威、节奏、否决边与外部锚点；仍是单一组织提出的新标签。",
  },
  {
    label: "Workflows and agents",
    publisher: "LangChain",
    date: "持续更新",
    maturity: "established",
    url: "https://docs.langchain.com/oss/python/langgraph/workflows-agents",
    note: "显式状态图、节点、边、条件路由和持久执行的 Work Graph。",
  },
];

const tacitCards = [
  {
    title: "先看失败落在哪一层",
    situation:
      "Agent 会写代码，却总要人类复制日志和截图才能继续。你先注意到什么？",
    cues: "卡点跨任务重复；完成证据存在但在 Agent 视野外；重试没有带来新反馈。先补 Harness，而不是继续改提示。",
  },
  {
    title: "先看问题是否跨轮出现",
    situation:
      "手动执行很顺，一到每周自动运行就重复修改、无限重试。你先注意到什么？",
    cues: "单次运行能完成，缺的是跨轮状态、预算、停止和升级条件。问题落在 Loop。",
  },
  {
    title: "先看局部绿色是否背离真实目标",
    situation:
      "速度、质量分、成本指标都变绿，续费率却持续下降。你先注意到什么？",
    cues: "局部循环能解释自己的成功，但缺少共同目标所有者和不可自改的外部锚点。问题进入 Graph 层。",
  },
];

function Toggle({
  checked,
  label,
  detail,
  onChange,
}: {
  checked: boolean;
  label: string;
  detail: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={`toggle-row ${checked ? "is-on" : ""}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="toggle-ui" aria-hidden="true" />
      <span>
        <strong>{label}</strong>
        <small>{detail}</small>
      </span>
    </label>
  );
}

function HarnessLab({ report }: Report) {
  const [config, setConfig] = useState<HarnessConfig>({
    tools: true,
    observability: false,
    constraints: true,
    completionProof: true,
  });
  const [result, setResult] = useState<HarnessResult | null>(null);

  const [guess, predict] = useState("");
  const phases = ["行动", "观察", "约束", "完成验证", "全部通过"];
  const outcome = result
    ? ["act", "observe", "constrain", "prove", null].indexOf(result.failedAt)
    : -1;
  function update(key: keyof HarnessConfig, value: boolean) {
    predict("");
    setConfig((current) => ({ ...current, [key]: value }));
    setResult(null);
  }

  return (
    <article className="lab-card" id="harness-lab">
      <div className="lab-title">
        <div>
          <p>单次运行控制半径</p>
          <h3>Harness Lab</h3>
        </div>
        <span className="maturity emerging">emerging</span>
      </div>
      <p className="lab-intro">
        亲手拆掉或补回 Agent
        的执行环境，观察它究竟卡在行动、观察、约束还是完成证明。
      </p>
      <div className="lab-workbench">
        <div className="control-stack">
          <Toggle
            checked={config.tools}
            label="工具可调用"
            detail="文件、终端、浏览器与测试"
            onChange={(value) => update("tools", value)}
          />
          <Toggle
            checked={config.observability}
            label="环境可观察"
            detail="日志、指标与界面状态回到上下文"
            onChange={(value) => update("observability", value)}
          />
          <Toggle
            checked={config.constraints}
            label="结构约束"
            detail="依赖方向与边界由机器检查"
            onChange={(value) => update("constraints", value)}
          />
          <Toggle
            checked={config.completionProof}
            label="完成证据"
            detail="测试与用户路径决定何时停止"
            onChange={(value) => update("completionProof", value)}
          />
          <button
            className="run-button"
            type="button"
            onClick={() => {
              const r = runHarnessDemo(config);
              setResult(r);
              if (r.failedAt === "observe") report(1);
              else if (!r.failedAt) report(2);
            }}
          >
            运行一次 Agent
          </button>
        </div>
        <div className="trace-panel" aria-live="polite">
          <div className="trace-head">
            <span>执行记录</span>
            <b>{result ? result.status : "等待运行"}</b>
          </div>
          {result ? (
            <>
              <ol className="trace-list">
                {result.trace.map((item) => (
                  <li
                    className={item.ok ? "trace-ok" : "trace-bad"}
                    key={item.phase}
                  >
                    <span>{item.phase}</span>
                    <p>{item.text}</p>
                  </li>
                ))}
              </ol>
              <p className="result-note">
                {guess
                  ? guess === phases[outcome]
                    ? "预测正确。"
                    : "实际结果为「" + phases[outcome] + "」。"
                  : ""}
                {result.failedAt
                  ? "调整对应开关，再运行一次。"
                  : result.explanation}
              </p>
            </>
          ) : (
            <div className="forecast">
              <strong>预测一下，哪一步会先中断？</strong>
              <p>按执行顺序检查配置，选一个结果再运行。</p>
              {phases.map((phase) => (
                <button
                  key={phase}
                  aria-pressed={guess === phase}
                  onClick={() => predict(phase)}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    aria-hidden="true"
                  >
                    <circle
                      cx="9"
                      cy="9"
                      r="7"
                      fill="none"
                      stroke="currentColor"
                    />
                    {guess === phase && (
                      <circle cx="9" cy="9" r="4" fill="currentColor" />
                    )}
                  </svg>
                  {phase}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

function LoopLab({ report }: Report) {
  const [target, setTarget] = useState(80);
  const [budget, setBudget] = useState(5);
  const [result, setResult] = useState<LoopResult | null>(null);

  return (
    <article className="lab-card" id="loop-lab">
      <div className="lab-title">
        <div>
          <p>重复运行控制半径</p>
          <h3>Loop Lab</h3>
        </div>
        <span className="maturity emerging">emerging</span>
      </div>
      <p className="lab-intro">
        调整目标和预算，真实跑一遍“行动—观察—调整”，并看到循环究竟因收敛、预算还是轮次停止。
      </p>
      <div className="loop-controls">
        <label>
          <span>
            验证目标 <b>{target}</b>
          </span>
          <input
            type="range"
            min="65"
            max="95"
            step="5"
            value={target}
            onChange={(event) => {
              setTarget(Number(event.target.value));
              setResult(null);
            }}
          />
        </label>
        <label>
          <span>
            预算轮次 <b>{budget}</b>
          </span>
          <input
            type="range"
            min="1"
            max="5"
            value={budget}
            onChange={(event) => {
              setBudget(Number(event.target.value));
              setResult(null);
            }}
          />
        </label>
        <button
          className="run-button"
          type="button"
          onClick={() => {
            if (target === 80 && (budget === 2 || budget === 3))
              report(budget === 2 ? 1 : 2);
            setResult(
              runLoopDemo({
                initialScore: 35,
                targetScore: target,
                maxIterations: 5,
                budget,
              }),
            );
          }}
        >
          启动有界循环
        </button>
      </div>
      <div className="loop-stage" aria-live="polite">
        {result ? (
          <>
            <div className="loop-summary">
              <span>停止原因</span>
              <strong>{result.status}</strong>
              <span>运行 {result.iterations} 轮</span>
              <strong>最终 {result.finalScore}</strong>
            </div>
            <div className="iteration-grid">
              {result.trace.map((item) => (
                <div className="iteration" key={item.iteration}>
                  <span>ITER {item.iteration}</span>
                  <b>
                    {item.before} → {item.score}
                  </b>
                  <div className="score-track">
                    <i style={{ width: `${item.score}%` }} />
                  </div>
                  <p>{item.observation}</p>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="empty-state">
            初始质量固定为 35，每轮最多改善
            15。把目标拉高或预算压低，观察循环如何诚实地失败。
          </p>
        )}
      </div>
    </article>
  );
}

function GraphLab({ report }: Report) {
  const [anchorEnabled, setAnchorEnabled] = useState(false);
  const [vetoEnabled, setVetoEnabled] = useState(false);
  const [result, setResult] = useState<GraphResult | null>(null);

  const nodes = useMemo(
    () => [
      { name: "速度循环", metric: "96", tone: "cyan" },
      { name: "自动质量分", metric: "91", tone: "violet" },
      { name: "成本循环", metric: "90", tone: "amber" },
      {
        name: "真实续费率",
        metric: result ? String(result.retention) : "?",
        tone: result?.systemHealthy ? "green" : "red",
      },
    ],
    [result],
  );

  return (
    <article className="lab-card" id="graph-lab">
      <div className="lab-title">
        <div>
          <p>多循环治理半径</p>
          <h3>Graph Lab</h3>
        </div>
        <span className="maturity proposed">proposed</span>
      </div>
      <p className="lab-intro">
        让三个局部指标同时变绿，再决定是否接入不可自我改写的外部锚点和治理否决边。
      </p>
      <div className="graph-workbench">
        <div className="graph-canvas">
          {nodes.map((node) => (
            <div className={`graph-node ${node.tone}`} key={node.name}>
              <span>{node.name}</span>
              <strong>{node.metric}</strong>
            </div>
          ))}
          <div className={`graph-edge anchor ${anchorEnabled ? "is-on" : ""}`}>
            外部事实
          </div>
          <div className={`graph-edge veto ${vetoEnabled ? "is-on" : ""}`}>
            否决 / 回滚
          </div>
        </div>
        <div className="control-stack compact">
          <Toggle
            checked={anchorEnabled}
            label="接入外部锚点"
            detail="真实续费率与人工抽检只读"
            onChange={(value) => {
              setAnchorEnabled(value);
              setResult(null);
            }}
          />
          <Toggle
            checked={vetoEnabled}
            label="连接治理否决边"
            detail="发现偏差后能冻结阈值并回滚"
            onChange={(value) => {
              setVetoEnabled(value);
              setResult(null);
            }}
          />
          <button
            className="run-button"
            type="button"
            onClick={() => {
              const r = runGraphDemo({ anchorEnabled, vetoEnabled });
              setResult(r);
              if (anchorEnabled) report(vetoEnabled ? 2 : 1);
            }}
          >
            运行多循环系统
          </button>
        </div>
      </div>
      <div className="event-stream" aria-live="polite">
        {result ? (
          result.events.map((event, index) => (
            <div
              className={`event ${event.kind}`}
              key={`${event.kind}-${index}`}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <p>{event.text}</p>
            </div>
          ))
        ) : (
          <p className="empty-state">
            默认状态会复现“局部仪表盘全绿、真实目标下跌”。再逐步接入锚点和否决边。
          </p>
        )}
      </div>
    </article>
  );
}

function TacitBridge() {
  const [revealed, setRevealed] = useState<number[]>([]);

  return (
    <section className="section tacit-section" id="learning-method">
      <div className="section-heading">
        <h2>先训练注意力，再学习术语</h2>
        <span>
          不把直觉神秘化：先写下你看见的信号，再展开可观察的参考线索，把隐性判断桥接成显性知识。
        </span>
      </div>
      <div className="tacit-grid">
        {tacitCards.map((card, index) => {
          const isRevealed = revealed.includes(index);
          return (
            <article className="tacit-card" key={card.title}>
              <span className="tacit-number">0{index + 1}</span>
              <h3>{card.title}</h3>
              <p>{card.situation}</p>
              <textarea
                aria-label={`${card.title}：写下你的观察`}
                placeholder="先写下你的观察与判断依据…"
              />
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setRevealed((current) =>
                    current.includes(index) ? current : [...current, index],
                  )
                }
                disabled={isRevealed}
              >
                {isRevealed ? "参考线索已展开" : "写完后展开参考线索"}
              </button>
              {isRevealed && <div className="cue-answer">{card.cues}</div>}
            </article>
          );
        })}
      </div>
    </section>
  );
}

const labs = [
  Tool,
  Context,
  HarnessLab,
  Retrieval,
  LoopLab,
  Memory,
  Eval,
  GraphLab,
];
const key = "ai-lab:path:v2";
type Progress = {
  cards: Record<string, Card>;
  last: number;
  experiments: number[];
  answers: number[][];
};
const blank = (): Progress => ({
  last: 0,
  cards: {},
  experiments: units.map(() => 0),
  answers: bank.map((q) => q.map(() => 0)),
});
function restore() {
  const data = blank();
  const raw = localStorage.getItem(key);
  if (raw) {
    const old = JSON.parse(raw);
    if (Number.isInteger(old.last) && units[old.last]) data.last = old.last;
    units.forEach((u, i) => {
      const n = old.experiments?.[i];
      data.experiments[i] =
        Number.isInteger(n) && n >= 0 ? n & ((1 << checks[i].length) - 1) : 0;
      data.answers[i] = bank[i].map((_, j) =>
        [1, -1].includes(old.answers?.[i]?.[j]) ? old.answers[i][j] : 0,
      );
    });
  } else {
    const old = JSON.parse(
      localStorage.getItem("ai-lab:practice:v1") || "null",
    );
    if (old) {
      data.last = [2, 4, 7][old.last] ?? 0;
      [2, 4, 7].forEach((i, n) => {
        const m = old.marks?.[n];
        data.answers[i][0] = m === "passed" ? 1 : m === "review" ? -1 : 0;
      });
    }
  }
  data.cards = restoreCards(
    raw ? JSON.parse(raw).cards : undefined,
    data.answers,
    Date.now(),
  );
  return data;
}
function Studio() {
  const [data, set] = useState(blank),
    [ready, init] = useState(false),
    [local, safe] = useState(true);
  const [view, mode] = useState("labs"),
    [node, focus] = useState(0),
    [q, ask] = useState(0),
    [answer, choose] = useState(-1),
    [offset, rotate] = useState(0);
  const i = data.last,
    u = units[i],
    Lab = labs[i],
    row = data.answers[i];
  const labDone = (k: number) =>
    data.experiments[k] === (1 << checks[k].length) - 1;
  const done = (k: number) =>
    labDone(k) && data.answers[k].every((v) => v === 1);
  const status = (k: number) =>
    done(k)
      ? "已通过"
      : data.answers[k].includes(-1)
        ? "待复习"
        : data.experiments[k] || data.answers[k].some(Boolean)
          ? "学习中"
          : "未开始";
  const passed = units.filter((_, k) => done(k)).length;
  const tasks = data.answers.flatMap((a, k) => a.map((v, j) => ({ k, j, v })));
  const [now, tick] = useState(0);
  useEffect(() => {
    const update = () => tick(Date.now());
    update();
    const t = setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", update);
    };
  }, []);
  const plan = tasks
    .flatMap((t) => {
      const card = data.cards[units[t.k].id + "/" + t.j];
      return card ? [{ ...t, ...card }] : [];
    })
    .sort((a, b) => a.due - b.due);
  const due = plan.filter((t) => t.due <= now);
  const upcoming = plan.filter((t) => t.due > now);
  const another = due.find((t) => t.k !== i || t.j !== q);
  const cardId = u.id + "/" + q;
  const wrong = tasks.filter((t) => t.v === -1);
  const revisit = wrong.find((t) => t.k !== i || t.j !== q);
  const next = units.findIndex((_, k) => !done(k) && k !== i);
  function reset(j: number) {
    ask(j);
    choose(-1);
    rotate(Math.floor(Math.random() * 3));
  }
  useEffect(() => {
    let initial = blank();
    try {
      initial = restore();
    } catch {
      safe(false);
    }
    const index = units.findIndex((x) => "#" + x.id === location.hash);
    if (index >= 0) initial.last = index;
    set(initial);
    focus(initial.last);
    reset(
      Math.max(
        0,
        initial.answers[initial.last].findIndex((v) => v !== 1),
      ),
    );
    init(true);
    function sync(event?: HashChangeEvent) {
      const hash = location.hash.slice(1);
      mode(["network", "practice"].includes(hash) ? hash : "labs");
      const k = units.findIndex((x) => x.id === hash);
      if (event && k >= 0) {
        set((d) => ({ ...d, last: k }));
        focus(k);
        reset(0);
      }
      if (["network", "practice", "labs"].includes(hash) || k >= 0)
        requestAnimationFrame(() =>
          document.getElementById("labs")?.scrollIntoView(),
        );
    }
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    if (ready && local)
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        safe(false);
      }
  }, [data, ready, local]);
  function go(k: number, j?: number) {
    const r = data.answers[k];
    set({ ...data, last: k });
    focus(k);
    mode("labs");
    reset(j ?? (r.includes(-1) ? r.indexOf(-1) : Math.max(0, r.indexOf(0))));
    history.replaceState(null, "", "#" + units[k].id);
    requestAnimationFrame(() => {
      const el = document.getElementById(j === undefined ? "labs" : "selftest");
      el?.scrollIntoView();
      el?.focus({ preventScroll: true });
    });
  }
  const question = bank[i][q];
  const target = units[node];
  const linked = units
    .map((unit, k) => (unit.deps.includes(node) ? k : -1))
    .filter((k) => k >= 0);
  return (
    <section className="academy" id="labs" tabIndex={-1}>
      <aside className="path">
        <h2>Agent 工程课</h2>
        <progress max={units.length} value={passed} aria-label="课程通过数" />
        <small>
          {passed} / {units.length} 已通过 · {local ? "本机保存" : "无法保存"}
        </small>
        <div className="curriculum-list">
          {stages.map((stage, s) => (
            <div key={stage}>
              <h3>{stage}</h3>
              {units.map(
                (unit, k) =>
                  Math.floor(k / 2) === s && (
                    <button
                      key={unit.id}
                      title={unit.en}
                      aria-current={
                        i === k && view === "labs" ? "step" : undefined
                      }
                      onClick={() => go(k)}
                    >
                      {unit.name}
                      <small>{status(k)}</small>
                    </button>
                  ),
              )}
            </div>
          ))}
        </div>
        <select
          aria-label="切换课程"
          value={view === "labs" ? i : ""}
          onChange={(e) => go(+e.target.value)}
        >
          <option disabled value="">
            选择课程
          </option>
          {stages.map((stage, s) => (
            <optgroup key={stage} label={stage}>
              {units.map(
                (unit, k) =>
                  Math.floor(k / 2) === s && (
                    <option key={k} value={k}>
                      {unit.name} · {status(k)}
                    </option>
                  ),
              )}
            </optgroup>
          ))}
        </select>
        <div className="shortcuts">
          <a href="#practice">到期 {due.length}</a>
          <a href="#network" aria-label="知识网络与图谱">
            知识图谱
          </a>
        </div>
      </aside>
      <div className="bench">
        {view === "network" ? (
          <div id="network">
            <h1>知识图谱</h1>
            <p>从上往下、同层从左往右读。选择节点，查看先修课和学习记录。</p>
            <div className="map">
              <svg
                viewBox="0 0 100 400"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {units.map((unit, k) =>
                  unit.deps.map((d) => {
                    const x = 24 + 52 * (d % 2),
                      y = 50 + 100 * Math.floor(d / 2),
                      xx = 24 + 52 * (k % 2),
                      yy = 50 + 100 * Math.floor(k / 2);
                    return (
                      <path
                        key={k + "-" + d}
                        d={
                          yy - y === 200
                            ? d === 1
                              ? "M 76 50 H 99 V 250 H 76"
                              : "M 76 150 H 50 V 300 H 24 V 350"
                            : "M " + x + " " + y + " L " + xx + " " + yy
                        }
                        fill="none"
                        vectorEffect="non-scaling-stroke"
                        strokeWidth="2"
                        stroke={
                          node === k || node === d ? "#75f2d0" : "#48675e"
                        }
                      />
                    );
                  }),
                )}
              </svg>
              {units.map((unit, k) => (
                <button
                  key={k}
                  onClick={() => focus(k)}
                  aria-pressed={node === k}
                  className={done(k) ? "master" : ""}
                >
                  {unit.name}
                  <small>{status(k)}</small>
                </button>
              ))}
            </div>
            <div className="detail" aria-live="polite">
              <h2>
                {target.en} · {target.name}
              </h2>
              <p>{target.goal}</p>
              <p>
                实验{labDone(node) ? "已完成" : "未完成"} · 答对{" "}
                {data.answers[node].filter((v) => v === 1).length} / 4 题
              </p>
              {[
                ["建议先学", target.deps],
                ["后续课程", linked],
              ].map(([label, arr]) => (
                <div key={String(label)}>
                  {String(label)}　
                  {(arr as number[]).length
                    ? (arr as number[]).map((k) => (
                        <button key={k} onClick={() => focus(k)}>
                          {units[k].name} · {status(k)}
                        </button>
                      ))
                    : "无"}
                </div>
              ))}
              <button className="action" onClick={() => go(node)}>
                进入{target.name}实验
              </button>
            </div>
          </div>
        ) : view === "practice" ? (
          <div id="practice">
            <h1>题库与复习</h1>
            <div className="reviewplan">
              <h2>到期复习 · {due.length} 题</h2>
              <p>
                答错后 10 分钟再练。到期答对后，间隔依次为 1、3、7、14、30、60
                天。提前练习不延后计划。
              </p>
              {due.length ? (
                <button
                  className="action"
                  onClick={() => go(due[0].k, due[0].j)}
                >
                  开始到期复习
                </button>
              ) : (
                <p>
                  {upcoming.length
                    ? "暂时没有到期题目。"
                    : "完成第一道自测后，这里会生成复习计划。"}
                </p>
              )}
              {upcoming.length > 0 && (
                <p>
                  下次复习 · {new Date(upcoming[0].due).toLocaleString("zh-CN")}{" "}
                  · {units[upcoming[0].k].name}
                </p>
              )}
              {plan.length > 0 && (
                <details>
                  <summary>查看全部安排</summary>
                  {plan.map((t) => (
                    <button
                      className="line"
                      key={t.k + "-" + t.j}
                      onClick={() => go(t.k, t.j)}
                    >
                      {units[t.k].name} · 第 {t.j + 1} 题
                      <small>
                        {t.due <= now
                          ? "已到期"
                          : new Date(t.due).toLocaleString("zh-CN")}
                      </small>
                    </button>
                  ))}
                </details>
              )}
            </div>
            <p>
              答对 {tasks.filter((t) => t.v === 1).length} / {tasks.length} 题 ·{" "}
              {wrong.length} 道待复习 · {tasks.filter((t) => !t.v).length}{" "}
              道未答
            </p>
            {wrong.length ? (
              <button
                className="action"
                onClick={() => go(wrong[0].k, wrong[0].j)}
              >
                重做错题
              </button>
            ) : (
              <p>目前没有错题。选择任意一道题即可开始练习。</p>
            )}
            {units.map((unit, k) => (
              <details key={k} open={data.answers[k].includes(-1) || k === i}>
                <summary>
                  {unit.name} · {data.answers[k].filter((v) => v === 1).length}{" "}
                  / 4
                </summary>
                {bank[k].map(([text], j) => (
                  <button className="line" key={j} onClick={() => go(k, j)}>
                    {text}
                    <small>
                      {["待复习", "未答", "答对"][data.answers[k][j] + 1]}
                    </small>
                  </button>
                ))}
              </details>
            ))}
          </div>
        ) : (
          <>
            <h1>{u.title}</h1>
            <p>{u.body}</p>
            <Workbench
              key={"workshop-"+i}
              i={i}
              q={q}
              cards={data.cards}
              answers={data.answers}
              go={go}
            />
            <div className="mission">
              <h2>
                {u.en} · {u.name}
              </h2>
              <p>{u.task}</p>
              <div role="status">
                {checks[i].map((label, j) => (
                  <span
                    className={data.experiments[i] & (1 << j) ? "hit" : ""}
                    key={j}
                  >
                    {label} ·{" "}
                    {data.experiments[i] & (1 << j) ? "已完成" : "待验证"}
                  </span>
                ))}
              </div>
            </div>
            <Lab
              key={i}
              report={(bit) =>
                set((d) => ({
                  ...d,
                  experiments: d.experiments.map((v, k) =>
                    k === i ? v | bit : v,
                  ),
                }))
              }
            />
            <section id="selftest" className="quiz" tabIndex={-1}>
              <h2>情境自测 · {q + 1} / 4</h2>
              <div className="picker">
                {row.map((v, j) => (
                  <button
                    key={j}
                    aria-current={q === j ? "step" : undefined}
                    onClick={() => reset(j)}
                  >
                    第 {j + 1} 题 · {["复习", "未答", "答对"][v + 1]}
                  </button>
                ))}
              </div>
              <p>{question[0]}</p>
              {[0, 1, 2].map((a) => {
                const n = (a + offset) % 3;
                return (
                  <button
                    className="choice"
                    key={a}
                    disabled={answer >= 0}
                    aria-pressed={answer === n}
                    onClick={() => {
                      choose(n);
                      const time = Date.now();
                      tick(time);
                      set({
                        ...data,
                        cards: {
                          ...data.cards,
                          [cardId]: grade(data.cards[cardId], n === 0, time),
                        },
                        answers: data.answers.map((r, k) =>
                          k === i
                            ? r.map((v, j) =>
                                j === q ? (n === 0 ? 1 : -1) : v,
                              )
                            : r,
                        ),
                      });
                    }}
                  >
                    {question[1 + n]}
                  </button>
                );
              })}
              <div role="status">
                {answer >= 0 && (
                  <p>
                    <b>{answer === 0 ? "答对了。" : "还需复习。"}</b>
                    {question[4]}
                    <br />
                    下次复习 ·{" "}
                    {new Date(data.cards[cardId].due).toLocaleString("zh-CN")}
                  </p>
                )}
              </div>
              {answer >= 0 && (
                <div className="controls">
                  {another && (
                    <button onClick={() => go(another.k, another.j)}>
                      下一道到期题
                    </button>
                  )}
                  {answer !== 0 && (
                    <button onClick={() => reset(q)}>再试一次</button>
                  )}
                  {row.some((v, j) => v !== 1 && j !== q) && (
                    <button
                      onClick={() =>
                        reset(row.findIndex((v, j) => v !== 1 && j !== q))
                      }
                    >
                      继续练习
                    </button>
                  )}
                  {revisit && (
                    <button onClick={() => go(revisit.k, revisit.j)}>
                      复习下一道错题
                    </button>
                  )}
                  <a href="#practice">查看题库</a>
                </div>
              )}
              <p>
                {done(i)
                  ? passed === 8
                    ? "八节课全部通过，可以进入拓展课。"
                    : "本课已通过。"
                  : "完成全部实验检查点并答对 4 道题即可通过本课。"}
              </p>
              {row.every((v) => v === 1) && !labDone(i) && (
                <button onClick={() => go(i)}>返回实验</button>
              )}
              {done(i) &&
                (next >= 0 ? (
                  <button className="advance" onClick={() => go(next)}>
                    下一课 · {units[next].name}
                  </button>
                ) : (
                  <a href="#courses">进入拓展课</a>
                ))}
            </section>
          </>
        )}
      </div>
    </section>
  );
}
export function LearningLab() {
  return (
    <main className="ai-home" id="top">
      <nav className="top-nav" aria-label="主导航">
        <a className="brand" href="#top">
          <span>AI</span> Learning Lab
        </a>
        <div className="nav-links">
          <a href="#network" aria-label="知识网络与图谱">
            知识图谱
          </a>
          <a href="#labs">课程</a>
          <a href="#practice">复习</a>
          <a href="#courses">拓展课</a>

          <a href="#sources">前沿更新</a>
        </div>
        <a className="nav-cta" href="/agent-foundations.html">
          基础课
        </a>
      </nav>

      <Studio />

      <section className="section network-section">
        <div className="section-heading split">
          <div>
            <h2>从一次执行到多循环治理</h2>
          </div>
          <span>
            从“模型能调用工具”一路走到“多个优化循环如何不互相欺骗”。每个知识点都说明它依赖谁、优化什么、不能解决什么。
          </span>
        </div>
        <div
          className="comparison-table"
          role="table"
          aria-label="三个工程层级对比"
        >
          <div className="comparison-row comparison-head" role="row">
            <span role="columnheader">层级</span>
            <span role="columnheader">核心问题</span>
            <span role="columnheader">可运行产物</span>
            <span role="columnheader">典型误区</span>
          </div>
          {[
            [
              "Harness",
              "一次运行能不能完成？",
              "工具、日志、约束、完成证明",
              "只改提示，不改环境",
            ],
            [
              "Loop",
              "重复运行能不能收敛？",
              "状态、验证器、预算、停止条件",
              "无限重试等于自动化",
            ],
            [
              "Graph",
              "多个循环会不会共同漂移？",
              "所有权、否决边、节奏、外部锚点",
              "局部指标全绿就是成功",
            ],
          ].map((row) => (
            <div className="comparison-row" role="row" key={row[0]}>
              {row.map((cell) => (
                <span role="cell" key={cell}>
                  {cell}
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      <TacitBridge />

      <section className="section library-section" id="courses">
        <div className="section-heading split">
          <div>
            <h2>深入课程</h2>
          </div>
          <span>
            从 Agent 的运行机制，到用 Git 管理代码、用 Docker 部署应用。
          </span>
        </div>
        <div className="course-grid">
          <a className="course-card foundations" href="/agent-foundations.html">
            <span>FOUNDATION COURSE · 18+ INTERACTIONS</span>
            <h3>现代 Agent 完整拼图</h3>
            <p>
              Tool Calling、ReAct、Agent Loop、MCP、MCP
              Server、多智能体与前沿概念雷达。
            </p>
            <b>进入课程</b>
          </a>
          <a className="course-card git" href="/git-workflow.html">
            <span>ENGINEERING COURSE · RUNNABLE SIMULATOR</span>
            <h3>Git Workflow 实验室</h3>
            <p>
              用图形化提交网络理解 merge、rebase、冲突、远端同步和协作分支。
            </p>
            <b>进入课程</b>
          </a>
          <a className="course-card docker" href="/docker">
            <h3>Docker 学习实验室</h3>
            <p>
              写下一条留言，切换容器版本、回滚应用、替换环境配置，看看哪些数据会留下来。
            </p>
            <b>进入六个实验</b>
          </a>
        </div>
      </section>

      <section className="section sources-section" id="sources">
        <Frontier />
        <div className="section-heading split">
          <div>
            <h2>所有新知识都回到一手来源</h2>
          </div>
          <span>
            “Graph Engineering”当前标记为
            proposed；来源支持定义，不等于证明行业已形成统一标准。
          </span>
        </div>
        <div className="source-grid">
          {sources.map((source) => (
            <a
              className="source-card"
              href={source.url}
              target="_blank"
              rel="noreferrer"
              key={source.label}
            >
              <div>
                <span>{source.publisher}</span>
                <i className={`maturity ${source.maturity}`}>
                  {source.maturity}
                </i>
              </div>
              <h3>{source.label}</h3>
              <p>{source.note}</p>
              <small>{source.date} · 打开原始来源</small>
            </a>
          ))}
        </div>
      </section>

      <footer>
        <a className="brand" href="#top">
          <span>AI</span> Learning Lab
        </a>
        <p>
          为产品与工程人员建立持续生长的 AI 知识网络。
          <br />
          学习进度保存在当前浏览器。前沿更新单独标注来源与日期。
        </p>
        <div>
          <a href="/agent-foundations.html">Agent 基础馆</a>
          <a href="/git-workflow.html">Git 实验室</a>
          <a href="/docker">Docker 实验室</a>
          <a href="#sources">来源</a>
        </div>
      </footer>
    </main>
  );
}
