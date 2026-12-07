import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { Icon } from './icons.tsx'
import { Lab, type Mode, type Snapshot } from './lab.ts'
import { MAX_BODIES, types, type Kind } from './physics.ts'
import { scenes, type SceneKey } from './scenes.ts'
import './style.css'

const modes = [
  { id: 'create', name: 'Crear', icon: 'plus', hint: 'Haz clic o arrastra para lanzar un cuerpo.' },
  { id: 'select', name: 'Seleccionar', icon: 'select', hint: 'Toca un cuerpo para inspeccionarlo.' },
  { id: 'pan', name: 'Mover', icon: 'pan', hint: 'Arrastra para mover la cámara.' },
] as const
const speedOptions = [0.25, 0.5, 1, 2, 4]
const number = (value: number, digits = 1) => value.toFixed(digits)

function Slider({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <label className="slider">
    <span>{label}<output>{number(value, 2)}×</output></span>
    <input type="range" aria-label={label} min="0.1" max="3" step="0.05" value={value}
      style={{ '--progress': (value - 0.1) / 2.9 * 100 + '%' } as CSSProperties}
      onChange={e => onChange(e.currentTarget.valueAsNumber)} />
  </label>
}

function Toggle({ name, checked, onChange }: { name: string; checked: boolean; onChange: () => void }) {
  return <label className="toggle">
    <span>{name}</span>
    <input type="checkbox" checked={checked} onChange={onChange} />
    <span className="switch" aria-hidden="true" />
  </label>
}

function Inspector({ selected, lab }: { selected: NonNullable<Snapshot['selected']>; lab: Lab }) {
  const [mass, setMass] = useState(String(selected.mass))
  const [dirty, setDirty] = useState(false)
  const maximum = Math.max(100000, selected.mass)
  function apply(event: FormEvent) {
    event.preventDefault()
    const value = Number(mass)
    if (Number.isFinite(value) && value >= 0.01 && value <= maximum) {
      lab.updateSelected({ mass: value })
      setDirty(false)
    }
  }

  return <section className="inspector" aria-label="Objeto seleccionado">
    <div className="inspector-title">
      <span className="object-mark" style={{ color: selected.color }}><Icon name={selected.kind} /></span>
      <div><h3>{selected.name}</h3><p>{types[selected.kind].full}</p></div>
      <button className="icon-button" type="button" aria-label="Cerrar inspector" title="Cerrar inspector" onClick={() => lab.deselect()}><Icon name="close" size={17}/></button>
    </div>
    <form onSubmit={apply} className="mass-form">
      <label>Masa <span className="unit">UM</span>
        <input type="number" min="0.01" max={maximum} step="any" required value={dirty ? mass : String(selected.mass)}
          onChange={e => { setMass(e.currentTarget.value); setDirty(true) }} />
      </label>
      <button type="submit" aria-label="Aplicar masa" title="Aplicar masa" disabled={!dirty}><Icon name="check" size={17}/></button>
      <label className="color-picker">Color<input type="color" value={selected.color} onChange={e => lab.updateSelected({ color: e.currentTarget.value })}/></label>
    </form>
    <dl>
      <div><dt>Velocidad</dt><dd>{number(Math.hypot(selected.vx, selected.vy), 2)} UD/UT</dd></div>
      <div><dt>Posición (x, y)</dt><dd>{number(selected.x)}, {number(selected.y)} UD</dd></div>
    </dl>
    <button className="delete" type="button" onClick={() => lab.deleteSelected()}><Icon name="trash" size={16}/>Eliminar cuerpo</button>
  </section>
}

function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const lab = useRef<Lab>(null)
  const [state, setState] = useState<Snapshot | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!canvas.current) return
    let engine: Lab
    try { engine = new Lab(canvas.current, setState) }
    catch { setFailed(true); return }
    lab.current = engine
    const shortcuts = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof Element && target.closest('input, select, button, summary, a, textarea, [contenteditable]')) return
      if (event.code === 'Space') { event.preventDefault(); engine.toggleRunning() }
      if (event.key === 'Escape') engine.deselect()
      if (event.key === '+' || event.key === '=') engine.zoom(1.24)
      if (event.key === '-') engine.zoom(1 / 1.24)
    }
    window.addEventListener('keydown', shortcuts)
    return () => {
      engine.destroy()
      lab.current = null
      window.removeEventListener('keydown', shortcuts)
    }
  }, [])

  const settings = state?.settings
  const active = state?.scene ?? 'solar'
  const mode = state?.mode ?? 'create'
  const scene = scenes[active]
  const running = state?.running ?? false
  const zoom = state?.zoom ?? 1
  const scale = state?.scale ?? 1
  const rawUnits = 68 / scale
  const power = 10 ** Math.floor(Math.log10(rawUnits))
  const mapUnits = ([5, 2, 1].find(n => n * power <= rawUnits) ?? 1) * power
  const hint = state?.count === MAX_BODIES && mode === 'create'
    ? 'Llegaste al límite de cuerpos.' : modes.find(item => item.id === mode)?.hint
  const call = (action: (engine: Lab) => void) => { if (lab.current) action(lab.current) }

  return <>
    <header className="topbar">
      <div className="brand">
        <img src={import.meta.env.BASE_URL + 'orbit.svg'} width="46" height="46" alt="" />
        <div><h1>Gravity<span>Lab</span></h1><p>Laboratorio de mecánica orbital</p></div>
      </div>
      <div className="project">
        <span className="day">DAY 07 <span>/ 30</span></span>
        <a href="https://github.com/Perrodevs/gravitylab">poshoDEV</a>
      </div>
    </header>

    <main className="layout">
      <aside className="sidebar" aria-label="Controles del laboratorio">
        <section className="control-section scenarios">
          <h2>Escenarios</h2>
          <div className="scenario-list">
            {(Object.entries(scenes) as [SceneKey, typeof scenes[SceneKey]][]).map(([key, item]) =>
              <button type="button" key={key} aria-pressed={active === key} className="scenario"
                onClick={() => call(engine => engine.load(key))}>
                <span className="scenario-icon"><Icon name={item.icon} size={19}/></span>
                <span className="scenario-copy"><strong>{item.name}</strong><small>{item.description}</small></span>
              </button>)}
          </div>
        </section>

        <section className="control-section palette">
          <h2>Añadir cuerpo</h2>
          <div className="body-types">
            {(Object.entries(types) as [Kind, typeof types[Kind]][]).map(([kind, item]) =>
              <button type="button" key={kind} aria-pressed={state?.kind === kind && mode === 'create'}
                title={item.full} onClick={() => call(engine => engine.setKind(kind))}>
                <span style={{ color: item.color }}><Icon name={kind} size={18}/></span>{item.name}
              </button>)}
          </div>
        </section>

        <section className="control-section settings">
          <h2>Ajustes</h2>
          <Slider label="Gravedad" value={settings?.gravity ?? 1} onChange={value => call(engine => engine.setSetting('gravity', value))}/>
          <Toggle name="Estelas" checked={settings?.trails ?? true} onChange={() => call(engine => engine.setSetting('trails', !settings?.trails))}/>
          <Toggle name="Vectores de velocidad" checked={settings?.vectors ?? false} onChange={() => call(engine => engine.setSetting('vectors', !settings?.vectors))}/>
          <Toggle name="Etiquetas" checked={settings?.labels ?? true} onChange={() => call(engine => engine.setSetting('labels', !settings?.labels))}/>
        </section>
      </aside>

      <div className="workspace">
        <section className="viewport" aria-label="Simulación orbital">
          <div className="viewport-top">
            <div className="viewport-name"><span className="observatory"><Icon name="solar" size={19}/></span><h2>{scene.name}</h2></div>
            <div className="view-tools" aria-label="Herramientas del lienzo">
              {modes.map(item => <button type="button" key={item.id} aria-pressed={mode === item.id}
                onClick={() => call(engine => engine.setMode(item.id as Mode))} title={item.name}>
                <Icon name={item.icon} size={17}/><span>{item.name}</span>
              </button>)}
            </div>
          </div>

          <div className="stage">
            <canvas ref={canvas} data-mode={mode} aria-label="Lienzo de simulación gravitacional" />
            <p className="stage-hint" role={failed ? 'alert' : undefined}>{failed ? 'Tu navegador no pudo iniciar Canvas 2D.' : hint}</p>
            <div className="camera" aria-label="Cámara">
              <button className="icon-button" type="button" aria-label="Acercar" title="Acercar" onClick={() => call(engine => engine.zoom(1.24))}><Icon name="plus" size={18}/></button>
              <output aria-label="Nivel de zoom">{number(zoom, 2)}×</output>
              <button className="icon-button" type="button" aria-label="Alejar" title="Alejar" onClick={() => call(engine => engine.zoom(1 / 1.24))}><Icon name="minus" size={18}/></button>
              <button className="icon-button center" type="button" aria-label="Centrar cámara" title="Centrar cámara" onClick={() => call(engine => engine.resetCamera())}><Icon name="target" size={17}/></button>
            </div>
            {state?.count === 0 && !failed && <div className="empty-notice"><Icon name="empty" size={30}/><strong>Universo vacío</strong><span>Elige un cuerpo y colócalo en el espacio.</span></div>}
            <span className="ruler" aria-hidden="true"><i style={{ width: mapUnits * scale }}/>{mapUnits} UD</span>
          </div>

          <div className="transport">
            <div className="transport-controls">
              <button className="play" type="button" aria-label={running ? 'Pausar' : 'Reanudar'} title={running ? 'Pausar (Espacio)' : 'Reanudar (Espacio)'} onClick={() => call(engine => engine.toggleRunning())}><Icon name={running ? 'pause' : 'play'} size={18}/></button>
              <button className="icon-button" type="button" aria-label="Reiniciar escenario" title="Reiniciar escenario" onClick={() => call(engine => engine.reset())}><Icon name="reset" size={18}/></button>
              <button className="icon-button" type="button" aria-label="Limpiar universo" title="Limpiar universo" onClick={() => call(engine => engine.clear())}><Icon name="trash" size={18}/></button>
              <label className="speed" title="Velocidad temporal">
                <select aria-label="Velocidad temporal" value={settings?.speed ?? 1} onChange={e => call(engine => engine.setSetting('speed', Number(e.currentTarget.value)))}>
                  {(!speedOptions.includes(settings?.speed ?? 1) ? [...speedOptions, settings!.speed].sort((a, b) => a - b) : speedOptions)
                    .map(value => <option key={value} value={value}>{value}×</option>)}
                </select>
                <Icon name="chevron" size={14}/>
              </label>
            </div>
            <div className="telemetry" aria-label="Datos de simulación">
              <span><b data-stat="count">{state?.count ?? 0}</b> cuerpos</span>
              <span><b data-stat="time">{number(state?.time ?? 0)}</b> UT</span>
              <span><i className={running ? 'running' : ''}/><b data-stat="fps">{state?.fps || '—'}</b> FPS</span>
            </div>
          </div>
        </section>

        {state?.selected && lab.current && <Inspector key={state.selected.id} selected={state.selected} lab={lab.current}/>}
        <details className="lesson">
          <summary><Icon name="book" size={19}/><span>Física del laboratorio</span><Icon name="chevron" size={17}/></summary>
          <div className="lesson-content">
            <p><strong>Gravedad.</strong> Cada par de cuerpos se atrae. La fuerza aumenta con sus masas y disminuye con la distancia. Cerca del contacto, un suavizado limita la aceleración.</p>
            <p><strong>Órbitas.</strong> Un cuerpo con velocidad lateral suficiente puede seguir cayendo hacia otro mientras lo rodea. Si chocan, se fusionan y conservan su masa y momento lineal.</p>
            <p><strong>Tres cuerpos.</strong> Cada cuerpo altera la trayectoria de los otros dos. Cambios pequeños en las condiciones iniciales pueden producir trayectorias muy distintas. El escenario parte de una aproximación a la órbita en ocho.</p>
            <p><strong>Unidades.</strong> UD es distancia, UM es masa y UT es tiempo, todas en unidades de simulación. El agujero negro usa gravedad newtoniana y un anillo ilustrativo. Los escenarios usan escalas educativas.</p>
            <p><strong>Controles.</strong> Usa la rueda para acercar, Shift y arrastre para mover la vista, o dos dedos en pantalla táctil. Espacio pausa o reanuda cuando el foco está fuera de los controles.</p>
          </div>
        </details>
      </div>
    </main>
  </>
}

createRoot(document.getElementById('root')!).render(<App/>)
