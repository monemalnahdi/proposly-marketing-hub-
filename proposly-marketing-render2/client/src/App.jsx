import { useState, useEffect, useRef, useCallback } from 'react';
import * as API from './api.js';

/* ── BRAND ── */
const NAVY='#0D1B3E', TEAL='#1D9E75', TEAL2='#5DCAA5';
const F="-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',sans-serif";

/* ── STATUS ── */
const STATUS={
  draft:            {ar:'مسودة',           bg:'#F4F4F4',fg:'#666',   dot:'#CCC'   },
  pending_approval: {ar:'بانتظار الموافقة',bg:'#FEF3C7',fg:'#B45309',dot:'#F59E0B'},
  approved:         {ar:'معتمد للنشر',     bg:'#E8F7F0',fg:'#0F6E56',dot:TEAL     },
  published:        {ar:'منشور',           bg:'#EDE9FE',fg:'#7C3AED',dot:'#7C3AED'},
};

/* ── DEFAULT DATA ── */
const DEFAULT_STRATEGIES=[
  {id:'s1',title:'بناء الوعي قبل الإطلاق',     desc:'نشر محتوى يُعرّف السوق بالمشكلة أولاً قبل تقديم الحل.'},
  {id:'s2',title:'تمييز المنتج في السوق العربي',desc:'إبراز أن بروبوزلي الوحيد بدعم عربي حقيقي مقابل المنافسين.'},
  {id:'s3',title:'بناء قائمة الانتظار',         desc:'تحفيز المهتمين على التسجيل المبكر عبر مزايا حصرية.'},
];
const DEFAULT_TACTICS=[
  {id:'t1',strategyId:'s1',title:'محتوى المشكلة أولاً',  desc:'كل بوست يبدأ بالألم اليومي لا بالمنتج.'},
  {id:'t2',strategyId:'s1',title:'أسئلة تفاعلية',        desc:'بوستات تسأل الجمهور لتوليد تعليقات عضوية.'},
  {id:'t3',strategyId:'s2',title:'مقارنة مع المنافسين',  desc:'إبراز نقاط ضعف المنافسين في دعم العربية.'},
  {id:'t4',strategyId:'s2',title:'إبراز RTL والريال',    desc:'لقطات شاشة توضح الفرق الحقيقي.'},
  {id:'t5',strategyId:'s3',title:'ندرة المقاعد',         desc:'200 مقعد فقط — رقم يخلق urgency حقيقي.'},
  {id:'t6',strategyId:'s3',title:'خصم مدى الحياة',      desc:'50% مدى الحياة — حافز قوي للتسجيل المبكر.'},
];
const COMMON_TAGS=['#بروبوزلي','#ريادة_الأعمال','#الأعمال_العربية','#Proposly','#ArabicBusiness','#SaaS'];
const GEN_TYPES=[
  {id:'strategy',label:'استراتيجية',icon:'ti-target'},
  {id:'tactic',  label:'تكتيك',     icon:'ti-bolt'},
  {id:'post',    label:'بوست',      icon:'ti-file-text'},
  {id:'video',   label:'فيديو',     icon:'ti-video'},
  {id:'infographic',label:'إنفوجرافيك',icon:'ti-chart-bar'},
];

const PLATFORM_SPECS={
  twitter:  {label:'تويتر',   icon:'ti-brand-x',         color:NAVY,    limit:280,  size:'1200×675 (16:9) أو 1080×1080 (1:1)'},
  instagram:{label:'انستقرام',icon:'ti-brand-instagram', color:'#C13584',limit:2200, size:'1080×1080 (1:1) أو 1080×1350 (4:5)'},
  linkedin: {label:'لينكدإن', icon:'ti-brand-linkedin',  color:'#0A66C2',limit:3000, size:'1200×627 (1.91:1) أو 1080×1080 (1:1)'},
};
const emptyPlatformData=()=>({twitter:{images:[],caption:''},instagram:{images:[],caption:''},linkedin:{images:[],caption:''}});

let _id=200; const uid=()=>String(++_id);

