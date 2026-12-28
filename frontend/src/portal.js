export const server=import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const words=(lang)=>(en,te,hi=en)=>lang==='te'?te:lang==='hi'?hi:en;
export const labels={
  en:['Home','Health library','Diagnosis guide','Medical tests','Doctor visit','Health schemes','Nearby centers'],
  te:['హోమ్','ఆరోగ్య గ్రంథాలయం','వ్యాధి నిర్ధారణ','వైద్య పరీక్షలు','వైద్యుడితో భేటీ','ప్రభుత్వ పథకాలు','సమీప కేంద్రాలు'],
  hi:['होम','स्वास्थ्य पुस्तकालय','निदान गाइड','चिकित्सा जाँच','डॉक्टर से भेंट','सरकारी योजनाएँ','नजदीकी केंद्र']
};
export const paths=['/','/guidance','/assistant','/tests','/visit','/schemes','/centers'];
export function saved(key){
  try{return JSON.parse(sessionStorage.getItem(key)||'[]')}catch{return []}
}
export function remember(topic){
  sessionStorage.setItem('recent',JSON.stringify([topic,...saved('recent').filter(r=>r.id!==topic.id)].slice(0,5)));
}
