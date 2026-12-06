'use client';
import {useEffect,useMemo,useState} from 'react';
import {Instagram,Users,Plus,ExternalLink,Check,Trash2,Upload,Target,ArrowRight,Search} from 'lucide-react';

export default function Home(){
 const [raw,setRaw]=useState('');
 const [queue,setQueue]=useState([]);
 const [done,setDone]=useState([]);
 const [query,setQuery]=useState('');
 const [notice,setNotice]=useState('Dodaj nazwy profili, aby zbudować kolejkę.');
 useEffect(()=>{try{setQueue(JSON.parse(localStorage.getItem('ig-follow-queue')||'[]'));setDone(JSON.parse(localStorage.getItem('ig-follow-done')||'[]'));}catch{}},[]);
 const save=(q,d)=>{setQueue(q);setDone(d);localStorage.setItem('ig-follow-queue',JSON.stringify(q));localStorage.setItem('ig-follow-done',JSON.stringify(d));};
 const add=()=>{const names=raw.split(/[\s,;]+/).map(x=>x.replace(/^@/,'').trim()).filter(x=>/^[a-zA-Z0-9._]{1,30}$/.test(x));const next=[...new Set([...queue,...done,...names])];save(next,done);setRaw('');setNotice('Dodano '+(next.length-queue.length)+' nowych profili do kolejki.');};
 const mark=(name)=>{save(queue.filter(x=>x!==name),[name,...done]);setNotice('@'+name+' oznaczono jako zaobserwowany.');};
 const current=queue[0];
 const filtered=useMemo(()=>queue.filter(x=>x.toLowerCase().includes(query.toLowerCase())),[queue,query]);
 const importFile=async(e)=>{const file=e.target.files?.[0];if(!file)return;const text=await file.text();setRaw(text);setNotice('Plik wczytany. Kliknij Dodaj do kolejki.');e.target.value='';};
 return <main className="shell"><header><div className="brand"><div className="logo"><Instagram/></div><div><b>InstaGrowth <span>AI</span></b><small>FOLLOW ASSISTANT</small></div></div><div className="pill"><i/> Tryb ręcznego zatwierdzania</div></header>
 <section className="hero"><div className="eyebrow"><Target size={15}/> POZYSKIWANIE ODBIORCÓW</div><h1>Buduj społeczność<br/><span>mądrzej i szybciej.</span></h1><p>Twórz kolejkę profili, otwieraj je po kolei i oznaczaj wykonane obserwacje. Ty decydujesz, kogo obserwujesz.</p></section>
 <div className="stats"><div><Users/><small>W kolejce</small><b>{queue.length}</b></div><div><Check/><small>Oznaczone jako Follow</small><b>{done.length}</b></div><div><Target/><small>Łącznie</small><b>{queue.length+done.length}</b></div></div>
 <div className="columns"><section className="panel"><div className="panelTitle"><div><h2>Dodaj profile</h2><p>Wklej nazwy użytkowników, po jednej w wierszu.</p></div><Plus/></div><textarea value={raw} onChange={e=>setRaw(e.target.value)} placeholder="@profil1&#10;profil2&#10;profil3"/><div className="actions"><label className="secondary file"><Upload size={16}/> Importuj TXT/CSV<input type="file" accept=".txt,.csv" onChange={importFile}/></label><button className="primary" onClick={add} disabled={!raw.trim()}>Dodaj do kolejki <ArrowRight size={16}/></button></div><div className="hint">Wskazówka: szukaj odbiorców przez hashtagi, lokalizacje i profile o podobnej tematyce. Dodawaj tylko konta, które rzeczywiście pasują do Twojej społeczności.</div></section>
 <section className="panel next"><div className="panelTitle"><div><h2>Następny profil</h2><p>Otwórz profil, sprawdź go i zdecyduj.</p></div><ExternalLink/></div>{current?<><div className="profile">@{current}</div><a className="primary open" href={'https://www.instagram.com/'+encodeURIComponent(current)+'/'} target="_blank" rel="noreferrer">Otwórz Instagram <ExternalLink size={16}/></a><button className="done" onClick={()=>mark(current)}><Check size={17}/> Oznacz jako zaobserwowany</button><button className="skip" onClick={()=>save(queue.slice(1).concat(current),done)}>Pomiń na później</button></>:<div className="empty">Kolejka jest pusta. Dodaj profile, aby rozpocząć.</div>}</section></div>
 <section className="panel list"><div className="panelTitle"><div><h2>Kolejka profili</h2><p>{queue.length} kont do sprawdzenia</p></div><div className="search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Szukaj…"/></div></div>{filtered.length?filtered.map((x,i)=><div className="item" key={x}><span className="num">{i+1}</span><b>@{x}</b><a href={'https://www.instagram.com/'+encodeURIComponent(x)+'/'} target="_blank" rel="noreferrer">Otwórz ↗</a><button aria-label="Usuń" onClick={()=>save(queue.filter(y=>y!==x),done)}><Trash2 size={16}/></button></div>):<div className="empty">Brak profili w kolejce.</div>}</section>
 {done.length>0&&<section className="panel list"><div className="panelTitle"><div><h2>Oznaczone jako wykonane</h2><p>{done.length} profili</p></div><button className="skip" onClick={()=>save([...queue,...done],[])}>Przywróć wszystkie do kolejki</button></div>{done.slice(0,20).map(x=><div className="item" key={x}><Check size={16} color="#6ee7b7"/><b>@{x}</b><a href={'https://www.instagram.com/'+encodeURIComponent(x)+'/'} target="_blank" rel="noreferrer">Profil ↗</a></div>)}</section>}
 <footer>{notice}<br/>InstaGrowth AI · Kolejka działa lokalnie w tej przeglądarce. Aplikacja nie loguje się na Instagram ani nie klika Follow automatycznie.</footer></main>
}
