import { NavLink, Outlet } from "react-router";
import { useAtom } from "jotai";
import {
  LayoutGrid,
  List,
  Shapes,
  Clock,
  Settings,
  Activity,
} from "lucide-react";
import { rangeAtom, rangeLabel, type RangeDays } from "~/state/filters";

const navItems = [
  { to: "/", label: "Overview", icon: LayoutGrid, end: true },
  { to: "/events", label: "Events", icon: List, end: false },
  { to: "/types", label: "Types", icon: Shapes, end: false },
  { to: "/routings", label: "Routings", icon: Clock, end: false },
  { to: "/settings", label: "Settings", icon: Settings, end: false },
];

export function AppShell() {
  return (
    <div className="min-h-screen bg-white">
      <TopBar />
      <div className="mx-auto flex w-full max-w-[1200px] gap-10 px-6 pt-6 pb-24 lg:px-10">
        <Sidebar />
        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function TopBar() {
  return (
    <header
      className="sticky top-0 z-40 bg-white/90 backdrop-blur"
      style={{ boxShadow: "inset 0 -1px 0 rgba(0,0,0,0.08)" }}
    >
      <div className="mx-auto flex h-14 w-full max-w-[1200px] items-center justify-between px-6 lg:px-10">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-micro text-[color:var(--color-gray-500)]">
            Console
          </span>
        </div>
        <div className="flex items-center gap-2">
          <RangePicker />
        </div>
      </div>
    </header>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span
        className="inline-flex h-6 w-6 items-center justify-center rounded-md"
        style={{
          background: "#171717",
          color: "#fff",
        }}
      >
        <Activity size={14} strokeWidth={2.4} />
      </span>
      <span
        className="font-semibold text-[color:var(--color-ink)]"
        style={{ fontSize: 16, letterSpacing: "-0.32px" }}
      >
        Whisper
      </span>
    </span>
  );
}

function RangePicker() {
  const [range, setRange] = useAtom(rangeAtom);
  const choices: RangeDays[] = [1, 7, 30, 90];
  return (
    <div
      className="flex items-center gap-0.5 rounded-full p-0.5 shadow-ring-soft"
      role="tablist"
      aria-label="Time range"
    >
      {choices.map((d) => {
        const active = d === range;
        return (
          <button
            key={d}
            role="tab"
            aria-selected={active}
            onClick={() => setRange(d)}
            data-active={active}
            className="rounded-full px-3 py-1 text-xs font-medium text-[color:var(--color-gray-600)] transition-colors data-[active=true]:bg-[color:var(--color-ink)] data-[active=true]:text-white"
          >
            {rangeLabel[d]}
          </button>
        );
      })}
    </div>
  );
}

function Sidebar() {
  return (
    <aside className="sticky top-20 hidden w-[200px] shrink-0 md:block">
      <nav className="flex flex-col gap-0.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors ${
                  isActive
                    ? "bg-[color:var(--color-paper-soft)] text-[color:var(--color-ink)] font-medium shadow-ring-soft"
                    : "text-[color:var(--color-gray-600)] hover:text-[color:var(--color-ink)]"
                }`
              }
            >
              <Icon size={16} strokeWidth={1.75} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      <div className="mt-8 border-t border-[color:var(--color-gray-100)] pt-4">
        <p className="text-micro text-[color:var(--color-gray-500)]">Data</p>
        <p className="mt-2 text-xs text-[color:var(--color-gray-500)] leading-relaxed">
          Pulled from the Whisper telemetry worker. Proxied by the Hono server
          in <span className="font-mono">apps/server</span>.
        </p>
      </div>
    </aside>
  );
}
