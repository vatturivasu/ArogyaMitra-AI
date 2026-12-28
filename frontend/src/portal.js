export const server=import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const words=(lang)=>(en,te,hi=en)=>lang==='te'?te:lang==='hi'?hi:en;
export const labels={
  en:['Home','Health library','AI assistant','Document Lab','Analytics','Health schemes','Nearby centers'],
  te:['హోమ్','ఆరోగ్య గ్రంథాలయం','ఏఐ సహాయకుడు','పత్ర విశ్లేషణ','గణాంకాలు','ప్రభుత్వ పథకాలు','సమీప కేంద్రాలు'],
  hi:['होम','स्वास्थ्य पुस्तकालय','एआई सहायक','दस्तावेज़','आँकड़े','सरकारी योजनाएँ','नजदीकी केंद्र']
};
export const paths=['/','/guidance','/assistant','/documents','/analytics','/schemes','/centers'];
export function saved(key){
  try{return JSON.parse(sessionStorage.getItem(key)||'[]')}catch{return []}
}
export function track(kind,start,success,tokens,retrieval){
  const log=saved('activity');
  log.unshift({kind,success,ms:Math.round(performance.now()-start),tokens:tokens||0,retrieval});
  sessionStorage.setItem('activity',JSON.stringify(log.slice(0,100)));
}
export function remember(topic){
  sessionStorage.setItem('recent',JSON.stringify([topic,...saved('recent').filter(r=>r.id!==topic.id)].slice(0,5)));
}
