// Report pages, in navigation order. Overview is the default page.
// `label` is the primary name (accounting term where one applies); `secondary` is the plain-English
// descriptor shown under it in navigation and before the page subtitle. Route IDs never change.
export const PAGES = [
  { id: "overview", label: "Overview" },
  { id: "trends", label: "Horizontal Analysis", secondary: "Trends" },
  { id: "snapshot", label: "Vertical Analysis", secondary: "Year Snapshot" },
  { id: "insights", label: "Insights" },
  { id: "glossary", label: "Glossary" },
  { id: "about", label: "About this report" },
];

export const PAGE_IDS = PAGES.map((p) => p.id);

/** "Horizontal Analysis (Trends)" — full name for menus, link text and accessible names. */
export function pageName(id) {
  const p = PAGES.find((x) => x.id === id);
  if (!p) return id;
  return p.secondary ? `${p.label} (${p.secondary})` : p.label;
}
