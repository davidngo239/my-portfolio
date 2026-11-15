import { useEffect,useRef,useState } from 'react';
import { documentCssTransform } from './document-framing';

export default function CredentialDocument({ item }) {
  const frame=useRef(),image=useRef();
  const [status,setStatus]=useState('loading');
  useEffect(()=>{
    const element=frame.current;
    const fit=()=>{if(element.clientWidth&&element.clientHeight)image.current.style.transform=documentCssTransform(item.crop,element.clientWidth,element.clientHeight);};
    const observer=new ResizeObserver(fit);observer.observe(element);fit();
    return()=>observer.disconnect();
  },[item]);
  return <div ref={frame} className="credential-document" style={{'--document-aspect':item.aspect}}>{status!=='loaded'&&<span role="status">{status==='error'?'Unable to load. Open the original photograph below.':'Loading document...'}</span>}<img ref={image} src={item.image} alt={item.title} style={{visibility:status==='loaded'?'visible':'hidden'}} onLoad={()=>setStatus('loaded')} onError={()=>setStatus('error')}/></div>;
}
