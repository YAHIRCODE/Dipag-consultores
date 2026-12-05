import { STATUS_LABEL, type Folio } from '../types';
import { formatDateTime } from './format';

const HEADERS = ['Folio', 'Expediente', 'Empresa', 'Centro de trabajo', 'Técnico', 'Zona', 'Estado', 'Ubicación', 'Teléfonos', 'Creado'];

function toRows(folios: Folio[]): string[][] {
  return folios.map((f) => [
    f.folio,
    f.expediente,
    f.empresa,
    f.centroTrabajo,
    f.tecnico,
    f.zona,
    STATUS_LABEL[f.estado],
    f.ubicacion,
    f.telefonos.join(' / '),
    formatDateTime(f.creadoEn),
  ]);
}

function stamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function download(filename: string, mime: string, content: string, bom = false): void {
  const blob = new Blob([bom ? '﻿' : '', content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function htmlTable(folios: Folio[]): string {
  const head = HEADERS.map((h) => `<th>${escapeHtml(h)}</th>`).join('');
  const body = toRows(folios)
    .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join('')}</tr>`)
    .join('');
  return `<table border="1" cellspacing="0" cellpadding="4"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

export function exportCsv(folios: Folio[]): void {
  const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const lines = [HEADERS, ...toRows(folios)].map((r) => r.map(esc).join(','));
  download(`folios-${stamp()}.csv`, 'text/csv', lines.join('\r\n'), true);
}

/** Excel abre tablas HTML con extensión .xls sin dependencias adicionales. */
export function exportExcel(folios: Folio[]): void {
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body>${htmlTable(folios)}</body></html>`;
  download(`folios-${stamp()}.xls`, 'application/vnd.ms-excel', html, true);
}

/** Abre una vista imprimible; el usuario elige "Guardar como PDF" en el diálogo de impresión. */
export function exportPdf(folios: Folio[]): void {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Folios ${stamp()}</title>
<style>body{font:12px Inter,Arial,sans-serif;color:#0f172a;margin:24px}h1{font-size:16px;margin:0 0 12px}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #e2e8f0;padding:4px 6px;text-align:left;font-size:11px}
th{background:#f8fafc;text-transform:uppercase;letter-spacing:.04em;font-size:10px;color:#64748b}</style></head>
<body><h1>DIPAG · Folios (${folios.length})</h1>${htmlTable(folios)}</body></html>`);
  w.document.close();
  w.focus();
  w.print();
}
