/* Molly uses Spanish as its only interface language. Kept as a no-op compatibility file for cached pages. */
document.documentElement.lang = "es";
delete document.documentElement.dataset.language;
window.MollyI18n = { language: "es-419", translate(value) { return String(value ?? ""); }, refresh() {} };
