// 站点更新到 0.4.7（版本锚点 + 网页搜索的文案）—— 只在本地用（站点不进仓库推送）
//
// 用法： node test/_site-bump-047.mjs
// 改完跑 node test/site-check.mjs（标签配平 + 每版直链成对）与 node test/site-render.mjs。
//
// ⚠️ 全部是**字面锚点**替换：任何一个锚点没命中都会打「!! 没找到锚点」并以非 0 退出。
//    宁可漏改，也不要拿正则把历史版本的下载链接一起改掉（旧版本卡片必须留在页面上）。

import { readFileSync, writeFileSync } from "node:fs";

const VER = "0.4.7";
const PREV = "0.4.6";
const DATE = "2026-12-07";
const SIZE = "919 KB"; // dist/qingniao-0.4.7.zip = 940,877 字节
const ZIP = (v) => `https://github.com/wangyemen/qingniao/releases/download/v${v}/qingniao-${v}.zip`;
const MIRROR = (v) => `https://ghproxy.net/${ZIP(v)}`;

let n = 0;
const miss = [];
const sub = (t, from, to, label) => {
  if (!t.includes(from)) {
    miss.push(label);
    console.error("!! 没找到锚点：" + label);
    return t;
  }
  n++;
  return t.split(from).join(to);
};

// ---------------- index.html ----------------
let idx = readFileSync("qingniao.gt.tc/index.html", "utf8");

// ① 描述文案：把"能联网搜"写进 meta / og / 首屏导语
idx = sub(
  idx,
  `都归它管（不再把页面卡死）。技能市场分官方（GitHub）与用户（官网）两个来源`,
  `都归它管（不再把页面卡死）；页面上没有的信息，还能联网搜索（Tavily）把资料查回来。技能市场分官方（GitHub）与用户（官网）两个来源`,
  "meta description"
);
idx = sub(
  idx,
  `多工作区、后台任务、技能市场，连浏览器弹窗也能替你处理掉。`,
  `多工作区、后台任务、技能市场，连浏览器弹窗也能替你处理掉，页面上没有的资料还能联网搜。`,
  "og description"
);
idx = sub(
  idx,
  `      <b>v${PREV}</b>：浏览器自己弹出的 <b>alert / confirm / prompt / 「离开站点？」</b>也归侧栏管 ——
      看得见内容、不再把页面卡住，AI 还能<b>先预设答案再去点</b>。`,
  `      <b>v${VER}</b>：页面上没有的信息，AI 现在能<b>直接联网搜索</b>回来（<b>Tavily</b>）——
      版本号、价格、新闻、文档，不用再"猜域名"；规则是<b>没配 API 就一律不搜</b>。`,
  "tagline"
);

// ② 版本号（每一处"最新版"相关的）
idx = sub(idx, `<span class="badge"><i></i><b>v${PREV}</b></span>`, `<span class="badge"><i></i><b>v${VER}</b></span>`, "badge");
idx = sub(
  idx,
  `<a class="btn btn-primary" href="${ZIP(PREV)}">
        <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        直接下载 v${PREV}
      </a>
      <a class="btn" href="${MIRROR(PREV)}">`,
  `<a class="btn btn-primary" href="${ZIP(VER)}">
        <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        直接下载 v${VER}
      </a>
      <a class="btn" href="${MIRROR(VER)}">`,
  "hero buttons"
);
idx = sub(idx, `<div class="ver-note">v${PREV}</div>`, `<div class="ver-note">v${VER}</div>`, "ver-note");
idx = sub(idx, `当前版本 v${PREV} · Manifest V3`, `当前版本 v${VER} · Manifest V3`, "sp-modal-sub");

