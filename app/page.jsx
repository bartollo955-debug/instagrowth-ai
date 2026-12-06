'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Instagram, Upload, Users, UserMinus, UserPlus, ArrowLeftRight, Search, Download, ShieldCheck, LayoutDashboard, Settings, Sparkles, Bell } from 'lucide-react';

const clean = v => String(v || '').replace(/^@/, '').trim();
const key = v => clean(v).toLowerCase();
function usersFrom(json) {
  const rows = Array.isArray(json) ? json : (json?.relationships_following || json?.relationships_followers || []);
  return [...new Set(rows.map(x => x?.string_list_data?.[0]?.value || x?.title || x?.username).filter(Boolean).map(clean).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
}
export default function Home() {
  const [data,setData] = useState({followers:[],following:[],date:null});
  const [tab,setTab] = useState('home');
  const [search,setSearch] = useState('');
  const [message,setMessage] = useState('Zaimportuj archiwum ZIP z Instagrama, aby rozpocząć analizę.');
  const [busy,setBusy] = useState(false);
  const [diff,setDiff] = useState({newFollowers:[],lostFollowers:[],newFollowing:[],lostFollowing:[]});
  const [notifications,setNotifications] = useState(false);
  useEffect(()=>{try{const saved=localStorage.getItem('instagrowth-data');if(saved)setData(JSON.parse(saved));const changes=localStorage.getItem('instagrowth-diff');if(changes)setDiff(JSON.parse(changes));setNotifications(typeof Notification!=='undefined'&&Notification.permission==='granted');}catch{}},[]);
  const input = useRef(null);
  const followers = useMemo(()=>new Set(data.followers.map(key)),[data.followers]);
  const following = useMemo(()=>new Set(data.following.map(key)),[data.following]);
  const mutual = data.following.filter(x=>followers.has(key(x)));
  const noFollow = data.following.filter(x=>!followers.has(key(x)));
  const followYou = data.followers.filter(x=>!following.has(key(x)));
  const ready = !!data.date;
  const lists = {noFollow,mutual,followers:data.followers,following:data.following};
  const shown = (lists[tab] || []).filter(x=>key(x).includes(key(search)));
  async function importZip(file) {
    if(!file) return;
    setBusy(true); setMessage('Analizuję archiwum lokalnie…');
    try {
      const zip = await JSZip.loadAsync(file);
      const names = Object.keys(zip.files);
      const followerFiles = names.filter(x=>/(^|\/)followers(?:_\d+)?\.json$/i.test(x));
      const followingFile = names.find(x=>/(^|\/)following\.json$/i.test(x));
      if(!followerFiles.length || !followingFile) throw new Error('Nie znaleziono plików followers*.json i following.json. Pobierz eksport Instagrama w formacie JSON.');
      const [followerParts,g] = await Promise.all([
        Promise.all(followerFiles.map(path=>zip.file(path).async('string').then(JSON.parse))),
        zip.file(followingFile).async('string').then(JSON.parse)
      ]);
      const a=[...new Set(followerParts.flatMap(usersFrom))].sort((x,y)=>x.localeCompare(y));
      const b=usersFrom(g);
      if(!a.length && !b.length) throw new Error('Pliki nie zawierają list obserwujących.');
      const previous=JSON.parse(localStorage.getItem('instagrowth-data')||'null');
      const changes=previous?{newFollowers:a.filter(x=>!previous.followers.some(y=>key(y)===key(x))),lostFollowers:previous.followers.filter(x=>!a.some(y=>key(y)===key(x))),newFollowing:b.filter(x=>!previous.following.some(y=>key(y)===key(x))),lostFollowing:previous.following.filter(x=>!b.some(y=>key(y)===key(x)))}:{newFollowers:[],lostFollowers:[],newFollowing:[],lostFollowing:[]};
      const next={followers:a,following:b,date:new Date().toISOString()};
      setDiff(changes);localStorage.setItem('instagrowth-diff',JSON.stringify(changes));
      setData(next);localStorage.setItem('instagrowth-data',JSON.stringify(next));
      const count=changes.newFollowers.length+changes.lostFollowers.length;
      if(count&&typeof Notification!=='undefined'&&Notification.permission==='granted')new Notification('InstaGrowth AI',{body:'Zmiana followersów: +'+changes.newFollowers.length+' / -'+changes.lostFollowers.length});
      setTab('home');setMessage('Gotowe — wczytano '+a.length+' obserwujących i '+b.length+' obserwowanych.'+(previous?' Porównano z poprzednim importem.':' Kolejny import pokaże zmiany.'));
    } catch(e) { setMessage(e.message || 'Nie udało się odczytać archiwum.'); }
    finally { setBusy(false); if(input.current) input.current.value=''; }
  }
  function exportCsv() {
    const csv='\uFEFF'+[['username','status'],...noFollow.map(x=>[x,'Nie obserwuje Cię z powrotem'])].map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\n');
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})); const a=document.createElement('a'); a.href=url; a.download='instagrowth-analiza.csv'; a.click(); URL.revokeObjectURL(url);
  }
  const nav=[['home','Przegląd',LayoutDashboard],['noFollow','Nie obserwują',UserMinus],['mutual','Wzajemne',ArrowLeftRight],['followers','Obserwujący',Users],['following','Obserwowani',UserPlus]];
  return <main className="app">
    <aside className="sidebar"><div className="brand"><div className="brandIcon"><Instagram/></div><div><b>InstaGrowth <span>AI</span></b><small>PRIVATE ANALYTICS</small></div></div><p className="navLabel">MENU GŁÓWNE</p><nav>{nav.map(([id,label,Icon])=><button key={id} className={tab===id?'selected':''} onClick={()=>{setTab(id);setSearch('')}}><Icon size={18}/>{label}{id==='noFollow'&&ready&&<em>{noFollow.length}</em>}</button>)}</nav><div className="privacy"><ShieldCheck/><div><b>Twoje dane są prywatne</b><small>Analiza odbywa się w przeglądarce.</small></div></div><div className="version">INSTAGROWTH AI · 1.0.0</div></aside>
    <section className="main"><header><div className="mobileLogo"><Instagram/> InstaGrowth <span>AI</span></div><span>Workspace / <b>{nav.find(x=>x[0]===tab)?.[1] || 'Ustawienia'}</b></span><label><i/> Tryb prywatny</label></header><div className="content">
      {tab==='home'?<><div className="hero"><div><div className="eyebrow"><Sparkles size={14}/> TWÓJ PANEL INSTAGRAMA</div><h1>Witaj w <span>InstaGrowth AI</span></h1><p>Analizuj obserwujących, odkrywaj wzajemne relacje i kontroluj rozwój konta.</p></div><button className="primary" onClick={()=>input.current?.click()} disabled={busy}><Upload size={17}/>{busy?'Analizuję…':'Importuj archiwum'}</button></div><div className="notice">{message}</div><div className="stats">
        <Stat icon={Users} label="Obserwujący" value={ready?data.followers.length:'—'} color="purple"/><Stat icon={UserPlus} label="Obserwowani" value={ready?data.following.length:'—'} color="blue"/><Stat icon={ArrowLeftRight} label="Wzajemne" value={ready?mutual.length:'—'} color="green"/><Stat icon={UserMinus} label="Brak wzajemności" value={ready?noFollow.length:'—'} color="orange"/>
      </div>{!ready?<div className="empty"><div className="emptyIcon"><Upload size={32}/></div><h2>Zacznij od importu danych</h2><p>Wgraj archiwum ZIP pobrane z Instagrama. Odczytujemy wyłącznie listę obserwujących i obserwowanych.</p><button className="primary" onClick={()=>input.current?.click()}><Upload size={17}/> Wybierz plik ZIP</button><small>Obsługiwany format: Instagram ZIP · JSON</small></div>:<div className="panel"><h2>Podsumowanie analizy</h2><div className="summary"><span>Wzajemne obserwacje</span><b>{mutual.length}</b></div><div className="bar"><i style={{width:(data.following.length?mutual.length/data.following.length*100:0)+'%'}}/></div><div className="summary"><span>Nie obserwują Cię z powrotem</span><b>{noFollow.length}</b></div><div className="bar orange"><i style={{width:(data.following.length?noFollow.length/data.following.length*100:0)+'%'}}/></div><p className="muted">Ostatni import: {new Date(data.date).toLocaleString('pl-PL')}</p><button className="secondary" onClick={exportCsv}><Download size={16}/> Eksportuj listę CSV</button></div>}
      {ready&&<div className="panel"><div className="panelHead"><div><h2>Zmiany od poprzedniego importu</h2><p className="muted">Porównanie kolejnych eksportów</p></div><button className="secondary" onClick={async()=>{if(!('Notification' in window)){setMessage('Przeglądarka nie obsługuje powiadomień.');return;}const p=await Notification.requestPermission();setNotifications(p==='granted');setMessage(p==='granted'?'Powiadomienia włączone.':'Nie przyznano zgody na powiadomienia.');}}><Bell size={15}/>{notifications?'Powiadomienia włączone':'Włącz powiadomienia'}</button></div><div className="changeGrid"><div><b className="positive">+{diff.newFollowers.length}</b><small>Nowi obserwujący</small></div><div><b className="negative">−{diff.lostFollowers.length}</b><small>Utraceni obserwujący</small></div><div><b className="positive">+{diff.newFollowing.length}</b><small>Nowo obserwowani</small></div><div><b className="negative">−{diff.lostFollowing.length}</b><small>Przestani obserwowani</small></div></div><p className="muted">Zmiany wykrywane są przy kolejnym imporcie ZIP. Aplikacja nie monitoruje Instagrama w tle.</p></div>}
      {ready&&<div className="panel"><div className="eyebrow"><Sparkles size={14}/> AI GROWTH ASSISTANT</div><h2>Plan na rozwój konta</h2><div className="tip"><b>1. Uzupełnij profil</b><span>Dodaj wyraźne zdjęcie, krótkie bio i jasny temat profilu.</span></div><div className="tip"><b>2. Publikuj regularnie</b><span>Testuj rolki i karuzele; sprawdzaj, które treści zapisują odbiorcy.</span></div><div className="tip"><b>3. Buduj prawdziwe relacje</b><span>Odpowiadaj na komentarze i rozmawiaj z profilami z podobnej tematyki.</span></div><div className="tip"><b>4. Sprawdzaj wyniki</b><span>Porównuj kolejne eksporty i obserwuj wzrost followersów.</span></div></div>}
      </>:<><div className="pageTitle"><div className="eyebrow">ANALIZA KONTA</div><h1>{nav.find(x=>x[0]===tab)?.[1] || 'Ustawienia'}</h1><p>{tab==='noFollow'?'Konta, które obserwujesz, ale które nie obserwują Cię z powrotem.':'Lista kont z Twojego eksportu Instagrama.'}</p></div>{tab==='settings'?<div className="panel"><h2>Ustawienia prywatności</h2><p>Twoje listy są zapisywane lokalnie w tej przeglądarce. Nie wysyłamy ich na serwer.</p><button className="danger" onClick={()=>{localStorage.removeItem('instagrowth-data');setData({followers:[],following:[],date:null});setTab('home');setMessage('Dane usunięte z tej przeglądarki.')}}>Usuń zapisane dane</button></div>:!ready?<div className="empty"><h2>Najpierw zaimportuj dane</h2><button className="primary" onClick={()=>input.current?.click()}>Importuj ZIP</button></div>:<div className="panel"><div className="tools"><div className="search"><Search size={17}/><input placeholder="Szukaj nazwy użytkownika…" value={search} onChange={e=>setSearch(e.target.value)}/></div><span>{shown.length} wyników</span>{tab==='noFollow'&&<button className="secondary" onClick={exportCsv}><Download size={15}/> CSV</button>}</div>{shown.length?shown.map(u=><div className="user" key={u}><div className="avatar">{u[0]?.toUpperCase()}</div><b>@{u}</b><a href={'https://www.instagram.com/'+encodeURIComponent(u)+'/'} target="_blank" rel="noreferrer">Otwórz profil ↗</a></div>):<p className="muted">Brak pasujących kont.</p>}</div>}</>}
      <footer>InstaGrowth AI · Niezależne narzędzie, niepowiązane z Instagram ani Meta.</footer></div></section><input ref={input} hidden type="file" accept=".zip,application/zip" onChange={e=>importZip(e.target.files?.[0])}/>
  </main>;
}
function Stat({icon:Icon,label,value,color}) { return <div className="stat"><div className={'statIcon '+color}><Icon size={19}/></div><div className="statLabel">{label}</div><div className="statValue">{value}</div><small>Aktualne dane z eksportu</small></div>; }
