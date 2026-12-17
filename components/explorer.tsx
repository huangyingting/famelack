"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Globe from "./globe";
import Icon from "./icon";
import Player from "./player";
import { directoryCatalog, directoryLanguages } from "@/lib/directory";
import { CATEGORIES, FALLBACK_COUNTRIES, LANGUAGES, MODES, categoryKey, countryCode, flag, getLocalTime, getMode, getRoute, matchesChannel, matchesCountry, normalizeChannel, normalizeCountries, normalizeLanguages, sitePath, stripBasePath } from "@/lib/catalog";
import type { Channel, Country, Mode } from "@/lib/catalog";

type View = "countries" | "country" | "category" | "favorites";
type Section = "about" | "faq" | "privacy" | "feedback";
type Favorite = { mode: Mode; channel: Channel };

const sectionContent: Record<Section, { title: string; description: string; items?: [string, string][] }> = {
  about: { title: "About Famelack", description: "A little window into the world. Explore live television, radio, and webcams from wherever you are, without an account or subscription.", items: [["Discover the world", "Choose a country on the globe or browse the lists to find something new. Switch between TV, radio, and webcams whenever you like."], ["Made for exploring", "The directory links to publicly available streams. Availability can change, and some providers limit where their content can be watched."]] },
  faq: { title: "Frequently Asked Questions", description: "Everything you might want to know before you start exploring.", items: [["Is it free?", "Yes. No signup, subscription, or account is required."], ["Why won’t a stream play?", "A broadcaster may be offline, geographically restricted, or no longer serving that link. Try another stream if one is available."], ["Where are my favorites saved?", "Favorites stay in this browser on your device. They are not sent to a server."], ["Can I share something I find?", "Yes. Use Share in the player to copy a link to the channel."]] },
  privacy: { title: "Privacy", description: "Your exploration should stay yours. This app does not require an account and does not use advertising trackers.", items: [["Local favorites", "Saved favorites are stored only in your browser and can be removed at any time."], ["External streams", "When you play a channel, your browser connects directly to its provider. Those services may have their own privacy policies."]] },
  feedback: { title: "Feedback", description: "Have an idea or found something that is not working? We would love to hear what could make exploring better.", items: [["Share your ideas", "You can use the Share action from a player to send a link to someone, or contact the original stream provider if a feed is unavailable."]] },
};

function readFavorites(): Favorite[] {
  try {
    const value = localStorage.getItem("famelack-favorites");
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is Favorite => item && typeof item === "object" && ["tv","radio","webcam"].includes(item.mode) && item.channel && typeof item.channel.id === "string" && typeof item.channel.name === "string" && Array.isArray(item.channel.streams) && Array.isArray(item.channel.youtube) && Array.isArray(item.channel.languages));
  } catch { return []; }
}

async function loadCatalog(mode: Mode, country?: string, category?: string): Promise<unknown> {
  try {
    return await directoryCatalog(mode, country, category);
  } catch (cause) {
    if (cause instanceof TypeError || (cause instanceof DOMException && cause.name === "TimeoutError")) throw new Error("Couldn’t reach the live directory. Please try again.");
    throw cause;
  }
}

function replaceLocation(path: string, values: Record<string, string | null>) {
  const url = new URL(window.location.href);
  url.pathname = path;
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}

function countryName(code: string, countries: Country[]): string | undefined {
  return countries.find((item) => countryCode(item.code) === countryCode(code))?.name;
}

function randomIndex(length: number): number {
  const value = new Uint32Array(1);
  globalThis.crypto.getRandomValues(value);
  return value[0] % length;
}