// 侧栏"青鸟已更新"弹窗的复刻内容：跟着这一版走
idx = sub(
  idx,
  `<p class="sp-ver">${PREV}</p>
                <ul>
                  <li>修复：<strong>浏览器弹窗（alert / confirm / prompt / 离开确认）把侧栏卡死</strong>；</li>
                  <li>新增：接管分三档（只在 AI 操控那一页时接管 / 始终接管 / 不接管），改完<strong>不用刷新页面</strong>；</li>
                  <li>新增：AI 可以<strong>先预设答案再去点</strong> —— confirm 答「确定」、prompt 填指定文字。</li>
                </ul>`,
  `<p class="sp-ver">${VER}</p>
                <ul>
                  <li>新增：<strong>网页搜索</strong>（AI 可直接调用 <code>search</code> 联网查资料，目前用 Tavily）；</li>
                  <li>规则：<strong>没配 API Key 就一律不可用</strong>，配好后再由「启用网页搜索」开关决定开不开；</li>
                  <li>修复：<strong>「操作」开关关着时动作其实还能执行</strong> → 现在纯问答模式下任何动作都会被拦下。</li>
                </ul>`,
  "sp-ver 弹窗复刻"
);
idx = sub(idx, "（0.1.0 → 0.4.6 全量，取自仓库里的", `（0.1.0 → ${VER} 全量，取自仓库里的`, "pv-note 全量范围");
idx = sub(idx, "完整日志（0.1.0 → 0.4.6）在这里", `完整日志（0.1.0 → ${VER}）在这里`, "changelog 链接文案");
idx = sub(idx, "看完整更新日志（0.1.0 → 0.4.6）", `看完整更新日志（0.1.0 → ${VER}）`, "底部链接文案");
idx = sub(
  idx,
  `<div style="margin-top:4px">青鸟 · 浏览器助手 <span class="pill-tag">v${PREV}</span></div>`,
  `<div style="margin-top:4px">青鸟 · 浏览器助手 <span class="pill-tag">v${VER}</span></div>`,
  "页脚版本"
);
idx = sub(idx, `本页最后整理：<span id="site-date">2026-11-12</span>`, `本页最后整理：<span id="site-date">${DATE}</span>`, "site-date");

// 下载主卡
idx = sub(idx, `<h3>🚀 最新版 <span class="ver">v${PREV}</span></h3>`, `<h3>🚀 最新版 <span class="ver">v${VER}</span></h3>`, "下载主卡标题");
idx = sub(
  idx,
  `<a class="btn btn-primary" href="${ZIP(PREV)}">
          <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
          直接下载 v${PREV}（908 KB）
        </a>`,
  `<a class="btn btn-primary" href="${ZIP(VER)}">
          <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
          直接下载 v${VER}（${SIZE}）
        </a>`,
  "下载主卡按钮"
);
idx = sub(
  idx,
  `<a class="btn btn-sm" style="margin-top:8px" href="${MIRROR(PREV)}">`,
  `<a class="btn btn-sm" style="margin-top:8px" href="${MIRROR(VER)}">`,
  "下载主卡镜像按钮"
);
idx = sub(idx, `当前版本 ${PREV} · 2026-11-12`, `当前版本 ${VER} · ${DATE}`, "下载主卡 meta");

// 按版本下载：0.4.6 先降为历史，再插 0.4.7 新卡
idx = sub(
  idx,
  `        <article class="dl-ver latest">
          <div class="dl-ver-head"><b>v${PREV}</b><span class="pill-tag">最新</span></div>`,
  `        <article class="dl-ver">
          <div class="dl-ver-head"><b>v${PREV}</b></div>`,
  "上一版卡片降级"
);
idx = sub(
  idx,
  `        <article class="dl-ver">
          <div class="dl-ver-head"><b>v${PREV}</b></div>`,
  `        <article class="dl-ver latest">
          <div class="dl-ver-head"><b>v${VER}</b><span class="pill-tag">最新</span></div>
          <p class="meta">${SIZE} · ${DATE} · 网页搜索（Tavily）、没配 Key 一律不可用、纯问答模式动作硬拦</p>
          <div class="dl-actions">
            <a class="btn btn-primary btn-sm" href="${ZIP(VER)}">下载 .zip</a>
            <a class="btn btn-sm" href="${MIRROR(VER)}">国内加速</a>
            <button class="copy-btn" type="button" data-copy="${ZIP(VER)}">复制直链</button>
          </div>
        </article>

        <article class="dl-ver">
          <div class="dl-ver-head"><b>v${PREV}</b></div>`,
  "按版本卡片"
);

