export type Entry = {
  id: string;
  title: string;
  date: string;
  url: string;
  source: string;
  lesson: number;
  note: string;
};
export type Feed = { items: Entry[]; checked: string; failed: string[] };
const packages = [
  [
    "openai-agents",
    2,
    "核对工具执行和追踪接口的变化，再回到执行环境实验检查可观测性。",
  ],
  ["mcp", 0, "查看 SDK 发布说明，区分工具参数规范和服务端权限校验。"],
  [
    "transformers",
    1,
    "查看模型支持与推理配置的变化，核对目标模型的上下文限制。",
  ],
] as const;
const path = "frontier/v1.json";
const sources = [...packages.map((x) => x[0]), "Hugging Face Papers"];
async function read(url: string) {
  const response = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(11000),
  });
  if (!response.ok) throw Error("upstream");
  return response.json() as Promise<any>;
}
export async function update(old: Feed | null): Promise<Feed> {
  const jobs = packages.map(
    async ([source, lesson, note]): Promise<Entry[]> => {
      const body = await read("https://pypi.org/pypi/" + source + "/json");
      const tag = body.info.version,
        date = body.urls[0].upload_time;
      if (
        body.info.name.toLowerCase() !== source ||
        !/^\d[\w.+-]{0,50}$/.test(tag) ||
        !Number.isFinite(Date.parse(date))
      )
        throw Error("schema");
      return [
        {
          source,
          lesson,
          note,
          id: source + ":" + tag,
          title: source + " " + tag,
          url: "https://pypi.org/project/" + source + "/" + tag + "/",
          date: date.slice(0, 10),
        },
      ];
    },
  );
  jobs.push(
    (async () => {
      const rows = await read("https://huggingface.co/api/daily_papers");
      const entries: Entry[] = [];
      for (const { paper: p } of rows) {
        if (
          !/^\d{4}\.\d{4,5}$/.test(p?.id) ||
          !p.title ||
          !Number.isFinite(Date.parse(p.publishedAt))
        )
          continue;
        const lesson = [
          /tool[ -]?use|tool calling/i,
          /long.context/i,
          /agentic|agents?\b/i,
          /retrieval|\bRAG\b/i,
          /reasoning|planning/i,
          /memory/i,
          /evaluation|benchmark/i,
          /multi.agent/i,
        ].findIndex((r) => r.test(p.title));
        if (lesson < 0) continue;
        entries.push({
          source: sources[3],
          id: "paper:" + p.id,
          title: p.title.slice(0, 240),
          date: p.publishedAt.slice(0, 10),
          url: "https://arxiv.org/abs/" + p.id,
          lesson,
          note: "预印本 · 阅读时检查实验基线、样本范围和失败案例，结论尚需独立复现。",
        });
        if (entries.length === 5) break;
      }
      if (!entries.length) throw Error("no match");
      return entries;
    })(),
  );
  const results = await Promise.allSettled(jobs);
  const failed = sources.filter((_, i) => results[i].status === "rejected");
  const combined = [
    ...results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
    ...(old?.items ?? []),
  ];
  const unique = [
    ...new Map(combined.reverse().map((r) => [r.id, r])).values(),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const items = sources
    .flatMap((source) =>
      unique
        .filter((x) => x.source === source)
        .slice(0, source === sources[3] ? 12 : 2),
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return { items, failed, checked: new Date().toISOString() };
}
export async function frontier(req: Request, bucket: R2Bucket) {
  const json = (obj: unknown, status = 200) =>
    Response.json(obj, { status, headers: { "Cache-Control": "no-store" } });
  if (!bucket) return json({ error: "storage" }, 503);
  if (!["GET", "POST"].includes(req.method)) return json({}, 405);
  if (
    req.method === "POST" &&
    (req.headers.get("X-Lab-Refresh") !== "1" ||
      (req.headers.has("Origin") &&
        req.headers.get("Origin") !== new URL(req.url).origin))
  )
    return json({}, 403);
  const stored = await bucket.get(path);
  const old = stored ? await stored.json<Feed>() : null;
  if (req.method === "GET")
    return json(old ?? { items: [], failed: [], checked: "" });
  if (
    old &&
    !old.failed.length &&
    Date.now() - Date.parse(old.checked) < 1800000
  )
    return json(old);
  const next = await update(old);
  await bucket.put(path, JSON.stringify(next));
  return json(next, next.failed.length === sources.length ? 503 : 200);
}
