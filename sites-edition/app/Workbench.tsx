import { useState, useRef, useEffect } from "react";
import { units, bank } from "./curriculum";
import { nearest, type Card } from "./recall";
import type { Feed } from "../worker/frontier";

type Exercise = [string, string, [unknown, unknown][]];
export const exercises: Exercise[] = [
  [
    "只允许查询归属当前用户的四位订单号。返回布尔值。",
    "function solve({id, owner, user}) {\n  return /^\\d{4}$/.test(id);\n}",
    [
      [{ id: "0012", owner: "A", user: "A" }, true],
      [{ id: "0034", owner: "B", user: "A" }, false],
      [{ id: "12", owner: "A", user: "A" }, false],
    ],
  ],
  [
    "计算剩余的输入容量，超出预算时返回 0。",
    "function solve({total, output, used}) {\n  return total - used;\n}",
    [
      [{ total: 4096, output: 1024, used: 2400 }, 672],
      [{ total: 1000, output: 300, used: 800 }, 0],
      [{ total: 500, output: 100, used: 0 }, 400],
    ],
  ],
  [
    "依次检查布尔数组，返回第一个失败项的下标。全部通过时返回 -1。",
    "function solve(stages) {\n  return stages.length;\n}",
    [
      [[true, false, true, false], 1],
      [[true, true], -1],
      [[false, true], 0],
    ],
  ],
  [
    "材料已按相关度排序。过滤过期材料，再取前两条的 id 数组。",
    "function solve(docs) {\n  return docs.slice(0, 2).map(d => d.id);\n}",
    [
      [
        [{ id: 1, old: true }, { id: 2 }, { id: 3 }],
        [2, 3],
      ],
      [[{ id: 4, old: true }], []],
      [
        [{ id: 5 }, { id: 6 }, { id: 7 }],
        [5, 6],
      ],
    ],
  ],
  [
    "每轮增加 15 分，达到目标或预算用尽就停止。返回实际使用的轮数。",
    "function solve({score, target, budget}) {\n  return budget;\n}",
    [
      [{ score: 35, target: 80, budget: 5 }, 3],
      [{ score: 35, target: 95, budget: 2 }, 2],
      [{ score: 80, target: 80, budget: 3 }, 0],
    ],
  ],
  [
    "本轮指定语言优先，其次读取当前用户偏好，缺省为中文。",
    "function solve({user, now, prefs}) {\n  return prefs[user] || '中文';\n}",
    [
      [{ user: "A", now: "英文", prefs: { A: "中文" } }, "英文"],
      [{ user: "B", prefs: { A: "英文" } }, "中文"],
      [{ user: "A", prefs: { A: "英文" } }, "英文"],
    ],
  ],
  [
    "返回精确率。没有预测正例时返回 null。tp 为正确拦截数，fp 为误拦数。",
    "function solve({tp, fp}) {\n  return tp / (tp + fp || 1);\n}",
    [
      [{ tp: 8, fp: 2 }, 0.8],
      [{ tp: 0, fp: 0 }, null],
      [{ tp: 0, fp: 2 }, 0],
    ],
  ],
  [
    "没有独立信号时返回 unknown。发现偏差且有否决权时返回 stop，只有偏差时返回 warn，其余返回 pass。",
    "function solve({signal, drift, veto}) {\n  return drift ? 'warn' : 'pass';\n}",
    [
      [{ signal: false, drift: true, veto: true }, "unknown"],
      [{ signal: true, drift: true, veto: true }, "stop"],
      [{ signal: true, drift: true, veto: false }, "warn"],
      [{ signal: true, drift: false, veto: true }, "pass"],
    ],
  ],
];
type Line = { value: string; ok: boolean };
function Sandbox({ i }: { i: number }) {
  const [prompt, starter, cases] = exercises[i];
  const [code, edit] = useState(starter),
    [lines, show] = useState<Line[]>([]),
    [busy, run] = useState(false),
    [error, fail] = useState("");
  const active = useRef<Worker | null>(null),
    timer = useRef(0);
  function stop() {
    active.current?.terminate();
    active.current = null;
    window.clearTimeout(timer.current);
  }
  useEffect(() => {
    try {
      edit(localStorage.getItem("lab:js:" + i) ?? starter);
    } catch {}
    return stop;
  }, [i, starter]);
  function change(v: string) {
    edit(v);
    show([]);
    fail("");
    try {
      localStorage.setItem("lab:js:" + i, v);
    } catch {}
  }
  function execute() {
    stop();
    run(true);
    fail("");
    show([]);
    function finish(msg = "") {
      stop();
      run(false);
      fail(msg);
    }
    try {
      const w = new Worker("/engines/quick.js", { type: "module" });
      active.current = w;
      timer.current = window.setTimeout(
        () => finish("执行时间过长，已终止。"),
        5000,
      );
      w.onmessage = ({ data }) => {
        show(data.lines ?? []);
        finish(data.error);
      };
      w.onerror = () => finish("执行器加载失败，请刷新后重试。");
      w.postMessage({ code, cases });
    } catch {
      finish("当前浏览器无法启动执行器。");
    }
  }
  return (
    <div className="coding">
      <p>{prompt}</p>
      <textarea
        aria-label="JavaScript 源码"
        value={code}
        spellCheck={false}
        maxLength={12000}
        disabled={busy}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
            e.preventDefault();
            execute();
          }
        }}
      />
      <div className="bar">
        <button className="action" disabled={busy} onClick={execute}>
          {busy ? "运行中…" : "运行测试"}
        </button>
        <button
          disabled={busy || code === starter}
          onClick={() => change(starter)}
        >
          恢复起始代码
        </button>
        <small>⌘ / Ctrl + Enter</small>
      </div>
      <p role="status">
        {error ||
          (lines.length
            ? lines.filter((x) => x.ok).length +
              " / " +
              cases.length +
              " 个用例通过"
            : "每个用例独立执行。返回 JSON 可表示的值，不可调用浏览器或网络。")}
      </p>
      {cases.map(([input, expected], j) => (
        <div className="case" key={j}>
          <code>{JSON.stringify(input)}</code>
          <span>
            期望 {JSON.stringify(expected)}{" "}
            {lines[j] && (
              <b className={lines[j].ok ? "good" : "bad"}>
                {lines[j].ok ? "通过" : "得到 " + lines[j].value}
              </b>
            )}
          </span>
        </div>
      ))}
    </div>
  );
}
function Tutor({
  i,
  q,
  cards,
  answers,
  go,
}: {
  i: number;
  q: number;
  cards: Record<string, Card>;
  answers: number[][];
  go: (i: number, q: number) => void;
}) {
  const [text, edit] = useState(""),
    [reply, set] = useState(""),
    [status, loading] = useState(""),
    [useModel, toggle] = useState(false),
    [match, pick] = useState({ k: i, j: q });
  const worker = useRef<Worker | null>(null),
    timeout = useRef(0);
  function stop() {
    worker.current?.terminate();
    worker.current = null;
    clearTimeout(timeout.current);
  }
  useEffect(() => stop, []);
  const weak = answers
    .flatMap((a, k) =>
      a.map((v, j) => ({
        k,
        j,
        v,
        score:
          (v < 0 ? 100 : 0) +
          (cards[units[k].id + "/" + j]?.misses ?? 0) +
          (i === k ? 0.5 : 0),
      })),
    )
    .filter((t) => t.v < 0 || t.score >= 1)
    .sort((a, b) => b.score - a.score)[0];
  const dest = weak ?? { k: i, j: q };
  function ask(input: string, review = false) {
    const point = review ? dest : nearest(input, i, q);
    const { k, j } = point,
      unit = units[k],
      question = bank[k][j],
      card = cards[unit.id + "/" + j];
    pick({ k, j });
    const record = card
      ? "这题你尝试了 " + card.attempts + " 次，答错 " + card.misses + " 次。"
      : "你还没有做过这道题。";
    const evidence = unit.body + " " + question[4];
    const local =
      (!review && "score" in point && !point.score
        ? "没有找到直接匹配的材料。可以先从当前题入手。"
        : record) +
      "\n" +
      evidence +
      "\n试一试：" +
      unit.task;
    set(local);
    if (!useModel) return;
    function fallback() {
      stop();
      loading("");
      set("本机生成暂不可用，以下是课程检索结果。\n" + local);
    }
    if (!("gpu" in navigator)) return fallback();
    loading("正在加载本机模型…");
    try {
      const w =
        worker.current ?? new Worker("/engines/tutor.js", { type: "module" });
      worker.current = w;
      timeout.current = window.setTimeout(fallback, 360000);
      w.onerror = fallback;
      w.onmessage = ({ data }) => {
        if (data.progress) return loading(data.progress);
        if (data.error) return fallback();
        clearTimeout(timeout.current);
        loading("");
        set(local + "\n\n本机模型补充 · 请结合课程核对\n" + data.answer);
      };
      w.postMessage([
        {
          role: "system",
          content:
            "你是一位中文工程导师。只根据材料简短回答。解释误区，举一个例子并给一个引导问题，不编造。材料：" +
            evidence +
            " 练习：" +
            question[0] +
            " 学习记录：" +
            record,
        },
        { role: "user", content: input },
      ]);
    } catch {
      fallback();
    }
  }
  return (
    <div className="mentor">
      <p>
        {weak
          ? "建议复习「" + units[weak.k].name + "」中的这道题。"
          : "从当前题目开始。"}
        {bank[dest.k][dest.j][0]}
      </p>
      <label>
        <input
          type="checkbox"
          checked={useModel}
          disabled={!!status}
          onChange={(e) => toggle(e.target.checked)}
        />{" "}
        启用本机 Qwen2.5 生成回答
      </label>
      <small>
        默认在本机检索课程与错题。生成模式需要 WebGPU，首次提问需下载约 310 MB
        的 模型。问题和进度留在浏览器。
      </small>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim()) ask(text.trim());
        }}
      >
        <input
          aria-label="向导师提问"
          placeholder="例如，精确率和召回率有什么区别？"
          maxLength={300}
          value={text}
          onChange={(e) => edit(e.target.value)}
        />
        <div className="bar">
          <button
            type="submit"
            className="action"
            disabled={!text.trim() || !!status}
          >
            提问
          </button>
          <button
            type="button"
            disabled={!!status}
            onClick={() => ask("针对我的错误，用一个反例说明正确做法。", true)}
          >
            分析我的薄弱点
          </button>
          {status && (
            <button
              type="button"
              onClick={() => {
                stop();
                loading("");
              }}
            >
              停止生成
            </button>
          )}
        </div>
      </form>
      <div role="status">
        {status && <small>{status}</small>}
        {reply && (
          <>
            <p>{reply}</p>
            <button onClick={() => go(match.k, match.j)}>
              练习相关题 · {units[match.k].name}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
type Props = Parameters<typeof Tutor>[0];
export function Workbench(props: Props) {
  const [panel, open] = useState("");
  return (
    <div className="workshop">
      <div className="bar">
        {["AI 导师", "写代码"].map((label) => (
          <button
            key={label}
            aria-expanded={panel === label}
            onClick={() => open(label === panel ? "" : label)}
          >
            {label}
          </button>
        ))}
        <a href="#practice">复习计划</a>
      </div>
      {panel === "AI 导师" ? (
        <Tutor {...props} />
      ) : panel ? (
        <Sandbox i={props.i} />
      ) : null}
    </div>
  );
}
export function Frontier() {
  const [feed, show] = useState<Feed | null>(null),
    [busy, load] = useState(false),
    [error, fail] = useState(false);
  async function read(refresh = false) {
    load(true);
    fail(false);
    try {
      const r = await fetch("/api/frontier", {
        method: refresh ? "POST" : "GET",
        headers: refresh ? { "X-Lab-Refresh": "1" } : {},
        signal: AbortSignal.timeout(17000),
      });
      const next = (await r.json()) as Feed;
      if (!Array.isArray(next.items)) throw Error();
      show(next);
      fail(!r.ok);
    } catch {
      fail(true);
    } finally {
      load(false);
    }
  }
  useEffect(() => {
    void read();
  }, []);
  return (
    <div className="frontier">
      <h2>前沿更新</h2>
      <p role="status">
        {feed?.checked
          ? "上次检查 " + new Date(feed.checked).toLocaleString("zh-CN")
          : "尚无检查记录"}{" "}
        · PyPI 与 Hugging Face Papers
      </p>
      <button disabled={busy} onClick={() => read(true)}>
        {busy ? "检查中…" : "检查更新"}
      </button>
      {error && <p>更新暂不可用，请稍后重试。</p>}
      {!!feed?.failed.length && (
        <p>未能读取 {feed.failed.join("、")}，已保留历史记录。</p>
      )}
      {feed && !feed.items.length && !busy && (
        <p>还没有收录记录。点击检查更新。</p>
      )}
      {feed?.items.map((item, n) => (
        <details key={item.id} open={n === 0}>
          <summary>
            {item.title}{" "}
            <small>
              {item.date} · {item.source}
            </small>
          </summary>
          <p>{item.note}</p>
          <div className="bar">
            <a target="_blank" rel="noreferrer" href={item.url}>
              阅读原文
            </a>
            <a href={"#" + units[item.lesson].id}>
              关联课程 · {units[item.lesson].name}
            </a>
          </div>
        </details>
      ))}
    </div>
  );
}
