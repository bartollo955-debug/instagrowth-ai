'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { cleanUsername, findInstagramFiles, norm, parseInstagramJson, uniqueSorted } from '../lib/instagram.mjs';
import {
  Activity, ArrowDownToLine, ArrowLeftRight, BarChart3, Check, ChevronRight,
  CircleHelp, FileArchive, FileUp, Instagram, LayoutDashboard, LockKeyhole,
  Search, Settings2, Sparkles, TrendingUp, Users, UserMinus, UserPlus, X,
  UserRoundPlus, Trash2, ExternalLink, ClipboardPaste, RefreshCw
} from 'lucide-react';

const STORE = 'instagrowth-v2';
const LEGACY_STORE = 'instagrowth-v1';
const CANDIDATES_STORE = 'instagrowth-candidates-v1';
const emptyData = { followers: [], following: [], updatedAt: null, history: [] };
function downloadCsv(filename, rows) {
  const csv = '\uFEFF' + rows.map(row => row.map(value => `"${String(value ?? '').replaceAll('"', '""')}"`).join(';')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function instagramUrl(username) {
  return `https://www.instagram.com/${encodeURIComponent(cleanUsername(username))}/`;
}

export default function Home() {
  const [data, setData] = useState(emptyData);
  const [candidates, setCandidates] = useState([]);
  const [tab, setTab] = useState('overview');
  const [query, setQuery] = useState('');
  const [candidateInput, setCandidateInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeType, setNoticeType] = useState('success');
  const [drag, setDrag] = useState(false);
  const fileRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE) || localStorage.getItem(LEGACY_STORE);
      if (saved) {
        const parsed = JSON.parse(saved);
        setData({ ...emptyData, ...parsed, followers: Array.isArray(parsed.followers) ? parsed.followers : [], following: Array.isArray(parsed.following) ? parsed.following : [], history: Array.isArray(parsed.history) ? parsed.history : [] });
      }
      const savedCandidates = localStorage.getItem(CANDIDATES_STORE);
      if (savedCandidates) {
        const parsed = JSON.parse(savedCandidates);
        if (Array.isArray(parsed)) setCandidates(parsed.filter(item => item && typeof item.username === 'string'));
      }
    } catch {
      setNoticeType('error');
      setNotice('Nie udało się odczytać części zapisanych danych. Możesz zaimportować archiwum ponownie.');
    }
  }, []);

  useEffect(() => {
    if (data.updatedAt) localStorage.setItem(STORE, JSON.stringify(data));
  }, [data]);
  useEffect(() => { localStorage.setItem(CANDIDATES_STORE, JSON.stringify(candidates)); }, [candidates]);

  const followerSet = useMemo(() => new Set(data.followers.map(norm)), [data.followers]);
  const followingSet = useMemo(() => new Set(data.following.map(norm)), [data.following]);
  const notFollowing = useMemo(() => data.following.filter(username => !followerSet.has(norm(username))), [data.following, followerSet]);
  const mutual = useMemo(() => data.following.filter(username => followerSet.has(norm(username))), [data.following, followerSet]);
  const dontFollowBack = useMemo(() => data.followers.filter(username => !followingSet.has(norm(username))), [data.followers, followingSet]);
  const ready = Boolean(data.updatedAt);
  const nav = [
    ['overview', 'Przegląd', LayoutDashboard],
    ['notFollowing', 'Nie obserwują', UserMinus],
    ['mutual', 'Wzajemne', ArrowLeftRight],
    ['followers', 'Obserwujący', Users],
    ['following', 'Obserwowani', UserPlus],
    ['candidates', 'Kandydaci', UserRoundPlus]
  ];

  const lists = { notFollowing, mutual, followers: data.followers, following: data.following, dontFollowBack };
  const currentList = lists[tab] || [];
  const filtered = currentList.filter(username => norm(username).includes(norm(query)));
  const filteredCandidates = candidates.filter(item => norm(item.username).includes(norm(query)) || String(item.note || '').toLowerCase().includes(query.toLowerCase()));

  function notify(message, type = 'success') {
    setNotice(message);
    setNoticeType(type);
  }

  async function importArchive(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.zip')) {
      notify('Wybierz archiwum ZIP pobrane z Instagrama.', 'error');
      return;
    }
    setBusy(true);
    notify('Analizuję archiwum Instagrama…');
    try {
      const zip = await JSZip.loadAsync(file);
      const { followers: followerFiles, following: followingFiles } = findInstagramFiles(zip.files);
      if (!followerFiles.length || !followingFiles.length) {
        throw new Error('Nie znalazłem plików followers_1.json (lub followers.json) i following.json. Pobierz eksport Instagrama w formacie JSON.');
      }
      const followerChunks = await Promise.all(followerFiles.map(async path => parseInstagramJson(JSON.parse(await zip.file(path).async('string')))));
      const followingChunks = await Promise.all(followingFiles.map(async path => parseInstagramJson(JSON.parse(await zip.file(path).async('string')))));
      const followers = uniqueSorted(followerChunks.flat());
      const following = uniqueSorted(followingChunks.flat());
      if (!followers.length && !following.length) throw new Error('Pliki znaleziono, ale nie zawierają rozpoznawalnych nazw użytkowników.');
      const stamp = new Date().toISOString();
      setData(previous => ({
        followers, following, updatedAt: stamp,
        history: [{ date: stamp, followers: followers.length, following: following.length }, ...(previous.history || [])].slice(0, 12)
      }));
      setTab('overview');
      setQuery('');
      notify(`Gotowe! Wczytano ${followers.length} obserwujących i ${following.length} obserwowanych z ${followerFiles.length} plików obserwujących.`);
    } catch (error) {
      notify(error?.message || 'Nie udało się odczytać archiwum ZIP.', 'error');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function exportList(list, filename, status) {
    downloadCsv(filename, [['username', 'status'], ...list.map(username => [username, status])]);
    notify(`Przygotowano plik ${filename}.`);
  }

  function exportCandidates() {
    downloadCsv('instagrowth-kandydaci.csv', [['username', 'status', 'notatka', 'dodano'], ...candidates.map(item => [item.username, item.status, item.note || '', item.addedAt || ''])]);
    notify('Wyeksportowano listę kandydatów do CSV.');
  }

  function addCandidates() {
    const names = candidateInput.split(/[\s,;]+/).map(cleanUsername).filter(Boolean);
    if (!names.length) {
      notify('Wpisz przynajmniej jedną nazwę użytkownika.', 'error');
      return;
    }
    const existing = new Set(candidates.map(item => norm(item.username)));
    const added = [];
    for (const username of uniqueSorted(names)) {
      const key = norm(username);
      if (!/^[a-z0-9._]{1,30}$/i.test(username) || existing.has(key)) continue;
      existing.add(key);
      added.push({ id: `${key}-${Date.now()}-${added.length}`, username, status: 'Do sprawdzenia', note: '', addedAt: new Date().toISOString() });
    }
    if (added.length) {
      setCandidates(previous => [...added, ...previous]);
      notify(`Dodano ${added.length} nowych profili${names.length > added.length ? `; pominięto ${names.length - added.length} duplikatów lub nieprawidłowych nazw` : ''}.`);
      setCandidateInput('');
    } else {
      notify('Nie dodano profili. Sprawdź nazwy lub usuń istniejące duplikaty.', 'error');
    }
  }

  function updateCandidate(id, patch) {
    setCandidates(previous => previous.map(item => item.id === id ? { ...item, ...patch } : item));
  }

  function removeCandidate(id) {
    setCandidates(previous => previous.filter(item => item.id !== id));
  }

  function clearData() {
    if (window.confirm('Usunąć zapisane listy obserwujących, obserwowanych, kandydatów i historię z tej przeglądarki?')) {
      localStorage.removeItem(STORE);
      localStorage.removeItem(CANDIDATES_STORE);
      setData(emptyData);
      setCandidates([]);
      notify('Wszystkie dane zostały usunięte z tej przeglądarki.');
    }
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    setDrag(false);
    const file = event.dataTransfer.files?.[0];
    if (file) importArchive(file);
  }

  const activeLabel = nav.find(item => item[0] === tab)?.[1] || 'Ustawienia';

  return (
    <main className="shell" onDragEnter={event => { event.preventDefault(); setDrag(true); }} onDragOver={event => event.preventDefault()} onDrop={handleDrop}>
      <aside className="sidebar">
        <div className="brand"><div className="brandIcon"><Instagram size={22} /></div><div><b>InstaGrowth <span>AI</span></b><small>PRIVATE ANALYTICS</small></div></div>
        <div className="sideLabel">MENU GŁÓWNE</div>
        <nav>{nav.map(([id, label, Icon]) => <button key={id} className={'navItem ' + (tab === id ? 'active' : '')} onClick={() => { setTab(id); setQuery(''); }}><Icon size={18} />{label}{id === 'notFollowing' && ready && <em>{notFollowing.length}</em>}{id === 'candidates' && candidates.length > 0 && <em>{candidates.length}</em>}</button>)}</nav>
        <div className="sideBottom"><div className="privacy"><LockKeyhole size={17} /><div><b>Twoje dane są prywatne</b><small>Analiza odbywa się w przeglądarce.</small></div></div><button className={'navItem ' + (tab === 'settings' ? 'active' : '')} onClick={() => setTab('settings')}><Settings2 size={18} />Ustawienia</button><div className="version">INSTAGROWTH AI · 2.0.0</div></div>
      </aside>

      <section className="mainArea">
        <header className="topbar"><div className="mobileBrand"><Instagram size={20} /> InstaGrowth <span>AI</span></div><div className="crumb">Workspace <ChevronRight size={14} /> <b>{activeLabel}</b></div><div className="topRight"><span className="statusDot" /> Tryb prywatny</div></header>
        <div className="content">
          {notice && <div className={'notice ' + (noticeType === 'error' ? 'noticeError' : '')}><Check size={16} />{notice}<button onClick={() => setNotice('')} aria-label="Zamknij komunikat"><X size={15} /></button></div>}

          {tab === 'overview' && <>
            <div className="welcome"><div><div className="eyebrow"><Sparkles size={14} /> TWÓJ PANEL INSTAGRAMA</div><h1>Witaj w <span>InstaGrowth AI</span></h1><p>Analizuj obserwujących, odkrywaj wzajemne relacje i porządkuj listę potencjalnych profili.</p></div><button className="primary" onClick={() => fileRef.current?.click()} disabled={busy}><FileUp size={17} />{busy ? 'Analizuję…' : 'Importuj archiwum'}</button></div>
            <div className="statsGrid">
              <Stat icon={Users} label="Obserwujący" value={ready ? data.followers.length : '—'} color="purple" sub="Konta, które Cię obserwują" />
              <Stat icon={UserPlus} label="Obserwowani" value={ready ? data.following.length : '—'} color="blue" sub="Konta, które obserwujesz" />
              <Stat icon={ArrowLeftRight} label="Wzajemne" value={ready ? mutual.length : '—'} color="green" sub="Obserwujecie się nawzajem" />
              <Stat icon={UserMinus} label="Brak wzajemności" value={ready ? notFollowing.length : '—'} color="orange" sub="Nie obserwują Cię z powrotem" />
            </div>
            {!ready ? <div className="emptyHero"><div className="uploadArt"><FileArchive size={34} /><Sparkles className="spark" size={17} /></div><h2>Zacznij od importu danych</h2><p>Wgraj archiwum ZIP pobrane z Instagrama. Obsługujemy podzielone pliki obserwujących. Analiza odbywa się lokalnie w przeglądarce.</p><button className="primary" onClick={() => fileRef.current?.click()} disabled={busy}><FileUp size={17} /> Wybierz plik ZIP</button><small>Obsługiwany format: archiwum Instagram ZIP · JSON</small></div> : <div className="lowerGrid">
              <div className="panel"><div className="panelHead"><div><h3>Analiza relacji</h3><p>Podsumowanie Twojej sieci</p></div><BarChart3 size={19} /></div><div className="relationRow"><span>Wzajemne obserwacje</span><b>{mutual.length}</b></div><div className="progress"><i style={{ width: `${data.following.length ? mutual.length / data.following.length * 100 : 0}%` }} /></div><div className="relationRow muted"><span>Nie obserwują Cię z powrotem</span><b>{notFollowing.length}</b></div><div className="progress orange"><i style={{ width: `${data.following.length ? notFollowing.length / data.following.length * 100 : 0}%` }} /></div><div className="panelFoot">Ostatni import: {new Date(data.updatedAt).toLocaleString('pl-PL')}</div></div>
              <div className="panel quickPanel"><div className="panelHead"><div><h3>Szybkie działania</h3><p>Przejdź do analizy</p></div><TrendingUp size={19} /></div><button onClick={() => setTab('notFollowing')}><UserMinus size={17} /> Zobacz brak wzajemności <ChevronRight size={16} /></button><button onClick={() => exportList(notFollowing, 'instagrowth-nie-obserwuja.csv', 'Nie obserwuje Cię z powrotem')}><ArrowDownToLine size={17} /> Eksportuj listę CSV <ChevronRight size={16} /></button><button onClick={() => setTab('candidates')}><UserRoundPlus size={17} /> Zarządzaj kandydatami <ChevronRight size={16} /></button><button onClick={() => fileRef.current?.click()}><RefreshCw size={17} /> Zaktualizuj dane <ChevronRight size={16} /></button></div>
            </div>}
            {ready && <div className="panel historyPanel"><div className="panelHead"><div><h3>Historia importów</h3><p>Ostatnie zapisane migawki danych</p></div><Activity size={19} /></div>{data.history.length ? <div className="historyList">{data.history.slice(0, 5).map((item, index) => <div className="historyItem" key={`${item.date}-${index}`}><span>{new Date(item.date).toLocaleString('pl-PL')}</span><b>{item.followers} obserwujących</b><small>{item.following} obserwowanych</small></div>)}</div> : <p className="mutedText">Historia pojawi się po kolejnych importach.</p>}</div>}
          </>}

          {tab !== 'overview' && tab !== 'settings' && tab !== 'candidates' && <>
            <div className="pageTitle"><div className="eyebrow">ANALIZA KONTA</div><h1>{activeLabel}</h1><p>{tab === 'notFollowing' ? 'Konta, które obserwujesz, ale które nie obserwują Cię z powrotem.' : tab === 'mutual' ? 'Konta, z którymi macie wzajemną obserwację.' : tab === 'followers' ? 'Wszystkie konta obserwujące Twój profil.' : 'Wszystkie konta, które obserwujesz.'}</p></div>
            {!ready ? <div className="emptySmall"><FileArchive size={30} /><h3>Najpierw zaimportuj dane</h3><p>Wgraj archiwum ZIP z Instagrama, aby zobaczyć listę.</p><button className="primary" onClick={() => fileRef.current?.click()}><FileUp size={16} /> Importuj ZIP</button></div> : <div className="panel tablePanel"><div className="tableTools"><div className="searchBox"><Search size={17} /><input placeholder="Szukaj nazwy użytkownika…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button onClick={() => setQuery('')} aria-label="Wyczyść wyszukiwanie"><X size={14} /></button>}</div><div className="tableActions"><span>{filtered.length} wyników</span><button className="outline" onClick={() => exportList(filtered, `instagrowth-${tab}.csv`, activeLabel)}><ArrowDownToLine size={15} /> CSV</button></div></div>{filtered.length ? <div className="userList">{filtered.map(username => <UserRow key={norm(username)} username={username} tag={tab === 'notFollowing' ? 'Brak wzajemności' : tab === 'mutual' ? 'Wzajemnie' : tab === 'followers' ? 'Obserwuje Cię' : 'Obserwujesz'} onAdd={() => { if (!candidates.some(item => norm(item.username) === norm(username))) setCandidates(previous => [{ id: `${norm(username)}-${Date.now()}`, username, status: 'Do sprawdzenia', note: '', addedAt: new Date().toISOString() }, ...previous]); notify(`Dodano @${username} do kandydatów.`); }} />)}</div> : <div className="noResults">{query ? 'Nie znaleziono pasujących kont.' : 'Brak kont na tej liście.'}</div>}</div>}
          </>}

          {tab === 'candidates' && <>
            <div className="pageTitle"><div className="eyebrow">LISTA PROFILI</div><h1>Kandydaci</h1><p>Zbieraj profile do sprawdzenia i porządkuj je przed ręcznym otwarciem na Instagramie.</p></div>
            <div className="panel candidateAddPanel"><div className="candidateAddHead"><div><h3>Dodaj profile</h3><p>Wpisz nazwy oddzielone spacją, przecinkiem lub średnikiem.</p></div><ClipboardPaste size={20} /></div><textarea ref={inputRef} value={candidateInput} onChange={event => setCandidateInput(event.target.value)} placeholder="np. profil_1, profil_2, @profil_3" rows={3} /><div className="candidateAddActions"><span>{candidateInput.split(/[\s,;]+/).filter(Boolean).length} wpisów</span><button className="primary" onClick={addCandidates}><UserRoundPlus size={16} /> Dodaj do listy</button></div></div>
            <div className="panel tablePanel candidateTable"><div className="tableTools"><div className="searchBox"><Search size={17} /><input placeholder="Szukaj kandydatów…" value={query} onChange={event => setQuery(event.target.value)} />{query && <button onClick={() => setQuery('')} aria-label="Wyczyść wyszukiwanie"><X size={14} /></button>}</div><div className="tableActions"><span>{filteredCandidates.length} / {candidates.length}</span><button className="outline" onClick={exportCandidates} disabled={!candidates.length}><ArrowDownToLine size={15} /> CSV</button></div></div>
              {filteredCandidates.length ? <div className="candidateList">{filteredCandidates.map(item => <div className="candidateRow" key={item.id}><div className="avatar">{item.username.slice(0, 1).toUpperCase()}</div><div className="candidateIdentity"><b>@{item.username}</b><small>Dodano: {item.addedAt ? new Date(item.addedAt).toLocaleDateString('pl-PL') : '—'}</small><input aria-label={`Notatka dla ${item.username}`} value={item.note || ''} onChange={event => updateCandidate(item.id, { note: event.target.value })} placeholder="Dodaj notatkę…" /></div><select aria-label={`Status ${item.username}`} value={item.status} onChange={event => updateCandidate(item.id, { status: event.target.value })}><option>Do sprawdzenia</option><option>Sprawdzony</option><option>Obserwowany</option><option>Nieaktualny</option></select><a className="profileIcon" href={instagramUrl(item.username)} target="_blank" rel="noreferrer" aria-label={`Otwórz profil ${item.username}`} title="Otwórz profil na Instagramie"><ExternalLink size={17} /></a><button className="iconDanger" onClick={() => removeCandidate(item.id)} aria-label={`Usuń ${item.username}`} title="Usuń z listy"><Trash2 size={17} /></button></div>)}</div> : <div className="noResults">{candidates.length ? 'Nie znaleziono pasujących profili.' : 'Lista jest pusta. Dodaj nazwy profili powyżej.'}</div>}
            </div>
          </>}

          {tab === 'settings' && <><div className="pageTitle"><div className="eyebrow">KONFIGURACJA</div><h1>Ustawienia</h1><p>Zarządzaj danymi zapisanymi w tej przeglądarce.</p></div><div className="panel settingsPanel"><div><h3>Prywatność danych</h3><p>Archiwum ZIP jest analizowane lokalnie. Listy, kandydaci i historia są przechowywane w pamięci tej przeglądarki i nie są wysyłane do serwera aplikacji.</p></div><LockKeyhole size={20} /></div><div className="panel settingsPanel"><div><h3>Eksport i kopia danych</h3><p>Możesz eksportować listy do CSV. Aby zachować pełną kopię, zachowaj również oryginalne archiwum Instagrama.</p></div><button className="outline" onClick={exportCandidates} disabled={!candidates.length}><ArrowDownToLine size={15} /> Kandydaci CSV</button></div><div className="panel settingsPanel"><div><h3>O aplikacji</h3><p>InstaGrowth AI · wersja 2.0.0 · Prywatny analizator danych Instagrama. Nie jest powiązany z Meta.</p></div><CircleHelp size={20} /></div><div className="panel settingsPanel"><div><h3>Usuń dane lokalne</h3><p>Usuwa zaimportowane listy, kandydatów i historię z tej przeglądarki.</p></div><button className="danger" onClick={clearData}><Trash2 size={16} /> Usuń wszystkie dane</button></div></>}

          <footer>InstaGrowth AI <span>•</span> Niezależne narzędzie analityczne. Nie jest powiązane z Instagram ani Meta.</footer>
        </div>
      </section>

      <input ref={fileRef} type="file" accept=".zip,application/zip" hidden onChange={event => importArchive(event.target.files?.[0])} />
      {drag && <div className="dropOverlay" onDragLeave={event => { if (event.currentTarget === event.target) setDrag(false); }} onDragOver={event => event.preventDefault()} onDrop={handleDrop}><div><FileArchive size={42} /><h2>Upuść archiwum ZIP</h2><p>Puść plik, aby rozpocząć import</p></div></div>}
    </main>
  );
}

function UserRow({ username, tag, onAdd }) {
  return <div className="userRow"><div className="avatar">{username.slice(0, 1).toUpperCase()}</div><div className="username"><b>@{username}</b><small>Instagram</small></div><span className="tag">{tag}</span><button className="addCandidateMini" onClick={onAdd} title="Dodaj do kandydatów"><UserRoundPlus size={15} /> Dodaj</button><a href={instagramUrl(username)} target="_blank" rel="noreferrer" className="openProfile">Profil <ChevronRight size={14} /></a></div>;
}

function Stat({ icon: Icon, label, value, color, sub }) {
  return <div className="statCard"><div className={'statIcon ' + color}><Icon size={19} /></div><div className="statLabel">{label}</div><div className="statValue">{value}</div><div className="statSub">{sub}</div></div>;
}
