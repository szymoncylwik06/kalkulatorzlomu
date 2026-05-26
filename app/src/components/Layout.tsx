import { NavLink, Outlet } from 'react-router-dom'
import { Car, Gauge } from 'lucide-react'

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-[var(--color-accent)]" />
            <span className="font-semibold tracking-tight">Kalkulator kosztów złomu</span>
          </div>
          <nav className="flex gap-1 text-sm">
            <NavTab to="/" label="Pulpit" icon={<Gauge className="w-4 h-4" />} />
            <NavTab to="/cars" label="Pojazdy" icon={<Car className="w-4 h-4" />} />
          </nav>
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        <Outlet />
      </main>
      <footer className="text-center text-xs text-[var(--color-text-dim)] py-4 space-y-1">
        <div>Dane zapisane lokalnie w Twojej przeglądarce. Nic nie wychodzi na zewnątrz.</div>
        <div className="text-[10px] italic opacity-60">
          „Pan sobie myśli, że z tego korzysta, a ja sobie myślę, że to napisałem."
        </div>
      </footer>
    </div>
  )
}

function NavTab({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        `px-3 py-1.5 rounded-md flex items-center gap-1.5 transition ${
          isActive
            ? 'bg-[var(--color-accent)]/15 text-[var(--color-accent)]'
            : 'text-[var(--color-text-dim)] hover:text-[var(--color-text)] hover:bg-white/5'
        }`
      }
    >
      {icon}
      {label}
    </NavLink>
  )
}
