"use client";
import {useState,useEffect} from "react";
import {Search, Moon, Sun, X, PenLine, Menu, Plus, BookOpen, Check} from "lucide-react";
import {essays, type Entry} from "./essays";

const plates:Record<string,string>={folio:"An open book beneath a radiant sun",hermes:"Hermes in a winged cap",goat:"A goat in the thorns beneath a crescent moon",pan:"Pan playing his pipes beneath a tree",pillars:"Two pillars framing the light",abyss:"A solitary figure at the edge of the abyss",sea:"An eclipse over the Atlantic and Cape cliffs",cup:"A silver cup beneath the stars",eye:"An eye enclosed by lunar orbits",towers:"Four towers under a full moon",head:"A night sky within a human profile",book:"A quill and an open grimoire",root:"A flowering plant with its roots exposed",wave:"A wave breaking beneath the stars",mountain:"A solitary figure among mountains"};
function Seal(){
 return <svg viewBox="-36 -36 72 72" className="seal" aria-hidden="true" fill="none" stroke="currentColor">
 {Array.from({length:40},(_,i)=><path key={i} transform={'rotate('+i*9+')'} d={i%5===0?"M0 -15L0 -35M-2 -17L0 -32L2 -17":i%2?"M0 -17L0 -25":"M0 -16L0 -29"}/>)}
 <circle r="14"/><circle r="11"/><path d="M-10 0Q0 -10 10 0Q0 10 -10 0Z"/><circle r="3.9" fill="currentColor"/></svg>
}
function Meta({item}:{item:Entry}){return <div className="meta">{item.topic}<span>✦</span>{Math.ceil(item.body.split(/\s+/).length/195)} min read</div>}
function Art({item}:{item:Entry}){return <img src={'/'+item.art+'.webp'} alt={plates[item.art]} />}

