import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/app/utils/cn";
import { useLang } from "@/app/context/LangContext";
import { menuTerlihat, type Peran } from "@/app/navigation/menuConfig";

/** Menu utama horizontal (menu bar header) dengan sub-menu dropdown. */
export default function HeaderMenu({ peran }: { peran: Peran[] }) {
  const { t } = useLang();
  const lokasi = useLocation();
  const [terbuka, setTerbuka] = useState<string | null>(null);
  const [subTerbuka, setSubTerbuka] = useState<string[]>([]);
  const wadahRef = useRef<HTMLDivElement>(null);
  const timerTutup = useRef<number | null>(null);

  const batalTutup = () => {
    if (timerTutup.current !== null) window.clearTimeout(timerTutup.current);
    timerTutup.current = null;
  };
  const tutupSetelahKeluar = () => {
    batalTutup();
    timerTutup.current = window.setTimeout(() => {
      setTerbuka(null);
      setSubTerbuka([]);
    }, 140);
  };

  useEffect(() => batalTutup, []);

  useEffect(() => {
    setTerbuka(null);
    setSubTerbuka([]);
  }, [lokasi.pathname]);

  useEffect(() => {
    if (!terbuka) return;
    const onDown = (e: MouseEvent) => {
      if (wadahRef.current && !wadahRef.current.contains(e.target as Node)) setTerbuka(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTerbuka(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [terbuka]);

  const menu = menuTerlihat(peran);

  const reduced = useReducedMotion();
  return (
    <nav
      ref={wadahRef}
      aria-label="Menu utama"
      className="hidden flex-wrap items-center gap-x-1 px-5 lg:flex 2xl:gap-x-3"
    >
      {menu.map((m, index) => {
        const Ikon = m.icon;
        const aktif =
          lokasi.pathname === m.to ||
          m.anak?.some((a) => lokasi.pathname === a.to || lokasi.pathname.startsWith(`${a.to}/`));
        const buka = terbuka === m.id;
        const warna = m.iconColor ?? "#254881";
        const kelas = cn(
          "group relative flex h-14 items-center gap-1 whitespace-nowrap rounded-xl px-1.5 text-xs transition-all duration-200 xl:gap-2 xl:px-2.5 xl:text-[13px] 2xl:px-3",
          aktif || buka
            ? "bg-[#E8EEF7] font-bold text-[#17294f]"
            : "font-medium text-slate-600 hover:bg-[#E8EEF7] hover:text-[#17294f]",
        );
        const isi = (
          <>
            <span
              className="grid size-6 place-items-center rounded-lg transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:scale-110 xl:size-7"
              style={{ color: warna, backgroundColor: warna + (aktif || buka ? "26" : "12") }}
            >
              <Ikon size={16} strokeWidth={2.1} />
            </span>
            {t(m.labelKey)}
            {m.anak && (
              <ChevronDown
                size={12}
                className={cn(
                  "hidden text-slate-400 transition-transform xl:block",
                  buka && "rotate-180",
                )}
              />
            )}
            {aktif && (
              <motion.span
                layoutId="menu-aktif"
                transition={{ duration: reduced ? 0 : 0.23 }}
                className="absolute inset-x-1 bottom-0 h-[3px] rounded-t-full"
                style={{ backgroundColor: warna }}
              />
            )}
          </>
        );
        if (!m.anak)
          return (
            <NavLink key={m.id} to={m.to ?? "/dashboard"} className={kelas}>
              {isi}
            </NavLink>
          );
        return (
          <div
            key={m.id}
            className="relative"
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              batalTutup();
              if (terbuka !== m.id) setSubTerbuka([]);
              setTerbuka(m.id);
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === "mouse") tutupSetelahKeluar();
            }}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setTerbuka(null);
            }}
          >
            <button
              type="button"
              aria-expanded={buka}
              className={kelas}
              onClick={(e) => setTerbuka(buka && !e.currentTarget.matches(":hover") ? null : m.id)}
            >
              {isi}
            </button>
            <AnimatePresence>
            {buka && (
              <motion.div
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: reduced ? 0 : 0.14, ease: [0.16, 1, 0.3, 1] }}
                className={cn(
                  "absolute top-full z-50 w-64 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-xl before:absolute before:inset-x-0 before:-top-2 before:h-2",
                  index >= menu.length - 2 ? "right-0" : "left-0",
                )}
              >
                {m.anak.map((a) => {
                  const punyaAnak = Boolean(a.anak?.length);
                  const subBuka = subTerbuka.includes(a.to);
                  const kelasItem = cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition-all duration-150",
                    lokasi.pathname === a.to || lokasi.pathname.startsWith(`${a.to}/`)
                      ? "bg-[#1A284F] text-white"
                      : "text-slate-700 hover:bg-[#E5EDF8] hover:text-[#17294f]",
                  );
                  return (
                    <div
                      key={a.to}
                      onPointerEnter={(e) => {
                        if (e.pointerType !== "mouse") return;
                        batalTutup();
                        if (punyaAnak) setSubTerbuka((daftar) => (daftar.includes(a.to) ? daftar : [...daftar, a.to]));
                      }}
                    >
                      {punyaAnak ? (
                        <button
                          type="button"
                          aria-expanded={subBuka}
                          className={kelasItem}
                          onClick={() =>
                            setSubTerbuka((daftar) =>
                              daftar.includes(a.to) ? daftar.filter((to) => to !== a.to) : [...daftar, a.to],
                            )
                          }
                        >
                          <span className="size-1.5 rounded-full" style={{ backgroundColor: warna }} />
                          <span className="flex-1">{t(a.labelKey)}</span>
                          <ChevronRight size={14} className={cn("transition-transform duration-200", subBuka && "rotate-90")} />
                        </button>
                      ) : (
                        <NavLink to={a.to} onClick={() => setTerbuka(null)} className={kelasItem}>
                          <span className="size-1.5 rounded-full" style={{ backgroundColor: warna }} />
                          {t(a.labelKey)}
                        </NavLink>
                      )}
                      <AnimatePresence initial={false}>
                        {subBuka && (
                          <motion.div
                            initial={reduced ? false : { height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: reduced ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
                            className="overflow-hidden"
                          >
                            <div className="ml-5 mt-1 space-y-0.5 border-l border-slate-200 pl-2">
                              {a.anak?.map((s) => (
                                <NavLink
                                  key={s.to}
                                  to={s.to}
                                  onClick={() => setTerbuka(null)}
                                  className={({ isActive }) =>
                                    cn(
                                      "block rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                                      isActive ? "bg-[#E5EDF8] text-[#17294f]" : "text-slate-600 hover:bg-[#F0F5FB] hover:text-[#17294f]",
                                    )
                                  }
                                >
                                  {t(s.labelKey)}
                                </NavLink>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </motion.div>
            )}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}
