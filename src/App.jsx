import { useEffect, useMemo, useRef, useState } from 'react'
import Fila from './Fila'
import { exportarPDF } from './exportPdf'
import './App.css'

const STORAGE_KEY = 'observaciones.filas'
const PASAJE_KEY = 'observaciones.pasaje'

function cargarFilas() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

const filaVacia = { numero: '', observacion: '', preguntas: '' }

export default function App() {
  const [filas, setFilas] = useState(cargarFilas)
  const [pasaje, setPasaje] = useState(() => localStorage.getItem(PASAJE_KEY) || '')
  const [form, setForm] = useState(filaVacia)
  const [editandoId, setEditandoId] = useState(null)
  const [error, setError] = useState('')
  const [saliendoId, setSaliendoId] = useState(null)
  const [borrada, setBorrada] = useState(null)
  const primerCampo = useRef(null)
  const campoPasaje = useRef(null)
  const temporizadorToast = useRef(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filas))
  }, [filas])

  useEffect(() => {
    localStorage.setItem(PASAJE_KEY, pasaje)
  }, [pasaje])

  const exportar = () => {
    if (!pasaje.trim()) {
      campoPasaje.current?.focus()
      setError('Escribe el pasaje antes de exportar.')
      return
    }
    exportarPDF(filas, { pasaje })
  }

  const siguienteNumero = useMemo(() => {
    const max = filas.reduce((acc, f) => Math.max(acc, Number(f.numero) || 0), 0)
    return String(max + 1)
  }, [filas])

  const cambiar = (campo) => (e) => {
    setForm((f) => ({ ...f, [campo]: e.target.value }))
    setError('')
  }

  const limpiar = () => {
    setForm(filaVacia)
    setEditandoId(null)
    setError('')
  }

  const guardar = (e) => {
    e.preventDefault()
    const numero = (form.numero || siguienteNumero).trim()
    const observacion = form.observacion.trim()

    if (!observacion) {
      setError('La observación es obligatoria.')
      return
    }

    if (editandoId) {
      setFilas((prev) =>
        prev.map((f) =>
          f.id === editandoId ? { ...f, numero, observacion, preguntas: form.preguntas.trim() } : f,
        ),
      )
    } else {
      setFilas((prev) => [
        ...prev,
        { id: crypto.randomUUID(), numero, observacion, preguntas: form.preguntas.trim() },
      ])
    }

    limpiar()
    primerCampo.current?.focus()
  }

  const editar = (fila) => {
    setForm({ numero: fila.numero, observacion: fila.observacion, preguntas: fila.preguntas })
    setEditandoId(fila.id)
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  /* Elimina con una pequeña animación de salida y deja opción de deshacer */
  const eliminar = (id) => {
    const indice = filas.findIndex((f) => f.id === id)
    if (indice === -1) return

    setSaliendoId(id)
    clearTimeout(temporizadorToast.current)

    setTimeout(() => {
      setFilas((prev) => prev.filter((f) => f.id !== id))
      setSaliendoId(null)
      setBorrada({ fila: filas[indice], indice })
      if (editandoId === id) limpiar()
      temporizadorToast.current = setTimeout(() => setBorrada(null), 6000)
    }, 180)
  }

  const deshacer = () => {
    if (!borrada) return
    setFilas((prev) => {
      const copia = [...prev]
      copia.splice(borrada.indice, 0, borrada.fila)
      return copia
    })
    setBorrada(null)
    clearTimeout(temporizadorToast.current)
  }

  const vaciarTodo = () => {
    if (filas.length && confirm('¿Eliminar todos los registros?')) {
      setFilas([])
      limpiar()
    }
  }

  /* Ctrl/Cmd + Enter guarda desde cualquier campo */
  const atajoGuardar = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') guardar(e)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand">
          <div className="brand-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 4h6a2 2 0 0 1 2 2v1h1a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1V6a2 2 0 0 1 2-2Z" />
              <path d="M9 12h6M9 16h4" />
            </svg>
          </div>
          <div>
            <h1>Observación</h1>
            <p>Estudio bíblico inductivo: lo que veo en el texto y lo que me pregunto.</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={vaciarTodo} disabled={!filas.length}>
            Vaciar
          </button>
          <button className="btn btn-primary" onClick={exportar} disabled={!filas.length}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v12M7 11l5 5 5-5M5 21h14" />
            </svg>
            Exportar PDF
          </button>
        </div>
      </header>

      <section className="pasaje-bar">
        <label htmlFor="pasaje">Pasaje en estudio</label>
        <input
          id="pasaje"
          ref={campoPasaje}
          className="pasaje-input"
          value={pasaje}
          onChange={(e) => {
            setPasaje(e.target.value)
            setError('')
          }}
          placeholder="Ej. Juan 3:1-21"
        />
        <span className="pasaje-hint">Es el título del PDF</span>
      </section>

      <section className="card" style={{ marginBottom: 26 }}>
        <div className="card-head">
          <h2>{editandoId ? 'Editar registro' : 'Nuevo registro'}</h2>
          <span className="hint">Ctrl + Enter para guardar</span>
        </div>

        <form className="form" onSubmit={guardar} onKeyDown={atajoGuardar}>
          <div className="field">
            <label htmlFor="numero">Número</label>
            <input
              id="numero"
              ref={primerCampo}
              className="input"
              value={form.numero}
              onChange={cambiar('numero')}
              placeholder={siguienteNumero}
              inputMode="numeric"
            />
          </div>

          <div className="field">
            <label htmlFor="observacion">Observación</label>
            <textarea
              id="observacion"
              className="textarea"
              value={form.observacion}
              onChange={cambiar('observacion')}
              placeholder="Describe lo observado…"
            />
          </div>

          <div className="field">
            <label htmlFor="preguntas">Preguntas</label>
            <textarea
              id="preguntas"
              className="textarea"
              value={form.preguntas}
              onChange={cambiar('preguntas')}
              placeholder="¿Qué dudas surgieron?"
            />
          </div>

          <div className="form-actions">
            {error && <span className="msg">{error}</span>}
            {editandoId && (
              <button type="button" className="btn btn-ghost" onClick={limpiar}>
                Cancelar
              </button>
            )}
            <button type="submit" className="btn btn-primary">
              {editandoId ? 'Guardar cambios' : 'Agregar fila'}
            </button>
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Registros</h2>
          <span className="hint">
            {filas.length > 0 && 'Desliza una fila a la izquierda para eliminar · '}
            {filas.length} {filas.length === 1 ? 'fila' : 'filas'}
          </span>
        </div>

        {filas.length === 0 ? (
          <div className="empty">
            <strong>Aún no hay registros</strong>
            Agrega tu primera observación con el formulario de arriba.
          </div>
        ) : (
          <div className="lista">
            <div className="lista-head">
              <span>Número</span>
              <span>Observación</span>
              <span>Preguntas</span>
              <span />
            </div>
            {filas.map((fila) => (
              <Fila
                key={fila.id}
                fila={fila}
                saliendo={saliendoId === fila.id}
                onEditar={editar}
                onEliminar={eliminar}
              />
            ))}
          </div>
        )}
      </section>

      {borrada && (
        <div className="toast" role="status">
          <span>Fila {borrada.fila.numero} eliminada</span>
          <button onClick={deshacer}>Deshacer</button>
        </div>
      )}

      <p className="footer-note">Los datos se guardan en tu navegador (localStorage).</p>
    </div>
  )
}