function Editor({item,save}:{item:Entry,save:(item:Entry)=>void}){
 const [value,set]=useState(item);
 const [error,message]=useState("");
 const [busy,working]=useState(false);
 const field=(name:keyof Entry)=>({value:String(value[name]),onChange:(ev:React.ChangeEvent<HTMLInputElement|HTMLTextAreaElement>)=>set({...value,[name]:ev.target.value})});
 async function submit(draft:boolean){
   if(!value.title.trim()||!value.body.trim()||!value.topic.trim()||!value.date){message("Add a title, subject, date and some text.");return}
   working(true);message("");
   try{
     const response=await fetch("/api/entries",{method:"POST",headers:{"Content-Type":"application/json","X-Journal-Editor":"1"},body:JSON.stringify({...value,draft,excerpt:value.excerpt.trim()||value.body.slice(0,175)})});
     if(!response.ok)throw Error(response.status===409?"A newer version exists. Copy your edits before reloading.":"Couldn’t save. Check the fields and try again.");
     save(await response.json());
   }catch(e){message(e instanceof Error?e.message:"Couldn’t save this entry.");working(false)}
 }
 return <section className="narrow editor"><h1>{value.title||"New entry"}</h1>
 <label>Title<input maxLength={160} {...field("title")}/></label><div className="pair"><label>Subject<input maxLength={60} {...field("topic")}/></label><label>Entry date<input type="date" {...field("date")}/></label></div>
 <label>Introduction<textarea rows={2} maxLength={600} {...field("excerpt")}/></label>
 <fieldset><legend>Illustration</legend>{Object.keys(plates).map(key=><button key={key} aria-pressed={key===value.art} onClick={()=>set({...value,art:key})}><Art item={{...value,art:key}}/>{value.art===key&&<Check size={18}/>}</button>)}</fieldset>
 <label>Essay<textarea rows={16} maxLength={120000} {...field("body")}/></label><label>Source note<textarea rows={2} maxLength={2000} {...field("note")}/></label>
 {error&&<p role="alert">{error}</p>}
 <div className="actions"><button disabled={busy} className="solid" onClick={()=>submit(false)}>{item.draft?"Publish entry":"Save changes"}</button><button disabled={busy} onClick={()=>submit(true)}>{item.draft?"Save draft":"Move to drafts"}</button></div>
 </section>
}
function fresh():Entry{return {id:crypto.randomUUID(),title:"",topic:"",date:new Date().toLocaleDateString("sv-SE",{timeZone:"Africa/Johannesburg"}),art:"sea",draft:true,excerpt:"",body:"",note:"",revision:0}}
export default function Journal(){
 const [items,setItems]=useState(essays);
 const [route,go]=useState("journal");
 const [mode,dark]=useState(false);
 const [open,menu]=useState(false);
 const [query,search]=useState("");
 const [subject,filter]=useState("");
 const [failed,fail]=useState(false);
 const [loaded,ready]=useState(false);
 useEffect(()=>{
  const navigate=()=>{go(location.hash.slice(1)||"journal");menu(false);filter("");search("");window.scrollTo(0,0)};
  navigate();window.addEventListener("hashchange",navigate);
  dark(localStorage.getItem("cup-mode")==="dark");
  fetch("/api/entries",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error();return r.json() as Promise<Entry[]>}).then((rows:Entry[])=>{
   setItems([...rows,...essays.filter(post=>!rows.some(row=>row.id===post.id))]);
  }).catch(()=>fail(true)).finally(()=>ready(true));
  return ()=>window.removeEventListener("hashchange",navigate)
 },[]);
 const sorted=[...items].sort((a,b)=>b.date.localeCompare(a.date)||essays.findIndex(e=>e.id===a.id)-essays.findIndex(e=>e.id===b.id));
 const posted=sorted.filter(i=>!i.draft);
 const [lead,...others]=posted;
 const [view,id]=route.split("/");
 const current=items.find(i=>i.id===id);
 const next=posted[(posted.findIndex(i=>i.id===id)+1)%posted.length];
 const studio=view==="studio";
 const filtered=(studio?sorted:posted).filter(i=>(!subject||subject===i.topic)&&[i.title,i.topic,i.excerpt,i.body,i.note].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
 const edit=(item:Entry)=>{setItems(prev=>[item,...prev.filter(p=>p.id!==item.id)]);location.hash=item.draft?"studio":"read/"+item.id};
 return <div className={mode?"paper dark":"paper"}>
 <div className="wrap"><header>
 <a className="brand" href="#journal"><Seal/>The Open Cup</a>
 <nav className={open?"opened":""}>{["Journal","Archive","About"].map(name=><a key={name} aria-current={view===name.toLowerCase()?"page":undefined} onClick={()=>menu(false)} href={"#"+name.toLowerCase()}>{name}</a>)}</nav>
 <div className="tools"><a href="#search" aria-label="Search journal"><Search/></a><button aria-label="Toggle colour scheme" onClick={()=>{localStorage.setItem("cup-mode",mode?"light":"dark");dark(!mode)}}>{mode?<Sun/>:<Moon/>}</button><button className="hamburger" aria-label="Menu" aria-expanded={open} onClick={()=>menu(!open)}>{open?<X/>:<Menu/>}</button></div>
 </header>
 {failed&&<p role="alert">Saved changes could not be loaded. <button onClick={()=>location.reload()}>Try again</button></p>}
 <main>
 {view==="journal"&&lead&&<>
 <section className="hero"><div className="intro">
 <div className="kicker"><span>✦</span> Featured essay</div>
 <h1><a href={"#read/"+lead.id}>{lead.title==="Under Probation"?<>Under <br/><i>Probation</i></>:lead.title==="A Glint in the Aethyr"?<>A Glint in <br/>the <i>Aethyr</i></>:lead.title}</a></h1>
 <p>{lead.excerpt}</p>
 <a className="read" href={"#read/"+lead.id}>Read essay <BookOpen size={18} strokeWidth={1.45}/></a>
 </div><a className="plate" href={"#read/"+lead.id}><Art item={lead}/></a></section>
 {others.length>0&&<section><div className="divider"><h2>Recent writings</h2><span/><b>✦</b><span/><a href="#archive">View archive</a></div>
 <div className="grid">{others.map(item=><a className="card" key={item.id} href={"#read/"+item.id}><div><Art item={item}/></div><Meta item={item}/><h3>{item.title}</h3><p>{item.excerpt}</p></a>)}</div></section>}</>}
 {view==="journal"&&!lead&&<p className="empty"><a href="#studio">Open the writing desk to publish an entry.</a></p>}
 {["archive","search","studio"].includes(view)&&<section className="archive">
 <div className="row"><h1>{studio?"Writing desk":view==="search"?"Search":"Archive"}</h1>{studio?<a className="solid" href="#new"><Plus size={18}/>New entry</a>:<a href="#journal" aria-label="Close"><X/></a>}</div>
 <label className="search"><Search/><input autoFocus={view==="search"} type="search" value={query} placeholder="Search the journal" onChange={ev=>search(ev.target.value)}/></label>
 <div className="filters">{["",...new Set((studio?sorted:posted).map(p=>p.topic))].map(s=><button key={s} aria-pressed={subject===s} onClick={()=>filter(s)}>{s||"All"}</button>)}</div>
 {filtered.map(item=><a key={item.id} href={(studio?"#edit/":"#read/")+item.id} className="listing"><Art item={item}/><div><Meta item={item}/><h3>{item.title}</h3></div><small>{item.draft?"Draft":item.date.slice(0,4)}</small></a>)}
 {!filtered.length&&<p className="empty">No entries found. <button onClick={()=>{filter("");search("")}}>Clear search</button></p>}</section>}
 {view==="about"&&<section className="narrow about"><div className="kicker">About the journal</div><h1>Zayne Rodel</h1>
 <p>In March 2025 I was sitting for twenty minutes at a time and asking how I might unify Zayne with my essence. I’m Zayne. I live in Cape Town. I have a few questions for the man who wrote that down.</p>
 <p>I keep a magical record. Very little of it was written with a reader in mind, and some of it is so abbreviated that I’ve succeeded in excluding myself. These essays are an opportunity to go back over the particulars at greater leisure.</p>
 <p>The Open Cup is the name I gave a working towards Knowledge and Conversation of the Holy Guardian Angel. I write about my practice in the A∴A∴ and outside it. Some days I’m interested in what happened during a Call. On others I’m still trying to decide what I meant by a word I used quite confidently when I wrote it down.</p>
 <p>Every so often I’ll ask you to suppose something. You’re quite welcome to change the circumstances. I’m generally trying to find out which of them my conclusion depends upon.</p><a className="read" href="#archive">Browse the archive</a></section>}
 {view==="read"&&current&&<article className="narrow"><Meta item={current}/><h1>{current.title}</h1>
 <div className="by">By Zayne Rodel</div><Art item={current}/>
 {current.body.split(/\n\s*\n/).map((para,index)=><p key={index}>{para}</p>)}
 {current.note&&<aside>{current.note}</aside>}
 <div className="row"><a className="read" href="#archive">All writings</a><a href={"#edit/"+current.id}><PenLine size={18}/> Edit entry</a></div>
 {next&&next.id!==current.id&&<a href={"#read/"+next.id} className="following"><small>Read next</small><h3>{next.title}</h3></a>}</article>}
 {(view==="new"||view==="edit"&&current)&&<Editor key={route} item={current||fresh()} save={edit}/>}
 {["read","edit"].includes(view)&&!current&&<p className="empty">{loaded?"Entry unavailable":"Loading entry…"}</p>}
 </main>
 <footer><a href="#about">Zayne Rodel · Cape Town</a><a href="#journal" aria-label="Journal"><Seal/></a><a href="#studio"><PenLine size={16}/> Writing desk</a></footer>
 </div></div>
}