// 其它加速线路的示例版本
idx = sub(idx, `下面以最新版 v${PREV} 为例，点按钮直接下：`, `下面以最新版 v${VER} 为例，点按钮直接下：`, "镜像示例文案");
for (const prefix of ["https://ghproxy.net/", "https://gh-proxy.com/", "https://ghfast.top/", "https://gh.llkk.cc/"]) {
  idx = sub(
    idx,
    `<a class="btn btn-sm" href="${prefix}${ZIP(PREV)}">下载 v${PREV}</a>`,
    `<a class="btn btn-sm" href="${prefix}${ZIP(VER)}">下载 v${VER}</a>`,
    "镜像行 " + prefix
  );
}

// 版本一览表：0.4.6 那行去掉"最新"，插 0.4.7 新行
idx = sub(
  idx,
  `          <tr>
            <td class="mono">${PREV}</td>
            <td class="now">最新</td>
            <td><a class="btn btn-primary btn-sm" href="${ZIP(PREV)}">下载 v${PREV}</a></td>
          </tr>`,
  `          <tr>
            <td class="mono">${VER}</td>
            <td class="now">最新</td>
            <td><a class="btn btn-primary btn-sm" href="${ZIP(VER)}">下载 v${VER}</a></td>
          </tr>
          <tr>
            <td class="mono">${PREV}</td>
            <td>浏览器弹窗接管（alert/confirm/prompt/离开确认）、dialog 预设答案</td>
            <td><a class="btn btn-primary btn-sm" href="${ZIP(PREV)}">下载 v${PREV}</a></td>
          </tr>`,
  "版本表"
);

// ③ 特性区：新增"网页搜索"一张卡（放在「浏览器弹窗」之前）
idx = sub(
  idx,
  `      <article class="card">
        <h3><span class="ico">💬</span>浏览器弹窗也归侧栏管</h3>`,
  `      <article class="card">
        <h3><span class="ico">🔎</span>网页搜索：页面上没有的，去外面查</h3>
        <p>AI 自己拿不到的信息（版本号、价格、新闻、文档、某个站点长什么样），以前只能"猜域名 + 直接点"
        （一路打开错误页、白烧步骤）。现在它多一条 <code>search</code> 动作，直接调用你配的 <b>Tavily</b> 搜索。</p>
        <ul>
          <li>结果以【搜索结果】交回 AI：每条带标题 / 网址 / 摘要，可能还附一段 Tavily 直答；</li>
          <li><b>没有配 API 就一律不可用</b>：设置页 →「网页搜索」填好 Tavily Key 之后，再由「启用网页搜索」开关决定开不开
            （两者缺一不可，没 Key 时开关直接灰掉）；</li>
          <li>能调每条返回几条、搜索深度（基础 / 深度）、要不要直答；旁边「<b>测试搜索</b>」当场发一次最短查询，
            确认 Key / 地址 / 额度都通；</li>
          <li>搜索<b>不碰页面</b>：不需要指定标签页，也不显示"AI 正在操控"横条，可以和页面操作穿插；
            要细看某条结果，它用 <code>newtab</code> 打开那个网址；</li>
          <li>失败会分类说清楚：Key 无效、触发限流（等一会再搜，不自动重试烧额度）、接口连不上、服务端异常；</li>
          <li>它跟着「操作」开关走：纯问答模式下不能用 —— 而那个开关现在<b>真的管用</b>，
            纯问答模式下任何动作（点击 / 填写 / 搜索 / 后台任务）都会被运行时拦下。</li>
        </ul>
      </article>

      <article class="card">
        <h3><span class="ico">💬</span>浏览器弹窗也归侧栏管</h3>`,
  "特性卡：网页搜索"
);

