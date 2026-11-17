const storageKey='portfolio.visitorId';
const visitorIdPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function getVisitorId(storage,randomUUID) {
  try {
    const saved=storage.getItem(storageKey);
    if(visitorIdPattern.test(saved))return saved;
    const id=randomUUID();
    storage.setItem(storageKey,id);
    return id;
  } catch {
    // Storage blocked: read the total without creating a new visitor on every reload.
    return null;
  }
}

export async function fetchVisitorCount(endpoint,visitorId,request=fetch) {
  const response=await request(endpoint,{
    method:visitorId?'POST':'GET',credentials:'omit',
    ...(visitorId?{headers:{'Content-Type':'application/json'},body:JSON.stringify({visitorId})}:{}),
    signal:AbortSignal.timeout(8000),
  });
  if(!response.ok)throw new Error('Visitor count unavailable');
  const {data}=await response.json();
  if(!Number.isSafeInteger(data?.visitors)||data.visitors<0)throw new Error('Invalid visitor count');
  return data.visitors;
}
