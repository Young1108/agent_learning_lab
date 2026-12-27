import variant from "@jitl/quickjs-singlefile-cjs-release-sync";
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";
// 只向访客虚拟机传递源码和 JSON 数据，不注册宿主对象。
self.onmessage = async ({ data: { code, cases } }) => {
  try {
    const wasm = await newQuickJSWASMModuleFromVariant(variant);
    const end = Date.now() + 900;
    const lines = [];
    for (const [input, expected] of cases) {
      const vm = wasm.newContext();
      try {
        vm.runtime.setMemoryLimit(12 * 1024 * 1024);
        vm.runtime.setMaxStackSize(256 * 1024);
        vm.runtime.setInterruptHandler(() => Date.now() > end);
        const result = vm.evalCode(
          '"use strict";\n' +
            code +
            "\n;JSON.stringify(solve(" +
            JSON.stringify(input) +
            '),(_,v)=>{if(typeof v==="number"&&!Number.isFinite(v))throw Error("返回值不是有限数字");return v}).slice(0,512)',
        );
        if (result.error) {
          const error = vm.dump(result.error);
          result.error.dispose();
          throw new Error(String(error?.message || error).slice(0, 250));
        }
        const value = vm.getString(result.value);
        result.value.dispose();
        lines.push({ value, ok: value === JSON.stringify(expected) });
      } finally {
        vm.dispose();
      }
    }
    postMessage({ lines });
  } catch (e) {
    postMessage({
      error: String(e.message).includes("interrupted")
        ? "运行超时，请检查循环的停止条件。"
        : String(e.message).slice(0, 250),
    });
  }
};