// 首页时间线：0.4.6 降级 + 插入 0.4.7
idx = sub(
  idx,
  `<div class="vhead"><b>${PREV}</b><time>2026-11-12</time><span class="pill-tag">最新</span></div>`,
  `<div class="vhead"><b>${PREV}</b><time>2026-11-12</time></div>`,
  "时间线：上一版去最新标"
);
idx = sub(
  idx,
  `      <li class="current">
        <div class="vhead"><b>${PREV}</b><time>2026-11-12</time></div>`,
  `      <li class="current">
        <div class="vhead"><b>${VER}</b><time>${DATE}</time><span class="pill-tag">最新</span></div>
        <ul>
          <li>新增：<strong>网页搜索</strong>（AI 多一条 <code>search</code> 动作，直接联网查资料 —— 目前用 Tavily）：
            可选条数 / 深度检索 / 新闻或财经话题，结果以【搜索结果】交回（标题 + 网址 + 摘要，可能带一段直答）；</li>
          <li>规则：<strong>没有配 Key 就一律不可用</strong>；填好 Tavily Key 后，再由设置里的「启用网页搜索」开关决定开不开
            （判定只有一处，设置页与运行时共用，没 Key 时开关直接灰掉）；</li>
          <li>新增：设置页「网页搜索（Tavily）」面板 —— 接口地址（可换自建/代理）、条数、深度、直答，
            外加「<strong>测试搜索</strong>」当场发一次最短查询，确认 Key / 地址 / 额度都通；</li>
          <li>搜索<strong>不碰页面</strong>：不需要 target、不显示"AI 正在操控"横条、不走页面变更的边界检查，
            可以和页面操作穿插；拿到结果要细看就 <code>newtab</code> 打开那条网址；</li>
          <li>修复：<strong>「操作」开关关着时动作其实还能执行</strong>（只靠提示词约束）→ 现在纯问答模式下
            click / fill / search / defer / automate 一律硬拦，并给用户一条可见提示；</li>
          <li>修复：没配 Key 时点「启用网页搜索」会被存成开启 → 保存时按真实可用性收敛，不再存"假开启"的脏状态。
            <strong>端到端测试 104/104 通过</strong>（新增 12 条专测网页搜索与开关硬拦）。</li>
        </ul>
      </li>

      <li>
        <div class="vhead"><b>${PREV}</b><time>2026-11-12</time></div>`,
  "首页时间线插入新版"
);

writeFileSync("qingniao.gt.tc/index.html", idx, "utf8");

// ---------------- changelog.html ----------------
let cl = readFileSync("qingniao.gt.tc/changelog.html", "utf8");
cl = sub(cl, `完整更新日志：0.1.0 → ${PREV}`, `完整更新日志：0.1.0 → ${VER}`, "changelog meta");
cl = sub(cl, `当前最新：<b>${PREV}</b>（2026-11-12）。`, `当前最新：<b>${VER}</b>（${DATE}）。`, "changelog hero");
cl = sub(
  cl,
  `<a class="btn btn-primary" href="${ZIP(PREV)}">
        <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        直接下载 v${PREV}（908 KB）
      </a>
      <a class="btn" href="${MIRROR(PREV)}">`,
  `<a class="btn btn-primary" href="${ZIP(VER)}">
        <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        直接下载 v${VER}（${SIZE}）
      </a>
      <a class="btn" href="${MIRROR(VER)}">`,
  "changelog hero 按钮"
);
cl = sub(
  cl,
  `<a class="btn btn-primary" href="${ZIP(PREV)}">
        <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        直接下载最新版 v${PREV}
      </a>`,
  `<a class="btn btn-primary" href="${ZIP(VER)}">
        <svg viewBox="0 0 24 24"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        直接下载最新版 v${VER}
      </a>`,
  "changelog 底部按钮"
);
cl = sub(
  cl,
  `<div style="margin-top:4px">青鸟 · 浏览器助手 <span class="pill-tag">v${PREV}</span></div>`,
  `<div style="margin-top:4px">青鸟 · 浏览器助手 <span class="pill-tag">v${VER}</span></div>`,
  "changelog 页脚"
);
cl = sub(cl, `releases/download/v${PREV}/qingniao-${PREV}.zip">下载最新版`, `releases/download/v${VER}/qingniao-${VER}.zip">下载最新版`, "changelog 页脚下载");

