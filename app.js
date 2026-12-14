(() => {
  "use strict";

  let catalog = null;
  const app = document.getElementById("app");
  const searchInput = document.getElementById("global-search");

  const esc = (value) => String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

  function pill(text, tone = "accent") {
    return `<span class="pill pill-${tone}">${esc(text)}</span>`;
  }

  function sourceHref(url) {
    return /^https?:\/\//.test(url) ? url : `../${url}`;
  }

  function formatDate(value) {
    if (!value) return "未知";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toISOString().slice(0, 10);
  }

  function imageHtml(item, context = "product") {
    const img = item.image;
    if (img?.kind === "local" || img?.kind === "remote") {
      const name = item.name || item.display_name || "";
      const origin = img.origin || img.src;
      const label = img.note ? "同系列代表图" : "官方产品图";
      return `<img src="${esc(img.src)}" alt="${esc(name)} ${esc(label)}" title="${esc(img.note || `图片来源：${origin}`)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'">
        <span class="monogram" style="display:none"><strong>暂无图片</strong><small>${esc(name.slice(0, 2).toUpperCase())}</small></span>`;
    }
    const name = item.display_name || item.name || "";
    if (context === "maker") {
      return `<span class="monogram">${esc(name.slice(0, 2).toUpperCase())}</span>`;
    }
    return `<span class="monogram"><strong>暂无图片</strong><small>${esc(name.slice(0, 2).toUpperCase())}</small></span>`;
  }

  function renderHome(query = "") {
    const makers = catalog.manufacturers.filter((m) =>
      [m.display_name, m.country, ...(m.products || []).map((p) => p.name)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    );
    const c = catalog.counts;
    app.innerHTML = `
      <section class="hero">
        <p class="eyebrow">NiTi Product Atlas</p>
        <h1>镍钛有哪些</h1>
        <p class="lede">产品不再是一张孤立卡片，而是一个可追溯的信息包裹。同一个包裹可以按品牌、临床问题和技术路线重新陈列；价格是历史观察，未知不补猜。</p>
      </section>
      <section class="stats" aria-label="目录统计">
        <div class="stat"><strong>${c.manufacturers}</strong><span>正式厂商</span></div>
        <div class="stat"><strong>${c.deep_products}</strong><span>深度产品卡</span></div>
        <div class="stat"><strong>${c.basic_products}</strong><span>基础产品卡</span></div>
        <div class="stat"><strong>${c.price_observations}</strong><span>公开价格观察</span></div>
      </section>
      <section class="atlas-model" aria-label="信息组织模型">
        <div class="model-title">
          <p class="eyebrow">One Package · Three Projections</p>
          <h2>一个事实包裹，换三种问法陈列</h2>
          <p>包裹保存产品本身；投影只抽取已经存在的事实，不复制出第二套结论。</p>
        </div>
        <div class="model-grid">
          <article>
            <span>底座</span>
            <h3>产品知识包裹</h3>
            <p>身份、图片、官方文档、规格、设计因果、性能证据、市场与缺口。</p>
          </article>
          <article>
            <span>主陈列 01</span>
            <h3>品牌下钻</h3>
            <p>谁制造，品牌下有哪些可识别的产品线与产品包裹。</p>
            <button class="btn" data-nav="/">从品牌进入</button>
          </article>
          <article>
            <span>主陈列 02</span>
            <h3>临床问题与任务</h3>
            <p>它在根管流程里承担什么任务，厂家想解决什么问题。</p>
            <a class="btn" href="#/clinical">看临床投影</a>
          </article>
          <article>
            <span>主陈列 03</span>
            <h3>技术路线</h3>
            <p>运动、截面、尖端、锥度和成形思路为什么这样组合。</p>
            <a class="btn" href="#/technology">看技术投影</a>
          </article>
        </div>
        <div class="subpaths">
          <span><strong>子路径 A</strong> 产品线属于品牌视图</span>
          <span><strong>子路径 B</strong> 材料与制造属于技术视图</span>
        </div>
      </section>
      <section>
        <div class="section-head">
          <h2>品牌目录</h2>
          <span class="section-note" title="产品卡 = 已建卡的产品线/产品组；官方目录计数 = 各品牌官方渠道发现的目录组数，尚未逐项建卡">已建产品卡 ${c.product_cards} · 官方目录计数 ${c.counted_groups} · 未闭环线索 ${c.unresolved_leads}</span>
        </div>
        <div class="grid">
          ${makers.map((m) => `
            <article class="card">
              <div class="card-visual">
                ${imageHtml(m, "maker")}
                <span class="country">${esc(m.country || "地区未知")}</span>
              </div>
              <div class="card-body">
              <div class="card-title"><h3>${esc(m.display_name)}</h3><small>${m.products.length} 张产品卡</small></div>
                <p class="card-desc" title="${esc(m.audit_note || "")}">${esc(m.audit_label || "审计状态待核验")}</p>
                <div class="card-actions">
                  <button class="btn btn-primary" data-nav="/maker/${esc(m.key)}">查看产品线</button>
                  <a class="btn" href="${esc(m.official_site)}" target="_blank" rel="noreferrer">官网</a>
                </div>
              </div>
            </article>`).join("")}
        </div>
        ${makers.length ? "" : '<div class="empty">没有匹配的品牌或产品。</div>'}
      </section>`;
  }

  const regionNameMap = {
    BR: "巴西", CA: "加拿大", CH: "瑞士", CN: "中国", CZ: "捷克",
    DE: "德国", EG: "埃及", ES: "西班牙", FR: "法国", GB: "英国",
    IN: "印度", JP: "日本", KR: "韩国", PL: "波兰", SE: "瑞典",
    TR: "土耳其", US: "美国", LI: "列支敦士登"
  };
  const regionSlugMap = { CN: "zhongguo", US: "meiguo", DE: "deguo", CH: "ruishi", JP: "riben", KR: "hanguo", BR: "baxi", CA: "jiada", IN: "yindu", TR: "tuerqi", GB: "yingguo", FR: "faguo", ES: "xibanya", CZ: "jieke", PL: "bolan", SE: "ruidian", EG: "aiji", LI: "liezhidengsideng" };

  function splitCountryCodes(country) {
    return String(country || "")
      .split(/[\/,;\s]+/)
      .map((code) => code.trim().toUpperCase())
      .filter((code) => code && code !== "UNKNOWN");
  }

  function countryLabel(code) {
    if (!regionNameMap[code]) return code;
    return `${regionNameMap[code]} (${code})`;
  }

  function regionEntries() {
    const groups = new Map();
    for (const maker of catalog.manufacturers || []) {
      for (const code of splitCountryCodes(maker.country)) {
        if (!groups.has(code)) groups.set(code, []);
        groups.get(code).push(maker);
      }
    }
    return [...groups.entries()].map(([code, makers]) => {
      const productCount = makers.reduce((sum, m) => sum + (m.products || []).length, 0);
      return { code, makers, productCount };
    }).sort((a, b) => b.makers.length - a.makers.length || a.code.localeCompare(b.code));
  }

  function renderRegions() {
    const entries = regionEntries();
    app.innerHTML = `
      <a class="back-link" href="#/">← 返回品牌目录</a>
      <section class="hero">
        <p class="eyebrow">By Region</p>
        <h1>按国家 / 地区浏览镍钛厂商</h1>
        <p class="lede">这里只展示目录中已登记的厂商与产品数量。多国联合品牌会分别归入其涉及的地区，不虚构空白地区页。</p>
      </section>
      <section class="section">
        <div class="section-title"><h3>国家 / 地区</h3></div>
        <div class="grid">
          ${entries.map((entry) => `
            <article class="card region-card">
              <div class="card-body">
                <div class="card-title">
                  <h3>${esc(countryLabel(entry.code))}</h3>
                  <small>${entry.makers.length} 家厂商 · ${entry.productCount} 张产品卡</small>
                </div>
                <p class="card-desc">${entry.makers.map((m) => esc(m.display_name)).join(" · ")}</p>
                <a class="btn btn-primary" href="#/region/${esc(regionSlugMap[entry.code] || entry.code.toLowerCase())}">查看厂商</a>
              </div>
            </article>`).join("") || '<div class="empty">暂无可展示的地区数据。</div>'}
        </div>
      </section>`;
  }

  function renderRegion(slug) {
    const target = Object.entries(regionSlugMap).find(([, s]) => s === slug);
    const code = target ? target[0] : slug.toUpperCase();
    const entries = regionEntries();
    const entry = entries.find((r) => r.code === code);
    if (!entry) return renderNotFound();
    const makers = entry.makers;
    const productCount = makers.reduce((sum, m) => sum + (m.products || []).length, 0);
    app.innerHTML = `
      <a class="back-link" href="#/regions">← 返回地区目录</a>
      <section class="hero">
        <p class="eyebrow">${esc(entry.code)}</p>
        <h1>${esc(countryLabel(entry.code))} 镍钛厂商</h1>
        <p class="lede">该地区共登记 ${makers.length} 家厂商、${productCount} 张产品卡。数据来自当前目录账本，不代表该地区全部镍钛厂商。</p>
      </section>
      <section class="section">
        <div class="section-title"><h3>厂商列表</h3></div>
        <div class="grid">
          ${makers.map((m) => `
            <article class="card">
              <div class="card-visual">${imageHtml(m, "maker")}<span class="country">${esc(m.country)}</span></div>
              <div class="card-body">
                <div class="card-title"><h3>${esc(m.display_name)}</h3><small>${(m.products || []).length} 张产品卡</small></div>
                <p class="card-desc">${esc(m.audit_label || "审计状态待核验")}</p>
                <button class="btn btn-primary" data-nav="/maker/${esc(m.key)}">查看产品线</button>
              </div>
            </article>`).join("")}
        </div>
      </section>`;
  }
  function renderHistory() {
    app.innerHTML = `
      <a class="back-link" href="#/">← 返回品牌目录</a>
      <section class="hero">
        <p class="eyebrow">NiTi Brief History</p>
        <h1>镍钛小史</h1>
        <p class="lede">镍钛从“会恢复形状的合金”变成“能进根管的旋转锉”，中间经历了材料、几何、制造和运动方式四条线的持续演化。下面只写已核对到来源的节点。</p>
      </section>
      <section class="section">
        <div class="section-title"><h3>材料起源</h3></div>
        <div class="empty">
          1950 年代，William J. Buehler 在美国 Naval Ordnance Laboratory 研究 TiNi 合金时发现其形状记忆相关特性；Nitinol 这个名字来自 Nickel、Titanium 和 Naval Ordnance Laboratory。1963 年，Buehler、Gilfrich 和 Wiley 在 Journal of Applied Physics 发表 TiNi 附近成分合金低温相变对力学性能影响的论文。镍钛存在奥氏体、马氏体和 R 相，随温度与应力转变，这解释了它的形状记忆和超弹性。
        </div>
      </section>
      <section class="section">
        <div class="section-title"><h3>从合金到根管锉</h3></div>
        <div class="empty">
          牙科方向的关键节点来自 Liang 与 Yue 2022 年综述：1975 年 Civjan 提出用镍钛制作根管器械；1988 年 Walia 等报告镍钛手用根管锉的弯曲与扭转性能；1990 年代商用机用镍钛出现，1992 年前后开始进入市场；到该综述统计时，临床上已有 160 余个机用镍钛系统。
        </div>
      </section>
      <section class="section">
        <div class="section-title"><h3>热处理与颜色</h3></div>
        <div class="empty">
          传统镍钛在室温与体温下主要为奥氏体；后续厂商通过热处理发展出 M-wire、R-phase、CM-wire、blue wire、gold wire、max-wire 等材料路线。综述指出，蓝/金颜色与热处理形成的氧化钛层厚度相关，但品牌命名和相态、性能之间不能画等号。因此本站产品卡把“厂家宣称”和“独立研究”分开记录，冲突时标为待核。
        </div>
      </section>
      <section class="section">
        <div class="section-title"><h3>证据来源</h3></div>
        <ul class="source-list">
          <li><a href="https://en.wikipedia.org/wiki/Nickel_titanium" target="_blank" rel="noreferrer">Nickel titanium — Wikipedia（History / Naming）</a><small>背景入口；关键年表再向原始来源核对</small></li>
          <li><a href="https://doi.org/10.1063/1.1729603" target="_blank" rel="noreferrer">Buehler, Gilfrich &amp; Wiley (1963). Effects of Low-Temperature Phase Changes on the Mechanical Properties of Alloys Near Composition TiNi</a><small>原始论文 · Journal of Applied Physics</small></li>
          <li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC8857196/" target="_blank" rel="noreferrer">Liang Y, Yue L (2022). Evolution and development: engine-driven endodontic rotary nickel-titanium instruments</a><small>独立综述 · International Journal of Oral Science / PMC8857196</small></li>
          <li><a href="https://doi.org/10.1016/s0099-2399(88)80196-1" target="_blank" rel="noreferrer">Walia HM, Brantley WA, Gerstein H (1988). An initial investigation of the bending and torsional properties of Nitinol root canal files</a><small>原始论文 · Journal of Endodontics</small></li>
        </ul>
        </div>
      </section>`;
  }

  function packageStatusTone(status) {
    return status === "known" ? "accent" : status === "conflict" ? "red" : "muted";
  }

  const packageStatusLabels = {
    known: "已核验",
    inferred: "推断",
    unknown: "未知",
    conflict: "冲突",
    complete: "覆盖完整",
    partial: "部分覆盖",
    context_only: "仅背景",
    unknown_only: "仅未知",
    empty: "尚未建立",
  };

  const projectionAxisLabels = {
    brand: "品牌",
    product_line: "产品线",
    clinical_scenario: "临床情形",
    clinical_task: "治疗任务",
    clinical_goal: "设计目标",
    base_material: "基础材料",
    motion_mode: "运动方式",
    cross_section: "截面",
    tip_design: "尖端",
    flute_pitch: "螺距",
    thermal_material: "热处理 / 材料",
    surface_treatment: "表面处理",
    manufacturing_process: "制造工艺",
    taper_architecture: "锥度结构",
    shaping_concept: "成形思路",
  };

  function packageProduct(row) {
    return makerBykey(row.manufacturer_key)?.products.find(
      (product) => product.name === row.product
    );
  }

  const packageLayerLabels = {
    identity_and_catalog: "身份与目录",
    official_material_and_assets: "官方资料与图像",
    technical_specification: "技术规格",
    origin_and_lineage: "出现与谱系",
    design_causal_chain: "设计因果",
    industrialization: "工业化制造",
    clinical_execution: "临床执行",
    performance_and_evidence: "性能证据",
    market_and_lifecycle: "市场生命周期",
  };

  const packageProjectionLabels = {
    brand: "品牌下钻",
    clinical_scenario: "临床情况",
    clinical_task: "临床任务",
    materials: "材料与制造",
    technology: "技术路线",
    performance: "可比性能",
  };

  const projectionStatusLabels = {
    ready: "可陈列",
    empty: "暂无证据层",
    unknown_only: "仅未知占位",
    conflict: "冲突待核",
    independent_study_present: "有独立研究",
    manufacturer_claim_only: "仅厂家宣称",
    no_performance_evidence: "无性能证据",
  };

  function projectionContractBlock(viewId) {
    const view = (catalog.projection_views || []).find((item) => item.view_id === viewId);
    if (!view) return "";
    return `
      <div class="projection-contract">
        <div class="projection-contract-title">
          <span>陈列合同</span>
          <small>这不是筛选器，而是一组关于“凭什么相同”的规则。</small>
        </div>
        <dl>
          <div><dt>问题</dt><dd>${esc(view.question)}</dd></div>
          <div><dt>分组</dt><dd>${esc(view.grouping_rule)}</dd></div>
          <div><dt>排序</dt><dd>${esc(view.ordering_rule)}</dd></div>
          <div><dt>缺席</dt><dd>${esc(view.absence_policy)}</dd></div>
          <div><dt>禁止推断</dt><dd>${esc(view.forbidden_inference)}</dd></div>
          <div><dt>边界</dt><dd>${esc(view.boundary)}</dd></div>
        </dl>
      </div>`;
  }

  function coverageHtml(coverage) {
    const total = coverage?.total || 17;
    const verified = coverage?.verified || 0;
    const percent = Math.round((verified / total) * 100);
    return `<div class="coverage">
      <div class="coverage-copy"><strong>${verified} 条已知 · 共 ${total} 条记录</strong><span>已知率 ${percent}%</span></div>
      <div class="coverage-track" aria-label="知识包裹有 ${verified} 条已知记录，共 ${total} 条记录">
        <span style="width:${percent}%"></span>
      </div>
    </div>`;
  }

  function renderPackages() {
    const rows = catalog.knowledge_packages || [];
    const facetCount = rows.reduce(
      (total, row) => total + (row.projection_facets?.length || 0),
      0
    );
    app.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Product Knowledge Packages</p>
        <h1>知识包裹</h1>
        <p class="lede">每根锉先成为一个统一的信息包裹，再投影成产品页、临床任务页和技术路线页。包裹保存“已知、推断、未知、冲突”，页面只负责换一种看法。</p>
      </section>
      <section class="stats package-stats" aria-label="知识包裹统计">
        <div class="stat"><strong>${rows.length}</strong><span>首批包裹</span></div>
        <div class="stat"><strong>${rows[0]?.sections?.length || 17}</strong><span>固定知识章节 / 包</span></div>
        <div class="stat"><strong>${facetCount}</strong><span>有来源的投影标签</span></div>
        <div class="stat"><strong>3+2</strong><span>三条主陈列 · 两条子路径</span></div>
      </section>
      <section class="section">
        <div class="section-title"><h3>样包总览</h3></div>
        <div class="grid">
          ${rows.map((row) => {
            const product = packageProduct(row);
            return `
            <article class="card package-card">
              <div class="card-visual">${product ? imageHtml(product) : '<span class="monogram">暂无图片</span>'}</div>
              <div class="card-body">
                <div class="card-title"><h3>${esc(row.product)}</h3><small>${esc(row.manufacturer_name || row.manufacturer_key)} · ${esc(row.product_line?.label || "产品线未核验")}</small></div>
                ${coverageHtml(row.coverage)}
        <div class="status-line">
                  ${Object.entries(row.status_counts).map(([status, count]) => pill(`${packageStatusLabels[status] || status} ${count}`, packageStatusTone(status))).join("")}
                </div>
        ${row.layer_statuses ? `
        <div class="unit-layer-grid">
          ${Object.entries(row.layer_statuses).map(([layer, status]) => `
            <div class="unit-layer">
              <span>${esc(packageLayerLabels[layer] || layer)}</span>
              <em>${esc(packageStatusLabels[status] || status)}</em>
            </div>`).join("")}
        </div>` : ""}
        ${row.projection_statuses ? `
        <div class="unit-projection-grid">
          ${Object.entries(row.projection_statuses).map(([projection, status]) => `
            <div class="unit-projection">
              <span>${esc(packageProjectionLabels[projection] || projection)}</span>
              <em>${esc(projectionStatusLabels[status] || status)}</em>
            </div>`).join("")}
        </div>` : ""}
                <p class="card-desc">已装入 ${row.projection_facets?.length || 0} 个可重组的展示标签。点开后按“定位—设计—实现—证据—边界”读完整包裹，再按产品线、临床、材料或技术重新陈列。</p>
                <div class="card-actions">
                  <button class="btn btn-primary" data-nav="/maker/${esc(row.manufacturer_key)}/product/${esc(encodeURIComponent(row.product))}">打开包裹</button>
                  <a class="btn" href="#/lines">看产品线</a>
                  <a class="btn" href="#/clinical">看临床投影</a>
                  <a class="btn" href="#/materials">看材料投影</a>
                  <a class="btn" href="#/technology">看技术投影</a>
                </div>
              </div>
            </article>`;
          }).join("")}
        </div>
      </section>`;
  }

  function renderProductLineView() {
    const groups = catalog.projection_index?.product_line || [];
    app.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Projection · Product Line</p>
        <h1>按产品线重新陈列</h1>
        <p class="lede">产品线不是另一个产品结论，而是信息包裹的归属关系。只有能回到厂家产品命名或产品族证据的归属才标为已核验；没有证据的单独显示为“归属未核验”。</p>
      </section>
      ${projectionContractBlock("product_line")}
      <section class="section">
        ${groups.length ? groups.map((group) => `
          <article class="projection-group">
            <div class="projection-heading">
              <div>
                <p class="eyebrow">产品线</p>
                <h3>${esc(group.label)}</h3>
              </div>
              <span class="pill">${group.products.length} 个产品</span>
            </div>
            <div class="projection-products">
              ${group.products.map((row) => `
                <div class="projection-product">
                  <div>${pill(packageStatusLabels[row.status] || "未知", packageStatusTone(row.status))}</div>
                  <strong>${esc(row.product)}</strong>
                  <small>${esc(row.manufacturer_name || row.manufacturer_key)}</small>
                  <div class="projection-actions">
                    <button class="btn" data-nav="/maker/${esc(row.manufacturer_key)}/product/${esc(encodeURIComponent(row.product))}">打开包裹</button>
                    ${row.source_url ? `<a class="btn" href="${esc(row.source_url)}" target="_blank" rel="noreferrer">归属证据</a>` : ""}
                  </div>
                </div>`).join("")}
            </div>
          </article>`).join("") : '<div class="empty">暂无产品线投影标签。</div>'}
      </section>`;
  }

  function renderClinicalView() {
    const groups = catalog.projection_index?.clinical || [];
    app.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Projection · Clinical</p>
        <h1>按临床任务与设计目标重新陈列</h1>
        <p class="lede">这里不是“临床情形推荐”，也不是产品排名。治疗任务回答“它在流程里做什么”，设计目标回答“厂家想解决什么问题”；具体病例情形、策略和器械要求属于下一层推理，点回包裹仍能看见原始证据与缺口。</p>
      </section>
      ${projectionContractBlock("clinical")}
      <section class="section">
        ${groups.length ? groups.map((group) => `
          <article class="projection-group">
            <div class="projection-heading">
              <div>
                <p class="eyebrow">${esc(projectionAxisLabels[group.axis] || group.axis)}</p>
                <h3>${esc(group.label)}</h3>
              </div>
              <span class="pill">${group.products.length} 个产品</span>
            </div>
            <div class="projection-products">
              ${group.products.map((row) => `
                <div class="projection-product">
                  <div>${pill(packageStatusLabels[row.status] || "未知", packageStatusTone(row.status))}</div>
                  <strong>${esc(row.product)}</strong>
                  <small>${esc(row.manufacturer_name || row.manufacturer_key)}</small>
                  <div class="projection-actions">
                    <button class="btn" data-nav="/maker/${esc(row.manufacturer_key)}/product/${esc(encodeURIComponent(row.product))}">打开包裹</button>
                    ${row.source_url ? `<a class="btn" href="${esc(row.source_url)}" target="_blank" rel="noreferrer">证据</a>` : ""}
                  </div>
                </div>`).join("")}
            </div>
          </article>`).join("") : '<div class="empty">暂无临床投影标签。</div>'}
      </section>`;
  }

  function renderMaterialView() {
    const groups = catalog.projection_index?.materials || [];
    app.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Projection · Material</p>
        <h1>按材料与处理重新陈列</h1>
        <p class="lede">这里只整理来源允许的基础材料、热处理名称、表面处理和制造工艺。颜色是品牌命名，不自动等于奥氏体、马氏体或 R 相；“未核验”不会因为产品知名而被补齐。</p>
      </section>
      ${projectionContractBlock("materials")}
      <section class="section">
        ${groups.length ? groups.map((group) => `
          <article class="projection-group">
            <div class="projection-heading">
              <div>
                <p class="eyebrow">${esc(projectionAxisLabels[group.axis] || group.axis)}</p>
                <h3>${esc(group.label)}</h3>
              </div>
              <span class="pill">${group.products.length} 个产品</span>
            </div>
            <div class="projection-products">
              ${group.products.map((row) => `
                <div class="projection-product">
                  <div>${pill(packageStatusLabels[row.status] || "未知", packageStatusTone(row.status))}</div>
                  <strong>${esc(row.product)}</strong>
                  <small>${esc(row.manufacturer_name || row.manufacturer_key)}</small>
                  <div class="projection-actions">
                    <button class="btn" data-nav="/maker/${esc(row.manufacturer_key)}/product/${esc(encodeURIComponent(row.product))}">打开包裹</button>
                    ${row.source_url ? `<a class="btn" href="${esc(row.source_url)}" target="_blank" rel="noreferrer">材料证据</a>` : ""}
                  </div>
                </div>`).join("")}
            </div>
          </article>`).join("") : '<div class="empty">暂无材料投影标签。</div>'}
      </section>`;
  }

  function renderTechnologyView() {
    const groups = catalog.projection_index?.technology || [];
    const groupedByAxis = groups.reduce((result, group) => {
      (result[group.axis] ||= []).push(group);
      return result;
    }, {});
    app.innerHTML = `
      <section class="hero">
        <p class="eyebrow">Projection · Technology</p>
        <h1>按技术路线重新陈列</h1>
        <p class="lede">把同一批包裹按运动方式、截面、尖端、锥度和成形思路拆开。材料与热处理有独立入口；同一产品仍可出现在多条技术线上。</p>
      </section>
      ${projectionContractBlock("technology")}
      <section class="section">
        ${Object.entries(groupedByAxis).length ? Object.entries(groupedByAxis).map(([axis, axisGroups]) => `
          <section class="technology-axis">
            <div class="section-head">
              <h2>${esc(projectionAxisLabels[axis] || axis)}</h2>
              <span class="section-note">${axisGroups.length} 条技术线</span>
            </div>
            <div class="grid">
              ${axisGroups.map((group) => `
                <article class="card technology-card">
                  <div class="card-body">
                    <div class="card-title"><h3>${esc(group.label)}</h3><small>${group.products.length} 个产品</small></div>
                    <div class="status-line">${group.products.map((row) => `<button class="tag-link" data-nav="/maker/${esc(row.manufacturer_key)}/product/${esc(encodeURIComponent(row.product))}">${esc(row.product)}</button>`).join("")}</div>
                    ${group.products.some((row) => row.source_url) ? `<p class="card-desc">${group.products.filter((row) => row.source_url).map((row) => `<a href="${esc(row.source_url)}" target="_blank" rel="noreferrer">${esc(row.product)} 证据</a>`).join(" · ")}</p>` : '<p class="card-desc">该技术线仍缺少来源。</p>'}
                  </div>
                </article>`).join("")}
            </div>
          </section>`).join("") : '<div class="empty">暂无技术投影标签。</div>'}
      </section>`;
  }

  function makerBykey(key) {
    return catalog.manufacturers.find((m) => m.key === key);
  }

  function productCard(p) {
    return `
      <article class="card">
        <div class="card-visual">${imageHtml(p)}</div>
        <div class="card-body">
          <div class="card-title"><h3>${esc(p.name)}</h3><small>${p.tier === "deep" ? "深度卡" : "基础卡"}</small></div>
      ${p.tier === "deep" ? (
        p.role ? `<p class="card-desc">${esc(p.role)}</p>` : '<p class="card-desc">深度卡：资料已按证据结构整理。</p>'
      ) : (
        p.official_page || p.documents?.length
          ? '<p class="card-desc">目录线索卡：已确认官方入口；规格、图片、文档和设计缘由尚未逐项提取。</p>'
          : '<p class="card-desc">目录线索卡：仅有目录身份；官方入口、规格和文档尚未核验。</p>'
      )}
          <div class="card-actions">
            <button class="btn btn-primary" data-nav="/maker/${esc(p.manufacturer_key)}/product/${esc(encodeURIComponent(p.name))}">产品卡</button>
            ${p.official_page ? `<a class="btn" href="${esc(p.official_page)}" target="_blank" rel="noreferrer">官方页</a>` : '<span class="pill pill-muted">官方页未核验</span>'}
            ${p.documents?.length ? '<span class="pill pill-accent">有官方文档</span>' : '<span class="pill pill-muted">文档未核验</span>'}
          </div>
        </div>
      </article>`;
  }

  function renderMaker(key) {
    const m = makerBykey(key);
    if (!m) return renderNotFound();
    const deep = m.products.filter((p) => p.tier === "deep");
    const basic = m.products.filter((p) => p.tier !== "deep");
    app.innerHTML = `
      <a class="back-link" href="#/">← 返回品牌目录</a>
      <section class="hero">
        <p class="eyebrow">${esc(m.class_label || "厂商")}</p>
        <h1>${esc(m.display_name)}</h1>
        <p class="lede" title="${esc(m.catalog_state || "")}">${esc(m.audit_label || "审计状态待核验")} · ${esc(m.audit_note || "目录状态待核验")}</p>
      </section>
      <section class="detail">
        <div class="detail-visual">${imageHtml(m)}</div>
        <div class="detail-body">
          <div class="meta-grid">
            <div class="meta-item"><span>国家</span><strong>${esc(m.country || "未知")}</strong></div>
            <div class="meta-item"><span>已建产品卡</span><strong>${deep.length + basic.length} 张（深度 ${deep.length} · 基础 ${basic.length}）</strong></div>
            <div class="meta-item" title="${esc(m.count_scope || "无声明计数")}"><span>官方目录声明</span><strong>${esc(m.known_group_count != null ? `${m.known_group_count} 组` : "无声明计数")}</strong></div>
            <div class="meta-item" title="${esc(m.china_state || "")}"><span>中国市场状态</span><strong>${esc(m.china_state_label || "未核验")}</strong></div>
            <div class="meta-item" title="${esc(m.phase_2_state || "")}"><span>深度资料进度</span><strong>${esc(m.phase_2_state_label || "未核验")}</strong></div>
          </div>
          <div class="card-actions">
            <a class="btn" href="${esc(m.official_site)}" target="_blank" rel="noreferrer">官网</a>
            ${m.open_issue ? `<span class="pill pill-amber">存在待核问题</span>` : ""}
          </div>
          ${m.open_issue ? `<p class="card-desc">${esc(m.open_issue)}</p>` : ""}
          ${m.unmatched_price_observations?.length ? `<p class="card-desc">${m.unmatched_price_observations.length} 条价格观察尚未绑定到产品线，仍保留在账本中。</p>` : ""}
        </div>
      </section>
      ${deep.length ? `<section class="section">
        <div class="section-title"><h3>深度产品卡</h3></div>
        <div class="grid">${deep.map(productCard).join("")}</div>
      </section>` : ""}
      <section class="section">
        <div class="section-title"><h3>基础产品卡</h3></div>
        <div class="grid">${basic.map(productCard).join("")}</div>
      </section>`;
  }

  function renderProduct(makerKey, productName) {
    const m = makerBykey(makerKey);
    const p = m?.products.find((x) => x.name === productName);
    if (!m || !p) return renderNotFound();
    const back = `#/maker/${m.key}`;
    const cnState = m.china_state_label || "未核验";
    app.innerHTML = `
      <a class="back-link" href="${esc(back)}">← 返回 ${esc(m.display_name)}</a>
      <section class="detail">
        <div class="detail-visual">${imageHtml(p)}</div>
        <div class="detail-body">
          <div>
            <p class="eyebrow">${esc(m.display_name)}</p>
            <h1>${esc(p.name)}</h1>
          </div>
          <div class="meta-grid">
            <div class="meta-item" title="${esc(p.identity_level || "")}"><span>身份层级</span><strong>${esc(p.identity_label || "产品线 / 产品组")}</strong></div>
            <div class="meta-item"><span>产品线归属</span><strong>${esc(p.knowledge_package?.product_line?.label || "未核验")}</strong></div>
            <div class="meta-item"><span>证据层级</span><strong>${esc(p.evidence_label || "目录身份")}</strong></div>
            <div class="meta-item"><span>中国市场状态</span><strong>${esc(cnState)}</strong></div>
            <div class="meta-item" title="${esc(p.document_status || "")}"><span>文档状态</span><strong>${esc(p.document_status_label || "未核验")}</strong></div>
          </div>
          <div class="card-actions">
            ${p.official_page ? `<a class="btn btn-primary" href="${esc(p.official_page)}" target="_blank" rel="noreferrer">官方产品页</a>` : '<span class="pill pill-muted">官方页未核验</span>'}
            ${p.documents?.map((d) => `<a class="btn" href="${esc(d.local_url || d.url)}" target="_blank" rel="noreferrer">${esc(d.kind_label || "资料")}</a>`).join("") || '<span class="pill pill-muted">官方文档未核验</span>'}
          </div>
          ${p.claim ? `<p class="card-desc">${esc(p.claim)}</p>` : ""}
          ${p.open_issue ? `<p class="card-desc">${esc(p.open_issue)}</p>` : ""}
        </div>
      </section>
      ${p.dimensions?.length ? renderDimensions(p.dimensions) : p.knowledge_package ? "" : '<section class="section"><div class="section-title"><h3>规格维度</h3></div><div class="empty">该深度卡尚未取得可展示的规格维度记录；未知不补猜。</div></section>'}
      ${p.knowledge_package ? renderKnowledgePackage(p.knowledge_package) : ""}
      ${p.knowledge_package?.projection_facets?.length ? renderProjectionFacets(p.knowledge_package.projection_facets) : ""}
      ${p.rationales?.length ? renderRationales(p.rationales) : p.knowledge_package ? "" : '<section class="section"><div class="section-title"><h3>设计缘由</h3></div><div class="empty">官方未说明设计缘由，或尚未取得可展示来源。</div></section>'}
      ${p.variants?.length ? renderVariants(p.variants) : ""}
      ${p.sequences?.length ? renderSequences(p.sequences) : ""}
      ${renderPrices(p.price_observations)}
      ${renderSources(p.sources?.length ? p.sources : (p.directory_sources || []), p.tier === "deep")}
    `;
  }

  function renderDimensions(rows) {
    return `
      <section class="section">
        <div class="section-title"><h3>规格维度</h3></div>
        <table class="table">
          <thead><tr><th>型号 / 位置</th><th>维度</th><th>值</th><th>定位</th><th>证据标签</th></tr></thead>
          <tbody>
            ${rows.map((d) => `<tr>
              <td>${esc(d.variant || "系列")}</td>
              <td><code>${esc(d.key)}</code></td>
              <td>${esc(d.value)}${d.unit ? ` ${esc(d.unit)}` : ""}${d.qualifier ? ` <small>(${esc(d.qualifier)})</small>` : ""}</td>
              <td>${esc(d.locator || "未核验")}</td>
              <td>${pill(d.claim_label, d.claim_label === "冲突待核" ? "red" : d.claim_label === "待核验" ? "muted" : "accent")}</td>
            </tr>`).join("")}
          </tbody>
        </table>
      </section>`;
  }

  function renderKnowledgePackage(pkg) {
    const questions = [
      {
        title: "定位",
        hint: "它是谁，有哪些官方图像与文档，又能落到哪些具体型号与包装。",
        keys: ["identity", "assets", "variants"],
      },
      {
        title: "问题史",
        hint: "它出现前后面对什么具体临床问题，这个问题又是如何被观察、记录和确认的。",
        keys: ["lifecycle", "prior_problem", "problem_discovery", "landscape"],
      },
      {
        title: "设计因果",
        hint: "厂家想通过哪些设计机制解决什么，研发过程中又做了哪些迭代和取舍。",
        keys: ["design_intent", "rd_iteration", "evolution"],
      },
      {
        title: "实现",
        hint: "几何、材料、制造、运动参数和临床序列如何试图兑现设计目标。",
        keys: ["geometry", "material", "manufacturing", "motion_parameters", "clinical_sequence"],
      },
      {
        title: "证据",
        hint: "哪些效果被实际测试，哪些只是厂家宣称，产品关系又证明到什么程度。",
        keys: ["performance_evidence", "relations"],
      },
      {
        title: "边界",
        hint: "它如何流通、哪些事实还不能回答，下一步应该找哪类来源。",
        keys: ["market", "gaps"],
      },
    ];
    const sections = pkg.sections || [];
    const sectionsByKey = Object.fromEntries(sections.map((section) => [section.key, section]));
    const gapsBySection = (pkg.gaps || []).reduce((result, gap) => {
      (result[gap.related_section] ||= []).push(gap);
      return result;
    }, {});

    function renderSources(fact) {
      const refs = fact.source_refs || [];
      if (!refs.length) return "";
      return `<div class="fact-sources">${refs.map((ref) => {
        const label = ref.kind === "independent_study"
          ? "独立研究"
          : ref.kind === "official_ifu"
            ? "官方 IFU"
            : ref.kind === "official_product_document"
              ? "官方产品资料"
              : ref.kind === "archive_capture"
                ? "历史存档"
                : "原始来源";
        const inner = `${label}${ref.locator ? ` · ${ref.locator}` : ""}`;
        return /^https?:\/\//.test(ref.url || "")
          ? `<a href="${esc(ref.url)}" target="_blank" rel="noreferrer">${esc(inner)}</a>`
          : `<span>${esc(inner)} <small>${esc(ref.url || "本地证据文件")}</small></span>`;
      }).join("")}</div>`;
    }

    function renderAsset(asset) {
      if (asset.type === "product_image") {
        const src = asset.local_url || asset.url;
        return `<figure class="package-asset package-asset-image">
          <img src="${esc(src)}" alt="${esc(asset.title)}" loading="lazy" />
          <figcaption>${esc(asset.title)}${asset.source_title ? ` · ${esc(asset.source_title)}` : ""}</figcaption>
        </figure>`;
      }
      const labels = {
        official_document: "官方文档",
        official_ifu: "官方 IFU",
        official_page: "官方产品页",
        official_patent: "官方专利",
        dealer_product_page: "经销商商品页",
        independent_study: "独立研究",
      };
      return `<a class="package-asset package-asset-document" href="${esc(asset.local_url || asset.url)}" target="_blank" rel="noreferrer">
        <strong>${esc(labels[asset.type] || "资料")}</strong>
        <span>${esc(asset.title)}</span>
        ${asset.access_state ? `<small>${esc(asset.access_state)}</small>` : ""}
      </a>`;
    }

    function renderSection(section) {
      const facts = section.facts || [];
      const assets = section.assets || [];
      const gaps = gapsBySection[section.key] || [];
      if (!facts.length && !assets.length && !gaps.length) {
        return `<article class="rationale-card package-section-card">
          <div>${pill("未记录", "muted")} <strong>${esc(section.label)}</strong></div>
          <p class="package-question-copy">${esc(section.question)}</p>
          <p class="package-empty">该章节尚无可用事实或资产。</p>
        </article>`;
      }
      return `<article class="rationale-card package-section-card">
        <div class="package-section-head">
          <div><strong>${esc(section.label)}</strong><p>${esc(section.question)}</p></div>
          <div class="status-line">${Object.entries(section.status_counts || {}).map(([status, count]) => pill(`${packageStatusLabels[status] || status} ${count}`, packageStatusTone(status))).join("")}</div>
        </div>
        ${assets.length ? `<div class="package-assets">${assets.map(renderAsset).join("")}</div>` : ""}
        ${facts.length ? `<ul class="package-items">${facts.map((fact) => `<li>
          <div class="package-fact-head">${pill(packageStatusLabels[fact.status] || "待核验", packageStatusTone(fact.status))} <strong>${esc(fact.label)}</strong></div>
          <p>${esc(fact.value)}</p>
          ${fact.qualifier ? `<small>限定：${esc(fact.qualifier)}</small>` : ""}
          ${renderSources(fact)}
        </li>`).join("")}</ul>` : ""}
        ${gaps.length ? `<div class="package-gaps"><strong>仍未回答</strong>${gaps.map((gap) => `<p>${esc(gap.question)} <small>需要：${esc(gap.needed_source)}</small></p>`).join("")}</div>` : ""}
      </article>`;
    }

    return `
      <section class="section">
        <div class="section-title"><h3>知识包裹单元</h3></div>
        <div class="package-intro">
          <p class="card-desc">包裹不是页面文案，而是唯一事实源。官方图像、文档、规格、问题史、设计目的、市场与缺口先进入同一张事实表，再由章节和投影重组。投影只引用事实 ID，不复制另一份结论。</p>
          ${coverageHtml(pkg.coverage)}
        </div>
        ${questions.map((question, index) => `
          <section class="package-question">
            <div class="package-question-head">
              <span>${String(index + 1).padStart(2, "0")}</span>
              <div><h4>${esc(question.title)}</h4><p>${esc(question.hint)}</p></div>
            </div>
            <div class="rationale-grid package-layer-grid">
              ${question.keys.map((key) => sectionsByKey[key]).filter(Boolean).map(renderSection).join("")}
            </div>
          </section>`).join("")}
      </section>`;
  }

  function renderRationales(rows) {
    return `
      <section class="section">
        <div class="section-title"><h3>设计缘由</h3></div>
        ${rows.map((r) => `
          <article class="rationale-card">
            <div>${pill(r.kind_label)} <strong>${esc(r.design_objective || "")}</strong></div>
            <div class="rationale-grid">
              ${r.clinical_problem ? `<div><strong>临床问题</strong><p>${esc(r.clinical_problem)}</p></div>` : ""}
              ${r.design_feature ? `<div><strong>设计特征</strong><p>${esc(r.design_feature)}</p></div>` : ""}
              ${r.intended_mechanism ? `<div><strong>作用机制</strong><p>${esc(r.intended_mechanism)}</p></div>` : ""}
              ${r.intended_outcome ? `<div><strong>预期效果</strong><p>${esc(r.intended_outcome)}</p></div>` : ""}
              ${Array.isArray(r.tradeoffs) && r.tradeoffs.length ? `<div><strong>代价 / 限制</strong><p>${r.tradeoffs.map(esc).join("；")}</p></div>` : ""}
              ${Array.isArray(r.limitations) && r.limitations.length ? `<div><strong>证据边界</strong><p>${r.limitations.map(esc).join("；")}</p></div>` : ""}
            </div>
          </article>`).join("")}
      </section>`;
  }

  function renderProjectionFacets(rows) {
    return `
      <section class="section">
        <div class="section-title"><h3>可重组标签</h3></div>
        <p class="card-desc">这些标签不是新的产品结论，而是把包裹里的关键维度抽出来，供临床页和技术页重新分组。未知标签同样保留，不会被隐藏。</p>
        <div class="facet-grid">
          ${rows.map((row) => `
            <article class="facet-card">
              <small>${esc(projectionAxisLabels[row.axis] || row.axis)}</small>
              <strong>${esc(row.label)}</strong>
              <div>${pill(packageStatusLabels[row.status] || "未知", packageStatusTone(row.status))}</div>
              ${row.source_url ? `<a href="${esc(row.source_url)}" target="_blank" rel="noreferrer">证据</a>` : '<span class="pill pill-muted">来源未核验</span>'}
              ${row.locator ? `<p>${esc(row.locator)}</p>` : ""}
            </article>`).join("")}
        </div>
      </section>`;
  }

  function renderVariants(rows) {
    return `
      <section class="section">
        <div class="section-title"><h3>精确变体</h3></div>
        <table class="table">
          <thead><tr><th>型号</th><th>尺寸</th><th>SKU</th><th>长度 mm</th><th>包装</th><th>地区</th></tr></thead>
          <tbody>${rows.map((v) => `<tr>
            <td>${esc(v.model)}</td><td>${esc(v.size_label || "未知")}</td><td><code>${esc(v.sku || "未知")}</code></td>
            <td>${esc(v.length_mm ?? "未知")}</td><td>${v.pack_quantity ? `${v.pack_quantity} 支` : "未知"}</td><td>${esc(v.region || "未知")}</td>
          </tr>`).join("")}</tbody>
        </table>
      </section>`;
  }

  function renderSequences(rows) {
    return `
      <section class="section">
        <div class="section-title"><h3>官方序列</h3></div>
        ${rows.map((s) => `
          <article class="rationale-card" style="margin-bottom:10px">
            <div><strong>${esc(s.name)}</strong> ${pill(s.kind === "official" ? "官方序列" : s.kind)} <small>${esc(s.protocol_version || "")}</small></div>
            <ol style="margin:10px 0 0;padding-left:20px;color:var(--text-soft)">
              ${s.steps.map((step) => `<li>${esc(step.role)}<br><small>进入：${step.entry_conditions.map(esc).join("；") || "未说明"} · 停止：${step.stop_conditions.map(esc).join("；") || "未说明"}</small></li>`).join("")}
            </ol>
          </article>`).join("")}
      </section>`;
  }

  function renderPrices(rows) {
    if (!rows?.length) {
      return '<section class="section"><div class="section-title"><h3>价格与中国状态</h3></div><div class="empty">暂无可核验价格。</div></section>';
    }
    return `
      <section class="section">
        <div class="section-title"><h3>价格与中国状态</h3></div>
        <table class="table">
          <thead><tr><th>卖家</th><th>型号 / 包装</th><th>金额</th><th>单支</th><th>地区</th><th>观察日期</th><th>来源</th></tr></thead>
          <tbody>${rows.map((p) => `<tr>
            <td>${esc(p.seller || "未知")}</td>
            <td>${esc(p.variant_label || "未知")} · ${p.pack_quantity ?? "?"} 支</td>
            <td>${esc(p.currency)} ${esc(p.displayed_amount)}</td>
            <td>${esc(p.normalized_unit_amount || "未计算")} ${esc(p.normalized_unit || "")}</td>
            <td>${esc(p.region || "未知")}</td>
            <td>${esc(formatDate(p.observed_at))}</td>
            <td><a href="${esc(p.source_url)}" target="_blank" rel="noreferrer">来源页</a><br><small title="${esc(p.china_applicability || "")}">${esc(p.china_applicability_label || "非中国市场观察")}</small></td>
          </tr>`).join("")}</tbody>
        </table>
      </section>`;
  }

  function renderSources(rows, deep = true) {
    return `
      <section class="section">
        <div class="section-title"><h3>证据来源</h3></div>
        ${deep ? "" : '<p class="card-desc">以下是目录线索的证据；规格、文档和设计缘由的证据仍待产品级提取。</p>'}
        <ul class="source-list">
          ${rows.map((s) => `<li>
            ${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noreferrer">${esc(s.title || s.url)}</a>` : esc(s.title || "来源缺失")}
            <small title="${esc(s.kind || "")}">${esc(s.kind_label || s.kind || "来源类型未核验")}${s.locator ? ` · ${esc(s.locator)}` : ""}</small>
          </li>`).join("")}
        </ul>
      </section>`;
  }

  function renderNotFound() {
    app.innerHTML = '<div class="empty">未找到该页面对应的目录记录。</div>';
  }

  function router() {
    const hash = location.hash || "#/";
    if (hash === "#/" || hash === "#") {
      renderHome(searchInput.value.trim());
      return;
    }
    if (hash === "#/regions") return renderRegions();
    if (hash === "#/history") return renderHistory();
    if (hash === "#/packages") return renderPackages();
    if (hash === "#/lines") return renderProductLineView();
    if (hash === "#/clinical") return renderClinicalView();
    if (hash === "#/materials") return renderMaterialView();
    if (hash === "#/technology") return renderTechnologyView();
    const regionMatch = hash.match(/^#\/region\/([^/]+)$/);
    if (regionMatch) return renderRegion(decodeURIComponent(regionMatch[1]));
    const makerMatch = hash.match(/^#\/maker\/([^/]+)$/);
    if (makerMatch) return renderMaker(decodeURIComponent(makerMatch[1]));
    const productMatch = hash.match(/^#\/maker\/([^/]+)\/(?:product|package)\/(.+)$/);
    if (productMatch) return renderProduct(
      decodeURIComponent(productMatch[1]),
      decodeURIComponent(productMatch[2])
    );
    renderNotFound();
  }

  document.addEventListener("click", (event) => {
    const nav = event.target.closest("[data-nav]");
    if (nav) {
      event.preventDefault();
      location.hash = "#" + nav.dataset.nav;
    }
  });

  searchInput.addEventListener("input", () => {
    if (location.hash === "#/" || location.hash === "#" || !location.hash) {
      renderHome(searchInput.value.trim());
    }
  });

  window.addEventListener("hashchange", router);

  async function init() {
    try {
      const response = await fetch("data/catalog.json", { cache: "no-store" });
      if (!response.ok) throw new Error("catalog request failed");
      catalog = await response.json();
      try {
        router();
      } catch (error) {
        console.error("render error:", error);
        app.innerHTML = `<div class="empty">页面渲染出错：${esc(String(error?.message || error))}<br>请刷新重试，若持续出现请在反馈中附上该提示。</div>`;
      }
    } catch {
      app.innerHTML = '<div class="empty">目录数据载入失败。请在仓库根目录运行：<code>python -m http.server 8090</code>，再打开 /site/。</div>';
    }
  }

  init();
})();


