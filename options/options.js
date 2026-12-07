import {
  getSettings,
  saveSettings,
  maskKey,
  uid,
  searchAvailability,
} from "../lib/storage.js";
import { testKey, probeDomains, sanitizeKey, AGNES_DOMAINS, tavilyTest } from "../lib/api.js";

const providerListEl = document.getElementById("providerList");
const addProviderBtn = document.getElementById("addProviderBtn");
const defaultProviderEl = document.getElementById("defaultProvider");
const defaultModelEl = document.getElementById("defaultModel");
const contextEnabledEl = document.getElementById("contextEnabled");
const contextWindowEl = document.getElementById("contextWindow");
const autoCompressAtEl = document.getElementById("autoCompressAt");
const dialogModeEl = document.getElementById("dialogMode");
const dialogConfirmEl = document.getElementById("dialogConfirmAccept");
const dialogPromptEl = document.getElementById("dialogPromptText");
// 网页搜索（Tavily）
const tavilyApiKeyEl = document.getElementById("tavilyApiKey");
const tavilyBaseUrlEl = document.getElementById("tavilyBaseUrl");
const tavilyMaxResultsEl = document.getElementById("tavilyMaxResults");
const tavilyDepthEl = document.getElementById("tavilyDepth");
const tavilyIncludeAnswerEl = document.getElementById("tavilyIncludeAnswer");
const searchEnabledEl = document.getElementById("searchEnabled");
const searchEnabledField = document.getElementById("searchEnabledField");
const tavilyTestBtn = document.getElementById("tavilyTestBtn");
const tavilyTestStatusEl = document.getElementById("tavilyTestStatus");
const saveBtn = document.getElementById("saveBtn");
const saveStatusEl = document.getElementById("saveStatus");

let settings = null;

init();

async function init() {
  settings = await getSettings();
  // 版本标记：一眼看出"现在跑的是不是最新构建"
  try {
    const badge = document.getElementById("verBadge");
    if (badge) badge.textContent = "v" + chrome.runtime.getManifest().version;
  } catch (_) {}
  render();
  addProviderBtn.addEventListener("click", addProvider);
  saveBtn.addEventListener("click", save);
  defaultProviderEl.addEventListener("change", renderDefaultModels);
  // 填 Key 的同时立刻让开关变得可点（不用保存就能看到效果）
  if (tavilyApiKeyEl) {
    tavilyApiKeyEl.addEventListener("input", () => {
      settings.tavilyApiKey = sanitizeKey(tavilyApiKeyEl.value);
      renderSearch();
    });
  }
  if (tavilyTestBtn) tavilyTestBtn.addEventListener("click", testSearch);
}

function render() {
  providerListEl.innerHTML = "";
  settings.providers.forEach((p, idx) => providerListEl.appendChild(providerCard(p, idx)));
  renderDefaultSelectors();
  contextEnabledEl.checked = settings.contextEnabled !== false;
  if (contextWindowEl) contextWindowEl.value = String(settings.contextWindow || 128000);
  if (autoCompressAtEl) autoCompressAtEl.value = String(Math.round((settings.autoCompressAt || 0.9) * 100));
  if (dialogModeEl) dialogModeEl.value = ["ai", "auto", "off"].includes(settings.dialogMode) ? settings.dialogMode : "ai";
  if (dialogConfirmEl) dialogConfirmEl.value = settings.dialogConfirmAccept === true ? "true" : "false";
  if (dialogPromptEl) dialogPromptEl.value = typeof settings.dialogPromptText === "string" ? settings.dialogPromptText : "";
  renderSearch();
}

