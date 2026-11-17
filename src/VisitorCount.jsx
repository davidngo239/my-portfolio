import { useEffect,useState } from 'react';
import { fetchVisitorCount,getVisitorId } from './visitors';

const endpoint=import.meta.env.VITE_VISITORS_API_URL||'https://api.anhdevcapital.com/www/visitors';
let countRequest;
function loadCount() {
  if(!countRequest){
    let visitorId=null;
    try{visitorId=getVisitorId(window.localStorage,()=>crypto.randomUUID());}catch{}
    countRequest=fetchVisitorCount(endpoint,visitorId).catch(error=>{countRequest=null;throw error;});
  }
  return countRequest;
}

export default function VisitorCount() {
  const [count,setCount]=useState(null);
  useEffect(()=>{
    let active=true;
    loadCount().then(value=>{if(active)setCount(value);}).catch(()=>{});
    return()=>{active=false;};
  },[]);
  if(count===null)return null;
  return <span className="visitor-count" aria-label={`${count.toLocaleString('en-US')} unique browsers visited this site`}>{count.toLocaleString('en-US')}</span>;
}
