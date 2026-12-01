const standardSizes = {
  PCW: { PCW43: "C4.00", PCW42: "4.00", PCW52: "5.00", PCW72: "7.00", PCW92: "9.00" },
  PCS: { PCS93: "9.30", PCS95: "9.53", PCS127: "12.70" },
  CRD: { CRD28: "2.8", CRD30: "3.0", CRD40: "4.0" },
};
const groupNames = { PCW: "PC Wire", PCS: "PC Strand", CRD: "Cold Drawn" };
const fields = ["daily", "total_act", "actual", "sold_daily", "sold_total_act", "sold_actual", "stock", "no_test"];

function sizeLabel(item, group, code) {
  const known = standardSizes[group]?.[code];
  if (known) return known;
  const raw = String(item.size ?? "").trim();
  if (!raw) return code === "CRD36" ? "3.6" : code;
  const size = Number(raw);
  if (!Number.isFinite(size)) return raw;
  // Keep any additional precision in the catalogue (e.g. 3.65).
  return size.toLocaleString("en-US", {
    minimumFractionDigits: group === "CRD" ? 1 : 2,
    maximumFractionDigits: 20,
    useGrouping: false,
  });
}

export function buildFactoryRows(items = []) {
  const groups = new Map();
  for (const [group, sizes] of Object.entries(standardSizes)) {
    groups.set(group, new Map(Object.values(sizes).map(label => [
      label, { productname: label, standard: true },
    ])));
  }

  for (const item of items) {
    const code = String(item.code ?? "").trim().toUpperCase();
    if (!code) continue;
    const group = String(item.product_group || "").trim().toUpperCase()
      || code.match(/^[A-Z]+/)?.[0] || "อื่น ๆ";
    if (!groups.has(group)) groups.set(group, new Map());
    const sizes = groups.get(group);
    const label = sizeLabel(item, group, code);
    const row = sizes.get(label) || { productname: label };
    for (const field of fields) row[field] = (row[field] || 0) + (Number(item[field]) || 0);
    sizes.set(label, row);
  }

  const rows = [];
  for (const [group, sizes] of groups) {
    const visible = [...sizes.values()].filter(row => row.standard || row.stock > 0);
    if (!visible.length) continue;
    visible.sort((a, b) => {
      if (a.productname === "C4.00") return -1;
      if (b.productname === "C4.00") return 1;
      const difference = Number(a.productname) - Number(b.productname);
      return difference || a.productname.localeCompare(b.productname, "en", { numeric: true });
    });
    const total = { key: "total-" + group, productname: "Total", rowSpan: 0 };
    visible.forEach((row, index) => {
      for (const field of fields) total[field] = (total[field] || 0) + (row[field] || 0);
      rows.push({
        ...row, key: group + ":" + row.productname,
        productcolumn: groupNames[group] || group,
        rowSpan: index === 0 ? visible.length + 1 : 0,
      });
    });
    rows.push(total);
  }
  return rows;
}