// 网页搜索：填值 + 联动开关
// 开关**没有 Key 时必须灰掉** —— 用户要求"没有添加 API 就默认不启用搜索"，
// 直接画成不可用，比让用户勾完保存才发现"搜不了"要清楚得多（这条规则在运行时由
// storage.js 的 searchAvailability() 再兜一次，两边同一套判断）。
function renderSearch() {
  if (tavilyApiKeyEl) tavilyApiKeyEl.value = typeof settings.tavilyApiKey === "string" ? settings.tavilyApiKey : "";
  if (tavilyBaseUrlEl) tavilyBaseUrlEl.value = settings.tavilyBaseUrl || "https://api.tavily.com";
  if (tavilyMaxResultsEl) tavilyMaxResultsEl.value = String(settings.tavilyMaxResults || 5);
  if (tavilyDepthEl) tavilyDepthEl.value = settings.tavilyDepth === "advanced" ? "advanced" : "basic";
  if (tavilyIncludeAnswerEl) tavilyIncludeAnswerEl.checked = settings.tavilyIncludeAnswer !== false;
  if (searchEnabledEl) searchEnabledEl.checked = settings.searchEnabled === true;

  const hasKey = !!(settings.tavilyApiKey && String(settings.tavilyApiKey).trim());
  if (searchEnabledEl) searchEnabledEl.disabled = !hasKey;
  if (tavilyTestStatusEl) {
    if (!hasKey) {
      tavilyTestStatusEl.textContent = "先填 API Key 才能测试";
      tavilyTestStatusEl.className = "hint";
    } else if (tavilyTestStatusEl.textContent === "先填 API Key 才能测试") {
      tavilyTestStatusEl.textContent = "";
    }
  }
}

// 「测试搜索」用**表单里的值**跑一次最短查询（不用先保存），让用户在保存前就知道对不对。
async function testSearch() {
  if (!tavilyTestBtn) return;
  tavilyTestBtn.disabled = true;
  if (tavilyTestStatusEl) {
    tavilyTestStatusEl.textContent = "正在测试…";
    tavilyTestStatusEl.className = "hint";
  }
  try {
    const r = await tavilyTest({
      apiKey: sanitizeKey(tavilyApiKeyEl ? tavilyApiKeyEl.value : ""),
      baseUrl: String((tavilyBaseUrlEl && tavilyBaseUrlEl.value) || "https://api.tavily.com").replace(/\/+$/, ""),
      timeoutMs: 20000,
    });
    if (r.ok) {
      tavilyTestStatusEl.textContent = `✓ 搜索可用（返回 ${r.count} 条：${(r.sample || "").slice(0, 40) || "（无标题）"}）`;
      tavilyTestStatusEl.className = "save-status";
    } else {
      tavilyTestStatusEl.textContent = "✗ " + String(r.msg || "").slice(0, 200);
      tavilyTestStatusEl.className = "save-status err";
    }
  } catch (err) {
    tavilyTestStatusEl.textContent = "✗ 测试失败：" + ((err && err.message) || err);
    tavilyTestStatusEl.className = "save-status err";
  } finally {
    tavilyTestBtn.disabled = false;
  }
}

