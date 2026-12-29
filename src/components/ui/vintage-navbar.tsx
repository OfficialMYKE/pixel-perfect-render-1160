import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { Heart, Menu, Search, ShoppingBag, X } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { rememberNextPath } from "@/lib/auth-redirect";
import { useCart } from "@/lib/cart";
import { useFavorites } from "@/lib/favorites";
import { getSubsForCategory, searchProducts, type Product } from "@/lib/products";
import { useCatalog } from "@/lib/catalog-data";
import { NAV_SUBS, slugify, type CatalogLang, type NavLabelKey } from "@/lib/catalog";

interface SubLink {
  label: string;
  slug: string;
}

interface SubCategory {
  label: string;
  items: readonly SubLink[];
}

interface NavItem {
  title: string;
  url: string;
  highlight?: boolean;
  columns?: SubCategory[];
}

type NavTranslations = ReturnType<typeof useLanguage>["t"];

function navLabel(t: NavTranslations, key: NavLabelKey): string {
  return t.nav[key];
}

function getNavItems(t: NavTranslations, lang: CatalogLang, catalog: Product[]): NavItem[] {
  const columnsFor = (category: string, withMarcas: boolean): SubCategory[] => {
    const columns: SubCategory[] = (NAV_SUBS[category] ?? [])
      .map((group) => ({
        label: navLabel(t, group.key),
        items: group.items
          .filter((item) => getSubsForCategory(category, catalog).includes(item.slug))
          .map((item) => ({ label: item[lang], slug: item.slug })),
      }))
      .filter((group) => group.items.length > 0);
    if (withMarcas) {
      columns.push({
        label: navLabel(t, "marcas"),
        items: t.nav.subMarcas.map((brand) => ({ label: brand, slug: slugify(brand) })),
      });
    }
    return columns;
  };

  return [
    {
      title: t.nav.hombre,
      url: "/shop/hombre",
      columns: columnsFor("hombre", true),
    },
    {
      title: t.nav.mujer,
      url: "/shop/mujer",
      columns: columnsFor("mujer", true),
    },
    {
      title: t.nav.ninos,
      url: "/shop/ninos",
      columns: columnsFor("ninos", false),
    },
    {
      title: t.nav.deportes,
      url: "/shop/deportes",
      columns: columnsFor("deportes", false),
    },
    {
      title: t.nav.accesorios,
      url: "/shop/accesorios",
      columns: columnsFor("accesorios", false),
    },
    {
      title: t.nav.nuevos,
      url: "/shop/nuevos",
    },
    {
      title: t.nav.ofertas,
      url: "/shop/ofertas",
      highlight: true,
    },
  ];
}

