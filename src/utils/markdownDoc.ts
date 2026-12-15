import {
  DOC_COMPONENTS,
  DocComponentId,
  SchoolIdentity,
  TeacherProfile,
  TeacherTask,
} from '../types/school';

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatInline(raw: string): string {
  let out = escapeHtml(raw);
  // Bold **...**
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  // Italic *...*
  out = out.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, '<em>$1</em>');
  // Inline code `...`
  out = out.replace(/`([^`]+)`/g, '<code>$1</code>');
  return out;
}

/**
 * Clean, deterministic Markdown -> HTML renderer supporting headings,
 * bullet & numbered lists, blockquotes, and multi-column Markdown tables.
 */
export function markdownToHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      html.push('<hr />');
      i++;
      continue;
    }

    // Headings
    const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (hMatch) {
      const level = Math.min(4, hMatch[1].length);
      html.push(`<h${level}>${formatInline(hMatch[2])}</h${level}>`);
      i++;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().startsWith('|') && lines[i + 1].includes('-')) {
      const parseCells = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((c) => c.trim());

      const headers = parseCells(lines[i]);
      i += 2; // skip header & separator row
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseCells(lines[i]));
        i++;
      }

      html.push('<table><thead><tr>');
      for (const h of headers) {
        html.push(`<th>${formatInline(h)}</th>`);
      }
      html.push('</tr></thead><tbody>');
      for (const r of rows) {
        html.push('<tr>');
        for (let c = 0; c < headers.length; c++) {
          html.push(`<td>${formatInline(r[c] ?? '')}</td>`);
        }
        html.push('</tr>');
      }
      html.push('</tbody></table>');
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${quoteLines.map(formatInline).join('<br />')}</blockquote>`);
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      html.push('<ul>');
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const item = lines[i].trim().replace(/^[-*+]\s+/, '');
        html.push(`<li>${formatInline(item)}</li>`);
        i++;
      }
      html.push('</ul>');
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      html.push('<ol>');
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        const item = lines[i].trim().replace(/^\d+\.\s+/, '');
        html.push(`<li>${formatInline(item)}</li>`);
        i++;
      }
      html.push('</ol>');
      continue;
    }

    // Paragraph
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('|') &&
      !lines[i].trim().startsWith('>') &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    html.push(`<p>${paraLines.map(formatInline).join(' ')}</p>`);
  }

  return html.join('\n');
}

/**
 * Generates an official Word-compatible .doc file with full synced Kop Surat,
 * Identitas Table, all selected generated sections, and official signature block.
 */