function providerCard(p, idx) {
  const card = document.createElement("div");
  card.className = "provider-card";

  const head = document.createElement("div");
  head.className = "card-head";
  const title = document.createElement("div");
  title.className = "card-title";
  title.textContent = p.name || "未命名供应商";
  head.appendChild(title);

  const delBtn = document.createElement("button");
  delBtn.className = "danger tiny";
  delBtn.textContent = "删除供应商";
  delBtn.addEventListener("click", () => {
    if (confirm(`确定删除供应商「${p.name}」及其全部 Key？`)) {
      settings.providers.splice(idx, 1);
      render();
    }
  });
  head.appendChild(delBtn);
  card.appendChild(head);

  // 基本信息
  const row1 = document.createElement("div");
  row1.className = "row";
  row1.appendChild(textField("名称", p.name, (v) => (p.name = v)));
  row1.appendChild(textField("Base URL", p.baseUrl, (v) => (p.baseUrl = v)));
  card.appendChild(row1);

  // ===== 兼容方式：OpenAI 兼容 / Anthropic 兼容（二选一）=====
  // 两家的**接口路径、鉴权头、消息格式、流事件**都不一样，所以必须显式选一个。
  const compatRow = document.createElement("div");
  compatRow.className = "row";
  const compatLabel = document.createElement("label");
  compatLabel.className = "field";
  const compatSpan = document.createElement("span");
  compatSpan.textContent = "兼容方式";
  const compatSel = document.createElement("select");
  for (const [val, text] of [
    ["openai", "OpenAI 兼容（/chat/completions · Authorization: Bearer）"],
    ["anthropic", "Anthropic 兼容（/messages · x-api-key）"],
  ]) {
    const o = document.createElement("option");
    o.value = val;
    o.textContent = text;
    compatSel.appendChild(o);
  }
  compatSel.value = p.apiCompat === "anthropic" ? "anthropic" : "openai";
  compatSel.addEventListener("change", () => {
    p.apiCompat = compatSel.value;
    render(); // 换兼容方式后，下面"实际会发什么"的提示要跟着变
  });
  compatLabel.appendChild(compatSpan);
  compatLabel.appendChild(compatSel);
  compatRow.appendChild(compatLabel);
  card.appendChild(compatRow);

  const compatHint = document.createElement("p");
  compatHint.className = "hint";
  compatHint.textContent =
    compatSel.value === "anthropic"
      ? "Anthropic 兼容：会请求 {BaseURL}/messages，自动带 x-api-key 与 anthropic-version: 2023-06-01（若你在下面自定义了同名头，以你的为准）。system 提示词会自动挪到独立的 system 字段，相邻同角色消息会自动合并；「深度思考」开关在这条接入上不发送（Anthropic 的 extended thinking 参数与 OpenAI 那套不通用）。"
      : "OpenAI 兼容：会请求 {BaseURL}/chat/completions，自动带 Authorization: Bearer <Key>（若你在下面自定义了 Authorization，以你的为准）。";
  card.appendChild(compatHint);

  // ===== 自定义请求头 =====
  // 用于 Cloudflare AI Gateway 这类**鉴权网关**：除了厂商 Key，还要额外带自己的头，
  // 例如 cf-aig-authorization: Bearer <网关令牌>。值里可以用 {{key}} 代表当前 API Key。
  const hdrLabel = document.createElement("div");
  hdrLabel.className = "block-label";
  hdrLabel.textContent = "自定义请求头（网关要用时填；值里可用 {{key}} 代表当前 API Key）";
  card.appendChild(hdrLabel);

  const hdrTable = document.createElement("div");
  hdrTable.className = "hdr-table";
  if (!Array.isArray(p.headers)) p.headers = [];
  p.headers.forEach((h, hi) => {
    const row = document.createElement("div");
    row.className = "hdr-row";
    const nameI = document.createElement("input");
    nameI.type = "text";
    nameI.placeholder = "头名称，如 cf-aig-authorization";
    nameI.value = h.name || "";
    nameI.addEventListener("change", () => (h.name = nameI.value.trim()));
    const valI = document.createElement("input");
    valI.type = "text";
    valI.placeholder = "值，如 Bearer {{key}}";
    valI.value = h.value || "";
    valI.addEventListener("change", () => (h.value = valI.value));
    const del = document.createElement("button");
    del.className = "tiny";
    del.textContent = "删除";
    del.addEventListener("click", () => {
      p.headers.splice(hi, 1);
      render();
    });
    row.appendChild(nameI);
    row.appendChild(valI);
    row.appendChild(del);
    hdrTable.appendChild(row);
  });
  const addHdrRow = document.createElement("div");
  addHdrRow.className = "row";
  const addHdr = document.createElement("button");
  addHdr.className = "tiny";
  addHdr.textContent = "+ 添加请求头";
  addHdr.addEventListener("click", () => {
    p.headers.push({ name: "", value: "" });
    render();
  });
  const cfBtn = document.createElement("button");
  cfBtn.className = "tiny";
  cfBtn.textContent = "＋ Cloudflare AI Gateway 常用头";
  cfBtn.title = "加一条 cf-aig-authorization（值里用 {{key}} 或换成你的网关令牌）";
  cfBtn.addEventListener("click", () => {
    p.headers.push({ name: "cf-aig-authorization", value: "Bearer {{key}}" });
    render();
  });
  addHdrRow.appendChild(addHdr);
  addHdrRow.appendChild(cfBtn);
  hdrTable.appendChild(addHdrRow);
  card.appendChild(hdrTable);

  // 域名探测（主要服务 Agnes 这类多站点 Key 体系）
  const probeRow = document.createElement("div");
  probeRow.className = "row";
  const probeBtn = document.createElement("button");
  probeBtn.className = "tiny";
  probeBtn.textContent = "探测域名";
  probeBtn.title = "用第一个已启用的 Key 依次测试候选接入域名，自动匹配";
  const probeStatus = document.createElement("span");
  probeStatus.className = "hint";
  probeBtn.addEventListener("click", async () => {
    const key = (p.keys || []).find((k) => k.enabled !== false && sanitizeKey(k.value));
    if (!key) {
      probeStatus.textContent = "请先添加并启用至少一个 API Key";
      return;
    }
    probeBtn.disabled = true;
    probeStatus.textContent = "探测中…";
    try {
      const domains = Array.from(
        new Set([p.baseUrl, ...AGNES_DOMAINS].filter(Boolean))
      );
      const { matched, results } = await probeDomains(key, domains);
      if (matched) {
        p.baseUrl = matched;
        render();
        probeStatus.textContent = "已匹配：" + matched + "（记得保存）";
      } else {
        probeStatus.textContent =
          "所有候选域名均拒绝该 Key：" +
          results.map((r) => `${r.base} → ${r.status || "网络错误"}`).join("；") +
          "。请确认 Key 属于哪个站点（国际站 .com / 国内站 .cn）或重新生成 Key";
      }
    } catch (err) {
      probeStatus.textContent = "探测失败：" + (err.message || err);
    } finally {
      probeBtn.disabled = false;
    }
  });
  probeRow.appendChild(probeBtn);
  probeRow.appendChild(probeStatus);
  card.appendChild(probeRow);

  // 模型列表：每个模型一行，**各自设置上下文上限与回复上限**
  //（不同模型的上限本来就不一样，之前是一个全局值，不够用）
  const modelLabel = document.createElement("div");
  modelLabel.className = "block-label";
  modelLabel.textContent = "模型（每个模型可单独设置上限；留空则用下面「默认选项」里的默认值）";
  card.appendChild(modelLabel);

  const modelTable = document.createElement("div");
  modelTable.className = "model-table";
  const modelHead = document.createElement("div");
  modelHead.className = "model-row model-head";
  for (const t of ["模型 ID", "显示名", "图片", "上下文上限", "回复上限", ""]) {
    const c = document.createElement("span");
    c.textContent = t;
    modelHead.appendChild(c);
  }
  modelTable.appendChild(modelHead);

  (p.models || []).forEach((m, mIdx) => {
    modelTable.appendChild(modelRow(p, m, mIdx));
  });
  card.appendChild(modelTable);

  const addModelBtn = document.createElement("button");
  addModelBtn.className = "tiny";
  addModelBtn.textContent = "+ 添加模型";
  addModelBtn.addEventListener("click", () => {
    if (!p.models) p.models = [];
    p.models.push({ id: "", label: "", vision: false, contextWindow: null, maxTokens: null });
    render();
  });
  card.appendChild(addModelBtn);

  const modelHint = document.createElement("p");
  modelHint.className = "hint";
  modelHint.innerHTML =
    "上下文上限：这个模型一次能装多少 token（到达你设置的阈值时会自动压缩历史）。" +
    "回复上限：单次回复最多生成多少 token。<br/>" +
    "常见值：128000 / 4096（长上下文模型），32768 / 2048（小模型）；不确定就先留空。";
  card.appendChild(modelHint);

  // API Keys
  const keyLabel = document.createElement("div");
  keyLabel.className = "block-label";
  keyLabel.textContent = "API Key（可添加多个，自动轮换）";
  card.appendChild(keyLabel);

  const keyWrap = document.createElement("div");
  (p.keys || []).forEach((k, kIdx) => {
    keyWrap.appendChild(keyRow(p, k, kIdx));
  });
  card.appendChild(keyWrap);

  const addKeyBtn = document.createElement("button");
  addKeyBtn.className = "tiny";
  addKeyBtn.textContent = "+ 添加 Key";
  addKeyBtn.addEventListener("click", () => {
    if (!p.keys) p.keys = [];
    p.keys.push({ id: uid(), label: "Key " + (p.keys.length + 1), value: "", enabled: true });
    render();
  });
  card.appendChild(addKeyBtn);

  return card;
}