/* ── ATOMS ── */
const Pill=({bg,fg,children})=>(
  <span style={{fontSize:'10px',padding:'2px 9px',borderRadius:'20px',background:bg,color:fg,fontWeight:'600',fontFamily:F,whiteSpace:'nowrap'}}>{children}</span>
);
const Field=({label,children})=>(
  <div style={{marginBottom:'.625rem'}}>
    <label style={{fontSize:'11px',color:'#666',fontWeight:'500',display:'block',marginBottom:'4px',fontFamily:F}}>{label}</label>
    {children}
  </div>
);
const Inp=({value,onChange,placeholder,dir,type='text'})=>(
  <input type={type} value={value} onChange={onChange} placeholder={placeholder} dir={dir}
    style={{width:'100%',padding:'.5rem .75rem',border:'1px solid #E5E7EB',borderRadius:'8px',fontFamily:F,fontSize:'13px',outline:'none',background:'#fff',color:NAVY}}/>
);
const TA=({value,onChange,placeholder,rows=4})=>(
  <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows}
    style={{width:'100%',padding:'.625rem .75rem',border:'1px solid #E5E7EB',borderRadius:'8px',fontFamily:F,fontSize:'13px',lineHeight:'1.7',resize:'vertical',outline:'none',background:'#fff',color:NAVY}}/>
);
const Sel=({value,onChange,children})=>(
  <select value={value} onChange={onChange} dir="rtl"
    style={{width:'100%',padding:'.5rem .75rem',border:'1px solid #E5E7EB',borderRadius:'8px',fontFamily:F,fontSize:'13px',background:'#fff',color:NAVY,outline:'none'}}>
    {children}
  </select>
);
const BtnPrimary=({onClick,children,disabled,color})=>(
  <button onClick={onClick} disabled={disabled}
    style={{padding:'.6rem 1.25rem',background:disabled?'#E5E7EB':color||TEAL,color:disabled?'#aaa':'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'13px',fontWeight:'600',cursor:disabled?'not-allowed':'pointer'}}>
    {children}
  </button>
);
const BtnSecondary=({onClick,children})=>(
  <button onClick={onClick}
    style={{padding:'.6rem 1rem',background:'#F3F4F6',color:'#555',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'13px',cursor:'pointer'}}>
    {children}
  </button>
);
const SecLabel=({children})=>(
  <div style={{fontSize:'10px',fontWeight:'600',color:'#999',letterSpacing:'.8px',margin:'1rem 0 .5rem',fontFamily:F}}>{children}</div>
);

/* ── LIGHTBOX ── */
function Lightbox({src,onClose}){
  useEffect(()=>{
    const h=e=>e.key==='Escape'&&onClose();
    window.addEventListener('keydown',h);
    return()=>window.removeEventListener('keydown',h);
  },[]);
  return(
    <div onClick={onClose}
      style={{position:'fixed',inset:0,background:'rgba(0,0,0,.92)',zIndex:9999,display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',cursor:'zoom-out'}}>
      <img src={src} onClick={e=>e.stopPropagation()} alt=""
        style={{maxWidth:'100%',maxHeight:'90vh',objectFit:'contain',borderRadius:'8px',cursor:'default'}}/>
      <button onClick={onClose}
        style={{position:'absolute',top:'1.25rem',left:'1.25rem',background:'rgba(255,255,255,.15)',border:'none',color:'#fff',width:'38px',height:'38px',borderRadius:'50%',fontSize:'18px',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>
        <i className="ti ti-x" aria-hidden="true"/>
      </button>
    </div>
  );
}

/* ── UPLOAD MODAL ── */
function UploadModal({onSave,onClose,strategies,tactics}){
  const [platforms,setPlatforms]=useState(['twitter','instagram']);
  const [activeTab,setActiveTab]=useState('twitter');
  const [pData,setPData]=useState(emptyPlatformData());
  const [dragging,setDragging]=useState(false);
  const [title,setTitle]=useState('');
  const [tagInput,setTagInput]=useState('');
  const [tags,setTags]=useState([]);
  const [tacticId,setTacticId]=useState('');
  const [uploading,setUploading]=useState(false);
  const [sameForAll,setSameForAll]=useState(true);

  const tac=tactics.find(t=>t.id===tacticId);
  const str=strategies.find(s=>s.id===tac?.strategyId);
  const spec=PLATFORM_SPECS[activeTab];
  const cur=pData[activeTab];

  const updatePlatform=(platform,patch)=>{
    setPData(prev=>{
      const next={...prev,[platform]:{...prev[platform],...patch}};
      if(sameForAll){
        platforms.forEach(p=>{ if(p!==platform) next[p]={...next[p],...patch}; });
      }
      return next;
    });
  };

  const handleFiles=async(files)=>{
    const room=4-cur.images.length;
    const arr=Array.from(files).filter(f=>f.type.startsWith('image/')).slice(0,room);
    if(!arr.length)return;
    setUploading(true);
    const urls=[];
    for(const file of arr){
      try{ const r=await API.uploadFile(file); urls.push(r.url); }
      catch(e){console.error(e);}
    }
    updatePlatform(activeTab,{images:[...cur.images,...urls].slice(0,4)});
    setUploading(false);
  };

  const togglePlatform=(p)=>{
    setPlatforms(prev=>{
      const next=prev.includes(p)?prev.filter(x=>x!==p):[...prev,p];
      if(next.length&&!next.includes(activeTab)) setActiveTab(next[0]);
      return next;
    });
  };

  const addTag=()=>{
    const t=tagInput.trim().replace(/^#+/,'');
    if(!t)return;
    setTags(prev=>[...prev,'#'+t]);
    setTagInput('');
  };

  const hasContent=platforms.some(p=>pData[p].images.length||pData[p].caption.trim());

  const save=()=>{
    if(!hasContent)return;
    const firstImg=platforms.map(p=>pData[p].images[0]).find(Boolean);
    onSave({
      id:uid(), title:title||'بوست جديد',
      platforms, platformData:pData,
      images:platforms.length?pData[platforms[0]].images:[], // legacy/thumb fallback
      caption:platforms.length?pData[platforms[0]].caption:'',
      extra:tags, status:'draft', tacticId, strategyId:tac?.strategyId||'',
      week:'الأسبوع الثالث', day:'الأحد',
      createdAt:Date.now(),
    });
  };

  return(
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',direction:'rtl',padding:'1rem'}}>
      <div style={{background:'#fff',borderRadius:'16px',width:'680px',maxWidth:'100%',maxHeight:'92vh',overflowY:'auto',boxShadow:'0 20px 60px rgba(0,0,0,.2)'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'1.25rem 1.5rem',borderBottom:'1px solid #F3F4F6'}}>
          <div style={{fontSize:'16px',fontWeight:'600',color:NAVY,fontFamily:F}}>بوست جديد</div>
          <button onClick={onClose} style={{background:'none',border:'none',fontSize:'20px',cursor:'pointer',color:'#aaa'}}><i className="ti ti-x" aria-hidden="true"/></button>
        </div>
        <div style={{padding:'1.25rem 1.5rem'}}>

          <Field label="العنوان (اختياري)">
            <Inp value={title} onChange={e=>setTitle(e.target.value)} placeholder="عنوان البوست..."/>
          </Field>

          {/* Platform selector */}
          <Field label="النشر على">
            <div style={{display:'flex',gap:'6px'}}>
              {Object.entries(PLATFORM_SPECS).map(([id,s])=>(
                <button key={id} onClick={()=>togglePlatform(id)} type="button"
                  style={{display:'flex',alignItems:'center',gap:'5px',padding:'.45rem .875rem',borderRadius:'8px',border:`1px solid ${platforms.includes(id)?TEAL:'#E5E7EB'}`,background:platforms.includes(id)?'#E8F7F0':'#fff',color:platforms.includes(id)?'#0F6E56':'#666',fontFamily:F,fontSize:'12px',fontWeight:platforms.includes(id)?'600':'400',cursor:'pointer'}}>
                  <i className={`ti ${s.icon}`} style={{fontSize:'14px'}} aria-hidden="true"/> {s.label}
                </button>
              ))}
            </div>
          </Field>

          {/* Same content toggle */}
          {platforms.length>1&&(
            <label style={{display:'flex',alignItems:'center',gap:'7px',marginBottom:'1rem',cursor:'pointer'}}>
              <input type="checkbox" checked={sameForAll} onChange={e=>setSameForAll(e.target.checked)}/>
              <span style={{fontSize:'12px',color:'#666',fontFamily:F}}>استخدم نفس الصور والكابشن لجميع المنصات</span>
            </label>
          )}

          {/* Platform tabs */}
          {platforms.length>0&&(
            <>
              <div style={{display:'flex',gap:'4px',marginBottom:'1rem',background:'#F3F4F6',padding:'4px',borderRadius:'10px'}}>
                {platforms.map(p=>(
                  <button key={p} onClick={()=>setActiveTab(p)} type="button"
                    style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:'5px',padding:'.5rem',borderRadius:'7px',border:'none',background:activeTab===p?'#fff':'transparent',color:activeTab===p?NAVY:'#888',fontFamily:F,fontSize:'12px',fontWeight:activeTab===p?'600':'400',cursor:'pointer',boxShadow:activeTab===p?'0 1px 3px rgba(0,0,0,.08)':'none'}}>
                    <i className={`ti ${PLATFORM_SPECS[p].icon}`} style={{fontSize:'13px'}} aria-hidden="true"/> {PLATFORM_SPECS[p].label}
                  </button>
                ))}
              </div>

              <div style={{background:'#FAFAFA',border:'1px solid #F0F0F0',borderRadius:'12px',padding:'1rem',marginBottom:'1rem'}}>
                <div style={{fontSize:'10px',color:'#aaa',fontFamily:F,marginBottom:'.75rem',display:'flex',alignItems:'center',gap:'5px'}}>
                  <i className="ti ti-info-circle" style={{fontSize:'12px'}} aria-hidden="true"/>
                  المقاس المناسب: {spec.size}
                </div>

                {/* Drop zone for this platform */}
                <div
                  onDragOver={e=>{e.preventDefault();setDragging(true);}}
                  onDragLeave={()=>setDragging(false)}
                  onDrop={e=>{e.preventDefault();setDragging(false);handleFiles(e.dataTransfer.files);}}
                  style={{border:`2px dashed ${dragging?TEAL:'#D1D5DB'}`,borderRadius:'10px',padding:'1.25rem',textAlign:'center',marginBottom:'.875rem',background:dragging?'#E8F7F0':'#fff',cursor:'pointer'}}
                  onClick={()=>document.getElementById(`file-input-${activeTab}`).click()}>
                  <input id={`file-input-${activeTab}`} type="file" accept="image/*" multiple style={{display:'none'}}
                    onChange={e=>handleFiles(e.target.files)}/>
                  {uploading
                    ?<div style={{color:TEAL,fontFamily:F,fontSize:'12px'}}>⏳ جاري الرفع...</div>
                    :<>
                      <i className="ti ti-cloud-upload" style={{fontSize:'26px',color:'#9CA3AF'}} aria-hidden="true"/>
                      <div style={{fontSize:'12px',color:'#666',marginTop:'6px',fontFamily:F}}>اسحب صور {spec.label} هنا أو اضغط للاختيار</div>
                    </>
                  }
                </div>

                {cur.images.length>0&&(
                  <div style={{display:'flex',gap:'7px',marginBottom:'.875rem',flexWrap:'wrap'}}>
                    {cur.images.map((url,i)=>(
                      <div key={i} style={{position:'relative',width:'72px',height:'72px'}}>
                        <img src={url} alt="" style={{width:'72px',height:'72px',objectFit:'cover',borderRadius:'8px',border:'1px solid #E5E7EB'}}/>
                        <button onClick={()=>updatePlatform(activeTab,{images:cur.images.filter((_,j)=>j!==i)})}
                          style={{position:'absolute',top:'-6px',left:'-6px',background:'#EF4444',color:'#fff',border:'none',borderRadius:'50%',width:'18px',height:'18px',cursor:'pointer',fontSize:'10px',display:'flex',alignItems:'center',justifyContent:'center'}}>
                          <i className="ti ti-x" aria-hidden="true"/>
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <Field label={`الكابشن — ${spec.label}`}>
                  <TA value={cur.caption} onChange={e=>updatePlatform(activeTab,{caption:e.target.value})} placeholder="اكتب الكابشن هنا..." rows={4}/>
                  <div style={{fontSize:'10px',color:cur.caption.length>spec.limit?'#EF4444':'#aaa',fontFamily:F,marginTop:'3px',textAlign:'left',direction:'ltr'}}>{cur.caption.length}/{spec.limit}</div>
                </Field>
              </div>
            </>
          )}

          <Field label="الهاشتاقات (مشتركة)">
            <div style={{display:'flex',flexWrap:'wrap',gap:'5px',padding:'7px 9px',border:'1px solid #E5E7EB',borderRadius:'8px',background:'#fff',marginBottom:'6px',minHeight:'38px'}}>
              {tags.map((t,i)=>(
                <span key={i} style={{display:'flex',alignItems:'center',gap:'3px',fontSize:'11px',padding:'2px 8px',borderRadius:'20px',background:'#EBF1FF',color:'#185FA5',fontFamily:F}}>
                  {t}
                  <button onClick={()=>setTags(prev=>prev.filter((_,j)=>j!==i))} style={{background:'none',border:'none',cursor:'pointer',color:'#185FA5',fontSize:'10px',padding:0,lineHeight:1}}><i className="ti ti-x" aria-hidden="true"/></button>
                </span>
              ))}
            </div>
            <div style={{display:'flex',gap:'6px'}}>
              <input value={tagInput} onChange={e=>setTagInput(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&addTag()}
                placeholder="+ هاشتاق جديد..."
                style={{flex:1,padding:'.45rem .75rem',border:'1px solid #E5E7EB',borderRadius:'8px',fontFamily:F,fontSize:'12px',outline:'none',direction:'ltr'}}/>
              <button onClick={addTag} style={{padding:'.45rem .875rem',background:NAVY,color:'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>إضافة</button>
            </div>
          </Field>
          <Field label="التكتيك (اختياري)">
            <Sel value={tacticId} onChange={e=>setTacticId(e.target.value)}>
              <option value="">— بدون تكتيك —</option>
              {tactics.map(t=>{const s=strategies.find(x=>x.id===t.strategyId);return<option key={t.id} value={t.id}>{t.title}{s?` ← ${s.title}`:''}</option>;})}
            </Sel>
            {str&&<div style={{fontSize:'11px',color:TEAL,marginTop:'4px',fontFamily:F}}>🎯 {str.title}</div>}
          </Field>

          <div style={{display:'flex',gap:'8px',justifyContent:'flex-end',marginTop:'.875rem'}}>
            <BtnSecondary onClick={onClose}>إلغاء</BtnSecondary>
            <BtnPrimary onClick={save} disabled={!hasContent}>حفظ كمسودة</BtnPrimary>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── POST DETAIL ── */
function PostDetail({post,user,strategies,tactics,onBack,onUpdate,onDelete}){
  const [editMode,setEditMode]=useState(false);
  const [lightbox,setLightbox]=useState(null);
  const [tagInput,setTagInput]=useState('');
  const [tags,setTags]=useState(post.extra||[]);
  const [platforms,setPlatforms]=useState(post.platforms?.length?post.platforms:['twitter','instagram']);
  const [uploading,setUploading]=useState(false);
  const [showPreview,setShowPreview]=useState(false);
  const [copiedPlatform,setCopiedPlatform]=useState('');

  const initialPData=post.platformData||(()=>{
    const base=emptyPlatformData();
    (post.platforms||['twitter','instagram']).forEach(p=>{
      base[p]={images:post.images||[],caption:post.caption||''};
    });
    return base;
  })();
  const [pData,setPData]=useState(initialPData);
  const [activeTab,setActiveTab]=useState(platforms[0]||'twitter');
  const [activeImg,setActiveImg]=useState(0);

  const cur=pData[activeTab]||{images:[],caption:''};
  const images=cur.images;
  const tac=tactics.find(t=>t.id===post.tacticId);
  const str=strategies.find(s=>s.id===tac?.strategyId);
  const isPublished=post.status==='published';
  const canEdit=true;
  const canUpload=!isPublished;
  const spec=PLATFORM_SPECS[activeTab];

  const updatePData=(platform,patch)=>{
    setPData(prev=>({...prev,[platform]:{...prev[platform],...patch}}));
  };

  const save=(updates={})=>{
    onUpdate({...post,platformData:pData,platforms,extra:tags,images:pData[platforms[0]]?.images||[],caption:pData[platforms[0]]?.caption||'',...updates});
  };

  const copyPlatform=(platform)=>{
    const allTags=[...COMMON_TAGS,...tags];
    const limited=platform==='twitter'?allTags.slice(0,3):platform==='linkedin'?allTags.slice(0,5):allTags;
    const text=`${pData[platform].caption}\n\n${limited.join(' ')}`;
    navigator.clipboard.writeText(text);
    setCopiedPlatform(platform);
    setTimeout(()=>setCopiedPlatform(''),2000);
  };

  const addTag=()=>{
    const t=tagInput.trim().replace(/^#+/,'');
    if(!t)return;
    const next=[...tags,'#'+t];
    setTags(next);
    onUpdate({...post,extra:next});
  };

  const handleAddImage=async(file)=>{
    if(!file||images.length>=4)return;
    setUploading(true);
    try{
      const r=await API.uploadFile(file);
      const nextPData={...pData,[activeTab]:{...cur,images:[...images,r.url]}};
      setPData(nextPData);
      onUpdate({...post,platformData:nextPData,platforms,images:nextPData[platforms[0]]?.images||[],caption:nextPData[platforms[0]]?.caption||''});
    }catch(e){alert(e.message);}
    setUploading(false);
  };

  const removeImage=(i)=>{
    const newImgs=images.filter((_,j)=>j!==i);
    const nextPData={...pData,[activeTab]:{...cur,images:newImgs}};
    setPData(nextPData);
    onUpdate({...post,platformData:nextPData,platforms,images:nextPData[platforms[0]]?.images||[],caption:nextPData[platforms[0]]?.caption||''});
    if(activeImg>=newImgs.length)setActiveImg(Math.max(0,newImgs.length-1));
  };

  const reorderImages=(from,to)=>{
    const arr=[...images];
    const [moved]=arr.splice(from,1);
    arr.splice(to,0,moved);
    const nextPData={...pData,[activeTab]:{...cur,images:arr}};
    setPData(nextPData);
    onUpdate({...post,platformData:nextPData,platforms,images:nextPData[platforms[0]]?.images||[],caption:nextPData[platforms[0]]?.caption||''});
    setActiveImg(to);
  };

  const togglePlatform=(p)=>{
    setPlatforms(prev=>{
      const next=prev.includes(p)?prev.filter(x=>x!==p):[...prev,p];
      if(next.length&&!next.includes(activeTab)) setActiveTab(next[0]);
      onUpdate({...post,platforms:next});
      return next;
    });
  };

  const statusActions=()=>{
    if(isPublished) return null;
    if(post.status==='draft'&&canEdit) return(
      <button onClick={()=>onUpdate({...post,status:'pending_approval'})}
        style={{flex:1,padding:'.6rem',background:'#FEF3C7',color:'#B45309',border:'1px solid #FCD34D',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
        إرسال للمراجعة ↑
      </button>
    );
    if(post.status==='pending_approval'&&user.role==='admin') return(<>
      <button onClick={()=>onUpdate({...post,status:'approved'})}
        style={{flex:1,padding:'.6rem',background:'#E8F7F0',color:'#0F6E56',border:`1px solid ${TEAL}`,borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
        ✅ اعتماد
      </button>
      <button onClick={()=>onUpdate({...post,status:'draft'})}
        style={{padding:'.6rem .875rem',background:'#FEE2E2',color:'#B91C1C',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',cursor:'pointer'}}>
        رد
      </button>
    </>);
    if(post.status==='approved'&&(user.role==='admin'||user.role==='publisher')) return(
      <button onClick={()=>onUpdate({...post,status:'published'})}
        style={{flex:1,padding:'.6rem',background:'#EDE9FE',color:'#7C3AED',border:'1px solid #C4B5FD',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
        🚀 نشر
      </button>
    );
    return null;
  };

  return(
    <>
      {lightbox&&<Lightbox src={lightbox} onClose={()=>setLightbox(null)}/>}
      <div style={{display:'flex',flexDirection:'column',height:'100%'}}>

        <div style={{display:'flex',alignItems:'center',gap:'10px',padding:'1rem 1.5rem',borderBottom:'1px solid #F3F4F6',background:'#fff'}}>
          <button onClick={onBack}
            style={{display:'flex',alignItems:'center',gap:'6px',padding:'.5rem .875rem',background:'#F3F4F6',color:'#555',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',cursor:'pointer'}}>
            <i className="ti ti-arrow-right" aria-hidden="true"/> رجوع
          </button>
          <div style={{flex:1,fontSize:'15px',fontWeight:'600',color:NAVY,fontFamily:F,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{post.title||'بوست'}</div>
          <Pill bg={STATUS[post.status]?.bg||'#F4F4F4'} fg={STATUS[post.status]?.fg||'#666'}>{STATUS[post.status]?.ar}</Pill>
          {user.role==='admin'&&!isPublished&&(
            <button onClick={()=>onDelete(post)}
              style={{padding:'.5rem',background:'none',border:'none',color:'#aaa',cursor:'pointer',fontSize:'18px'}}>
              <i className="ti ti-trash" aria-hidden="true"/>
            </button>
          )}
          {canEdit&&!isPublished&&(
            <button onClick={()=>setEditMode(!editMode)}
              style={{padding:'.5rem .875rem',background:editMode?TEAL:'#F3F4F6',color:editMode?'#fff':'#555',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer',display:'flex',alignItems:'center',gap:'5px'}}>
              <i className={`ti ${editMode?'ti-check':'ti-edit'}`} style={{fontSize:'14px'}} aria-hidden="true"/>
              {editMode?'انتهيت':'تعديل'}
            </button>
          )}
        </div>

        {platforms.length>1&&(
          <div style={{display:'flex',gap:'4px',padding:'8px 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6'}}>
            {platforms.map(p=>(
              <button key={p} onClick={()=>{setActiveTab(p);setActiveImg(0);}}
                style={{display:'flex',alignItems:'center',gap:'5px',padding:'.4rem .875rem',borderRadius:'8px',border:'none',background:activeTab===p?NAVY:'#F3F4F6',color:activeTab===p?'#fff':'#666',fontFamily:F,fontSize:'12px',fontWeight:activeTab===p?'600':'400',cursor:'pointer'}}>
                <i className={`ti ${PLATFORM_SPECS[p].icon}`} style={{fontSize:'13px'}} aria-hidden="true"/> {PLATFORM_SPECS[p].label}
              </button>
            ))}
          </div>
        )}

        <div style={{display:'flex',flex:1,overflow:'hidden'}}>

          <div style={{width:'55%',background:'#F8F9FA',borderLeft:'1px solid #F3F4F6',display:'flex',flexDirection:'column',position:'relative'}}>
            <div style={{padding:'.5rem 1rem 0',fontSize:'10px',color:'#aaa',fontFamily:F,display:'flex',alignItems:'center',gap:'5px'}}>
              <i className="ti ti-info-circle" style={{fontSize:'12px'}} aria-hidden="true"/> صور {spec.label} — المقاس المناسب: {spec.size}
            </div>
            <div style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem',cursor:images[activeImg]?'zoom-in':'default'}}
              onClick={()=>images[activeImg]&&setLightbox(images[activeImg])}>
              {images[activeImg]
                ?<img src={images[activeImg]} alt=""
                    onError={e=>{e.currentTarget.style.display='none';e.currentTarget.nextSibling.style.display='flex';}}
                    style={{maxWidth:'100%',maxHeight:'70vh',objectFit:'contain',borderRadius:'10px'}}/>
                :null
              }
              <div style={{display:images[activeImg]?'none':'flex',flexDirection:'column',alignItems:'center',gap:'12px',color:'#ccc'}}>
                <i className="ti ti-photo" style={{fontSize:'48px'}} aria-hidden="true"/>
                <span style={{fontSize:'12px',fontFamily:F,color:'#bbb'}}>{images[activeImg]?'تعذّر تحميل الصورة':`لا توجد صور لـ${spec.label}`}</span>
                {canUpload&&(
                  <label style={{display:'flex',alignItems:'center',gap:'6px',padding:'.6rem 1.25rem',background:NAVY,color:'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}
                    onClick={e=>e.stopPropagation()}>
                    <i className="ti ti-cloud-upload" style={{fontSize:'15px'}} aria-hidden="true"/>
                    ارفع صورة
                    <input type="file" accept="image/*" multiple style={{display:'none'}}
                      onChange={e=>{Array.from(e.target.files).forEach(f=>handleAddImage(f));}}/>
                  </label>
                )}
              </div>
            </div>

            <div style={{display:'flex',gap:'8px',padding:'10px',borderTop:'1px solid #F3F4F6',background:'#fff',alignItems:'center',flexWrap:'wrap'}}>
              {images.map((url,i)=>(
                <div key={url+i} onClick={()=>setActiveImg(i)}
                  draggable={canUpload}
                  onDragStart={e=>{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));}}
                  onDragOver={e=>{if(canUpload)e.preventDefault();}}
                  onDrop={e=>{
                    e.preventDefault();
                    const from=Number(e.dataTransfer.getData('text/plain'));
                    if(from===i||isNaN(from))return;
                    reorderImages(from,i);
                  }}
                  style={{width:'56px',height:'56px',borderRadius:'8px',overflow:'visible',border:`2px solid ${activeImg===i?TEAL:'#E5E7EB'}`,cursor:canUpload?'grab':'pointer',flexShrink:0,position:'relative'}}>
                  <img src={url} alt=""
                    onError={e=>{e.currentTarget.style.display='none';e.currentTarget.nextSibling.style.display='flex';}}
                    style={{width:'100%',height:'100%',objectFit:'cover',borderRadius:'6px',display:'block',pointerEvents:'none'}}/>
                  <div style={{display:'none',width:'100%',height:'100%',alignItems:'center',justifyContent:'center',background:'#F3F4F6',borderRadius:'6px',position:'absolute',top:0,left:0}}>
                    <i className="ti ti-photo-off" style={{fontSize:'16px',color:'#ccc'}} aria-hidden="true"/>
                  </div>
                  {i===0&&<span style={{position:'absolute',bottom:'-2px',right:'-2px',background:NAVY,color:'#fff',fontSize:'7px',padding:'1px 4px',borderRadius:'4px',fontFamily:F,fontWeight:'600'}}>رئيسية</span>}
                  {canUpload&&(
                    <button onClick={e=>{e.stopPropagation();removeImage(i);}}
                      style={{position:'absolute',top:'-6px',left:'-6px',background:'#EF4444',color:'#fff',border:'2px solid #fff',borderRadius:'50%',width:'18px',height:'18px',fontSize:'9px',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',zIndex:10}}>
                      <i className="ti ti-x" aria-hidden="true"/>
                    </button>
                  )}
                </div>
              ))}
              {canUpload&&images.length<4&&(
                <label style={{width:'56px',height:'56px',border:'1.5px dashed #D1D5DB',borderRadius:'8px',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',cursor:'pointer',flexShrink:0,color:'#aaa',gap:'2px'}}>
                  <i className={uploading?'ti ti-loader-2':'ti ti-plus'} style={{fontSize:'20px'}} aria-hidden="true"/>
                  <span style={{fontSize:'8px',fontFamily:F}}>إضافة</span>
                  <input type="file" accept="image/*" style={{display:'none'}} onChange={e=>e.target.files[0]&&handleAddImage(e.target.files[0])}/>
                </label>
              )}
            </div>
          </div>

          <div style={{width:'45%',overflowY:'auto',padding:'1.25rem'}}>

            {(str||tac)&&(
              <div style={{display:'flex',gap:'5px',flexWrap:'wrap',marginBottom:'.875rem'}}>
                {str&&<Pill bg='#E8F7F0' fg='#0F6E56'>🎯 {str.title}</Pill>}
                {tac&&<Pill bg='#EBF1FF' fg='#185FA5'>⚡ {tac.title}</Pill>}
              </div>
            )}

            <div style={{marginBottom:'.875rem'}}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'4px'}}>
                <label style={{fontSize:'11px',color:'#666',fontWeight:'500',fontFamily:F}}>الكابشن — {spec.label}</label>
                <span style={{fontSize:'10px',color:cur.caption.length>spec.limit?'#EF4444':'#aaa',fontFamily:F,direction:'ltr'}}>{cur.caption.length}/{spec.limit}</span>
              </div>
              {isPublished
                ?<div style={{padding:'.625rem .75rem',background:'#F8F9FA',borderRadius:'8px',fontSize:'13px',lineHeight:'1.7',color:NAVY,fontFamily:F,whiteSpace:'pre-line'}}>{cur.caption}</div>
                :editMode
                  ?<TA value={cur.caption} onChange={e=>{updatePData(activeTab,{caption:e.target.value});}} placeholder="اكتب الكابشن..." rows={5}/>
                  :<div onClick={()=>setEditMode(true)} style={{padding:'.625rem .75rem',background:'#F8F9FA',borderRadius:'8px',fontSize:'13px',lineHeight:'1.7',color:NAVY,fontFamily:F,whiteSpace:'pre-line',cursor:'text',minHeight:'80px',border:'1px dashed transparent'}}
                    onMouseEnter={e=>e.currentTarget.style.borderColor='#D1D5DB'}
                    onMouseLeave={e=>e.currentTarget.style.borderColor='transparent'}>
                    {cur.caption||<span style={{color:'#aaa'}}>اضغط لتعديل كابشن {spec.label}...</span>}
                  </div>
              }
              {editMode&&<div style={{marginTop:'.5rem'}}><BtnPrimary onClick={()=>save()}>حفظ كابشن {spec.label}</BtnPrimary></div>}
            </div>

            <div style={{marginBottom:'.875rem'}}>
              <label style={{fontSize:'11px',color:'#666',fontWeight:'500',display:'block',marginBottom:'6px',fontFamily:F}}>الهاشتاقات (مشتركة)</label>
              <div style={{display:'flex',flexWrap:'wrap',gap:'5px',marginBottom:'6px'}}>
                {COMMON_TAGS.map(t=><span key={t} style={{fontSize:'10px',padding:'2px 8px',borderRadius:'20px',background:'#E8F7F0',color:'#0F6E56',fontWeight:'500',fontFamily:F}}>{t}</span>)}
                {tags.map((t,i)=>(
                  <span key={i} style={{display:'flex',alignItems:'center',gap:'3px',fontSize:'10px',padding:'2px 8px',borderRadius:'20px',background:'#EBF1FF',color:'#185FA5',fontFamily:F}}>
                    {t}
                    {!isPublished&&<button onClick={()=>{const next=tags.filter((_,j)=>j!==i);setTags(next);onUpdate({...post,extra:next});}} style={{background:'none',border:'none',cursor:'pointer',color:'#185FA5',fontSize:'9px',padding:0}}><i className="ti ti-x" aria-hidden="true"/></button>}
                  </span>
                ))}
              </div>
              {(!isPublished&&editMode)&&(
                <div style={{display:'flex',gap:'6px'}}>
                  <input value={tagInput} onChange={e=>setTagInput(e.target.value)}
                    onKeyDown={e=>e.key==='Enter'&&addTag()}
                    placeholder="+ هاشتاق..."
                    style={{flex:1,padding:'.4rem .625rem',border:'1px solid #E5E7EB',borderRadius:'7px',fontFamily:F,fontSize:'11px',outline:'none',direction:'ltr'}}/>
                  <button onClick={addTag} style={{padding:'.4rem .75rem',background:NAVY,color:'#fff',border:'none',borderRadius:'7px',fontFamily:F,fontSize:'11px',fontWeight:'600',cursor:'pointer'}}>+</button>
                </div>
              )}
            </div>

            <div style={{marginBottom:'.875rem'}}>
              <label style={{fontSize:'11px',color:'#666',fontWeight:'500',display:'block',marginBottom:'6px',fontFamily:F}}>النشر على</label>
              <div style={{display:'flex',gap:'6px'}}>
                {Object.entries(PLATFORM_SPECS).map(([id,s])=>(
                  <button key={id} onClick={()=>!isPublished&&togglePlatform(id)}
                    style={{display:'flex',alignItems:'center',gap:'5px',padding:'.4rem .875rem',borderRadius:'8px',border:`1px solid ${platforms.includes(id)?TEAL:'#E5E7EB'}`,background:platforms.includes(id)?'#E8F7F0':'#fff',color:platforms.includes(id)?'#0F6E56':'#666',fontFamily:F,fontSize:'11px',fontWeight:platforms.includes(id)?'600':'400',cursor:isPublished?'default':'pointer'}}>
                    <i className={`ti ${s.icon}`} style={{fontSize:'13px'}} aria-hidden="true"/> {s.label}
                  </button>
                ))}
              </div>
            </div>

            {(post.publishUrl||post.status==='published')&&(
              <div style={{marginBottom:'.875rem'}}>
                <label style={{fontSize:'11px',color:'#666',fontWeight:'500',display:'block',marginBottom:'4px',fontFamily:F}}>رابط البوست</label>
                <div style={{display:'flex',gap:'6px'}}>
                  <input value={post.publishUrl||''} readOnly={isPublished}
                    onChange={e=>onUpdate({...post,publishUrl:e.target.value})}
                    placeholder="الصق الرابط بعد النشر..."
                    style={{flex:1,padding:'.45rem .625rem',border:'1px solid #E5E7EB',borderRadius:'7px',fontFamily:F,fontSize:'11px',outline:'none',direction:'ltr'}}/>
                  {post.publishUrl&&<button onClick={()=>window.open(post.publishUrl,'_blank')} style={{padding:'.45rem .75rem',background:'#EBF4FF',color:'#185FA5',border:'none',borderRadius:'7px',fontFamily:F,fontSize:'11px',fontWeight:'600',cursor:'pointer'}}>↗</button>}
                </div>
              </div>
            )}

            <div style={{display:'flex',gap:'7px',flexDirection:'column'}}>
              <button onClick={()=>setShowPreview(true)}
                style={{width:'100%',padding:'.7rem',background:'#fff',color:NAVY,border:`1.5px solid ${NAVY}`,borderRadius:'8px',fontFamily:F,fontSize:'13px',fontWeight:'600',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'6px'}}>
                <i className="ti ti-eye" style={{fontSize:'15px'}} aria-hidden="true"/>
                معاينة قبل النشر
              </button>
              <div style={{display:'flex',gap:'7px'}}>
                {statusActions()}
              </div>
            </div>

            {isPublished&&(
              <div style={{marginTop:'.75rem',padding:'.625rem .875rem',background:'#F0FDF4',borderRadius:'8px',fontSize:'11px',color:'#0F6E56',fontFamily:F,textAlign:'center'}}>
                🔒 منشور — لا يمكن التعديل
              </div>
            )}
          </div>
        </div>
      </div>

      {showPreview&&(
        <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.55)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',direction:'rtl',padding:'1rem'}}>
          <div style={{background:'#fff',borderRadius:'16px',width:'820px',maxWidth:'100%',maxHeight:'90vh',overflowY:'auto',boxShadow:'0 20px 60px rgba(0,0,0,.25)'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'1.25rem 1.5rem',borderBottom:'1px solid #F3F4F6'}}>
              <div style={{fontSize:'16px',fontWeight:'600',color:NAVY,fontFamily:F}}>معاينة قبل النشر</div>
              <button onClick={()=>setShowPreview(false)} style={{background:'none',border:'none',fontSize:'20px',cursor:'pointer',color:'#aaa'}}><i className="ti ti-x" aria-hidden="true"/></button>
            </div>
            <div style={{padding:'1.5rem',display:'grid',gridTemplateColumns:`repeat(${Math.max(platforms.length,1)},1fr)`,gap:'1rem'}}>
              {platforms.length===0&&<div style={{gridColumn:'1/-1',textAlign:'center',padding:'2rem',color:'#aaa',fontFamily:F}}>اختر منصة من قسم "النشر على" أولاً</div>}
              {platforms.map(p=>{
                const s=PLATFORM_SPECS[p];
                const d=pData[p]||{images:[],caption:''};
                const allTags=[...COMMON_TAGS,...tags];
                const limited=p==='twitter'?allTags.slice(0,3):p==='linkedin'?allTags.slice(0,5):allTags;
                return(
                  <div key={p} style={{border:'1px solid #E5E7EB',borderRadius:'14px',overflow:'hidden'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'8px',padding:'.75rem 1rem',borderBottom:'1px solid #F3F4F6'}}>
                      <i className={`ti ${s.icon}`} style={{fontSize:'16px',color:s.color}} aria-hidden="true"/>
                      <span style={{fontSize:'12px',fontWeight:'600',color:NAVY,fontFamily:F}}>{s.label}</span>
                    </div>
                    {d.images[0]
                      ?<img src={d.images[0]} alt="" style={{width:'100%',aspectRatio:'1',objectFit:'cover'}}/>
                      :<div style={{width:'100%',aspectRatio:'1',background:'#F8F9FA',display:'flex',alignItems:'center',justifyContent:'center',color:'#ddd'}}><i className="ti ti-photo" style={{fontSize:'32px'}} aria-hidden="true"/></div>
                    }
                    <div style={{padding:'.875rem 1rem'}}>
                      <div style={{fontSize:'12px',color:'#1a1a1a',lineHeight:'1.6',whiteSpace:'pre-line',fontFamily:F,marginBottom:'.625rem',maxHeight:'120px',overflowY:'auto'}}>{d.caption}{d.caption?'\n\n':''}{limited.join(' ')}</div>
                      <button onClick={()=>copyPlatform(p)}
                        style={{width:'100%',padding:'.5rem',background:copiedPlatform===p?TEAL:NAVY,color:'#fff',border:'none',borderRadius:'7px',fontFamily:F,fontSize:'11px',fontWeight:'600',cursor:'pointer'}}>
                        {copiedPlatform===p?'تم النسخ!':`نسخ لـ${s.label}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ── GALLERY CARD ── */
function GalleryCard({post,onClick}){
  const st=STATUS[post.status]||STATUS.draft;
  const img=post.images?.[0];
  return(
    <div onClick={onClick}
      style={{background:'#fff',borderRadius:'12px',overflow:'hidden',border:'1px solid #F3F4F6',cursor:'pointer',transition:'box-shadow .15s'}}
      onMouseEnter={e=>e.currentTarget.style.boxShadow='0 4px 16px rgba(0,0,0,.1)'}
      onMouseLeave={e=>e.currentTarget.style.boxShadow='none'}>
      {/* Image */}
      <div style={{aspectRatio:'1',background:'#F8F9FA',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',position:'relative'}}>
        {img
          ?<img src={img} alt="" style={{width:'100%',height:'100%',objectFit:'cover'}}/>
          :<i className="ti ti-photo" style={{fontSize:'32px',color:'#D1D5DB'}} aria-hidden="true"/>
        }
        <div style={{position:'absolute',top:'8px',right:'8px'}}>
          <Pill bg={st.bg} fg={st.fg}>{st.ar}</Pill>
        </div>
        {post.images?.length>1&&(
          <div style={{position:'absolute',bottom:'8px',left:'8px',background:'rgba(0,0,0,.6)',color:'#fff',fontSize:'10px',padding:'2px 7px',borderRadius:'20px',fontFamily:F}}>
            <i className="ti ti-photo" style={{fontSize:'11px'}} aria-hidden="true"/> {post.images.length}
          </div>
        )}
      </div>
      {/* Info */}
      <div style={{padding:'8px 10px'}}>
        <div style={{fontSize:'12px',fontWeight:'600',color:NAVY,fontFamily:F,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',marginBottom:'3px'}}>
          {post.title||'بوست'}
        </div>
        {post.caption&&(
          <div style={{fontSize:'11px',color:'#888',fontFamily:F,overflow:'hidden',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',lineHeight:'1.5'}}>
            {post.caption}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── STRATEGY ITEM ── */
function StrategyItem({str,idx,tactics,posts,onSave,onDelete}){
  const [editing,setEditing]=useState(false);
  const [draft,setDraft]=useState({title:str.title,desc:str.desc||''});
  return(
    <div style={{background:'#fff',borderRadius:'12px',padding:'1rem 1.25rem',marginBottom:'.5rem',border:'1px solid #F3F4F6',borderRight:`4px solid ${NAVY}`}}>
      {editing?(
        <>
          <Field label="العنوان"><Inp value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></Field>
          <Field label="الشرح"><TA value={draft.desc} onChange={e=>setDraft({...draft,desc:e.target.value})} rows={2}/></Field>
          <div style={{display:'flex',gap:'8px',justifyContent:'flex-end'}}>
            <BtnSecondary onClick={()=>setEditing(false)}>إلغاء</BtnSecondary>
            <BtnPrimary onClick={()=>{onSave({...str,...draft});setEditing(false);}}>حفظ</BtnPrimary>
          </div>
        </>
      ):(
        <div style={{display:'flex',gap:'12px',alignItems:'flex-start'}}>
          <div style={{background:NAVY,color:'#fff',borderRadius:'8px',width:'32px',height:'32px',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'13px',fontWeight:'600',flexShrink:0,fontFamily:F}}>{idx+1}</div>
          <div style={{flex:1}}>
            <div style={{fontSize:'14px',fontWeight:'600',color:NAVY,fontFamily:F,marginBottom:'3px'}}>{str.title}</div>
            <div style={{fontSize:'12px',color:'#666',lineHeight:'1.6',fontFamily:F}}>{str.desc}</div>
            <div style={{display:'flex',gap:'6px',marginTop:'.5rem'}}>
              <Pill bg='#F3F4F6' fg='#555'>⚡ {tactics.filter(t=>t.strategyId===str.id).length} تكتيك</Pill>
              <Pill bg='#F3F4F6' fg='#555'>📄 {posts.filter(p=>{const t=tactics.find(x=>x.id===p.tacticId);return t?.strategyId===str.id;}).length} بوست</Pill>
            </div>
          </div>
          <div style={{display:'flex',gap:'5px'}}>
            <button onClick={()=>{setDraft({title:str.title,desc:str.desc||''});setEditing(true);}} style={{padding:'4px 8px',background:'#F3F4F6',color:'#555',border:'none',borderRadius:'6px',fontSize:'12px',cursor:'pointer'}}><i className="ti ti-edit" aria-hidden="true"/></button>
            {onDelete&&<button onClick={onDelete} style={{padding:'4px 8px',background:'#FEE2E2',color:'#B91C1C',border:'none',borderRadius:'6px',fontSize:'12px',cursor:'pointer'}}><i className="ti ti-trash" aria-hidden="true"/></button>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── TACTIC ITEM ── */
function TacticItem({tac,posts,onSave,onDelete}){
  const [editing,setEditing]=useState(false);
  const [draft,setDraft]=useState({title:tac.title,desc:tac.desc||''});
  return(
    <div style={{background:'#fff',borderRadius:'10px',padding:'.875rem 1rem',marginBottom:'.5rem',border:'1px solid #F3F4F6',borderRight:`3px solid ${TEAL}`}}>
      {editing?(
        <>
          <Field label="العنوان"><Inp value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})}/></Field>
          <Field label="الشرح"><TA value={draft.desc} onChange={e=>setDraft({...draft,desc:e.target.value})} rows={2}/></Field>
          <div style={{display:'flex',gap:'8px',justifyContent:'flex-end'}}>
            <BtnSecondary onClick={()=>setEditing(false)}>إلغاء</BtnSecondary>
            <BtnPrimary onClick={()=>{onSave({...tac,...draft});setEditing(false);}}>حفظ</BtnPrimary>
          </div>
        </>
      ):(
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start'}}>
          <div style={{flex:1}}>
            <div style={{fontSize:'13px',fontWeight:'600',color:NAVY,fontFamily:F,marginBottom:'3px'}}>{tac.title}</div>
            <div style={{fontSize:'12px',color:'#666',lineHeight:'1.6',fontFamily:F}}>{tac.desc}</div>
            {posts.filter(p=>p.tacticId===tac.id).length>0&&(
              <div style={{display:'flex',gap:'5px',flexWrap:'wrap',marginTop:'.5rem'}}>
                {posts.filter(p=>p.tacticId===tac.id).map(p=><Pill key={p.id} bg='#F3F4F6' fg='#555'>{p.title}</Pill>)}
              </div>
            )}
          </div>
          <div style={{display:'flex',gap:'5px',marginRight:'8px'}}>
            <button onClick={()=>{setDraft({title:tac.title,desc:tac.desc||''});setEditing(true);}} style={{padding:'4px 8px',background:'#F3F4F6',color:'#555',border:'none',borderRadius:'6px',fontSize:'12px',cursor:'pointer'}}><i className="ti ti-edit" aria-hidden="true"/></button>
            {onDelete&&<button onClick={onDelete} style={{padding:'4px 8px',background:'#FEE2E2',color:'#B91C1C',border:'none',borderRadius:'6px',fontSize:'12px',cursor:'pointer'}}><i className="ti ti-trash" aria-hidden="true"/></button>}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── STRATEGY PICKER ── */
function StrategyPicker({value,onChange,strategies}){
  const [open,setOpen]=useState(false);
  const ref=useRef();
  const sel=strategies.find(s=>s.id===value);
  useEffect(()=>{
    const h=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false);};
    document.addEventListener('mousedown',h);
    return()=>document.removeEventListener('mousedown',h);
  },[]);
  return(
    <div ref={ref} style={{position:'relative'}}>
      <div onClick={()=>setOpen(!open)}
        style={{padding:'.5rem .75rem',border:`1px solid ${open?TEAL:'#E5E7EB'}`,borderRadius:'8px',fontFamily:F,fontSize:'13px',background:'#fff',cursor:'pointer',display:'flex',justifyContent:'space-between',alignItems:'center',color:sel?NAVY:'#aaa'}}>
        <span>{sel?sel.title:'— اختر استراتيجية —'}</span>
        <i className="ti ti-chevron-down" style={{fontSize:'12px',color:'#888'}} aria-hidden="true"/>
      </div>
      {open&&(
        <div style={{position:'absolute',top:'calc(100% + 4px)',right:0,left:0,background:'#fff',border:'1px solid #E5E7EB',borderRadius:'10px',boxShadow:'0 8px 24px rgba(0,0,0,.12)',zIndex:9999,overflow:'hidden',maxHeight:'200px',overflowY:'auto'}}>
          <div onClick={()=>{onChange('');setOpen(false);}} style={{padding:'.625rem .875rem',fontFamily:F,fontSize:'12px',color:'#aaa',cursor:'pointer',borderBottom:'1px solid #F3F4F6'}}>— بدون استراتيجية —</div>
          {strategies.map(s=>(
            <div key={s.id} onClick={()=>{onChange(s.id);setOpen(false);}}
              style={{padding:'.625rem .875rem',fontFamily:F,fontSize:'13px',color:NAVY,cursor:'pointer',background:value===s.id?'#E8F7F0':'transparent',borderBottom:'1px solid #F9FAFB'}}>
              {s.title}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ══ LOGIN ══════════════════════════════════════════════ */
function LoginScreen({onLogin}){
  const [email,setEmail]=useState('');
  const [pass,setPass]=useState('');
  const [err,setErr]=useState('');
  const [loading,setLoading]=useState(false);
  const submit=async(e)=>{
    e.preventDefault();setLoading(true);setErr('');
    try{
      const r=await API.login(email,pass);
      localStorage.setItem('mkt_token',r.token);
      localStorage.setItem('mkt_user',JSON.stringify(r.user));
      onLogin(r.user);
    }catch(e){setErr(e.message);}
    setLoading(false);
  };
  return(
    <div style={{minHeight:'100vh',background:NAVY,display:'flex',alignItems:'center',justifyContent:'center',direction:'rtl',padding:'1rem'}}>
      <div style={{background:'#fff',borderRadius:'20px',padding:'2.5rem',width:'100%',maxWidth:'400px',boxShadow:'0 20px 60px rgba(0,0,0,.3)'}}>
        <div style={{textAlign:'center',marginBottom:'2rem'}}>
          <img src="/logo.png" alt="Proposly" style={{height:'40px',objectFit:'contain',marginBottom:'1rem'}}/>
          <div style={{fontSize:'22px',fontWeight:'700',color:NAVY,fontFamily:F,marginBottom:'4px'}}>مركز القيادة التسويقي</div>
          <div style={{fontSize:'13px',color:'#888',fontFamily:F}}>سجّل دخولك للمتابعة</div>
        </div>
        <form onSubmit={submit}>
          <Field label="البريد الإلكتروني">
            <Inp value={email} onChange={e=>setEmail(e.target.value)} placeholder="email@proposly.app" type="email" dir="ltr"/>
          </Field>
          <Field label="كلمة المرور">
            <Inp value={pass} onChange={e=>setPass(e.target.value)} placeholder="••••••••••" type="password" dir="ltr"/>
          </Field>
          {err&&<div style={{background:'#FEE2E2',border:'1px solid #FCA5A5',borderRadius:'8px',padding:'.625rem .875rem',fontSize:'12px',color:'#B91C1C',fontFamily:F,marginBottom:'.625rem'}}>{err}</div>}
          <button type="submit" disabled={loading||!email||!pass}
            style={{width:'100%',padding:'.875rem',background:(!email||!pass)?'#E5E7EB':NAVY,color:(!email||!pass)?'#aaa':'#fff',border:'none',borderRadius:'12px',fontFamily:F,fontSize:'14px',fontWeight:'600',cursor:(!email||!pass)?'not-allowed':'pointer',marginTop:'.5rem'}}>
            {loading?'جاري الدخول...':'دخول →'}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ══ MAIN APP ══════════════════════════════════════════ */
export default function App(){
  const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('mkt_user'));}catch{return null;}});
  const [tab,setTab]=useState('posts');
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [detailPost,setDetailPost]=useState(null);
  const [showUpload,setShowUpload]=useState(false);
  const [showSettings,setShowSettings]=useState(false);
  const [sideOpen,setSideOpen]=useState(true);
  const [genType,setGenType]=useState('post');
  const [genCount,setGenCount]=useState(4);
  const [generating,setGenerating]=useState(false);
  const [genError,setGenError]=useState('');
  const [showAddStr,setShowAddStr]=useState(false);
  const [showAddTac,setShowAddTac]=useState(false);
  const [ns,setNs]=useState({title:'',desc:''});
  const [nt,setNt]=useState({title:'',desc:'',strategyId:''});
  const [filterStatus,setFilterStatus]=useState('all');
  const [apiKeyInput,setApiKeyInput]=useState('');
  const [keyMsg,setKeyMsg]=useState('');

  useEffect(()=>{
    if(!user)return;
    (async()=>{
      setLoading(true);
      try{
        const r=await API.getData();
        const d=r.data;
        if(!d.strategies?.length) d.strategies=[...DEFAULT_STRATEGIES];
        if(!d.tactics?.length)    d.tactics=[...DEFAULT_TACTICS];
        if(!d.posts)              d.posts=[];
        setData(d);
      }catch(e){
        if(e.message.includes('مصرح')){localStorage.removeItem('mkt_token');localStorage.removeItem('mkt_user');setUser(null);}
      }
      setLoading(false);
    })();
  },[user]);

  const save=useCallback(async(nd)=>{
    setSaving(true);
    try{await API.saveData(nd);}catch(e){console.error(e);}
    setSaving(false);
  },[]);

  const update=(key,val)=>{
    const nd={...data,[key]:val};
    setData(nd);save(nd);
  };

  const updatePost=(post)=>{
    const posts=(data.posts||[]).map(p=>(p.id||p._id)===(post.id||post._id)?post:p);
    update('posts',posts);
    if(detailPost&&(detailPost.id||detailPost._id)===(post.id||post._id)) setDetailPost(post);
  };

  const deletePost=(post)=>{
    if(!confirm('حذف هذا البوست؟'))return;
    const nd={...data,
      posts:(data.posts||[]).filter(p=>(p.id||p._id)!==(post.id||post._id)),
      trash:{...data.trash,posts:[...(data.trash?.posts||[]),{...post,deletedAt:Date.now()}]}
    };
    setData(nd);save(nd);
    setDetailPost(null);
  };

  const addPost=(post)=>{
    const nd={...data,posts:[...(data.posts||[]),post]};
    setData(nd);save(nd);
    setShowUpload(false);
    setDetailPost(post);
  };

  const approveLibItem=(item)=>{
    if(item.libType==='strategy'){
      const nd={...data,strategies:[...data.strategies,{id:uid(),title:item.title,desc:item.desc||''}],library:(data.library||[]).filter(i=>i.id!==item.id)};
      setData(nd);save(nd);
    } else if(item.libType==='tactic'){
      const nd={...data,tactics:[...data.tactics,{id:uid(),title:item.title,desc:item.desc||'',strategyId:item.strategyId||''}],library:(data.library||[]).filter(i=>i.id!==item.id)};
      setData(nd);save(nd);
    } else {
      const tac=data.tactics.find(t=>t.id===item.tacticId);
      const post={id:uid(),title:item.title,caption:item.caption||item.desc||'',images:[],extra:item.extra||[],status:'draft',tacticId:item.tacticId||'',strategyId:item.strategyId||tac?.strategyId||'',platforms:['twitter','instagram'],week:'الأسبوع الثالث',day:'الأحد',createdAt:Date.now()};
      const nd={...data,posts:[...(data.posts||[]),post],library:(data.library||[]).filter(i=>i.id!==item.id)};
      setData(nd);save(nd);
    }
  };

  const generateLibrary=async()=>{
    setGenerating(true);setGenError('');
    try{
      const strList=(data.strategies||[]).map(s=>`${s.id}: ${s.title}`).join('\n');
      const tacList=(data.tactics||[]).map(t=>`${t.id} (${t.strategyId}): ${t.title}`).join('\n');
      const ctx=data.libCtx||'';
      let prompt='';
      if(genType==='strategy') prompt=`اقترح ${genCount} استراتيجيات تسويقية لبروبوزلي.\nالموجودة:\n${strList}\n${ctx}\nJSON فقط:\n{"items":[{"libType":"strategy","title":"...","desc":"..."}]}`;
      else if(genType==='tactic') prompt=`اقترح ${genCount} تكتيكات لبروبوزلي.\nالاستراتيجيات:\n${strList}\n${ctx}\nJSON فقط:\n{"items":[{"libType":"tactic","title":"...","desc":"...","strategyId":"s1"}]}`;
      else if(genType==='video') prompt=`اقترح ${genCount} أفكار فيديو لبروبوزلي.\n${strList}\n${ctx}\nJSON فقط:\n{"items":[{"libType":"video","contentType":"video","title":"...","caption":"...","strategyId":"...","tacticId":"...","extra":["..."]}]}`;
      else if(genType==='infographic') prompt=`اقترح ${genCount} أفكار إنفوجرافيك لبروبوزلي.\n${strList}\n${ctx}\nJSON فقط:\n{"items":[{"libType":"infographic","contentType":"infographic","title":"...","caption":"...","strategyId":"...","tacticId":"...","extra":["..."]}]}`;
      else prompt=`أنت مسوّق لبروبوزلي — منصة عروض تجارية عربية RTL.\nالاستراتيجيات:\n${strList}\nالتكتيكات:\n${tacList}\n${ctx}\nاقترح ${genCount} أفكار بوستات.\nJSON فقط:\n{"items":[{"libType":"post","title":"...","caption":"...","strategyId":"...","tacticId":"...","extra":["..."]}]}`;
      const r=await API.callAI({model:'claude-sonnet-4-6',max_tokens:2000,messages:[{role:'user',content:prompt}]});
      if(r.error)throw new Error(r.error.message||'خطأ من Anthropic');
      const raw=r.content?.[0]?.text||'';
      if(!raw)throw new Error('لم يرجع الذكاء الاصطناعي أي محتوى — تأكد من مفتاح API في الإعدادات');
      let parsed;
      try{ parsed=JSON.parse(raw.replace(/```json|```/g,'').trim()); }
      catch{ throw new Error('تعذّر قراءة الرد — حاول مرة أخرى'); }
      const newItems=(parsed.items||[]).map(i=>({...i,id:uid()}));
      if(!newItems.length)throw new Error('لم يتم توليد أي أفكار — حاول صياغة سياق مختلف');
      update('library',[...(data.library||[]),...newItems]);
    }catch(e){setGenError(e.message);}
    setGenerating(false);
  };

  const logout=()=>{localStorage.removeItem('mkt_token');localStorage.removeItem('mkt_user');setUser(null);};

  if(!user) return<LoginScreen onLogin={u=>setUser(u)}/>;
  if(loading) return<div style={{height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:F,color:'#888',background:'#F3F4F6'}}>جاري التحميل...</div>;
  if(!data)   return<div style={{height:'100vh',display:'flex',alignItems:'center',justifyContent:'center',fontFamily:F,color:'#B91C1C',background:'#F3F4F6'}}>تعذّر الاتصال بالسيرفر</div>;

  const posts=data.posts||[];
  const strategies=data.strategies||[];
  const tactics=data.tactics||[];
  const library=data.library||[];
  const trash=data.trash||{strategies:[],tactics:[],posts:[]};

  const filteredPosts=filterStatus==='all'?posts:posts.filter(p=>p.status===filterStatus);
  const published=posts.filter(p=>p.status==='published').length;
  const pending=posts.filter(p=>p.status==='pending_approval').length;
  const trashCount=(trash.strategies?.length||0)+(trash.tactics?.length||0)+(trash.posts?.length||0);
  const pct=posts.length?Math.round(published/posts.length*100):0;
  const roleLabel=user.role==='admin'?'مدير':user.role==='publisher'?'ناشر':'مصمم';

  const NAV=[
    {id:'posts',     label:'البوستات',      icon:'ti-layout-grid'},
    {id:'strategies',label:'الاستراتيجيات', icon:'ti-target',    hidden:user.role==='designer'},
    {id:'tactics',   label:'التكتيكات',     icon:'ti-bolt',      hidden:user.role==='designer'},
    {id:'library',   label:'المكتبة',       icon:'ti-bulb',      hidden:user.role==='designer'},
    {id:'hashtags',  label:'الهاشتاقات',    icon:'ti-hash'},
    ...(trashCount>0?[{id:'trash',label:'المحذوفات',icon:'ti-trash'}]:[]),
  ].filter(n=>!n.hidden);

  return(
    <div style={{fontFamily:F,direction:'rtl',background:'#F3F4F6',minHeight:'100vh',display:'flex'}}>

      {showUpload&&<UploadModal onSave={addPost} onClose={()=>setShowUpload(false)} strategies={strategies} tactics={tactics}/>}

      {/* SIDEBAR */}
      <div style={{width:sideOpen?'220px':'60px',background:'#F8F9FA',borderLeft:'1px solid #E5E7EB',minHeight:'100vh',display:'flex',flexDirection:'column',flexShrink:0,position:'sticky',top:0,height:'100vh',overflowY:'auto',transition:'width .2s'}}>
        {sideOpen&&(
          <div style={{padding:'1.25rem 1rem .875rem'}}>
            <img src="/logo.png" alt="Proposly" style={{height:'32px',objectFit:'contain',display:'block',margin:'0 auto',marginBottom:'1.125rem'}}/>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:'2px'}}>
              <div style={{fontSize:'20px',fontWeight:'700',color:TEAL,lineHeight:1}}>{published}<span style={{fontSize:'11px',color:'#aaa',fontWeight:'400'}}>/{posts.length}</span></div>
              <div style={{fontSize:'10px',color:TEAL,fontWeight:'600'}}>{pct}%</div>
            </div>
            <div style={{fontSize:'10px',color:'#999',marginBottom:'.5rem',fontFamily:F}}>منشور</div>
            <div style={{height:'3px',background:'#E5E7EB',borderRadius:'100px',overflow:'hidden',marginBottom:'.75rem'}}>
              <div style={{height:'3px',background:TEAL,borderRadius:'100px',width:`${pct}%`,transition:'width .6s'}}/>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'4px',marginBottom:'.875rem'}}>
              {[
                {n:posts.filter(p=>p.status==='draft').length,    l:'مسودة',   c:'#555'},
                {n:pending,                                        l:'مراجعة',  c:'#B45309'},
                {n:posts.filter(p=>p.status==='approved').length, l:'معتمد',   c:'#0F6E56'},
                {n:published,                                      l:'منشور',   c:'#7C3AED'},
              ].map((s,i)=>(
                <div key={i} style={{background:'#fff',border:'1px solid #E5E7EB',borderRadius:'7px',padding:'4px',textAlign:'center'}}>
                  <div style={{fontSize:'15px',fontWeight:'700',color:s.c,lineHeight:1}}>{s.n}</div>
                  <div style={{fontSize:'9px',color:'#999',marginTop:'2px'}}>{s.l}</div>
                </div>
              ))}
            </div>
            <div style={{display:'flex',alignItems:'center',gap:'7px',padding:'.5rem .625rem',background:'#fff',borderRadius:'9px',border:'1px solid #E5E7EB'}}>
              <div style={{width:'24px',height:'24px',borderRadius:'50%',background:NAVY,color:TEAL2,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'10px',fontWeight:'700',flexShrink:0}}>{user.name?.[0]}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:'11px',fontWeight:'600',color:NAVY,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{user.name}</div>
                <div style={{fontSize:'9px',color:'#999'}}>{roleLabel}</div>
              </div>
            </div>
          </div>
        )}
        {!sideOpen&&<div style={{padding:'.875rem 0',display:'flex',justifyContent:'center'}}><img src="/logo.png" alt="" style={{height:'26px',objectFit:'contain'}}/></div>}
        <div style={{height:'1px',background:'#E5E7EB',margin:`0 ${sideOpen?'.875rem':'8px'}`}}/>
        <nav style={{padding:`.5rem ${sideOpen?'.5rem':'4px'}`,flex:1}}>
          {NAV.map(item=>{
            const active=tab===item.id;
            return(
              <button key={item.id} onClick={()=>{setTab(item.id);setDetailPost(null);}}
                style={{display:'flex',alignItems:'center',gap:sideOpen?'9px':'0',padding:sideOpen?'.7rem .875rem':'.7rem',borderRadius:'10px',marginBottom:'1px',justifyContent:sideOpen?'flex-start':'center',background:active?NAVY:'transparent',color:active?'#fff':'rgba(13,27,62,.7)',cursor:'pointer',border:'none',width:'100%',fontFamily:F,fontSize:'14px',fontWeight:active?'600':'400',textAlign:'right',outline:'none',transition:'background .12s'}}>
                <i className={`ti ${item.icon}`} style={{fontSize:'17px',flexShrink:0}} aria-hidden="true"/>
                {sideOpen&&<span style={{flex:1}}>{item.label}</span>}
              </button>
            );
          })}
        </nav>
        <div style={{padding:`0 ${sideOpen?'.5rem':'4px'} .625rem`,borderTop:'1px solid #E5E7EB'}}>
          {sideOpen&&user.role==='admin'&&(
            <button onClick={()=>setShowSettings(!showSettings)}
              style={{display:'flex',alignItems:'center',gap:'9px',width:'100%',padding:'.65rem .875rem',background:'transparent',color:'rgba(13,27,62,.55)',border:'none',borderRadius:'10px',cursor:'pointer',fontFamily:F,fontSize:'13px'}}>
              <i className="ti ti-settings" style={{fontSize:'16px'}} aria-hidden="true"/> الإعدادات
            </button>
          )}
          <button onClick={()=>setSideOpen(!sideOpen)}
            style={{display:'flex',alignItems:'center',justifyContent:sideOpen?'flex-start':'center',gap:'9px',width:'100%',padding:'.65rem .875rem',background:'transparent',color:'rgba(13,27,62,.4)',border:'none',borderRadius:'10px',cursor:'pointer',fontFamily:F,fontSize:'13px'}}>
            <i className={`ti ${sideOpen?'ti-layout-sidebar-right':'ti-layout-sidebar'}`} style={{fontSize:'16px'}} aria-hidden="true"/>
            {sideOpen&&<span>طي القائمة</span>}
          </button>
          {sideOpen&&<button onClick={logout} style={{display:'flex',alignItems:'center',gap:'9px',width:'100%',padding:'.65rem .875rem',background:'transparent',color:'rgba(13,27,62,.4)',border:'none',borderRadius:'10px',cursor:'pointer',fontFamily:F,fontSize:'13px'}}>
            <i className="ti ti-logout" style={{fontSize:'16px'}} aria-hidden="true"/> خروج
          </button>}
        </div>
      </div>

      {/* SETTINGS MODAL */}
      {showSettings&&user.role==='admin'&&(
        <div onClick={()=>setShowSettings(false)} style={{position:'fixed',inset:0,background:'rgba(0,0,0,.5)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',direction:'rtl'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#fff',borderRadius:'16px',padding:'1.5rem',width:'440px',boxShadow:'0 20px 60px rgba(0,0,0,.2)'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'1.25rem'}}>
              <div style={{fontSize:'15px',fontWeight:'600',color:NAVY,fontFamily:F}}>⚙️ الإعدادات</div>
              <button onClick={()=>setShowSettings(false)} style={{background:'#F3F4F6',border:'none',fontSize:'16px',cursor:'pointer',color:'#666',width:'28px',height:'28px',borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center'}}><i className="ti ti-x" aria-hidden="true"/></button>
            </div>
            <Field label="مفتاح Anthropic API">
              <div style={{display:'flex',gap:'8px'}}>
                <input type="password" value={apiKeyInput} onChange={e=>setApiKeyInput(e.target.value)}
                  placeholder="sk-ant-api03-..." dir="ltr"
                  style={{flex:1,padding:'.5rem .75rem',border:'1px solid #E5E7EB',borderRadius:'8px',fontFamily:'monospace',fontSize:'12px',outline:'none'}}/>
                <BtnPrimary onClick={async()=>{
                  try{
                    await API.saveApiKey(apiKeyInput);
                    setKeyMsg('✅ تم الحفظ');
                    setApiKeyInput('');
                    setTimeout(()=>{setShowSettings(false);setKeyMsg('');},900);
                  }catch(e){setKeyMsg('❌ '+e.message);}
                }} disabled={!apiKeyInput.trim()}>حفظ</BtnPrimary>
              </div>
              {keyMsg&&<div style={{fontSize:'11px',color:keyMsg.startsWith('✅')?TEAL:'#B91C1C',marginTop:'4px',fontFamily:F}}>{keyMsg}</div>}
            </Field>
            <div style={{display:'flex',justifyContent:'flex-end',marginTop:'1rem'}}>
              <BtnSecondary onClick={()=>setShowSettings(false)}>إغلاق</BtnSecondary>
            </div>
          </div>
        </div>

      )}

      {/* MAIN */}
      <div style={{flex:1,minWidth:0,display:'flex',flexDirection:'column',height:'100vh',overflow:'hidden'}}>

        {/* ── POSTS ── */}
        {tab==='posts'&&(
          detailPost?(
            <PostDetail
              post={detailPost} user={user} strategies={strategies} tactics={tactics}
              onBack={()=>setDetailPost(null)}
              onUpdate={updatePost}
              onDelete={deletePost}
            />
          ):(
            <>
              <div style={{padding:'1rem 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6',display:'flex',alignItems:'center',gap:'10px'}}>
                <div style={{flex:1}}>
                  <div style={{fontSize:'17px',fontWeight:'600',color:NAVY,fontFamily:F}}>البوستات</div>
                </div>
                {/* Filter */}
                <div style={{display:'flex',gap:'5px'}}>
                  {[{id:'all',ar:'الكل'},{id:'draft',ar:'مسودة'},{id:'pending_approval',ar:'مراجعة'},{id:'approved',ar:'معتمد'},{id:'published',ar:'منشور'}].map(f=>(
                    <button key={f.id} onClick={()=>setFilterStatus(f.id)}
                      style={{padding:'.35rem .75rem',borderRadius:'20px',border:`1px solid ${filterStatus===f.id?NAVY:'#E5E7EB'}`,background:filterStatus===f.id?NAVY:'#fff',color:filterStatus===f.id?'#fff':'#666',fontFamily:F,fontSize:'11px',cursor:'pointer',fontWeight:filterStatus===f.id?'600':'400'}}>
                      {f.ar}
                    </button>
                  ))}
                </div>
                {(user.role==='admin'||user.role==='publisher'||user.role==='designer')&&(
                  <button onClick={()=>setShowUpload(true)}
                    style={{display:'flex',alignItems:'center',gap:'6px',padding:'.6rem 1.25rem',background:NAVY,color:'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>
                    <i className="ti ti-plus" style={{fontSize:'16px'}} aria-hidden="true"/> بوست جديد
                  </button>
                )}
              </div>
              <div style={{flex:1,overflowY:'auto',padding:'1rem 1.5rem'}}>
                {saving&&<div style={{fontSize:'11px',color:TEAL,fontFamily:F,marginBottom:'.5rem',display:'flex',alignItems:'center',gap:'4px'}}><i className="ti ti-loader-2" style={{fontSize:'13px'}} aria-hidden="true"/> جاري الحفظ...</div>}
                {filteredPosts.length===0?(
                  <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',height:'60%',gap:'12px',color:'#ccc'}}>
                    <i className="ti ti-photo" style={{fontSize:'56px'}} aria-hidden="true"/>
                    <div style={{fontSize:'14px',fontFamily:F,color:'#aaa'}}>لا توجد بوستات بعد</div>
                    {(user.role==='admin'||user.role==='publisher'||user.role==='designer')&&(
                      <button onClick={()=>setShowUpload(true)}
                        style={{padding:'.6rem 1.5rem',background:TEAL,color:'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>
                        + ارفع أول صورة
                      </button>
                    )}
                  </div>
                ):(
                  <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(260px,1fr))',gap:'14px'}}>
                    {filteredPosts.map(p=>(
                      <GalleryCard key={p.id||p._id} post={p} onClick={()=>setDetailPost(p)}/>
                    ))}
                  </div>
                )}
              </div>
            </>
          )
        )}

        {/* ── STRATEGIES ── */}
        {tab==='strategies'&&user.role!=='designer'&&(
          <div style={{flex:1,overflowY:'auto'}}>
            <div style={{padding:'1rem 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6'}}>
              <div style={{fontSize:'17px',fontWeight:'600',color:NAVY,fontFamily:F}}>الاستراتيجيات</div>
            </div>
            <div style={{padding:'1rem 1.5rem 3rem'}}>
              {strategies.map((str,i)=>(
                <StrategyItem key={str.id} str={str} idx={i} tactics={tactics} posts={posts}
                  onSave={u=>update('strategies',strategies.map(s=>s.id===str.id?u:s))}
                  onDelete={!DEFAULT_STRATEGIES.find(s=>s.id===str.id)?()=>{if(confirm('حذف؟'))update('strategies',strategies.filter(s=>s.id!==str.id));}:null}
                />
              ))}
              {showAddStr?(
                <div style={{background:'#fff',borderRadius:'12px',padding:'1.25rem',border:`1px solid ${TEAL}`}}>
                  <Field label="العنوان *"><Inp value={ns.title} onChange={e=>setNs({...ns,title:e.target.value})} placeholder="عنوان الاستراتيجية"/></Field>
                  <Field label="الشرح"><TA value={ns.desc} onChange={e=>setNs({...ns,desc:e.target.value})} rows={2}/></Field>
                  <div style={{display:'flex',gap:'8px',justifyContent:'flex-end'}}>
                    <BtnSecondary onClick={()=>setShowAddStr(false)}>إلغاء</BtnSecondary>
                    <BtnPrimary onClick={()=>{if(!ns.title.trim())return;update('strategies',[...strategies,{id:uid(),...ns}]);setNs({title:'',desc:''});setShowAddStr(false);}}>حفظ</BtnPrimary>
                  </div>
                </div>
              ):(
                <button onClick={()=>setShowAddStr(true)} style={{width:'100%',padding:'.75rem',background:'#fff',color:TEAL,border:`1.5px dashed ${TEAL}`,borderRadius:'10px',fontFamily:F,fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>+ إضافة استراتيجية</button>
              )}
            </div>
          </div>
        )}

        {/* ── TACTICS ── */}
        {tab==='tactics'&&user.role!=='designer'&&(
          <div style={{flex:1,overflowY:'auto'}}>
            <div style={{padding:'1rem 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6'}}>
              <div style={{fontSize:'17px',fontWeight:'600',color:NAVY,fontFamily:F}}>التكتيكات</div>
            </div>
            <div style={{padding:'1rem 1.5rem 3rem'}}>
              {strategies.map(str=>{
                const tacs=tactics.filter(t=>t.strategyId===str.id);
                return(
                  <div key={str.id} style={{marginBottom:'1.25rem'}}>
                    <SecLabel>🎯 {str.title}</SecLabel>
                    {tacs.length===0&&<div style={{fontSize:'12px',color:'#bbb',padding:'.5rem 1rem',background:'#fff',borderRadius:'8px',fontFamily:F}}>لا تكتيكات بعد</div>}
                    {tacs.map(tac=>(
                      <TacticItem key={tac.id} tac={tac} posts={posts}
                        onSave={u=>update('tactics',tactics.map(t=>t.id===tac.id?u:t))}
                        onDelete={!DEFAULT_TACTICS.find(t=>t.id===tac.id)?()=>update('tactics',tactics.filter(t=>t.id!==tac.id)):null}
                      />
                    ))}
                  </div>
                );
              })}
              {showAddTac?(
                <div style={{background:'#fff',borderRadius:'12px',padding:'1.25rem',border:`1px solid ${TEAL}`}}>
                  <Field label="الاستراتيجية *"><StrategyPicker value={nt.strategyId} onChange={v=>setNt({...nt,strategyId:v})} strategies={strategies}/></Field>
                  <Field label="عنوان التكتيك *"><Inp value={nt.title} onChange={e=>setNt({...nt,title:e.target.value})} placeholder="عنوان التكتيك"/></Field>
                  <Field label="الشرح"><TA value={nt.desc} onChange={e=>setNt({...nt,desc:e.target.value})} rows={2}/></Field>
                  <div style={{display:'flex',gap:'8px',justifyContent:'flex-end'}}>
                    <BtnSecondary onClick={()=>setShowAddTac(false)}>إلغاء</BtnSecondary>
                    <BtnPrimary onClick={()=>{if(!nt.title.trim()||!nt.strategyId)return;update('tactics',[...tactics,{id:uid(),...nt}]);setNt({title:'',desc:'',strategyId:''});setShowAddTac(false);}}>حفظ</BtnPrimary>
                  </div>
                </div>
              ):(
                <button onClick={()=>setShowAddTac(true)} style={{width:'100%',padding:'.75rem',background:'#fff',color:TEAL,border:`1.5px dashed ${TEAL}`,borderRadius:'10px',fontFamily:F,fontSize:'13px',fontWeight:'600',cursor:'pointer'}}>+ إضافة تكتيك</button>
              )}
            </div>
          </div>
        )}

        {/* ── LIBRARY ── */}
        {tab==='library'&&user.role!=='designer'&&(
          <div style={{flex:1,overflowY:'auto'}}>
            <div style={{padding:'1rem 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6'}}>
              <div style={{fontSize:'17px',fontWeight:'600',color:NAVY,fontFamily:F}}>مكتبة الأفكار</div>
            </div>
            <div style={{padding:'1rem 1.5rem 3rem'}}>
              {/* Context */}
              <div style={{background:'#fff',borderRadius:'12px',padding:'1rem',marginBottom:'.875rem',border:'1px solid #F3F4F6'}}>
                <div style={{fontSize:'11px',fontWeight:'600',color:NAVY,marginBottom:'.5rem',fontFamily:F}}>🧠 سياق بروبوزلي</div>
                <TA value={data.libCtx||''} onChange={e=>update('libCtx',e.target.value)} placeholder={'مستجدات بروبوزلي...\nمثلاً: أطلقنا ميزة التوقيع الإلكتروني'} rows={3}/>
              </div>
              {/* Type selector */}
              <div style={{background:'#fff',borderRadius:'12px',padding:'.875rem',marginBottom:'.875rem',display:'flex',gap:'6px',flexWrap:'wrap',alignItems:'center',border:'1px solid #F3F4F6'}}>
                <span style={{fontSize:'11px',color:'#999',fontFamily:F,marginLeft:'4px'}}>نوع التوليد:</span>
                {GEN_TYPES.map(gt=>(
                  <button key={gt.id} onClick={()=>setGenType(gt.id)}
                    style={{display:'flex',alignItems:'center',gap:'5px',padding:'.35rem .875rem',borderRadius:'20px',border:`1px solid ${genType===gt.id?TEAL:'#E5E7EB'}`,background:genType===gt.id?'#E8F7F0':'#fff',color:genType===gt.id?'#0F6E56':'#666',fontFamily:F,fontSize:'12px',fontWeight:genType===gt.id?'600':'400',cursor:'pointer'}}>
                    <i className={`ti ${gt.icon}`} style={{fontSize:'13px'}} aria-hidden="true"/> {gt.label}
                  </button>
                ))}
              </div>
              {/* Generate */}
              <div style={{display:'flex',gap:'8px',marginBottom:'.875rem'}}>
                <button onClick={generateLibrary} disabled={generating}
                  style={{flex:1,padding:'.875rem',background:generating?'#eee':NAVY,color:generating?'#999':'#fff',border:'none',borderRadius:'12px',fontFamily:F,fontSize:'14px',fontWeight:'600',cursor:generating?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px'}}>
                  <i className={generating?'ti ti-loader-2':'ti ti-sparkles'} style={{fontSize:'16px'}} aria-hidden="true"/>
                  {generating?'جاري التوليد...':'توليد '+GEN_TYPES.find(g=>g.id===genType)?.label}
                </button>
                <select value={genCount} onChange={e=>setGenCount(Number(e.target.value))}
                  style={{padding:'.875rem .75rem',border:'1px solid #E5E7EB',borderRadius:'12px',fontFamily:F,fontSize:'13px',fontWeight:'600',background:'#fff',cursor:'pointer',color:NAVY}}>
                  {[2,4,6,8].map(n=><option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              {genError&&<div style={{background:'#FEE2E2',border:'1px solid #FCA5A5',borderRadius:'10px',padding:'.75rem',marginBottom:'.875rem',fontSize:'12px',color:'#B91C1C',fontFamily:F}}>{genError}</div>}
              {library.length===0&&!generating&&<div style={{textAlign:'center',padding:'2.5rem',color:'#bbb',fontFamily:F,fontSize:'14px'}}>لا أفكار بعد — اضغط توليد</div>}
              {library.map(item=>{
                const isStr=item.libType==='strategy',isTac=item.libType==='tactic';
                return(
                  <div key={item.id} style={{background:'#fff',borderRadius:'12px',padding:'1rem',marginBottom:'.75rem',border:'1px solid #F3F4F6',borderRight:`4px solid ${isStr?NAVY:isTac?TEAL:TEAL2}`}}>
                    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:'.5rem'}}>
                      <div style={{display:'flex',gap:'5px',flexWrap:'wrap'}}>
                        {isStr&&<Pill bg='#EBF1FF' fg={NAVY}>🎯 استراتيجية</Pill>}
                        {isTac&&<Pill bg='#E8F7F0' fg='#0F6E56'>⚡ تكتيك</Pill>}
                        {!isStr&&!isTac&&<Pill bg='#F3F4F6' fg='#555'>📝 بوست</Pill>}
                      </div>
                      <button onClick={()=>{update('library',(data.library||[]).filter(i=>i.id!==item.id));}} style={{background:'none',border:'none',color:'#ccc',cursor:'pointer',fontSize:'16px'}}><i className="ti ti-x" aria-hidden="true"/></button>
                    </div>
                    <div style={{fontSize:'14px',fontWeight:'600',color:NAVY,marginBottom:'.5rem',fontFamily:F}}>{item.title}</div>
                    {(item.desc||item.caption)&&<div style={{fontSize:'13px',color:'#555',lineHeight:'1.7',fontFamily:F,background:'#F8F9FA',borderRadius:'8px',padding:'.625rem .875rem',marginBottom:'.625rem',whiteSpace:'pre-line'}}>{item.desc||item.caption}</div>}
                    <button onClick={()=>approveLibItem(item)}
                      style={{width:'100%',padding:'.6rem',background:TEAL,color:'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>
                      ✓ {isStr?'أضفها للاستراتيجيات':isTac?'أضفها للتكتيكات':'أضفها للبوستات'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── HASHTAGS ── */}
        {tab==='hashtags'&&(
          <div style={{flex:1,overflowY:'auto'}}>
            <div style={{padding:'1rem 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6'}}>
              <div style={{fontSize:'17px',fontWeight:'600',color:NAVY,fontFamily:F}}>الهاشتاقات</div>
            </div>
            <div style={{padding:'1rem 1.5rem 3rem'}}>
              <div style={{background:'#fff',borderRadius:'12px',padding:'1rem',marginBottom:'.75rem',border:'1px solid #F3F4F6'}}>
                <div style={{fontSize:'11px',fontWeight:'600',color:NAVY,marginBottom:'.5rem',fontFamily:F}}>الهاشتاقات الثابتة</div>
                <div style={{display:'flex',flexWrap:'wrap',gap:'6px',marginBottom:'.75rem'}}>{COMMON_TAGS.map(t=><span key={t} style={{fontSize:'11px',padding:'3px 10px',borderRadius:'20px',background:'#E8F7F0',color:'#0F6E56',fontWeight:'500',fontFamily:F}}>{t}</span>)}</div>
                <button onClick={()=>navigator.clipboard.writeText(COMMON_TAGS.join(' '))} style={{padding:'.45rem .875rem',background:NAVY,color:'#fff',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>نسخ الكل</button>
              </div>
              {posts.filter(p=>(p.extra||[]).length>0).map(p=>(
                <div key={p.id||p._id} style={{background:'#fff',borderRadius:'12px',padding:'1rem',marginBottom:'.5rem',border:'1px solid #F3F4F6'}}>
                  <div style={{fontSize:'13px',fontWeight:'600',color:NAVY,marginBottom:'.5rem',fontFamily:F}}>{p.title}</div>
                  <div style={{display:'flex',flexWrap:'wrap',gap:'5px',marginBottom:'.625rem'}}>{(p.extra||[]).map(t=><span key={t} style={{fontSize:'11px',padding:'2px 8px',borderRadius:'20px',background:'#EBF1FF',color:'#185FA5',fontFamily:F}}>{t}</span>)}</div>
                  <button onClick={()=>navigator.clipboard.writeText([...COMMON_TAGS,...(p.extra||[])].join(' '))} style={{padding:'.35rem .875rem',background:NAVY,color:'#fff',border:'none',borderRadius:'7px',fontFamily:F,fontSize:'11px',fontWeight:'600',cursor:'pointer'}}>نسخ هاشتاقات هذا البوست</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TRASH ── */}
        {tab==='trash'&&(
          <div style={{flex:1,overflowY:'auto'}}>
            <div style={{padding:'1rem 1.5rem',background:'#fff',borderBottom:'1px solid #F3F4F6'}}>
              <div style={{fontSize:'17px',fontWeight:'600',color:NAVY,fontFamily:F}}>سلة المحذوفات</div>
            </div>
            <div style={{padding:'1rem 1.5rem 3rem'}}>
              {(trash.posts||[]).length===0&&<div style={{textAlign:'center',padding:'3rem',color:'#bbb',fontFamily:F}}>السلة فارغة</div>}
              {(trash.posts||[]).map(item=>(
                <div key={item.id||item._id} style={{background:'#fff',borderRadius:'10px',padding:'.875rem 1rem',marginBottom:'.5rem',display:'flex',alignItems:'center',gap:'10px',border:'1px solid #F3F4F6'}}>
                  {item.images?.[0]&&<img src={item.images[0]} alt="" style={{width:'48px',height:'48px',objectFit:'cover',borderRadius:'8px',flexShrink:0}}/>}
                  <div style={{flex:1}}>
                    <div style={{fontSize:'13px',fontWeight:'600',color:NAVY,fontFamily:F}}>{item.title}</div>
                  </div>
                  <button onClick={()=>{const nd={...data,posts:[...posts,{...item,status:'draft'}],trash:{...trash,posts:trash.posts.filter(x=>(x.id||x._id)!==(item.id||item._id))}};setData(nd);save(nd);}} style={{padding:'.45rem .875rem',background:'#E8F7F0',color:'#0F6E56',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',fontWeight:'600',cursor:'pointer'}}>استعادة</button>
                  <button onClick={()=>{const nd={...data,trash:{...trash,posts:trash.posts.filter(x=>(x.id||x._id)!==(item.id||item._id))}};setData(nd);save(nd);}} style={{padding:'.45rem .875rem',background:'#FEE2E2',color:'#B91C1C',border:'none',borderRadius:'8px',fontFamily:F,fontSize:'12px',cursor:'pointer'}}>حذف نهائي</button>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
