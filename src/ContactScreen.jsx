import { useEffect,useRef,useState } from 'react';
import { contactEmail,contactPhone,socialLinks,sendContact } from './contact';
import ChapterTitle from './ChapterTitle';
import ModalDialog from './ModalDialog';

export default function ContactScreen() {
  const [noteOpen,setNoteOpen]=useState(false);
  const [mobile,setMobile]=useState(()=>matchMedia('(width < 1024px)').matches);
  useEffect(()=>{
    const viewport=matchMedia('(width < 1024px)');
    const update=()=>{setMobile(viewport.matches);setNoteOpen(false);};
    viewport.addEventListener('change',update);
    return()=>viewport.removeEventListener('change',update);
  },[]);
  const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),sending=useRef(false);
  useEffect(()=>{
    let frame;
    const reveal=()=>{
      const field=document.activeElement;
      if(!matchMedia('(pointer:coarse)').matches||!field?.matches('.connect-form input,.connect-form textarea'))return;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>field.scrollIntoView({block:'center',inline:'nearest'}));
    };
    document.addEventListener('focusin',reveal);
    window.visualViewport?.addEventListener('resize',reveal);
    return()=>{cancelAnimationFrame(frame);document.removeEventListener('focusin',reveal);window.visualViewport?.removeEventListener('resize',reveal);};
  },[]);
  const submit=async e=>{
    e.preventDefault();if(sending.current)return;
    const form=e.currentTarget,fields=Object.fromEntries(new FormData(form));
    sending.current=true;setBusy(true);setSent(false);setStatus('Sending your message…');
    try{
      await sendContact(fields);setSent(true);setStatus('Message sent. Thank you - I’ll get back to you soon.');form.reset();
    }catch(error){
      setStatus(error.name==='TimeoutError'?'The request timed out. Delivery could not be confirmed; check before sending again.':error instanceof TypeError?'Connection interrupted. Delivery could not be confirmed. You can email me directly.':error.message);
    }finally{sending.current=false;setBusy(false);}
  };
  const copy=async()=>{
    try{await navigator.clipboard.writeText(contactEmail);setStatus('Email address copied.');}
    catch{setStatus(`Copy this address: ${contactEmail}`);}
  };
  const form=<form className="connect-form" onSubmit={submit} onChange={()=>{if(!sending.current){setSent(false);setStatus('');}}} aria-busy={busy}>
      <span className="connect-form-heading">A NOTE TO ANH DEV CAPITAL</span>
      <fieldset disabled={busy}>
      <div className="connect-form-row"><label htmlFor="contact-name">Your name<input id="contact-name" name="name" autoComplete="name" placeholder="What should I call you?" maxLength={100} required/></label><label htmlFor="contact-email">Email address<input id="contact-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" maxLength={254} required/></label></div>
      <label htmlFor="contact-phone">Phone number <small>(optional)</small><input id="contact-phone" name="phone" type="tel" autoComplete="tel" placeholder="How else can I reach you?" maxLength={40}/></label>
      <label htmlFor="contact-subject">What’s on your mind?<input id="contact-subject" name="subject" placeholder="A project, an idea, a hello…" maxLength={160}/></label>
      <label htmlFor="contact-message">Your message<textarea id="contact-message" name="message" placeholder="Tell me a little about it." maxLength={1800} rows={4} required/></label>
      <div className="connect-submit"><button type="submit" disabled={busy}>{busy?'Sending…':'Send message'}</button><span>Your note goes straight to my inbox.</span></div>
      </fieldset>
      <p className={`connect-status ${sent?'sent':''}`} role="status" aria-live="polite">{status}</p>
    </form>;
  return <div className="connect-screen" data-view-scroll>
    <div className="connect-identity">
      <div className="connect-heading">
      <span className="chapter-eyebrow">SAY HELLO / STAY CONNECTED</span>
      <ChapterTitle lines={['Good things ','start with ','a conversation.']} emphasizeLast/>
      <p>Have an idea, a project, or just something to share?<br/>I’d love to hear from you.</p>
      </div>
      <div className="connect-details">
      <div className="connect-email"><a href={`mailto:${contactEmail}`}>{contactEmail}</a><button type="button" onClick={copy} aria-label="Copy email address">Copy</button></div>
      {mobile&&!noteOpen&&status&&<p className="connect-copy-status" role="status">{status}</p>}
      <span className="connect-location">GO VAP, HO CHI MINH CITY, VIETNAM · UTC+7</span>
      <a className="connect-phone" href={`tel:${contactPhone}`}>{contactPhone}</a>
      <div className="connect-socials" aria-label="Social profiles">{socialLinks.map((social,i)=><a key={social.name} href={social.url} target="_blank" rel="noreferrer"><span className="connect-social-number">0{i+1}</span><b>{social.name}</b><small>{social.handle}</small></a>)}</div>
      </div>
    </div>
    {!mobile?form:<button className="connect-note-button" aria-haspopup="dialog" onClick={()=>setNoteOpen(true)}>Send a message <span aria-hidden="true">↗</span></button>}
    {mobile&&noteOpen&&<ModalDialog className="background-dialog contact-dialog" label="Send a message" closeLabel="Close message form" onDismiss={()=>setNoteOpen(false)}><h3>Send a message.</h3>{form}</ModalDialog>}
  </div>;
}
