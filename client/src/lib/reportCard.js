import { className, fmtDate } from './format';

// Builds and downloads a report card PDF for one semester, in the browser.
export async function downloadReportCard(student, sem, cgpa) {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
  const doc = new jsPDF();
  const w = doc.internal.pageSize.getWidth();

  doc.setFillColor(76, 29, 149);
  doc.rect(0, 0, w, 30, 'F');
  doc.setTextColor(255);
  doc.setFontSize(16);
  doc.text('Your College', 14, 13);
  doc.setFontSize(11);
  doc.text(`Report Card - Semester ${sem.semester}`, 14, 22);
  doc.text(fmtDate(new Date()), w - 14, 22, { align: 'right' });

  doc.setTextColor(30);
  doc.setFontSize(10);
  const info = [
    ['Name', student.name], ['Roll No', student.rollNo],
    ['Class', className(student.classRoom)], ['Email', student.email],
    ['Guardian', student.guardianName], ['Date of birth', fmtDate(student.dob)],
  ];
  info.forEach(([k, v], i) => {
    const x = i % 2 === 0 ? 14 : w / 2 + 4;
    const y = 42 + Math.floor(i / 2) * 7;
    doc.setFont(undefined, 'bold');
    doc.text(`${k}:`, x, y);
    doc.setFont(undefined, 'normal');
    doc.text(String(v), x + 26, y);
  });

  autoTable(doc, {
    startY: 66,
    head: [['Code', 'Subject', 'Credits', 'Internal (20)', 'Mid (30)', 'Final (50)', 'Total (100)', 'Grade']],
    body: sem.marks.map((m) => [m.subject.code, m.subject.name, m.subject.credits, m.internal, m.mid, m.final, m.total, m.grade]),
    foot: [['', 'Overall', sem.credits, '', '', '', `${sem.total}/${sem.outOf}`, `SGPA ${sem.sgpa}`]],
    headStyles: { fillColor: [124, 58, 237] },
    footStyles: { fillColor: [241, 245, 249], textColor: 30 },
    styles: { fontSize: 9 },
  });

  const y = doc.lastAutoTable.finalY + 10;
  doc.setFontSize(10);
  doc.text(`SGPA: ${sem.sgpa}    CGPA: ${cgpa}    Backlogs: ${sem.backlogs}`, 14, y);
  doc.setFontSize(8);
  doc.setTextColor(100);
  doc.text('Grade points: O=10, A+=9, A=8, B+=7, B=6, C=5, F=0. SGPA is the credit-weighted average of grade points.', 14, y + 7);
  doc.text('This is a computer generated report card.', 14, y + 12);
  doc.save(`ReportCard_${student.rollNo}_Sem${sem.semester}.pdf`);
}
