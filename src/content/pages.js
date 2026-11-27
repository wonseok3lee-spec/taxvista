// Report pages, in navigation order. Overview is the default page.
export const PAGES = [
  { id: "overview", label: "Overview" },
  { id: "trends", label: "Trends" },
  { id: "snapshot", label: "Year Snapshot" },
  { id: "insights", label: "Insights" },
  { id: "glossary", label: "Glossary" },
  { id: "about", label: "About this report" },
];

export const PAGE_IDS = PAGES.map((p) => p.id);
