import { ChevronDown, Download, FileSpreadsheet, FileText, Table } from 'lucide-react';
import { exportCsv, exportExcel, exportPdf } from '../../lib/export';
import type { Folio } from '../../types';
import { Button } from '../../components/ui/Button';
import { Dropdown, MenuItem } from '../../components/ui/Dropdown';

export function ExportMenu({ folios, disabled }: { folios: Folio[]; disabled: boolean }) {
  return (
    <Dropdown
      renderTrigger={({ open, toggle }) => (
        <Button size="sm" onClick={toggle} disabled={disabled} aria-haspopup="menu" aria-expanded={open}>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Exportar
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        </Button>
      )}
    >
      {(close) => (
        <>
          <div className="px-2.5 pb-1 pt-1.5 text-xs text-slate-500">
            <span className="tabular-nums">{folios.length}</span> folios del filtro actual
          </div>
          <MenuItem onClick={() => { exportPdf(folios); close(); }}>
            <FileText className="h-4 w-4 text-slate-400" aria-hidden="true" /> PDF
          </MenuItem>
          <MenuItem onClick={() => { exportExcel(folios); close(); }}>
            <FileSpreadsheet className="h-4 w-4 text-slate-400" aria-hidden="true" /> Excel
          </MenuItem>
          <MenuItem onClick={() => { exportCsv(folios); close(); }}>
            <Table className="h-4 w-4 text-slate-400" aria-hidden="true" /> CSV
          </MenuItem>
        </>
      )}
    </Dropdown>
  );
}