export default function Explorer() {
  const pathname = usePathname();
  const router = useRouter();
  const mode = getMode(stripBasePath(pathname).split("/").filter(Boolean)[0]);
  const modeInfo = MODES.find((item) => item.id === mode)!;
  const [drawer, setDrawer] = useState(false);
  const [modeMenu, setModeMenu] = useState(false);
  const [view, setView] = useState<View>("countries");
  const [countries, setCountries] = useState<Country[]>(FALLBACK_COUNTRIES);
  const [country, setCountry] = useState<Country | null>(null);
  const [category, setCategory] = useState("");
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selected, setSelected] = useState<Channel | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState("");
  const [languages, setLanguages] = useState(LANGUAGES);
  const [languageOpen, setLanguageOpen] = useState(false);
  const [languageQuery, setLanguageQuery] = useState("");
  const [scope, setScope] = useState("list");
  const [scopeOpen, setScopeOpen] = useState(false);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [editing, setEditing] = useState(false);
  const [section, setSection] = useState<Section | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [clock, setClock] = useState("");
  const [toast, setToast] = useState("");
  const [allChannels, setAllChannels] = useState<Channel[]>([]);
  const [allLoading, setAllLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const deepChannel = useRef<string | null>(null);

  useEffect(() => {
    const update = () => setClock(getLocalTime("UTC"));
    const initial = setTimeout(() => { setFavorites(readFavorites()); update(); }, 0);
    const timer = setInterval(update, 30000);
    const sync = (event: StorageEvent) => { if (event.key === "famelack-favorites") setFavorites(readFavorites()); };
    window.addEventListener("storage", sync);
    return () => { clearTimeout(initial); clearInterval(timer); window.removeEventListener("storage", sync); };
  }, []);

  useEffect(() => {
    const parts = stripBasePath(pathname).split("/").filter(Boolean);
    const first = parts[0];
    const params = new URLSearchParams(window.location.search);
    deepChannel.current = params.get("channel");
    queueMicrotask(() => {
      if (first === "about" || first === "faq" || first === "privacy" || first === "feedback") {
        setSection(first === "privacy" ? "privacy" : first);
      } else {
        setSection(null);
      }
      const countryParam = params.get("country") ?? ((parts[1] === "country" || parts[1] === "countries") ? parts[2] : parts[1] && /^[a-z]{2}$/i.test(parts[1]) ? parts[1] : undefined);
      const categoryParam = params.get("category") ?? ((parts[1] === "category" || parts[1] === "categories") ? parts[2] : parts[1] && parts[1] !== "favorites" && !/^[a-z]{2}$/i.test(parts[1]) ? parts[1] : undefined);
      if (parts[1] === "favorites") {
        setView("favorites"); setCountry(null); setCategory(""); setExpanded(true);
      } else if (countryParam && /^[a-z]{2}$/i.test(countryParam)) {
        const fallback = FALLBACK_COUNTRIES.find((item) => item.code === countryCode(countryParam));
        const match = { ...(fallback ?? { code: countryParam.toUpperCase(), name: countryParam.toUpperCase() }), code: countryParam.toUpperCase() };
        setCountry(match); setView("country"); setExpanded(true);
      } else if (categoryParam) {
        setCategory(categoryParam); setView("category"); setExpanded(true);
      } else {
        setView("countries"); setCountry(null); setCategory("");
      }
    });
  }, [pathname]);

  useEffect(() => {
    let active = true;
    loadCatalog(mode).then((data) => {
      if (!active) return;
      const next = normalizeCountries(data);
      if (next.length) {
        setCountries(next);
        setCountry((current) => current ? next.find((item) => countryCode(item.code) === countryCode(current.code)) ?? current : current);
      }
    }).catch(() => { if (active) setError("Couldn’t load the full directory. Showing available countries."); });
    return () => { active = false; };
  }, [mode, refresh]);

  useEffect(() => {
    let active = true;
    directoryLanguages(mode)
      .then((data) => { if (active) { const next = normalizeLanguages(data); if (Object.keys(next).length) setLanguages(next); } })
      .catch(() => { if (active) setLanguages(LANGUAGES); });
    return () => { active = false; };
  }, [mode]);

  useEffect(() => {
    if (view !== "country" && view !== "category") return;
    let active = true;
    queueMicrotask(() => { if (active) { setLoading(true); setError(""); setChannels([]); } });
    const categoryValue = category === "all" || category === "all-channels" || category === "all-stations" || category === "all-webcams" ? "all" : category;
    loadCatalog(mode, view === "country" ? country?.code : undefined, view === "category" ? categoryValue : undefined)
      .then((data) => {
        if (!Array.isArray(data)) throw new Error("This directory could not be read.");
          if (active) {
            const next = data.map((entry) => normalizeChannel(entry, country?.code ?? "")).filter((entry): entry is Channel => !!entry);
            setChannels(next);
            if (deepChannel.current) {
              const found = next.find((item) => item.id === deepChannel.current);
              if (found) { setSelected(found); deepChannel.current = null; }
            }
          }
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Couldn’t load the directory."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [view, country, category, mode, refresh]);

  useEffect(() => {
    if (scope !== "all" || !searchOpen || allChannels.length) return;
    let active = true;
    queueMicrotask(() => { if (active) setAllLoading(true); });
    loadCatalog(mode, undefined, "all").then((data) => {
      if (active && Array.isArray(data)) setAllChannels(data.map((entry) => normalizeChannel(entry)).filter((entry): entry is Channel => !!entry));
    }).catch(() => { if (active) setError("Couldn’t search all channels right now."); }).finally(() => { if (active) setAllLoading(false); });
    return () => { active = false; };
  }, [scope, searchOpen, mode, allChannels.length]);

  useEffect(() => {
    if (searchOpen) inputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!drawer && !modeMenu && !languageOpen && !scopeOpen && !section && !searchOpen) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setDrawer(false); setModeMenu(false); setLanguageOpen(false); setScopeOpen(false); setSection(null); setSearchOpen(false); setQuery(""); setLanguage(""); setScope("list"); }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [drawer, modeMenu, languageOpen, scopeOpen, section, searchOpen]);

  const closeSearch = () => { setSearchOpen(false); setQuery(""); setLanguage(""); setScope("list"); setScopeOpen(false); };
  const selectMode = (next: Mode) => {
    if (mode !== next) { router.push(getRoute(next)); setView("countries"); setCountry(null); setCategory(""); setSelected(null); setAllChannels([]); setError(""); }
    setModeMenu(false); setDrawer(false); closeSearch();
  };
  const selectCountry = (value: Country) => {
    setCountry(value); setView("country"); setCategory(""); setError(""); setQuery(""); setExpanded(true); setDrawer(false);
    setSearchOpen(false); setScope("list"); setScopeOpen(false);
    replaceLocation(sitePath(`${getRoute(mode)}/${value.code.toLowerCase()}`), { country: null, category: null, channel: null });
  };
  const selectCategory = (value: string) => {
    setCategory(categoryKey(value)); setView("category"); setCountry(null); setDrawer(false); setQuery(""); setExpanded(true);
    const key = value === CATEGORIES[mode][0] ? "all" : categoryKey(value);
    replaceLocation(sitePath(`${getRoute(mode)}/${key}`), { category: null, country: null, channel: null });
  };
  const showFavorites = () => { setView("favorites"); setCountry(null); setCategory(""); setDrawer(false); setExpanded(true); setQuery(""); replaceLocation(sitePath(`${getRoute(mode)}/favorites`), { country: null, category: null, channel: null }); };
  const goBack = () => { setView("countries"); setCountry(null); setCategory(""); setSelected(null); setError(""); closeSearch(); replaceLocation(sitePath(getRoute(mode)), { country: null, category: null, channel: null }); };
  const openSection = (value: Section) => { setSection(value); setDrawer(false); };
  const saveFavorite = (channel: Channel) => {
    const exists = favorites.some((item) => item.mode === mode && item.channel.id === channel.id);
    const next = exists ? favorites.filter((item) => !(item.mode === mode && item.channel.id === channel.id)) : [...favorites, { mode, channel }];
    setFavorites(next);
    try { localStorage.setItem("famelack-favorites", JSON.stringify(next)); setToast(exists ? "Removed from favorites" : "Added to favorites"); }
    catch { setToast("Couldn’t save favorites in this browser."); }
  };
  const moveFavorite = (channel: Channel, direction: number) => {
    const current = favorites.filter((entry) => entry.mode === mode);
    const index = current.findIndex((entry) => entry.channel.id === channel.id);
    if (index < 0 || index + direction < 0 || index + direction >= current.length) return;
    const first = favorites.indexOf(current[index]);
    const second = favorites.indexOf(current[index + direction]);
    const next = [...favorites];
    [next[first], next[second]] = [next[second], next[first]];
    setFavorites(next);
    try { localStorage.setItem("famelack-favorites", JSON.stringify(next)); }
    catch { setToast("Couldn’t save favorites in this browser."); }
  };
  const isFavorite = (channel: Channel) => favorites.some((item) => item.mode === mode && item.channel.id === channel.id);
  const share = async (channel: Channel) => {
    const url = new URL(window.location.href);
    url.searchParams.set("channel", channel.id);
    if (channel.country && (view === "countries" || view === "favorites")) url.searchParams.set("country", channel.country.toLowerCase());
    try { await navigator.clipboard.writeText(url.toString()); setToast("Link copied to clipboard"); }
    catch { setToast("Couldn’t copy the link."); }
  };
  const chooseChannel = (channel: Channel) => {
    setSelected(channel); setExpanded(true);
    const url = new URL(window.location.href);
    url.searchParams.set("channel", channel.id);
    if (channel.country && (view === "countries" || view === "favorites")) url.searchParams.set("country", channel.country.toLowerCase());
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };
  const closePlayer = () => {
    setSelected(null); setExpanded(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("channel");
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  };
  const random = () => {
    const options = view === "country" || view === "category" ? channels : [];
    if (!options.length && !countries.length) return;
    if (options.length) chooseChannel(options[randomIndex(options.length)]);
    else {
      const preferred = countries.filter((item) => ["US", "GB", "UK", "CA", "AU", "FR", "DE", "JP", "BR", "IN"].includes(item.code));
      const pool = preferred.length ? preferred : countries;
      const target = pool[randomIndex(pool.length)];
      selectCountry(target);
      setToast(`Finding a random ${modeInfo.singular.toLowerCase()}…`);
      loadCatalog(mode, target.code).then((data) => {
        if (Array.isArray(data)) {
          const valid = data.map((entry) => normalizeChannel(entry)).filter((entry): entry is Channel => !!entry);
          if (valid.length) chooseChannel(valid[randomIndex(valid.length)]);
        }
      }).catch(() => setToast("Couldn’t find a random stream right now."));
    }
    setDrawer(false);
  };
  const favoriteChannels = favorites.filter((entry) => entry.mode === mode).map((entry) => entry.channel);
  const shownCountries = countries.filter((item) => matchesCountry(item, query));
  const listChannels = view === "favorites" ? favoriteChannels : scope === "all" && searchOpen ? allChannels : channels;
  const shownChannels = listChannels.filter((item) => matchesChannel(item, query, language));
  const inCountries = view === "countries" && !(scope === "all" && searchOpen);
  const playerIndex = selected ? shownChannels.findIndex((item) => item.id === selected.id) : -1;
  const previousChannel = playerIndex > 0 ? shownChannels[playerIndex - 1] : undefined;
  const nextChannel = playerIndex >= 0 && playerIndex + 1 < shownChannels.length ? shownChannels[playerIndex + 1] : undefined;
  const title = view === "country" ? country?.name ?? "" : view === "category" ? category === "all" ? CATEGORIES[mode][0] : CATEGORIES[mode].find((item) => categoryKey(item) === category) ?? category : view === "favorites" ? "Favorites" : "Select a Country";
  const time = country?.timeZone ? getLocalTime(country.timeZone) : clock;
  const count = inCountries ? `${query ? `${shownCountries.length} of ` : ""}${countries.length} countries` : `${query ? `${shownChannels.length} of ` : ""}${listChannels.length} ${modeInfo.plural.toLowerCase()}`;
  const categoryList = CATEGORIES[mode];
  const modeDescription = mode === "radio" ? "A little closer to everywhere." : mode === "webcam" ? "Look out into the world." : "The world is on air.";
  const directoryLabel = view === "favorites" ? "YOUR COLLECTION" : view === "country" ? "COUNTRY DIRECTORY" : view === "category" ? "CURATED DIRECTORY" : "THE DIRECTORY";
  const coordinates = country?.coordinates ? `${Math.abs(country.coordinates[1]).toFixed(1)}° ${country.coordinates[1] < 0 ? "S" : "N"} / ${Math.abs(country.coordinates[0]).toFixed(1)}° ${country.coordinates[0] < 0 ? "W" : "E"}` : "20.0° N / 0.0° E";

  return (
    <div className={`explorer ${drawer ? "drawer-open" : ""} ${searchOpen ? "search-open" : ""} ${expanded ? "sheet-expanded" : ""} ${selected ? "has-player" : ""}`}>
      <header className="global-header">
        <div className="brand-group">
          <button className="burger-button icon-button" onClick={() => setDrawer(!drawer)} aria-label="Menu" aria-expanded={drawer}><Icon name="menu" size={23} /></button>
          <button className="logo" onClick={() => { goBack(); setDrawer(false); router.push("/"); }} aria-label="Back to Homepage"><span className="brand-mark" aria-hidden="true"><Icon name="signal" size={22} /></span><span>famelack<span>.</span></span></button>
          <span className="brand-caption">A LITTLE CLOSER<br />TO EVERYWHERE.</span>
        </div>
        <div className="header-actions">
          <div className="mode-tabs" role="group" aria-label="Explore modes">{MODES.map((item) => <button key={item.id} className={mode === item.id ? "active" : ""} aria-pressed={mode === item.id} onClick={() => selectMode(item.id)}><Icon name={item.id} size={17} /><span>{item.label}</span></button>)}</div>
          <div className="mode-picker">
            <button className="header-button mode-button" onClick={() => setModeMenu(!modeMenu)} title={`Mode: ${modeInfo.label}`} aria-label={`Mode: ${modeInfo.label}`} aria-expanded={modeMenu}>
              <Icon name={mode} size={22} /><span className="mobile-mode-label">{modeInfo.label}</span><Icon name="chevronDown" size={14} className="mode-chevron" />
            </button>
            {modeMenu && <div className="mode-menu"><span className="menu-heading">Select mode</span>{MODES.map((item) => <button key={item.id} className={mode === item.id ? "selected" : ""} onClick={() => selectMode(item.id)}><Icon name={item.id} size={22} /><span>{item.label}</span>{mode === item.id && <span className="menu-check">✓</span>}</button>)}</div>}
          </div>
          <button className="header-button random-button" title={`Random ${modeInfo.singular}`} aria-label={`Random ${modeInfo.singular}`} onClick={random}><Icon name="shuffle" size={21} /><span>Surprise me</span></button>
          <button className="header-button search-button" title="Search" aria-label="Search" onClick={() => { setSearchOpen(!searchOpen); setExpanded(true); }}><Icon name="search" size={22} /></button>
        </div>
        {searchOpen && <div className="search-wrapper"><button className="icon-button" aria-label="Go back from search" onClick={closeSearch}><Icon name="chevronLeft" size={25} /></button><input ref={inputRef} value={query} onChange={(event) => setQuery(event.target.value)} aria-label={inCountries ? "Search countries" : `Search ${modeInfo.plural.toLowerCase()}`} placeholder={inCountries ? "Search countries" : `Search ${modeInfo.plural.toLowerCase()}`} /><button className="icon-button clear-search" onClick={() => query ? setQuery("") : closeSearch()} aria-label={query ? "Clear search" : "Close search"}><Icon name="close" size={20} /></button></div>}
      </header>

      <main className="main">
        <div className="main-content">
          <div className="explore-scene" aria-hidden={!!selected} inert={!!selected}>
            <div className="globe-area">
              <div className="stars" aria-hidden="true" />
              <div className="globe-orbit orbit-outer" aria-hidden="true" /><div className="globe-orbit orbit-inner" aria-hidden="true" />
              <span className="globe-coordinate coordinate-north" aria-hidden="true">N / 00</span><span className="globe-coordinate coordinate-south" aria-hidden="true">S / 00</span>
              <Globe countries={countries} selected={country?.code} onSelect={selectCountry} />
            </div>
            <div className="stage-intro"><div className="eyebrow"><span /> THE WORLD IS ON AIR <span className="eyebrow-line" /></div><h1>{mode === "radio" ? <>Good things<br />travel <em>far.</em></> : mode === "webcam" ? <>See it<br />for <em>yourself.</em></> : <>Somewhere,<br />something is <em>live.</em></>}</h1><p>{modeDescription} Pick a place and see what’s happening.</p></div>
            <div className="stage-index" aria-hidden="true"><span>01</span><i /> LIVE EXPLORER</div>
            <div className="stage-footer"><div className="stage-instructions"><span><Icon name="globe" size={18} /></span><div><strong>Go a little further.</strong><small>Drag to explore · Scroll to zoom</small></div></div><div className="stage-location"><span><i /> {country ? country.name : "THE WHOLE WORLD"}</span><small>{coordinates}</small></div></div>
          </div>
          {selected && <section className={`watch-workspace${mode === "radio" ? " radio-workspace" : ""}`} aria-label="Now watching">
            <div className="watch-topbar"><button onClick={closePlayer} title="Close player" aria-label="Explore globe"><Icon name="chevronLeft" size={19} /><span>Explore globe</span></button><div><span>{modeInfo.label}</span><i />{selected.country ? <span>{countryName(selected.country, countries) ?? selected.country}</span> : <span>Worldwide</span>}</div></div>
            <div className="watch-body">
              <div className="watch-context"><div><span>NOW {mode === "radio" ? "LISTENING" : "WATCHING"}</span><h1 title={selected.name}>{selected.name}</h1></div><div><span className="watch-live"><i /> LIVE {modeInfo.singular.toUpperCase()}</span>{selected.languages.length > 0 && <small>{selected.languages.map((code) => languages[code] ?? code.toUpperCase()).join(" / ")}</small>}</div></div>
              <Player key={`${mode}-${selected.id}`} channel={selected} mode={mode} countryName={countryName(selected.country, countries)} favorite={isFavorite(selected)} onFavorite={() => saveFavorite(selected)} onShare={() => void share(selected)} onClose={closePlayer} />
              <div className="watch-footer"><p>Broadcasts are provided by their original broadcasters.<br /><span>Availability can change.</span></p><div className="watch-navigation"><button disabled={!previousChannel} onClick={() => previousChannel && chooseChannel(previousChannel)} aria-label="Previous channel"><Icon name="chevronLeft" size={18} /><span>Previous</span></button><button disabled={!nextChannel} onClick={() => nextChannel && chooseChannel(nextChannel)} aria-label="Next channel"><span>Next</span><Icon name="chevronRight" size={18} /></button></div></div>
            </div>
          </section>}
        </div>
        <aside className="sidebar" aria-label="Directory">
          <div className="sidebar-header">
            <button className="mobile-handle" aria-label={expanded ? "Collapse directory" : "Expand directory"} onClick={() => setExpanded(!expanded)}><span /></button>
            <div className="sidebar-title">
              {view !== "countries" && <button className="back-button" onClick={goBack} aria-label="Return to country list"><Icon name="chevronLeft" size={27} /></button>}
              <div><span className="directory-label">{directoryLabel}<i /></span><strong>{title}</strong>{view === "country" && country?.capital && <small>{country.capital}</small>}{view === "favorites" && <small>{favoriteChannels.length} saved</small>}</div>
              {view === "favorites" ? <button className="edit-button" onClick={() => setEditing(!editing)}>{editing ? "Done" : "Edit"}</button> : <div className="directory-clock"><time>{time}</time><small>{country ? "LOCAL TIME" : "UTC / LIVE"}</small></div>}
            </div>
          </div>

          <div className="directory-tools"><div><button className={view !== "favorites" ? "active" : ""} onClick={goBack}><Icon name="globe" size={16} />Countries</button><button className={view === "favorites" ? "active" : ""} onClick={showFavorites}><Icon name="star" size={16} />Favorites{favoriteChannels.length > 0 && <span>{favoriteChannels.length}</span>}</button></div><button className="directory-search" aria-label="Search directory" title="Search directory" onClick={() => { setSearchOpen(true); setExpanded(true); }}><Icon name="search" size={19} /></button></div>

          {searchOpen && <div className="search-panel"><div className="search-options">
            <div className="scope-control"><span>Search in</span><button onClick={() => setScopeOpen(!scopeOpen)} aria-expanded={scopeOpen}>{scope === "all" ? `All ${modeInfo.plural}` : view === "favorites" ? "Favorites" : view === "country" || view === "category" ? modeInfo.plural : "Countries"}<Icon name="chevronDown" size={16} /></button>
              {scopeOpen && <div className="scope-menu"><button onClick={() => { setScope("list"); setScopeOpen(false); }}>Current list</button><button onClick={() => { setScope("all"); setScopeOpen(false); }}>All {modeInfo.plural}</button></div>}
            </div>
            <button className="language-button" onClick={() => setLanguageOpen(true)}><Icon name="globe" size={18} />{language ? languages[language] ?? language : "Language"}</button>
          </div></div>}

          <div className="directory-summary"><span>{searchOpen ? (query ? "SEARCH RESULTS" : "FIND YOUR FREQUENCY") : inCountries ? "PICK A PLACE TO TUNE IN" : view === "favorites" ? "SAVED ON THIS DEVICE" : "TUNE IN & EXPLORE"}</span><span>{count}</span></div>
          <div className="sidebar-scroll">
            {(loading || allLoading) && <div className="list-status"><span className="spinner" /><span>Loading {modeInfo.plural.toLowerCase()}…</span></div>}
            {!loading && !allLoading && error && <div className="list-status error"><span>{error}</span><button onClick={() => setRefresh((value) => value + 1)}>Try again</button></div>}
            {inCountries && shownCountries.map((item) => <button key={item.code} className={`directory-row country-row ${country?.code === item.code ? "active" : ""}`} onClick={() => selectCountry(item)} aria-label={item.name}><span className="flag">{flag(item.code)}</span><span>{item.name}</span><Icon name="chevronRight" size={16} className="row-arrow" /></button>)}
            {!inCountries && shownChannels.map((channel) => <div className={`directory-row channel-row ${selected?.id === channel.id ? "playing" : ""}`} key={channel.id}><button className="channel-select" onClick={() => chooseChannel(channel)}><span className="channel-icon">{channel.country ? <span className="flag">{flag(channel.country)}</span> : <Icon name={mode === "radio" ? "radio" : mode === "webcam" ? "webcam" : "tv"} size={19} />}</span><span>{channel.name}</span>{channel.languages[0] && <span className="channel-language">{channel.languages[0].toUpperCase()}</span>}</button>{channel.geoBlocked && <Icon name="lock" size={16} className="lock-icon" />}{view === "favorites" && editing && <><button className="row-move move-up" title="Move up" onClick={() => moveFavorite(channel, -1)}><Icon name="chevronLeft" size={18} /></button><button className="row-move move-down" title="Move down" onClick={() => moveFavorite(channel, 1)}><Icon name="chevronLeft" size={18} /></button></>}<button className={`row-star ${isFavorite(channel) ? "is-favorite" : ""}`} title={isFavorite(channel) ? "Remove from Favorites" : "Add to Favorites"} aria-label={isFavorite(channel) ? "Remove from Favorites" : "Add to Favorites"} onClick={() => saveFavorite(channel)}><Icon name="star" size={19} fill={isFavorite(channel)} /></button></div>)}
            {!loading && !allLoading && !error && ((inCountries && !shownCountries.length) || (!inCountries && !shownChannels.length)) && <div className="list-status empty"><Icon name={view === "favorites" ? "star" : "search"} size={28} /><strong>{view === "favorites" ? "No favorites yet" : "No results found"}</strong><span>{view === "favorites" ? "Save channels or stations to find them here." : "Try a different search or choose another country."}</span>{view === "favorites" && <button onClick={goBack}>Explore the world</button>}</div>}
          </div>
          <div className="directory-footer"><span><i /> LIVE FROM EVERYWHERE.</span><span>01 — {String(countries.length).padStart(2, "0")}</span></div>
        </aside>
      </main>

      {drawer && <button className="drawer-overlay" aria-label="Close menu" onClick={() => setDrawer(false)} />}
      <nav className="navigation-drawer" aria-label="Main navigation" aria-hidden={!drawer}>
        <div className="drawer-brand"><span><Icon name="signal" size={23} /> FAME<span>LACK.</span></span><button aria-label="Close navigation" onClick={() => setDrawer(false)}><Icon name="close" size={22} /></button></div>
        <div className="drawer-intro"><span>THE GOOD KIND OF LOST.</span><strong>Find your<br /><em>frequency.</em></strong></div>
        <div className="drawer-top"><button onClick={() => openSection("about")}><Icon name="info" /><span>About</span></button><button onClick={showFavorites}><Icon name="star" /><span>Favorites</span></button><button onClick={random}><Icon name="shuffle" /><span>Random {modeInfo.singular}</span></button></div>
        <div className="drawer-categories"><p>Explore</p>{categoryList.map((item) => <button key={item} className={category === categoryKey(item) ? "active" : ""} onClick={() => selectCategory(item)}><Icon name={item.includes("News") ? "globe" : item === "Music" ? "audio" : item === "Sports" ? "tv" : "chevronRight"} size={19} /><span>{item}</span></button>)}</div>
        <div className="drawer-bottom"><button onClick={() => openSection("faq")}><Icon name="help" /><span>FAQ</span></button><button onClick={() => openSection("privacy")}><Icon name="lock" /><span>Privacy Policy</span></button><button onClick={() => openSection("feedback")}><Icon name="heart" /><span>Feedback</span></button></div>
      </nav>

      {section && <div className="section-overlay"><div className="section-content"><button className="section-close" onClick={() => setSection(null)} aria-label="Close section"><Icon name="close" size={29} /></button><div><h1>{sectionContent[section].title}</h1><p>{sectionContent[section].description}</p>{sectionContent[section].items?.map(([title, description]) => <article key={title}><h2>{title}</h2><p>{description}</p></article>)}</div></div></div>}

      {languageOpen && <div className="dialog-backdrop" onClick={() => setLanguageOpen(false)}><div className="language-dialog" onClick={(event) => event.stopPropagation()}><header><strong>Languages</strong><button onClick={() => setLanguageOpen(false)} aria-label="Close languages"><Icon name="close" size={22} /></button></header><input placeholder="Find a language" aria-label="Find a language" value={languageQuery} onChange={(event) => setLanguageQuery(event.target.value)} /><div>{Object.entries(languages).filter(([, name]) => name.toLowerCase().includes(languageQuery.toLowerCase())).sort((a,b) => a[1].localeCompare(b[1])).map(([code,name]) => <button key={code} className={language === code ? "active" : ""} onClick={() => setLanguage(code)}>{name}{language === code && <span>✓</span>}</button>)}</div><footer><button onClick={() => { setLanguage(""); setLanguageQuery(""); }}>Clear selection</button><button onClick={() => setLanguageOpen(false)}>Done</button></footer></div></div>}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
