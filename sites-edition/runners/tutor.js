import { CreateMLCEngine } from "@mlc-ai/web-llm";
let engine;
self.onmessage = async ({ data }) => {
  try {
    for (let attempt = 0; !engine; attempt++) {
      try {
        engine = await CreateMLCEngine("Qwen2.5-0.5B-Instruct-q4f32_1-MLC", {
          initProgressCallback: ({ text }) => postMessage({ progress: text }),
        });
      } catch (err) {
        if (attempt > 0) throw err;
        postMessage({ progress: "模型加载中断，正在重试…" });
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
    const result = await engine.chat.completions.create({
      messages: data,
      temperature: 0.25,
      max_tokens: 260,
    });
    const answer = result.choices[0]?.message.content;
    if (!answer) throw Error();
    postMessage({ answer });
  } catch {
    postMessage({ error: true });
  }
};