cl = sub(
  cl,
  `<div class="vhead"><b>${PREV}</b><time>2026-11-12</time><span class="pill-tag">最新</span>`,
  `<div class="vhead"><b>${PREV}</b><time>2026-11-12</time>`,
  "changelog 时间线：上一版去最新标"
);
cl = sub(
  cl,
  `      <li class="current">
        <div class="vhead"><b>${PREV}</b><time>2026-11-12</time>`,
  `      <li class="current">
        <div class="vhead"><b>${VER}</b><time>${DATE}</time><span class="pill-tag">最新</span>
          <span class="vdl">
            <a class="btn btn-primary btn-sm" href="${ZIP(VER)}">下载 ${VER}</a>
            <a class="btn btn-sm" href="${MIRROR(VER)}">国内加速</a>
          </span>
        </div>
        <ul>
          <li>新增：<strong>网页搜索</strong>（AI 多一条 <code>search</code> 动作，直接联网查资料 —— 目前用 <strong>Tavily</strong>）
            <ul>
              <li>为什么加：页面上没有的信息（版本号、价格、新闻、文档、某个站点长什么样）模型自己拿不到，
                以前只能"猜域名 + 直接点"（一路打开错误页、白烧步骤）；</li>
              <li>用法：<code>{"action":"search","query":"关键词"}</code>，可选 <code>max_results</code>（1–10）、
                <code>depth:"advanced"</code>（更全的深度检索）、<code>topic:"news"|"finance"</code>；
                结果以【搜索结果】交回 AI（每条带标题 / 网址 / 摘要，可能附一段 Tavily 直答）；</li>
              <li><strong>没有配 Key 就一律不可用</strong>（用户要求的硬规则）：设置页 →「网页搜索」填入 Tavily API Key
                之后，再由「启用网页搜索」开关决定开不开；两者缺一不可（<code>searchAvailability()</code> 是唯一判定，
                设置页与运行时共用，避免"开关开了却搜不了"）；</li>
              <li>设置里还能调：接口地址（默认 <code>https://api.tavily.com</code>，可换自建/代理）、每条最多返回几条、
                搜索深度（基础 / 深度）、是否让 Tavily 顺手给一段直答；旁边有「<strong>测试搜索</strong>」按钮 ——
                用表单里的值当场发一次最短查询，确认 Key / 地址 / 额度都通；</li>
              <li>搜索<strong>不碰页面</strong>：不需要 target、不显示"AI 正在操控"横条、也不走页面变更的边界检查，
                可以和页面操作穿插着来；拿到结果后要细看就 <code>newtab</code> 打开那条网址；</li>
              <li>失败会分类说清楚：Key 无效/没权限、触发限流（等一会再搜，别死循环）、接口连不上、服务端异常；</li>
              <li>归属：搜索算「操作」能力的一部分 —— 面板上的「<strong>操作</strong>」开关关着（纯问答模式）时<strong>不能用搜索</strong>。</li>
            </ul>
          </li>
          <li>修复：<strong>「操作」开关关着时动作其实还能执行</strong>（只靠提示词约束，模型凭上一轮记忆硬写一个动作块，
            照样会被跑 —— 那个开关就名存实亡）→ 现在加了<strong>运行时硬拦</strong>：纯问答模式下任何动作
            （click / fill / <strong>search</strong> / defer / automate…）一律不执行，回一条"要操作或搜索请先打开「操作」"，
            并给用户一条可见提示；</li>
          <li>修复：<strong>没配 Key 时点「启用网页搜索」被悄悄保存成开启</strong> → 保存时按真实可用性收敛（没 Key 必定关），
            开关在没 Key 时也直接灰掉，不再存出"假开启"的脏状态；</li>
          <li>验证：端到端测试 <strong>104/104 通过</strong>，其中新增 12 条专测网页搜索与开关硬拦
            （没 Key 一律不可用、有 Key 但开关关着也不可用且<strong>不发请求</strong>、开关打开才真的发一次并带回
            【搜索结果】、请求按设置带上条数/深度/Key、纯问答模式动作被硬拦且不偷偷发请求）。</li>
        </ul>
      </li>

      <li>
        <div class="vhead"><b>${PREV}</b><time>2026-11-12</time>`,
  "changelog 时间线插入新版"
);
writeFileSync("qingniao.gt.tc/changelog.html", cl, "utf8");

// 用户市场页页脚版本
let mk = readFileSync("qingniao.gt.tc/market.html", "utf8");
mk = sub(mk, `<span class="pill-tag">v${PREV}</span>`, `<span class="pill-tag">v${VER}</span>`, "market 页脚");
writeFileSync("qingniao.gt.tc/market.html", mk, "utf8");

console.log(`站点已更新到 ${VER}：共 ${n} 处替换${miss.length ? "，失败 " + miss.length + " 处：" + miss.join(" | ") : ""}`);
process.exitCode = miss.length ? 1 : 0;