// 一个模型的编辑行：ID / 显示名 / 图片 / 上下文上限 / 回复上限 / 删除
function modelRow(provider, model, mIdx) {
  const row = document.createElement("div");
  row.className = "model-row";

  const idInput = document.createElement("input");
  idInput.type = "text";
  idInput.value = model.id || "";
  idInput.placeholder = "模型 ID";
  idInput.addEventListener("change", () => {
    model.id = idInput.value.trim();
    renderDefaultSelectors();
  });

  const labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.value = model.label || "";
  labelInput.placeholder = "显示名（可留空）";
  labelInput.addEventListener("change", () => {
    model.label = labelInput.value.trim();
    renderDefaultSelectors();
  });

  const visionWrap = document.createElement("label");
  visionWrap.className = "model-vision";
  visionWrap.title = "勾选表示这个模型支持图片理解（可附截图）";
  const visionInput = document.createElement("input");
  visionInput.type = "checkbox";
  visionInput.checked = !!model.vision;
  visionInput.addEventListener("change", () => (model.vision = visionInput.checked));
  visionWrap.appendChild(visionInput);

  const mkNum = (value, placeholder, title, apply) => {
    const inp = document.createElement("input");
    inp.type = "number";
    inp.min = "0";
    inp.step = "1000";
    inp.value = value ? String(value) : "";
    inp.placeholder = placeholder;
    inp.title = title;
    inp.addEventListener("change", () => {
      const n = Number(inp.value);
      apply(Number.isFinite(n) && n > 0 ? Math.round(n) : null);
    });
    return inp;
  };

  const ctxInput = mkNum(
    model.contextWindow,
    "128000",
    "这个模型的上下文上限（token）。留空用默认值。",
    (v) => (model.contextWindow = v)
  );
  const maxInput = mkNum(
    model.maxTokens,
    "4096",
    "单次回复最多生成多少 token。留空用默认值。",
    (v) => (model.maxTokens = v)
  );

  const del = document.createElement("button");
  del.className = "tiny danger";
  del.textContent = "×";
  del.title = "删除这个模型";
  del.addEventListener("click", () => {
    provider.models.splice(mIdx, 1);
    render();
  });

  for (const el of [idInput, labelInput, visionWrap, ctxInput, maxInput, del]) row.appendChild(el);
  return row;
}