export default function VintageNavbar() {
  const { t, lang } = useLanguage();
  const { user, loading: authLoading, signOut } = useAuth();
  const { count } = useCart();
  const { slugs: favoriteSlugs } = useFavorites();
  const catalog = useCatalog();
  const navigate = useNavigate();
  const location = useLocation();
  const navItems = useMemo(() => getNavItems(t, lang, catalog), [t, lang, catalog]);
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const mobileRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const results = useMemo(() => searchProducts(query, catalog), [query, catalog]);
  const pathname = location.pathname;
  const accountName = user
    ? String(
        user.user_metadata?.["first_name"] ||
          user.user_metadata?.["full_name"] ||
          user.email?.split("@")[0] ||
          (lang === "es" ? "Cuenta" : "Account"),
      )
    : "";

  const isItemActive = (item: NavItem) => {
    if (item.url === "/shop") return pathname === "/shop";
    return pathname === item.url || pathname.startsWith(`${item.url}/`);
  };

  const openDropdown = (index: number) => {
    clearTimeout(timeoutRef.current);
    setActiveDropdown(index);
  };

  const closeDropdown = () => {
    timeoutRef.current = setTimeout(() => setActiveDropdown(null), 120);
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setActiveDropdown(null);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setActiveDropdown(null);
      setSearchOpen(false);
      setMobileOpen(false);
      setMobileExpanded(null);
      setQuery("");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    const trigger = menuButtonRef.current;
    document.body.style.overflow = "hidden";
    mobileRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const controls = Array.from(
        mobileRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [],
      );
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", trapFocus);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", trapFocus);
      trigger?.focus();
    };
  }, [mobileOpen]);

  useEffect(() => {
    setActiveDropdown(null);
    setMobileExpanded(null);
    setSearchOpen(false);
    setQuery("");
  }, [t]);

  useEffect(() => {
    setMobileOpen(false);
    setMobileExpanded(null);
    setActiveDropdown(null);
    setSearchOpen(false);
    return () => clearTimeout(timeoutRef.current);
  }, [pathname]);
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth >= 1100) setMobileOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  const closeMobile = () => {
    setMobileOpen(false);
    setMobileExpanded(null);
  };

  const goSearch = (slug: string) => {
    setSearchOpen(false);
    setQuery("");
    navigate({ to: "/product/$slug", params: { slug } });
  };

  const activeItem = activeDropdown !== null ? navItems[activeDropdown] : null;

  return (
    <div ref={navRef} className="vn">
      <nav className="vn__utility" aria-label={lang === "es" ? "Enlaces de ayuda" : "Help links"}>
        <Link to="/help">{lang === "es" ? "Ayuda" : "Help"}</Link>
        <Link to="/help" hash="order-status">
          {lang === "es" ? "Pedidos" : "Orders"}
        </Link>
        <Link to="/help" hash="returns">
          {lang === "es" ? "Devoluciones" : "Returns"}
        </Link>
        <Link to="/help" hash="shipping">
          {lang === "es" ? "Envíos" : "Shipping"}
        </Link>
      </nav>

      {/* Desktop */}
      <div className="vn__bar">
        <div className="vn__inner">
          <Link to="/" className="vn__logo">
            AVNYC
          </Link>

          <nav
            className="vn__nav"
            onMouseLeave={closeDropdown}
            aria-label={lang === "es" ? "Menú principal" : "Main menu"}
          >
            {navItems.map((item, i) => {
              if (!item.columns) {
                return (
                  <Link
                    key={i}
                    to={item.url}
                    className={`vn__item ${isItemActive(item) ? "is-active" : ""} ${item.highlight ? "vn__item--highlight" : ""}`}
                    aria-current={isItemActive(item) ? "page" : undefined}
                  >
                    {item.title}
                  </Link>
                );
              }
              const inSection = isItemActive(item);
              const expanded = inSection && activeDropdown === i;
              return (
                <Link
                  key={i}
                  to="/shop/$category"
                  params={{ category: item.url.replace("/shop/", "") }}
                  className={`vn__item ${expanded || inSection ? "is-active" : ""} ${item.highlight ? "vn__item--highlight" : ""}`}
                  onMouseEnter={() => inSection && openDropdown(i)}
                  onFocus={() => inSection && openDropdown(i)}
                  onClick={() => setActiveDropdown(null)}
                  aria-expanded={inSection ? expanded : undefined}
                  aria-haspopup={inSection ? "true" : undefined}
                  aria-current={inSection ? "page" : undefined}
                >
                  {item.title}
                  {inSection && (
                    <svg
                      className={`vn__chevron ${expanded ? "is-open" : ""}`}
                      width="10"
                      height="6"
                      viewBox="0 0 10 6"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M1 1L5 5L9 1"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="vn__actions">
            <Button
              variant="editorial"
              size="editorial"
              className="vn__icon"
              aria-label={lang === "es" ? "Buscar" : "Search"}
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <Search size={18} strokeWidth={1.5} />
            </Button>
            <Button
              variant="editorial"
              size="editorial"
              className="vn__icon vn__favorites"
              aria-label={
                lang === "es"
                  ? `Favoritos${favoriteSlugs.length ? `, ${favoriteSlugs.length} ${favoriteSlugs.length === 1 ? "prenda" : "prendas"}` : ""}`
                  : `Favorites${favoriteSlugs.length ? `, ${favoriteSlugs.length} ${favoriteSlugs.length === 1 ? "item" : "items"}` : ""}`
              }
              title={
                user
                  ? lang === "es"
                    ? "Favoritos"
                    : "Favorites"
                  : lang === "es"
                    ? "Inicia sesión para ver tus favoritos"
                    : "Sign in to see your favorites"
              }
              onClick={() => {
                if (authLoading) return;
                if (user) {
                  void navigate({ to: "/shop", search: { favorites: true } });
                  return;
                }
                rememberNextPath("/shop?favorites=true");
                void navigate({ to: "/login" });
              }}
            >
              <Heart
                size={18}
                strokeWidth={1.5}
                fill={favoriteSlugs.length ? "currentColor" : "none"}
                aria-hidden="true"
              />
              {favoriteSlugs.length > 0 && (
                <span className="vn__badge">{favoriteSlugs.length}</span>
              )}
            </Button>
            <Link
              to="/cart"
              className="vn__icon vn__cart"
              aria-label={lang === "es" ? "Carrito" : "Cart"}
            >
              <ShoppingBag size={18} strokeWidth={1.5} />
              {count > 0 && <span className="vn__badge">{count}</span>}
            </Link>
            {user ? (
              <div className="vn__account">
                <span className="vn__account-name" title={user.email ?? undefined}>
                  {accountName}
                </span>
                <Button
                  variant="editorial"
                  size="editorial"
                  className="vn__auth-btn"
                  onClick={() => {
                    void signOut();
                  }}
                >
                  {lang === "es" ? "Salir" : "Sign out"}
                </Button>
              </div>
            ) : (
              <>
                <Link to="/login" className="vn__auth-btn">
                  {t.loginBtn}
                </Link>
                <Link to="/signup" className="vn__auth-btn vn__auth-btn--primary">
                  {t.signupBtn}
                </Link>
              </>
            )}
            <Button
              variant="editorial"
              size="editorial"
              ref={menuButtonRef}
              className="vn__icon vn__menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label={lang === "es" ? "Menú" : "Menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation"
            >
              <Menu size={20} strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      </div>

      {/* Search panel */}
      {searchOpen && (
        <div className="vn__search" ref={searchRef} role="search">
          <div className="vn__search-inner">
            <Search size={16} strokeWidth={1.5} aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === "es" ? "Buscar en el archivo…" : "Search the archive…"}
              aria-label={lang === "es" ? "Buscar productos" : "Search products"}
              onKeyDown={(event) => {
                if (event.key === "Enter" && query.trim()) {
                  setSearchOpen(false);
                  navigate({ to: "/shop", search: { q: query.trim() } });
                }
              }}
              className="vn__search-input"
            />
            <Button
              variant="editorial"
              size="editorial"
              className="vn__icon"
              onClick={() => setSearchOpen(false)}
              aria-label={lang === "es" ? "Cerrar búsqueda" : "Close search"}
            >
              <X size={16} strokeWidth={1.5} />
            </Button>
          </div>
          {query.trim() !== "" && (
            <div className="vn__search-results">
              {results.length === 0 ? (
                <p className="vn__search-empty">
                  {lang === "es" ? "Sin resultados para" : "No results for"} “{query}”
                </p>
              ) : (
                <ul>
                  {results.slice(0, 6).map((p) => (
                    <li key={p.slug}>
                      <Button
                        variant="editorial"
                        size="editorial"
                        className="vn__search-item"
                        onClick={() => goSearch(p.slug)}
                      >
                        <img src={p.images[0]} alt="" width={40} height={53} />
                        <span>
                          <strong>{p.name[lang]}</strong>
                          <small>
                            {p.brand} · ${p.price}
                          </small>
                        </span>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {results.length > 6 && (
                <Link
                  to="/shop"
                  search={{ q: query.trim() }}
                  className="vn__search-all"
                  onClick={() => {
                    setSearchOpen(false);
                    setQuery("");
                  }}
                >
                  {lang === "es" ? `Ver todos (${results.length})` : `View all (${results.length})`}
                </Link>
              )}
            </div>
          )}
        </div>
      )}

      {/* Desktop mega dropdown */}
      {activeItem?.columns && isItemActive(activeItem) && (
        <div
          className="vn__mega"
          onMouseEnter={() => activeDropdown !== null && openDropdown(activeDropdown)}
          onMouseLeave={closeDropdown}
        >
          <div className="vn__mega-inner">
            <div className="vn__mega-header">
              <h2 className="vn__mega-title">{activeItem.title}</h2>
              <Link to={activeItem.url} className="vn__mega-viewall">
                {t.nav.verTodo} <span className="vn__mega-arrow">→</span>
              </Link>
            </div>
            <div className="vn__mega-divider" />
            <div className="vn__mega-columns">
              {activeItem.columns.map((col) => (
                <div key={col.label} className="vn__mega-col">
                  <h3 className="vn__mega-label">{col.label}</h3>
                  <ul className="vn__mega-list">
                    {col.items.map((item) => (
                      <li key={item.slug}>
                        <Link
                          to="/shop/$category/$sub"
                          params={{
                            category: activeItem.url.replace("/shop/", ""),
                            sub: item.slug,
                          }}
                          className="vn__mega-link"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {col.label === t.nav.marcas && (
                    <Link to="/brands" className="vn__mega-seeall">
                      {t.nav.verMarcas}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile */}
      {mobileOpen && <div className="vn__overlay" onClick={closeMobile} />}
      <div
        ref={mobileRef}
        id="mobile-navigation"
        role="dialog"
        aria-modal={mobileOpen ? true : undefined}
        aria-label={lang === "es" ? "Menú principal" : "Main menu"}
        className={`vn__mobile ${mobileOpen ? "is-open" : ""}`}
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
      >
        <div className="vn__mobile-header">
          <span className="vn__logo">AVNYC</span>
          <Button
            variant="editorial"
            size="editorial"
            className="vn__icon"
            onClick={closeMobile}
            aria-label={lang === "es" ? "Cerrar" : "Close"}
          >
            <X size={20} strokeWidth={1.5} />
          </Button>
        </div>
        <nav className="vn__mobile-nav" aria-label={lang === "es" ? "Menú principal" : "Main menu"}>
          {navItems.map((item, i) => {
            const expandable = Boolean(item.columns) && isItemActive(item);
            return (
              <div key={i} className="vn__mobile-group">
                {expandable ? (
                  <div className="vn__mobile-row">
                    <Link
                      to="/shop/$category"
                      params={{ category: item.url.replace("/shop/", "") }}
                      className={`vn__mobile-item ${item.highlight ? "vn__item--highlight" : ""}`}
                      onClick={closeMobile}
                    >
                      {item.title}
                    </Link>
                    <Button
                      variant="editorial"
                      size="editorial"
                      className="vn__mobile-toggle"
                      onClick={() => setMobileExpanded(mobileExpanded === i ? null : i)}
                      aria-expanded={mobileExpanded === i}
                      aria-controls={`mobile-sub-${i}`}
                      aria-label={
                        lang === "es"
                          ? `${mobileExpanded === i ? "Ocultar" : "Mostrar"} categorías de ${item.title}`
                          : `${mobileExpanded === i ? "Hide" : "Show"} ${item.title} categories`
                      }
                    >
                      <svg
                        className={`vn__chevron ${mobileExpanded === i ? "is-open" : ""}`}
                        width="10"
                        height="6"
                        viewBox="0 0 10 6"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M1 1L5 5L9 1"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Button>
                  </div>
                ) : item.columns ? (
                  <Link
                    to="/shop/$category"
                    params={{ category: item.url.replace("/shop/", "") }}
                    className={`vn__mobile-item ${item.highlight ? "vn__item--highlight" : ""}`}
                    onClick={closeMobile}
                  >
                    {item.title}
                  </Link>
                ) : (
                  <Link
                    to={item.url}
                    className={`vn__mobile-item ${item.highlight ? "vn__item--highlight" : ""}`}
                    onClick={closeMobile}
                  >
                    {item.title}
                  </Link>
                )}
                {expandable && mobileExpanded === i && (
                  <div className="vn__mobile-sub" id={`mobile-sub-${i}`}>
                    <div className="vn__mobile-sub-group">
                      <Link
                        to={item.url}
                        className="vn__mobile-link vn__mobile-link--all"
                        onClick={closeMobile}
                      >
                        {t.nav.verTodo} →
                      </Link>
                    </div>
                    {item.columns?.map((col) => (
                      <div key={col.label} className="vn__mobile-sub-group">
                        <h4 className="vn__mobile-label">{col.label}</h4>
                        {col.items.map((link) => (
                          <Link
                            key={link.slug}
                            to="/shop/$category/$sub"
                            params={{
                              category: item.url.replace("/shop/", ""),
                              sub: link.slug,
                            }}
                            className="vn__mobile-link"
                            onClick={closeMobile}
                          >
                            {link.label}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
        <div className="vn__mobile-account">
          <Link to="/shop" onClick={closeMobile}>
            {lang === "es" ? "Todo el archivo" : "Full archive"}
          </Link>
          <Link to="/brands" onClick={closeMobile}>
            {lang === "es" ? "Marcas" : "Brands"}
          </Link>
          {user ? (
            <>
              <span className="vn__mobile-account-name">
                {accountName}
                {user.email ? <small>{user.email}</small> : null}
              </span>
              <Button
                variant="editorial"
                size="editorial"
                onClick={() => {
                  closeMobile();
                  void signOut();
                }}
              >
                {lang === "es" ? "Cerrar sesión" : "Sign out"}
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={closeMobile}>
                {t.loginBtn}
              </Link>
              <Link to="/signup" onClick={closeMobile}>
                {t.signupBtn}
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
