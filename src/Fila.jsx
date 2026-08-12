import { useRef, useState } from 'react'

const UMBRAL = 110 // px que hay que deslizar para que se elimine
const MIN_ARRASTRE = 8 // px antes de considerar que es un deslizamiento

const IconoEditar = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </svg>
)

const IconoBorrar = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />
  </svg>
)

/**
 * Fila de la lista con gesto de deslizar hacia la izquierda para eliminar.
 * Funciona con dedo y con el ratón (pointer events).
 */
export default function Fila({ fila, saliendo, onEditar, onEliminar }) {
  const [dx, setDx] = useState(0)
  const [arrastrando, setArrastrando] = useState(false)
  const inicio = useRef(null)

  const armado = dx <= -UMBRAL // ya pasó el umbral: al soltar se elimina

  const alPresionar = (e) => {
    if (e.target.closest('button')) return // no interferir con los botones
    inicio.current = { x: e.clientX, y: e.clientY, activo: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const alMover = (e) => {
    if (!inicio.current) return
    const deltaX = e.clientX - inicio.current.x
    const deltaY = e.clientY - inicio.current.y

    if (!inicio.current.activo) {
      /* Si el movimiento es más vertical que horizontal, es scroll: cancelar */
      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > MIN_ARRASTRE) {
        inicio.current = null
        return
      }
      if (Math.abs(deltaX) < MIN_ARRASTRE) return
      inicio.current.activo = true
      setArrastrando(true)
    }

    setDx(Math.min(0, deltaX)) // sólo hacia la izquierda
  }

  const alSoltar = () => {
    if (!inicio.current) return
    inicio.current = null
    setArrastrando(false)
    if (dx <= -UMBRAL) onEliminar(fila.id)
    else setDx(0)
  }

  return (
    <div className={`fila-wrap${saliendo ? ' saliendo' : ''}`}>
      <div className={`fila-fondo${armado ? ' armado' : ''}`}>
        <IconoBorrar size={18} />
        <span>{armado ? 'Suelta para eliminar' : 'Eliminar'}</span>
      </div>

      <div
        className={`fila${arrastrando ? ' arrastrando' : ''}`}
        style={{ transform: `translateX(${saliendo ? -600 : dx}px)` }}
        onPointerDown={alPresionar}
        onPointerMove={alMover}
        onPointerUp={alSoltar}
        onPointerCancel={alSoltar}
      >
        <div className="celda-num">
          <span className="badge">{fila.numero}</span>
        </div>
        <div className="celda">
          <span className="celda-titulo">Observación</span>
          {fila.observacion}
        </div>
        <div className="celda">
          <span className="celda-titulo">Preguntas</span>
          {fila.preguntas || <span className="vacio">—</span>}
        </div>
        <div className="celda-acciones">
          <button className="btn-icon" onClick={() => onEditar(fila)} title="Editar">
            <IconoEditar />
          </button>
          <button className="btn-icon danger" onClick={() => onEliminar(fila.id)} title="Eliminar">
            <IconoBorrar />
          </button>
        </div>
      </div>
    </div>
  )
}