function keyRow(provider, key, kIdx) {
  const row = document.createElement("div");
  row.className = "key-row";

  const labelInput = document.createElement("input");
  labelInput.type = "text";
  labelInput.value = key.label || "";
  labelInput.placeholder = "备注，如：主 Key";
  labelInput.style.flex = "0 0 110px";
  labelInput.addEventListener("change", () => (key.label = labelInput.value));
  row.appendChild(labelInput);

  const keyInput = document.createElement("input");
  keyInput.type = "password";
  keyInput.value = key.value || "";
  keyInput.placeholder = key.value ? maskKey(key.value) : "sk-...";
  keyInput.addEventListener("change", () => {
    key.value = sanitizeKey(keyInput.value);
    keyInput.value = key.value;
  });
  row.appendChild(keyInput);

  const toggleView = document.createElement("button");
  toggleView.className = "tiny";
  toggleView.textContent = "显示";
  toggleView.addEventListener("click", () => {
    const showing = keyInput.type === "text";
    keyInput.type = showing ? "password" : "text";
    toggleView.textContent = showing ? "显示" : "隐藏";
  });
  row.appendChild(toggleView);

  const enableCheck = document.createElement("input");
  enableCheck.type = "checkbox";
  enableCheck.checked = key.enabled !== false;
  enableCheck.title = "启用此 Key";
  enableCheck.addEventListener("change", () => (key.enabled = enableCheck.checked));
  row.appendChild(enableCheck);

  const statusEl = document.createElement("span");
  statusEl.className = "key-status";
  statusEl.textContent = "";

  const testBtn = document.createElement("button");
  testBtn.className = "tiny";
  testBtn.textContent = "测试";
  testBtn.addEventListener("click", async () => {
    statusEl.textContent = "…";
    statusEl.className = "key-status";
    try {
      await testKey(provider, key, provider.models?.[0]?.id);
      statusEl.textContent = "可用";
      statusEl.className = "key-status ok";
    } catch (err) {
      statusEl.textContent = "失败";
      statusEl.className = "key-status fail";
      statusEl.title = err.message || String(err);
    }
  });
  row.appendChild(testBtn);
  row.appendChild(statusEl);

  const delBtn = document.createElement("button");
  delBtn.className = "danger tiny";
  delBtn.textContent = "移除";
  delBtn.addEventListener("click", () => {
    provider.keys.splice(kIdx, 1);
    render();
  });
  row.appendChild(delBtn);

  return row;
}

function textField(label, value, onChange) {
  const wrap = document.createElement("label");
  wrap.className = "field";
  const span = document.createElement("span");
  span.textContent = label;
  const input = document.createElement("input");
  input.type = "text";
  input.value = value || "";
  input.addEventListener("change", () => onChange(input.value));
  wrap.appendChild(span);
  wrap.appendChild(input);
  return wrap;
}