export function downloadAsWordDoc(
  task: TeacherTask,
  school: SchoolIdentity,
  teacher?: TeacherProfile,
  onlyComponents?: DocComponentId[],
) {
  const keys = (onlyComponents ?? task.selectedComponents).filter(
    (k) => Boolean(task.generatedSections[k]),
  );

  const sectionsHtml = keys
    .map((id) => {
      const meta = DOC_COMPONENTS.find((c) => c.id === id);
      const md = task.generatedSections[id] ?? '';
      return `
        <div style="margin-top: 22px; page-break-inside: avoid;">
          <h2 style="background:#f3efe6; padding:6px 10px; border-left:4px solid #1e2230; font-size:13pt;">
            ${escapeHtml(meta?.label || id.toUpperCase())}
          </h2>
          ${markdownToHtml(md)}
        </div>
      `;
    })
    .join('\n');

  const logoHtml =
    school.logoPreset === 'custom' && school.customLogoDataUrl
      ? `<img src="${school.customLogoDataUrl}" width="64" height="64" style="object-fit:contain;" />`
      : '';

  const docHtml = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(task.title)}</title>
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #111827; line-height: 1.5; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; }
  th, td { border: 1px solid #4b5563; padding: 6px 8px; vertical-align: top; text-align: left; font-size: 10.5pt; }
  th { background-color: #f3f4f6; font-weight: bold; }
  h1 { font-size: 15pt; margin: 14px 0 6px; }
  h2 { font-size: 13pt; margin: 14px 0 6px; }
  h3 { font-size: 11.5pt; margin: 10px 0 4px; }
  ul, ol { margin: 4px 0 10px 22px; }
</style>
</head>
<body>
  <table style="border:none; border-bottom:3px solid #111827; margin-bottom:4px;">
    <tr>
      <td style="border:none; width:72px; text-align:center; vertical-align:middle;">${logoHtml}</td>
      <td style="border:none; text-align:center;">
        <div style="font-size:11pt; font-weight:bold;">${escapeHtml(school.kopBaris1)}</div>
        <div style="font-size:12pt; font-weight:bold;">${escapeHtml(school.kopBaris2)}</div>
        <div style="font-size:15pt; font-weight:bold; margin-top:2px;">${escapeHtml(school.namaSekolah)}</div>
        <div style="font-size:9.5pt;">${escapeHtml(school.alamat)} ${school.npsn ? `· NPSN: ${escapeHtml(school.npsn)}` : ''}</div>
        <div style="font-size:9.5pt;">${escapeHtml(school.kontak)}</div>
      </td>
      <td style="border:none; width:72px;"></td>
    </tr>
  </table>
  <hr style="border:none; border-top:1px solid #111827; margin:2px 0 16px;" />

  <h2 style="text-align:center; text-transform:uppercase;">PERANGKAT AJAR KURIKULUM MERDEKA</h2>
  <table>
    <tr>
      <td style="background:#f3f4f6; font-weight:bold; width:22%;">Satuan Pendidikan</td>
      <td style="width:28%;">${escapeHtml(school.namaSekolah)}</td>
      <td style="background:#f3f4f6; font-weight:bold; width:22%;">Mata Pelajaran</td>
      <td style="width:28%;">${escapeHtml(task.subject)}</td>
    </tr>
    <tr>
      <td style="background:#f3f4f6; font-weight:bold;">Guru Pengampu</td>
      <td>${escapeHtml(teacher?.name || '-')} ${teacher?.nip ? `(NIP. ${escapeHtml(teacher.nip)})` : ''}</td>
      <td style="background:#f3f4f6; font-weight:bold;">Fase / Kelas</td>
      <td>${escapeHtml(task.phase)} / ${escapeHtml(task.gradeLevel)}</td>
    </tr>
    <tr>
      <td style="background:#f3f4f6; font-weight:bold;">Tahun Ajaran</td>
      <td>${escapeHtml(school.tahunAjaran)} · ${escapeHtml(task.semester)}</td>
      <td style="background:#f3f4f6; font-weight:bold;">Alokasi Waktu</td>
      <td>${escapeHtml(task.alokasiWaktu)}</td>
    </tr>
    <tr>
      <td style="background:#f3f4f6; font-weight:bold;">Materi Pokok</td>
      <td>${escapeHtml(task.topic)}</td>
      <td style="background:#f3f4f6; font-weight:bold;">Model Belajar</td>
      <td>${escapeHtml(task.modelPembelajaran)}</td>
    </tr>
  </table>

  ${sectionsHtml}

  <table style="border:none; margin-top:34px;">
    <tr>
      <td style="border:none; width:50%; text-align:center;">
        Mengetahui,<br/>Kepala ${escapeHtml(school.namaSekolah)}
        <br/><br/><br/><br/>
        <strong><u>${escapeHtml(school.kepalaSekolah)}</u></strong><br/>
        NIP. ${escapeHtml(school.nipKepalaSekolah)}
      </td>
      <td style="border:none; width:50%; text-align:center;">
        ${escapeHtml(school.kota)}, ${escapeHtml(school.tanggalPenetapan)}<br/>
        Guru Mata Pelajaran / Kelas
        <br/><br/><br/><br/>
        <strong><u>${escapeHtml(teacher?.name || 'Guru Pengampu')}</u></strong><br/>
        NIP. ${escapeHtml(teacher?.nip || '-')}
      </td>
    </tr>
  </table>
</body>
</html>`;

  const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${task.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.doc`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
