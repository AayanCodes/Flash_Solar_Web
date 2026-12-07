/**
 * Comprehensive Export & Import Utility for PDF, Excel (CSV/XLS), and Word (DOC) across Flash Solar Enterprise ERP
 */

export function exportDataAsExcel(filename: string, headers: string[], rows: (string | number)[][]) {
  const csvContent = 'data:text/csv;charset=utf-8,' +
    [headers.join(','), ...rows.map(e => e.map(x => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n');
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportDataAsWord(filename: string, title: string, headers: string[], rows: (string | number)[][]) {
  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>${title}</title>
    <style>
      body { font-family: 'Calibri', Arial, sans-serif; color: #20252B; line-height: 1.4; padding: 20px; }
      h1 { color: #E9A923; font-size: 22px; border-bottom: 2px solid #E9A923; padding-bottom: 8px; }
      table { width: 100%; border-collapse: collapse; margin-top: 15px; }
      th { background-color: #20252B; color: #ffffff; padding: 8px; font-size: 11pt; border: 1px solid #ccc; text-align: left; }
      td { padding: 8px; font-size: 10pt; border: 1px solid #ccc; }
      tr:nth-child(even) { background-color: #f9f9f9; }
    </style>
    </head>
    <body>
      <h1>Flash Solar Technology Projects Private Limited (OPC)</h1>
      <h2>${title}</h2>
      <p>Generated on: ${new Date().toLocaleString()}</p>
      <table>
        <thead>
          <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;
  const blob = new Blob(['\ufeff' + htmlContent], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}_${new Date().toISOString().split('T')[0]}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDataAsPDF(title: string, headers: string[], rows: (string | number)[][]) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate PDF report.');
    return;
  }
  printWindow.document.write(`
    <html>
    <head>
      <title>${title} - Flash Solar ERP</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 30px; color: #111; }
        .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #E9A923; padding-bottom: 15px; margin-bottom: 20px; }
        .logo { font-size: 20px; font-weight: bold; color: #20252B; }
        .subtitle { font-size: 12px; color: #555; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th { background: #20252B; color: #fff; padding: 8px; text-align: left; font-size: 11px; }
        td { padding: 8px; border-bottom: 1px solid #ddd; font-size: 10px; }
        tr:nth-child(even) { background: #fdfdfd; }
        .footer { margin-top: 30px; font-size: 10px; text-align: center; color: #777; border-top: 1px solid #eee; pt: 10px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="logo">FLASH SOLAR TECHNOLOGY PROJECTS PRIVATE LIMITED (OPC)</div>
          <div class="subtitle">${title}</div>
        </div>
        <div style="text-align: right; font-size: 11px;">
          Date: ${new Date().toLocaleDateString()}<br/>
          Status: Verified Official Report
        </div>
      </div>
      <table>
        <thead>
          <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
        </thead>
        <tbody>
          ${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
        </tbody>
      </table>
      <div class="footer">
        Registered Office: Jagdishpur Urf Bajopur, Najibabad, Bijnor 246763, Uttar Pradesh, India · www.flashsolar.in
      </div>
      <script>
        window.onload = function() { window.print(); };
      </script>
    </body>
    </html>
  `);
  printWindow.document.close();
}
