(() => {
  "use strict";

  const app = document.getElementById("app");
  const searchInput = document.getElementById("global-search");
  let catalog = null;
  const packageCache = new Map();

  const esc = (value) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");

  const statusTone = {
    known: "green",
    inferred: "blue",
    unknown: "muted",
    conflict: "red",
  };

  const assetKindLabels = {
    product_image: "产品图",
    official_ifu: "官方 IFU",
    official_document: "官方文档",
    official_page: "官方页",
    distributor_product_page: "授权分销页",
    dealer_product_page: "经销商页",
    independent_study: "独立研究",
    official_catalog: "官方目录",
    official_image: "官方图片",
    official_patent: "官方专利",
    official_store_gate: "官方商城记录",
    official_product_document: "官方产品文档",
  };

  function pill(text, tone = "muted") {
    return `<span class="pill pill-${esc(tone)}">${esc(text)}</span>`;
  }

  function statusPill(status) {
    const tone = statusTone[status] || "muted";
    const label = catalog?.fact_status_labels?.[status] || status;
    return pill(label, tone);
  }

  function resolveAssetPath(asset) {
    return asset?.local_url || asset?.url || "";
  }

  function imageHtml(image, name, context = "product") {
    const src = image?.src;
    const fallback = context === "maker" ? "暂无图" : "暂无图片";
    if (src) {
      return `<img src="${esc(src)}" alt="${esc(name)} 官方或目录图" title="${esc(image.origin || src)}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'">
        <span class="monogram" style="display:none"><strong>${esc(fallback)}</strong><small>${esc(name.slice(0, 2).toUpperCase())}</small></span>`;
    }
    return `<span class="monogram"><strong>${esc(fallback)}</strong><small>${esc(name.slice(0, 2).toUpperCase())}</small></span>`;
  }

  function deepProducts(maker) {
    return maker.products.filter((item) => item.deep);
  }

  function basicProducts(maker) {
    return maker.products.filter((item) => !item.deep);
  }

  function renderHome(query = "") {
    const q = query.trim().toLowerCase();
    const makers = catalog.makers.filter((maker) => {
      const haystack = [
        maker.display_name,
        maker.country,
        maker.class,
        ...maker.products.map((product) => product.name),
      ].join(" ").toLowerCase();
      return !q || haystack.includes(q);
    });

    app.innerHTML = `
      <section class="home-grid-section">
        <div class="grid">
          ${makers.map((maker) => {
            const deep = deepProducts(maker);
            const basic = basicProducts(maker);
            const units = maker.deep_packages.reduce((sum, p) => sum + p.unit_count, 0);
            const firstImage = maker.image
              || deep.find((p) => p.image?.src)?.image
              || basic.find((p) => p.image?.src)?.image;
            return `
              <article class="card">
                <a class="card-link" href="#/maker/${esc(maker.key)}">
                  <div class="card-visual">
                    ${imageHtml(firstImage, maker.display_name, "maker")}
                  </div>
                  <div class="card-body">
                    <div class="card-badge-row">
                      <span class="status-chip">${deep.length ? `${deep.length} 个产品` : "暂无详情"}</span>
                    </div>
                    <div class="card-title"><h3>${esc(maker.display_name)}</h3></div>
                    <div class="card-meta">
                      <span>${esc(maker.country || "地区未知")}</span>
                      <span>${units ? `${units} 根` : `${basic.length} 个产品`}</span>
                    </div>
                    ${maker.count_scope ? `<p class="card-desc">${esc(maker.count_scope)}</p>` : ""}
                  </div>
                </a>
              </article>`;
          }).join("")}
        </div>
        ${makers.length ? "" : '<div class="empty">没有匹配的厂商或产品。</div>'}
      </section>`;
  }

  function renderMakersIndex() {
    const rows = catalog.makers.map((maker) => ({
      maker,
      deep: deepProducts(maker).length,
      basic: basicProducts(maker).length,
      units: maker.deep_packages.reduce((sum, p) => sum + p.unit_count, 0),
    }));
    app.innerHTML = `
      <a class="back-link" href="#/">← 返回首页</a>
      <section class="grid">
        ${rows.map(({ maker, deep, basic, units }) => `
          <article class="card">
            <a class="card-link" href="#/maker/${esc(maker.key)}">
              <div class="card-body">
                <div class="card-title"><h3>${esc(maker.display_name)}</h3><small>${esc(maker.country || "")}</small></div>
                <div class="card-actions">
                  ${pill(deep ? `${deep} 个产品` : "暂无产品", deep ? "dark" : "muted")}
                  ${pill(units ? `${units} 根` : `${basic} 个产品`, units ? "known" : "muted")}
                </div>
              </div>
            </a>
          </article>`).join("")}
      </section>`;
  }

  function renderPackagesIndex() {
    const rows = catalog.makers.flatMap((maker) => {
      const makerPackages = maker.deep_packages || [];
      return makerPackages.map((product) => ({
        maker,
        product,
        href: `#/maker/${encodeURIComponent(maker.key)}/package/${encodeURIComponent(product.package_id)}`,
      }));
    });

    app.innerHTML = `
      <a class="back-link" href="#/">← 返回首页</a>
      <section class="grid">
        ${rows.map(({ maker, product, href }) => `
          <article class="card">
            <a class="card-link" href="${esc(href)}">
              <div class="card-visual">
                ${imageHtml(product.image, product.product, "product")}
              </div>
              <div class="card-body">
                <div class="card-badge-row">
                  <span class="status-chip">${esc(maker.display_name)}</span>
                </div>
                <div class="card-title"><h3>${esc(product.product)}</h3></div>
                <div class="card-meta">
                  <span>${esc(product.unit_count)} 根</span>
                  <span>${product.coverage.known} 条已核验事实</span>
                </div>
              </div>
            </a>
          </article>`).join("")}
      </section>`;
  }

  function factHtml(fact) {
    const refs = fact.source_refs || [];
    return `
      <article class="fact">
        <div class="fact-head">
          <span class="fact-label">${esc(fact.label)}</span>
          ${fact.status && fact.status !== "known" ? statusPill(fact.status) : ""}
        </div>
        <p class="fact-value">${esc(fact.value)}</p>
        <div class="source-list">
          ${refs.map((ref) => ref.url ? `
            <li>
              <a href="${esc(ref.url)}" target="_blank" rel="noreferrer">${esc(ref.title || ref.url)}</a>
              <small>${esc(ref.kind_label || ref.kind || "")}${ref.locator ? ` · ${esc(ref.locator)}` : ""}</small>
            </li>` : "").join("")}
        </div>
      </article>`;
  }

  function assetHtml(asset, context = "") {
    const href = resolveAssetPath(asset);
    const kind = assetKindLabels[asset.type] || asset.type || "资产";
    if (!href) {
      return `<li><span>${esc(asset.title || kind)}</span><small>${esc(kind)} · 无可核验链接</small></li>`;
    }
    return `<li>
      <a href="${esc(href)}" ${/^https?:/.test(href) ? 'target="_blank" rel="noreferrer"' : ""}>${esc(asset.title || href)}</a>
      <small>${esc(kind)}${context ? ` · ${esc(context)}` : ""}${asset.locator ? ` · ${esc(asset.locator)}` : ""}</small>
    </li>`;
  }

  function renderProductSections(packageData) {
    const sections = packageData.sections;
    const keep = ["identity", "geometry", "material", "manufacturing",
                  "motion_parameters", "performance_evidence", "design_intent", "market"];
    return sections.map((section) => {
      if (!keep.includes(section.key)) return "";
      const allFacts = section.facts || [];
      const machineFacts = allFacts.filter((fact) =>
        String(fact.label || "").startsWith("精确变体") ||
        String(fact.label || "").startsWith("精确规格") ||
        String(fact.label || "").startsWith("官方序列") ||
        String(fact.label || "").startsWith("序列步骤")
      );
      const proseFacts = allFacts.filter((fact) => !machineFacts.includes(fact));
      const facts = allFacts.length > 1 ? proseFacts : allFacts;
      if (!facts.length) return "";
      return `
        <section class="section" id="section-${esc(section.key)}">
          <div class="section-title">
            <h3>${esc(section.label)}</h3>
          </div>
          <div class="fact-list">${facts.map((fact) => factHtml(fact)).join("")}</div>
        </section>`;
    }).join("");
  }

  function unitHtml(unit) {
    const identity = unit.identity || {};
    return `
      <article class="unit-card">
        <div class="fact-head">
          <a class="unit-title" href="#/unit/${encodeURIComponent(unit.unit_id)}">${esc(identity.model_name || identity.variant_label || unit.unit_id)}</a>
          ${pill(unit.audit?.status === "complete" ? "完整" : "部分", unit.audit?.status === "complete" ? "green" : "muted")}
        </div>
        <p class="card-desc">${esc(identity.size_label || "")}</p>
      </article>`;
  }

  function clinicianLanguageHtml(entry) {
    const languageStatusLabels = {
      ready: "已发布",
      conflict: "冲突",
      blocked: "阻断",
    };
    return `
      <article class="fact language-card" data-role="${esc(entry.role)}">
        <div class="fact-head">
          <span class="fact-label">${esc(entry.title)}</span>
          ${pill(languageStatusLabels[entry.status] || entry.status, entry.status === "ready" ? "green" : "muted")}
        </div>
        <p class="fact-value">${esc(entry.text)}</p>
        <details class="source-details">
          <summary>来源</summary>
          <div class="fact-list">
            ${entry.facts.map((fact) => `
              <article class="fact">
                <div class="fact-head">
                  <span class="fact-label">${esc(fact.label || fact.fact_id)}</span>
                  ${statusPill(fact.status)}
                </div>
                <p class="fact-value">${esc(fact.value)}</p>
                <div class="source-list">
                  ${fact.source_refs.map((ref) => ref.url ? `
                    <li>
                      <a href="${esc(ref.url)}" target="_blank" rel="noreferrer">${esc(ref.title || ref.url)}</a>
                      <small>${esc(ref.locator || "")}${ref.locator ? " · " : ""}${esc(ref.excerpt || "")}</small>
                    </li>` : "").join("")}
                </div>
              </article>`).join("")}
          </div>
        </details>
      </article>`;
  }

  function renderClinicianUnit(data) {
    const unit = data.unit;
    const identity = unit.identity || {};
    const imageAsset = data.assets.find((asset) => asset.type === "product_image");
    const officialDocs = data.assets.filter((asset) => asset.type !== "product_image");
    const roleAssignments = unit.clinical_role_assignments || [];
    const roleAssignment = roleAssignments[0];

    app.innerHTML = `
      <a class="back-link" href="#/maker/dentsply-sirona-maillefer/package/dentsply-protaper-ultimate">← 返回 ProTaper Ultimate</a>
      <section class="detail-head">
        <div class="detail-meta">
          ${pill(identity.product_line_name || "产品线未知", "light")}
          ${pill(identity.product_family_name || "系列未知", "dark")}
          ${pill(`${identity.tip_size || "?"} / ${identity.length_mm || "?"} mm`, "known")}
        </div>
        <h1>${esc(identity.model_name || identity.variant_label || unit.unit_id)}</h1>
        <p class="hero-copy">${esc(identity.size_label || "")}</p>
      </section>
      <section class="section">
        <div class="summary-grid">
          ${data.language.map(clinicianLanguageHtml).join("")}
        </div>
      </section>
      <section class="section">
        ${roleAssignment ? `
          <div class="summary-grid">
            <div class="summary-card">
              <h3>${esc(roleAssignment.role)}</h3>
              <p>${esc(roleAssignment.sequence_label || "")} · 第 ${roleAssignment.order} 步 · ${esc(roleAssignment.treatment_stage)}</p>
            </div>
            <div class="summary-card">
              <ul class="source-list">
                ${roleAssignment.entry_conditions.map((condition) => `<li><small>进入：${esc(condition)}</small></li>`).join("")}
                ${roleAssignment.stop_conditions.map((condition) => `<li><small>停止：${esc(condition)}</small></li>`).join("")}
              </ul>
            </div>
          </div>` : ''}
      </section>
      <section class="section">
        <div class="summary-grid">
          <div class="summary-card">
            ${imageAsset ? (imageAsset.local_url ? `<img src="${esc(imageAsset.local_url)}" alt="${esc(imageAsset.title)}" class="official-image">` : imageAsset.url ? `<img src="${esc(imageAsset.url)}" alt="${esc(imageAsset.title)}" class="official-image">` : "") : "<p>暂无图片。</p>"}
          </div>
          <div class="summary-card">
            <ul class="doc-list">
              ${officialDocs.map((asset) => assetHtml(asset)).join("")}
            </ul>
          </div>
        </div>
      </section>
      <section class="section">
        <div class="detail-meta">
          ${data.status_markers.map((marker) => pill(marker.label, "muted")).join("")}
        </div>
      </section>`;
  }

  function renderPackage(maker, packageData) {
    const imageAsset = packageData.assets.find((asset) => asset.type === "product_image" && resolveAssetPath(asset));
    const imageSrc = resolveAssetPath(imageAsset);
    const officialDocs = packageData.assets.filter((asset) =>
      ["official_ifu", "official_document", "official_catalog", "official_product_document"].includes(asset.type)
    );
    const officialPages = packageData.assets.filter((asset) =>
      ["official_page", "distributor_product_page", "dealer_product_page"].includes(asset.type)
    );
    const firstKnown = packageData.facts.find((fact) => fact.status === "known");
    const unitCount = packageData.unit_count;

    app.innerHTML = `
      <a class="back-link" href="#/maker/${esc(maker.key)}">← 返回 ${esc(maker.display_name)}</a>
      <section class="detail-head">
        <div class="detail-meta">
          ${pill(maker.display_name, "light")}
          ${pill(`${unitCount} 根`, unitCount ? "dark" : "muted")}
          ${pill(packageData.coverage.known ? `${packageData.coverage.known} 条已核验事实` : "尚未核验", packageData.coverage.known ? "known" : "muted")}
          ${packageData.coverage.conflict ? pill(`${packageData.coverage.conflict} 冲突`, "conflict") : ""}
        </div>
        <h1>${esc(packageData.product)}</h1>
        <p class="hero-copy">${esc(firstKnown?.value || packageData.product_line.label || "产品详情已建，摘要仍在补齐。")}</p>
      </section>
      <section class="detail-grid">
        <div>
          <div class="visual-panel">
            ${imageSrc ? `
              <img src="${esc(imageSrc)}" alt="${esc(packageData.product)} 官方产品图" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'">
              <span class="monogram" style="display:none"><strong>暂无图片</strong><small>${esc(packageData.product.slice(0, 2).toUpperCase())}</small></span>
            ` : `
              <span class="monogram"><strong>暂无图片</strong><small>${esc(packageData.product.slice(0, 2).toUpperCase())}</small></span>
            `}
          </div>
        </div>
        <div class="summary-grid">
          <div class="summary-card">
            ${officialPages.length ? `<ul class="doc-list">${officialPages.map((asset) => assetHtml(asset)).join("")}</ul>` : ""}
            ${officialDocs.length ? `<ul class="doc-list">${officialDocs.map((asset) => assetHtml(asset)).join("")}</ul>` : ""}
          </div>
        </div>
      </section>
      <section class="section">
        <div class="section-title">
          <h2>单根</h2>
        </div>
        <details class="research-panel">
          <summary>${unitCount} 根</summary>
          <div id="units-panel" class="panel-grid"></div>
        </details>
      </section>
      <details class="research-panel">
        <summary>研究</summary>
        <div>${renderProductSections(packageData)}</div>
      </details>`;
  }

  function renderUnits(packageData) {
    const panel = document.getElementById("units-panel");
    if (!panel) return;
    panel.innerHTML = (packageData.units || []).map(unitHtml).join("");
  }

  async function loadPackage(packageId) {
    if (packageCache.has(packageId)) return packageCache.get(packageId);
    const response = await fetch(`site-data/packages/${encodeURIComponent(packageId)}.json`, { cache: "no-store" });
    if (!response.ok) throw new Error(`无法加载 ${packageId}`);
    const data = await response.json();
    packageCache.set(packageId, data);
    return data;
  }

  function renderMaker(makerKey) {
    const maker = catalog.makers.find((item) => item.key === makerKey);
    if (!maker) return renderNotFound();
    const deep = deepProducts(maker);
    const basic = basicProducts(maker);
    const units = maker.deep_packages.reduce((sum, p) => sum + p.unit_count, 0);

    app.innerHTML = `
      <a class="back-link" href="#/">← 返回品牌目录</a>
      <section class="detail-head">
        <div class="detail-meta">
          ${pill(maker.country || "地区未知", "light")}
          ${pill(deep.length ? `${deep.length} 个产品` : "暂无产品详情", deep.length ? "dark" : "muted")}
          ${pill(units ? `${units} 根` : `${basic.length} 个产品`, units ? "known" : "muted")}
        </div>
        <h1>${esc(maker.display_name)}</h1>
        ${maker.count_scope ? `<p class="hero-copy">${esc(maker.count_scope)}</p>` : ""}
      </section>
      <section class="section">
        <div class="section-title">
          <h2>产品</h2>
        </div>
        ${deep.length ? `
          <div class="grid">
            ${deep.map((product) => `
              <article class="card">
                <a class="card-link" href="#/maker/${esc(maker.key)}/package/${esc(product.package_id)}">
                  <div class="card-visual">
                    ${imageHtml(product.image, product.product, "product")}
                  </div>
                  <div class="card-body">
                    <div class="card-title"><h3>${esc(product.product)}</h3></div>
                    <div class="card-meta">
                      <span>${product.coverage.known ? `${product.coverage.known} 条已核验事实` : "未核验"}</span>
                      <span>${product.unit_count} 根</span>
                    </div>
                    <p class="card-desc">${esc(product.product_line.label || "")}</p>
                  </div>
                </a>
              </article>`).join("")}
          </div>
        ` : '<div class="empty">该厂商暂无产品详情。</div>'}
      </section>
      <section class="section">
        <div class="section-title">
          <h2>其它产品</h2>
        </div>
        ${basic.length ? `
          <div class="grid">
            ${basic.map((product) => `
              <article class="card">
                <a class="card-link" href="${esc(product.official_page || product.image?.src || maker.official_site || "#")}" target="_blank" rel="noreferrer">
                  <div class="card-visual">
                    ${imageHtml(product.image, product.name, "product")}
                  </div>
                  <div class="card-body">
                    <div class="card-title"><h3>${esc(product.name)}</h3></div>
                  </div>
                </a>
              </article>`).join("")}
          </div>
        ` : '<div class="empty">暂无其它产品。</div>'}
      </section>`;
  }

  async function renderPackagePage(makerKey, packageId) {
    const maker = catalog.makers.find((item) => item.key === makerKey);
    const summary = maker?.deep_packages.find((item) => item.package_id === packageId);
    if (!maker || !summary) return renderNotFound();
    app.innerHTML = '<div class="loading">正在加载</div>';
    try {
      const data = await loadPackage(packageId);
      renderPackage(maker, data.package);
      renderUnits(data);
    } catch (error) {
      app.innerHTML = `<div class="empty">加载失败：${esc(error.message)}</div>`;
    }
  }

  async function renderClinicianUnitPage(unitId) {
    app.innerHTML = '<div class="loading">正在加载…</div>';
    try {
      const response = await fetch(
        `site-data/clinician-units/${encodeURIComponent(unitId)}.json`,
        { cache: "no-store" }
      );
      if (!response.ok) throw new Error(`无法加载 ${unitId}`);
      const data = await response.json();
      renderClinicianUnit(data);
    } catch (error) {
      app.innerHTML = `<div class="empty">加载失败：${esc(error.message)}</div>`;
    }
  }

  function renderNotFound() {
    app.innerHTML = '<div class="empty">未找到对应的厂商或产品。</div>';
  }

  async function router() {
    const hash = location.hash || "#/";
    if (!catalog) return;
    if (hash === "#/" || hash === "#") {
      renderHome(searchInput.value.trim());
      return;
    }
    if (hash === "#/makers") return renderMakersIndex();
    if (hash === "#/packages") return renderPackagesIndex();
    const packageMatch = hash.match(/^#\/maker\/([^/]+)\/package\/(.+)$/);
    if (packageMatch) {
      await renderPackagePage(decodeURIComponent(packageMatch[1]), decodeURIComponent(packageMatch[2]));
      return;
    }
    const unitMatch = hash.match(/^#\/unit\/(.+)$/);
    if (unitMatch) {
      await renderClinicianUnitPage(decodeURIComponent(unitMatch[1]));
      return;
    }
    const makerMatch = hash.match(/^#\/maker\/([^/]+)$/);
    if (makerMatch) return renderMaker(decodeURIComponent(makerMatch[1]));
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
    if (!location.hash || location.hash === "#/" || location.hash === "#") {
      renderHome(searchInput.value.trim());
    } else {
      location.hash = "#/";
    }
  });

  window.addEventListener("hashchange", router);

  async function init() {
    try {
      const response = await fetch("site-data/catalog.json", { cache: "no-store" });
      if (!response.ok) throw new Error("目录请求失败");
      catalog = await response.json();
      await router();
    } catch (error) {
      app.innerHTML = `<div class="empty">目录加载失败：${esc(error.message)}</div>`;
    }
  }

  init();
})();
