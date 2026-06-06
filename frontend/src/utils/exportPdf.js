import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export function exportInvoicePdf(invoice) {
  const doc = new jsPDF();
  const primary = [26, 79, 138];
  const gray = [100, 100, 100];

  // Header
  doc.setFillColor(...primary);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE', 14, 18);
  doc.setFontSize(11);
  doc.setFont('courier', 'bold');
  doc.text(invoice.ref_number, 196, 18, { align: 'right' });

  // Reset color
  doc.setTextColor(...gray);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);

  // From / To
  doc.setFontSize(9);
  doc.setTextColor(150, 150, 150);
  doc.text('BILLED TO', 14, 40);
  doc.setTextColor(30, 30, 30);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(invoice.client_name, 14, 47);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  if (invoice.company_name) doc.text(invoice.company_name, 14, 53);
  if (invoice.client_email) doc.text(invoice.client_email, 14, 59);

  // Invoice meta
  const metaX = 130;
  doc.setFontSize(9);
  doc.setTextColor(150, 150, 150);
  const meta = [
    ['DATE ISSUED', new Date(invoice.date_issued).toLocaleDateString()],
    ['DUE DATE', invoice.due_date ? new Date(invoice.due_date).toLocaleDateString() : '—'],
    ['STATUS', invoice.status],
    ['PROJECT', invoice.project_ref || '—'],
  ];
  meta.forEach(([k, v], i) => {
    doc.text(k, metaX, 40 + i * 8);
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(10);
    doc.text(v, metaX + 35, 40 + i * 8, { align: 'left' });
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
  });

  // Line items table
  autoTable(doc, {
    startY: 75,
    head: [['Description', 'Qty', 'Unit Price', 'Amount']],
    body: (invoice.items || []).map(it => [
      it.description,
      it.quantity,
      `$${Number(it.unit_price).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
      `$${Number(it.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
    ]),
    headStyles: { fillColor: primary, fontSize: 9, fontStyle: 'bold' },
    bodyStyles: { fontSize: 9 },
    columnStyles: {
      0: { cellWidth: 100 },
      1: { halign: 'right', cellWidth: 20 },
      2: { halign: 'right', cellWidth: 35 },
      3: { halign: 'right', cellWidth: 35 },
    },
    styles: { cellPadding: 4 },
  });

  const finalY = doc.lastAutoTable.finalY + 8;

  // Totals
  const totals = [
    ['Subtotal', `$${Number(invoice.subtotal).toFixed(2)}`],
    ...(Number(invoice.tax_rate) > 0 ? [[`Tax (${invoice.tax_rate}%)`, `$${Number(invoice.tax_amount).toFixed(2)}`]] : []),
    ['TOTAL', `$${Number(invoice.total).toFixed(2)}`],
  ];

  let ty = finalY;
  totals.forEach(([k, v], i) => {
    const isTotal = k === 'TOTAL';
    if (isTotal) {
      doc.setFillColor(...primary);
      doc.rect(130, ty - 2, 70, 10, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
    } else {
      doc.setTextColor(...gray);
      doc.setFont('helvetica', 'normal');
    }
    doc.setFontSize(isTotal ? 11 : 10);
    doc.text(k, 135, ty + 5);
    doc.text(v, 196, ty + 5, { align: 'right' });
    ty += 12;
  });

  // Payment milestones
  if (invoice.milestones?.length) {
    doc.setTextColor(...gray);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(150, 150, 150);
    doc.text('PAYMENT SCHEDULE', 14, ty + 8);

    autoTable(doc, {
      startY: ty + 12,
      head: [['Ref', 'Description', 'Amount', 'Due Date', 'Status']],
      body: invoice.milestones.map(m => [
        m.ref_number,
        m.description,
        `$${Number(m.amount).toFixed(2)}`,
        m.due_date ? new Date(m.due_date).toLocaleDateString() : '—',
        m.status,
      ]),
      headStyles: { fillColor: [44, 134, 193], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      styles: { cellPadding: 3 },
    });
  }

  doc.save(`${invoice.ref_number}.pdf`);
}
