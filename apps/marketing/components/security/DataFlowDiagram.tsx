// Where a student's answer goes: browser, MedLab, then the database and the AI tutor.
// One quiet motion: a small blue dot carries each answer along the lines, every few seconds.

type IconName = "browser" | "app" | "database" | "tutor"

function Icon({ name }: { name: IconName }) {
  const common = { width: 20, height: 20, viewBox: "0 0 20 20", fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  if (name === "browser")
    return <svg {...common}><rect x="2.5" y="3.5" width="15" height="11" rx="2" /><path d="M7 17.5h6M10 14.5v3" /></svg>
  if (name === "app")
    return <svg {...common}><path d="M10 2.5l6.5 3.75v7.5L10 17.5l-6.5-3.75v-7.5z" /><path d="M3.5 6.25L10 10l6.5-3.75M10 10v7.5" /></svg>
  if (name === "database")
    return <svg {...common}><ellipse cx="10" cy="4.5" rx="6" ry="2.2" /><path d="M4 4.5v11c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2v-11M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2" /></svg>
  return <svg {...common}><path d="M3.5 5.5a2 2 0 012-2h9a2 2 0 012 2v6a2 2 0 01-2 2H9l-3.5 3v-3a2 2 0 01-2-2z" /><path d="M7 8.5h6" /></svg>
}

type NodeData = { icon: IconName; title: string; facts: string[] }

const BROWSER: NodeData = { icon: "browser", title: "Student's browser", facts: ["Signs in to their school's workspace"] }
const MEDLAB: NodeData = { icon: "app", title: "MedLab", facts: ["Checks who you are", "Applies your role's access"] }
const DATABASE: NodeData = { icon: "database", title: "Database", facts: ["Encrypted at rest", "Separated by school", "Deleted on request"] }
const TUTOR: NodeData = { icon: "tutor", title: "AI tutor", facts: ["No name or email", "Never trained on student work"] }

const DESCRIPTION =
  "How data moves: the student's browser connects to MedLab over TLS 1.2 or later. MedLab stores coursework and scores in an encrypted database, separated by school. Only the case and the answer, without name or email, go to the AI tutor, which is never trained on student work."

function Node({ icon, title, facts, dark = false, fill = false }: NodeData & { dark?: boolean; fill?: boolean }) {
  return (
    <div className={`${fill ? "h-full" : ""} rounded-[24px] p-6 ${dark ? "bg-[#0E0F12] text-white" : "bg-[#F4F6FA] text-[#0E0F12]"}`}>
      <span className={`grid h-10 w-10 place-items-center rounded-[12px] ${dark ? "bg-white/10 text-white" : "bg-white text-[#0066FF]"}`}>
        <Icon name={icon} />
      </span>
      <p className="m-0 mt-5 text-[19px] font-bold tracking-[-0.025em]">{title}</p>
      <ul className="m-0 mt-2 list-none space-y-1 p-0">
        {facts.map((fact) => (
          <li key={fact} className={`text-[15px] leading-[1.5] ${dark ? "text-white/65" : "text-[#4A4A48]"}`}>{fact}</li>
        ))}
      </ul>
    </div>
  )
}

const LINE = "bg-[#D5D9E0]"

/** A travelling dot. `axis` is the direction it moves; `delay` places it in the shared 4 s cycle. */
function Packet({ axis, delay }: { axis: "x" | "y"; delay: number }) {
  return (
    <span
      aria-hidden="true"
      className={`df-packet absolute h-[7px] w-[7px] rounded-full bg-[#0066FF] ${axis === "x" ? "left-0 top-1/2 -mt-[3px]" : "left-1/2 top-0 -ml-[3px]"}`}
      style={{ animationName: axis === "x" ? "df-x" : "df-y", animationDelay: `${delay}s` }}
    />
  )
}

function Tag({ children }: { children: string }) {
  return (
    <span className="relative whitespace-nowrap rounded-full bg-white px-3 py-1 text-[13px] font-medium text-[#6B6A65]">
      {children}
    </span>
  )
}

function Horizontal() {
  return (
    <div className="hidden grid-cols-[minmax(0,1fr)_minmax(110px,140px)_minmax(0,1fr)_minmax(170px,210px)_minmax(0,1fr)] items-center lg:grid">
      <Node {...BROWSER} />

      {/* Browser to MedLab */}
      <div className="relative flex h-10 items-center justify-center">
        <span className={`absolute inset-x-0 top-1/2 h-px ${LINE}`} />
        <span className="absolute inset-x-0 top-1/2"><Packet axis="x" delay={0} /></span>
        <Tag>TLS 1.2+</Tag>
      </div>

      <Node {...MEDLAB} dark />

      {/* The fork: one line in, two out. Labels sit on the branch lines, like the TLS label. */}
      <div className="relative self-stretch">
        <span className={`absolute left-0 top-1/2 h-px w-[22%] ${LINE}`} />
        <span className={`absolute left-[22%] w-px ${LINE}`} style={{ top: "calc(25% - 4px)", bottom: "calc(25% - 4px)" }} />
        {[{ top: "calc(25% - 4px)", label: "Coursework" }, { top: "calc(75% + 4px)", label: "Answer only" }].map((branch) => (
          <div key={branch.label} className="absolute left-[22%] right-0 flex h-10 -translate-y-1/2 items-center justify-center pl-3" style={{ top: branch.top }}>
            <span className={`absolute inset-x-0 top-1/2 h-px ${LINE}`} />
            <span className="absolute inset-x-0 top-1/2"><Packet axis="x" delay={1.4} /></span>
            <Tag>{branch.label}</Tag>
          </div>
        ))}
      </div>

      <div className="grid auto-rows-fr gap-4">
        <Node {...DATABASE} fill />
        <Node {...TUTOR} fill />
      </div>
    </div>
  )
}

function Vertical() {
  const down = (label: string, delay: number) => (
    <div className="relative flex h-14 items-center justify-center">
      <span className={`absolute inset-y-0 left-1/2 w-px ${LINE}`} />
      <span className="absolute inset-y-0 left-1/2"><Packet axis="y" delay={delay} /></span>
      <Tag>{label}</Tag>
    </div>
  )
  return (
    <div className="lg:hidden">
      <Node {...BROWSER} />
      {down("TLS 1.2+", 0)}
      <Node {...MEDLAB} dark />
      {down("Coursework", 1.4)}
      <Node {...DATABASE} />
      <div className="relative flex h-14 items-center justify-center">
        <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#D5D9E0]" />
        <Tag>Answer only, from MedLab</Tag>
      </div>
      <Node {...TUTOR} />
    </div>
  )
}

export function DataFlowDiagram() {
  return (
    <div role="img" aria-label={DESCRIPTION}>
      <style>{`
        .df-packet { opacity: 0; animation-duration: 4s; animation-iteration-count: infinite; animation-timing-function: cubic-bezier(.45,0,.25,1); }
        @keyframes df-x { 0% { left: 0; opacity: 0 } 6% { opacity: 1 } 30% { left: calc(100% - 7px); opacity: 1 } 36%, 100% { left: calc(100% - 7px); opacity: 0 } }
        @keyframes df-y { 0% { top: 0; opacity: 0 } 6% { opacity: 1 } 30% { top: calc(100% - 7px); opacity: 1 } 36%, 100% { top: calc(100% - 7px); opacity: 0 } }
        @media (prefers-reduced-motion: reduce) { .df-packet { animation: none; display: none } }
      `}</style>
      <Horizontal />
      <Vertical />
    </div>
  )
}
