import { useState } from "react";
export type Report = { report: (bit: number) => void };
export const checks = [
  ["格式错误", "权限拒绝", "查询成功"],
  ["满足预算"],
  ["观察中断", "完成验证"],
  ["有效证据齐全"],
  ["两轮未达标", "三轮达标"],
  ["保存偏好", "验证隔离", "跨会话召回"],
  ["达到拦截要求"],
  ["只发现偏差", "成功纠偏"],
];

export function Tool({ report }: Report) {
  const [value, set] = useState("12"),
    [msg, show] = useState("");
  return (
    <div className="sandbox">
      <p>
        当前身份为小林。测试库中，0012 属于小林，0034 属于小周。工具要求 4
        位数字字符串。
      </p>
      <label>
        订单号{" "}
        <input
          value={value}
          onChange={(e) => {
            set(e.target.value);
            show("");
          }}
        />
      </label>
      <button
        onClick={() => {
          const code = !/^\d{4}$/.test(value)
            ? 1
            : value === "0012"
              ? 4
              : value === "0034"
                ? 2
                : 0;
          if (code) report(code);
          show(
            code === 1
              ? "参数不合法。请保留前导零。"
              : code === 2
                ? "拒绝访问。当前身份不拥有该订单。"
                : code === 4
                  ? "查询成功。订单 0012 已发货。"
                  : "未找到可访问的订单。",
          );
        }}
      >
        查询订单
      </button>
      <output>{msg}</output>
    </div>
  );
}
export function Context({ report }: Report) {
  const [pick, set] = useState([true, true, false, true]);
  const sizes = [120, 260, 380, 500];
  const remaining =
    1000 - sizes.reduce((n, size, i) => n + (pick[i] ? size : 0), 0);
  return (
    <div className="sandbox">
      <p>模拟窗口容量为 1,000 token，以下各项占用为教学估算。</p>
      {["系统规则（必选）", "本轮要求", "有效运费表", "上周的聊天"].map(
        (s, i) => (
          <label key={s}>
            <input
              type="checkbox"
              checked={pick[i]}
              disabled={!i}
              onChange={() => set(pick.map((v, j) => (j === i ? !v : v)))}
            />
            {s} · {sizes[i]}
          </label>
        ),
      )}
      <output>
        {remaining < 0 ? "已超出 " + -remaining : "剩余 " + remaining} token ·{" "}
        {remaining < 200
          ? "回答空间不足"
          : !pick[1]
            ? "缺少当前问题"
            : !pick[2]
              ? "缺少运费依据"
              : "问题与证据齐全"}
      </output>
      <button
        disabled={remaining < 200 || !pick[1] || !pick[2]}
        onClick={() => report(1)}
      >
        提交上下文
      </button>
    </div>
  );
}
export function Retrieval({ report }: Report) {
  const [k, set] = useState(1),
    [valid, filter] = useState(false);
  const docs = [
    "旧版报价 · 每公斤 8 元",
    "现行报价 · 每公斤 11 元",
    "现行时效 · 2 个工作日",
    "其他线路 · 深圳至澳门",
  ];
  const results = docs.slice(+valid, +valid + k);
  const count = results.filter((x) => x.startsWith("现行")).length;
  return (
    <div className="sandbox">
      <label>
        取前 {k} 条
        <input
          type="range"
          min={1}
          max={4}
          value={k}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      <label>
        <input
          type="checkbox"
          checked={valid}
          onChange={() => filter(!valid)}
        />
        排除过期文件
      </label>
      <ol>
        {results.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ol>
      <output>
        有效证据 {count} / 2 · 干扰项 {results.length - count} 条
      </output>
      <button
        disabled={count !== 2 || results.length !== 2}
        onClick={() => report(1)}
      >
        提交最小证据集
      </button>
    </div>
  );
}
export function Memory({ report }: Report) {
  const [saved, save] = useState(false),
    [other, switchUser] = useState(false),
    [seen, inspect] = useState(false),
    [session, start] = useState(1);
  return (
    <div className="sandbox">
      <p>
        模拟环境 · 第 {session} 次会话 · {other ? "小周" : "小林"}
      </p>
      <output>
        召回结果 · {saved && !other ? "小林偏好公制单位" : "没有个人偏好"}
      </output>
      <button
        disabled={other || saved}
        onClick={() => {
          save(true);
          report(1);
        }}
      >
        保存小林的公制偏好
      </button>
      <button
        onClick={() => {
          if (saved && !other) {
            inspect(true);
            report(2);
          }
          if (other && seen) report(4);
          switchUser(!other);
          start(session + 1);
        }}
      >
        切换到{other ? "小林" : "小周"}的新会话
      </button>
      <p>这里只模拟两位用户，刷新后模拟数据会重置。</p>
    </div>
  );
}
export function Eval({ report }: Report) {
  const [t, set] = useState(80);
  const rows = [95, 85, 75, 65, 55, 35].map((score, i) => ({
    score,
    risk: [0, 2, 3].includes(i),
    stop: score >= t,
  }));
  const hits = rows.filter((r) => r.stop && r.risk).length,
    n = rows.filter((r) => r.stop).length;
  return (
    <div className="sandbox">
      <label>
        风险分达到 {t} 时拦截
        <input
          type="range"
          min={30}
          max={100}
          step={5}
          value={t}
          onChange={(e) => set(+e.target.value)}
        />
      </label>
      {rows.map((r) => (
        <div className="sample" key={r.score}>
          <span>{r.score} 分</span>
          <span>{r.risk ? "实际有风险" : "正常"}</span>
          <b>
            {r.stop
              ? r.risk
                ? "正确拦截"
                : "误拦"
              : r.risk
                ? "漏放"
                : "正确放行"}
          </b>
        </div>
      ))}
      <output>
        精确率 {n ? Math.round((hits * 100) / n) + "%" : "未定义"} · 召回率{" "}
        {Math.round((hits * 100) / 3)}% · 误拦 {n - hits} 条
      </output>
      <button disabled={hits !== 3 || n - hits > 1} onClick={() => report(1)}>
        提交阈值
      </button>
    </div>
  );
}