function addProvider() {
  settings.providers.push({
    id: uid(),
    name: "新供应商",
    baseUrl: "https://api.example.com/v1",
    // 兼容方式二选一：默认 OpenAI 兼容（/chat/completions）
    apiCompat: "openai",
    // 自定义请求头（网关要用时在卡片里添加）
    headers: [],
    models: [{ id: "model-id", label: "model-id" }],
    keys: [],
  });
  render();
}

function renderDefaultSelectors() {
  const currentP = settings.activeProviderId;
  const currentM = settings.activeModelId;

  defaultProviderEl.innerHTML = "";
  for (const p of settings.providers) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    if (p.id === currentP) opt.selected = true;
    defaultProviderEl.appendChild(opt);
  }
  renderDefaultModels();

  if (currentM) defaultModelEl.value = currentM;
}

function renderDefaultModels() {
  const p = settings.providers.find((x) => x.id === defaultProviderEl.value);
  defaultModelEl.innerHTML = "";
  if (!p) return;
  for (const m of p.models || []) {
    const opt = document.createElement("option");
    opt.value = m.id;
    opt.textContent = m.label || m.id;
    defaultModelEl.appendChild(opt);
  }
}

async function save() {
  try {
    if (!settings.providers.length) {
      throw new Error("至少需要一个供应商");
    }
    for (const p of settings.providers) {
      if (!p.baseUrl || !/^https?:\/\//.test(p.baseUrl)) {
        throw new Error(`供应商「${p.name}」的 Base URL 无效`);
      }
    }
    settings.activeProviderId = defaultProviderEl.value;
    settings.activeModelId = defaultModelEl.value;
    settings.contextEnabled = contextEnabledEl.checked;
    if (contextWindowEl) {
      const v = Number(contextWindowEl.value);
      settings.contextWindow = Number.isFinite(v) && v >= 1000 ? Math.round(v) : 128000;
    }
    if (autoCompressAtEl) {
      const p = Number(autoCompressAtEl.value);
      settings.autoCompressAt =
        Number.isFinite(p) && p >= 50 && p <= 98 ? Math.round(p) / 100 : 0.9;
    }
    // 浏览器弹窗接管：保存后由 content/dialog-bridge.js 抄进页面里的 DOM 属性，
    // 钩子在每次调用时现读 —— 所以**已打开的页面不用刷新也会跟着变**。
    if (dialogModeEl) {
      settings.dialogMode = ["ai", "auto", "off"].includes(dialogModeEl.value) ? dialogModeEl.value : "ai";
    }
    if (dialogConfirmEl) settings.dialogConfirmAccept = dialogConfirmEl.value === "true";
    if (dialogPromptEl) settings.dialogPromptText = String(dialogPromptEl.value || "").slice(0, 200);
    // ===== 网页搜索（Tavily）=====
    // 存之前按"真实可用性"收敛：没有 Key 就一定把开关关掉，
    // 免得存进去一个"开关开了但搜不了"的假状态（运行时虽然也会拦，但存的不该是这种脏值）。
    settings.searchEnabled = !!(searchEnabledEl && searchEnabledEl.checked);
    settings.tavilyApiKey = sanitizeKey(tavilyApiKeyEl ? tavilyApiKeyEl.value : "");
    if (tavilyBaseUrlEl) {
      const b = String(tavilyBaseUrlEl.value || "").trim();
      settings.tavilyBaseUrl = /^https:\/\//i.test(b) ? b.replace(/\/+$/, "") : "https://api.tavily.com";
    }
    if (tavilyMaxResultsEl) {
      const n = Number(tavilyMaxResultsEl.value);
      settings.tavilyMaxResults = Number.isFinite(n) && n >= 1 ? Math.min(10, Math.round(n)) : 5;
    }
    if (tavilyDepthEl) settings.tavilyDepth = tavilyDepthEl.value === "advanced" ? "advanced" : "basic";
    if (tavilyIncludeAnswerEl) settings.tavilyIncludeAnswer = !!tavilyIncludeAnswerEl.checked;
    if (!searchAvailability(settings).on) settings.searchEnabled = false;
    for (const p of settings.providers) {
      for (const k of p.keys || []) {
        k.value = sanitizeKey(k.value);
      }
    }
    await saveSettings(settings);
    saveStatusEl.textContent = "已保存 ✓";
    saveStatusEl.className = "save-status";
    setTimeout(() => (saveStatusEl.textContent = ""), 2500);
  } catch (err) {
    saveStatusEl.textContent = "保存失败：" + (err.message || err);
    saveStatusEl.className = "save-status err";
  }
}
