const BASE = '/api/marketing';
const getToken = () => localStorage.getItem('mkt_token');
const headers  = (extra={}) => ({ 'Content-Type':'application/json', 'Authorization':`Bearer ${getToken()}`, ...extra });
const handle   = async (res) => { const d=await res.json(); if(!d.success) throw new Error(d.message||'حدث خطأ'); return d; };

export const login        = async (email,password) => handle(await fetch(`${BASE}/auth/login`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})}));
export const getData      = async ()    => handle(await fetch(`${BASE}/data`,{headers:headers()}));
export const saveData     = async (p)   => handle(await fetch(`${BASE}/data`,{method:'POST',headers:headers(),body:JSON.stringify(p)}));
export const saveApiKey   = async (key) => handle(await fetch(`${BASE}/settings/api-key`,{method:'POST',headers:headers(),body:JSON.stringify({key})}));
export const deleteApiKey = async ()    => handle(await fetch(`${BASE}/settings/api-key`,{method:'DELETE',headers:headers()}));
export const uploadFile   = async (file)=> { const f=new FormData();f.append('file',file); return handle(await fetch(`${BASE}/upload`,{method:'POST',headers:{'Authorization':`Bearer ${getToken()}`},body:f})); };
export const getDesigns   = async (pid) => handle(await fetch(`${BASE}/designs/${pid}`,{headers:headers()}));
export const uploadDesign = async (pid,file) => { const f=new FormData();f.append('file',file);f.append('postId',pid); return handle(await fetch(`${BASE}/designs`,{method:'POST',headers:{'Authorization':`Bearer ${getToken()}`},body:f})); };
export const updateDesign = async (did,p) => handle(await fetch(`${BASE}/designs/${did}`,{method:'PATCH',headers:headers(),body:JSON.stringify(p)}));
export const deleteDesign = async (did) => handle(await fetch(`${BASE}/designs/${did}`,{method:'DELETE',headers:headers()}));
export const callAI = async (body) => {
  const res  = await fetch(`${BASE}/ai`,{method:'POST',headers:headers(),body:JSON.stringify(body)});
  const data = await res.json();
  if(!res.ok||data.success===false) throw new Error(data.message||`خطأ ${res.status}`);
  return data;
};
