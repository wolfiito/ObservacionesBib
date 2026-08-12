import { jsPDF } from 'jspdf'
import { autoTable } from 'jspdf-autotable'

/* Paleta del PDF (RGB) */
const INDIGO = [79, 70, 229]
const VIOLET = [124, 58, 237]
const INK = [20, 22, 31]
const SOFT = [91, 97, 120]
const MUTED = [139, 145, 166]
const LINE = [231, 233, 242]
const WHITE = [255, 255, 255]

const MARGIN = 48

/** Barra superior con degradado simulado por franjas verticales. */
function drawTopBar(doc, pageW) {
  const strips = 120
  const w = pageW / strips
  for (let i = 0; i < strips; i++) {
    const t = i / (strips - 1)
    doc.setFillColor(
      Math.round(INDIGO[0] + (VIOLET[0] - INDIGO[0]) * t),
      Math.round(INDIGO[1] + (VIOLET[1] - INDIGO[1]) * t),
      Math.round(INDIGO[2] + (VIOLET[2] - INDIGO[2]) * t),
    )
    doc.rect(i * w, 0, w + 0.6, 5, 'F')
  }
}

/**
 * Encabezado sobrio: el pasaje como título, con la etiqueta del método
 * y la fecha. Devuelve la Y donde puede empezar la tabla.
 */
function drawHeader(doc, pageW, { pasaje, fecha }) {
  /* Línea superior: método a la izquierda, fecha a la derecha */
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  doc.setTextColor(...INDIGO)
  doc.text('OBSERVACIÓN', MARGIN, 48, { charSpace: 1.2 })

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  doc.setTextColor(...MUTED)
  doc.text(fecha, pageW - MARGIN, 48, { align: 'right' })

  /* Título: el pasaje en estudio (se ajusta si es muy largo) */
  const maxW = pageW - MARGIN * 2
  doc.setFont('helvetica', 'bold')
  let size = 24
  while (size > 14 && doc.getStringUnitWidth(pasaje) * size > maxW) size -= 1
  doc.setFontSize(size)
  doc.setTextColor(...INK)

  const lineas = doc.splitTextToSize(pasaje, maxW)
  let y = 76
  lineas.slice(0, 2).forEach((linea) => {
    doc.text(linea, MARGIN, y)
    y += size * 1.15
  })

  /* Regla de acento bajo el título */
  doc.setFillColor(...INDIGO)
  doc.rect(MARGIN, y - 6, 46, 2.5, 'F')

  return y + 22
}

function drawFooter(doc, pageW, pageH, pasaje) {
  const y = pageH - 30
  doc.setDrawColor(...LINE)
  doc.setLineWidth(0.7)
  doc.line(MARGIN, y - 12, pageW - MARGIN, y - 12)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text(pasaje, MARGIN, y)
  doc.text(
    `Página ${doc.internal.getCurrentPageInfo().pageNumber} de {tp}`,
    pageW - MARGIN,
    y,
    { align: 'right' },
  )
}

/** Construye el documento y lo devuelve (útil para pruebas). */
export function construirPDF(filas, { pasaje } = {}) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageW = doc.internal.pageSize.getWidth()
  const pageH = doc.internal.pageSize.getHeight()

  const titulo = (pasaje || '').trim() || 'Pasaje sin especificar'
  const fecha = new Date().toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  /* El encabezado se dibuja primero para saber dónde empieza la tabla */
  drawTopBar(doc, pageW)
  const startY = drawHeader(doc, pageW, { pasaje: titulo, fecha })

  let firstPage = true

  autoTable(doc, {
    startY,
    margin: { top: 64, right: MARGIN, bottom: 56, left: MARGIN },
    head: [['Núm.', 'Observación', 'Preguntas']],
    body: filas.map((f) => [f.numero, f.observacion, f.preguntas || '—']),
    theme: 'plain',
    rowPageBreak: 'avoid', // nunca partir una fila entre páginas
    styles: {
      font: 'helvetica',
      fontSize: 10,
      textColor: SOFT,
      cellPadding: { top: 10, right: 10, bottom: 10, left: 10 },
      lineColor: LINE,
      lineWidth: { bottom: 0.7 },
      valign: 'top',
      overflow: 'linebreak',
    },
    headStyles: {
      fontStyle: 'bold',
      fontSize: 8,
      textColor: INDIGO,
      fillColor: [238, 240, 255],
      cellPadding: { top: 9, right: 10, bottom: 9, left: 10 },
      lineWidth: 0,
    },
    alternateRowStyles: { fillColor: [252, 252, 254] },
    columnStyles: {
      0: { cellWidth: 46, halign: 'center', textColor: WHITE },
      1: { cellWidth: 210 },
      2: { cellWidth: 'auto' },
    },
    /* Píldora de color detrás del número */
    didDrawCell: (data) => {
      if (data.section !== 'body' || data.column.index !== 0) return
      const { x, y, height } = data.cell
      doc.setFillColor(...INDIGO)
      doc.roundedRect(x + 9, y + 8, 28, 15, 7.5, 7.5, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(9)
      doc.setTextColor(...WHITE)
      doc.text(String(data.cell.raw), x + 23, y + 18.4, { align: 'center' })
    },
    willDrawCell: (data) => {
      /* El número se dibuja a mano en didDrawCell */
      if (data.section === 'body' && data.column.index === 0) data.cell.text = []
    },
    didDrawPage: () => {
      /* La primera página ya trae barra y encabezado completos */
      if (firstPage) {
        firstPage = false
      } else {
        drawTopBar(doc, pageW)
        doc.setFont('helvetica', 'bold')
        doc.setFontSize(10)
        doc.setTextColor(...SOFT)
        doc.text(titulo, MARGIN, 46)
      }
      drawFooter(doc, pageW, pageH, titulo)
    },
  })

  doc.putTotalPages('{tp}')
  return doc
}

/** Convierte "Juan 3:1-21" en "juan-3-1-21" para el nombre del archivo. */
function slug(texto) {
  return (
    texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'observacion'
  )
}

export function exportarPDF(filas, opciones = {}) {
  const doc = construirPDF(filas, opciones)
  doc.save(`observacion-${slug((opciones.pasaje || '').trim())}.pdf`)
}
