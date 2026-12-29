// All geometry is in the same viewBox so the earpieces and bell scale together.
export default function Scope(){
  return <svg className="scope" aria-hidden="true" viewBox="0 0 470 400" fill="none">
    <defs>
      <linearGradient id="metal" x2=".8" y2="1">
        <stop stopColor="#fffce6"/><stop offset=".45" stopColor="#88c9bf"/><stop offset=".72" stopColor="#fffbe5"/><stop offset="1" stopColor="#64aca6"/>
      </linearGradient>
      <path id="hose" d="M169 220v39c0 129 197 124 197 0v-32"/>
      <path id="ears" d="M134 49C48 15 48 194 169 222C290 194 290 15 204 49"/>
    </defs>
    <g stroke="#98d6ca" opacity=".38">
      {[153,166,179,192].map(r=><circle key={r} cx="238" cy="204" r={r}/>)}
    </g>
    <circle cx="238" cy="204" r="141" fill="#a1d6bf"/>
    <path fill="#76bda9" d="M101 237Q276 289 361 135A141 141 0 0 1 101 237Z"/>
    <g strokeLinecap="round" strokeLinejoin="round" transform="rotate(-19 240 200)">
      <use href="#hose" stroke="#062e35" strokeWidth="25"/>
      <use href="#hose" stroke="#17585a" strokeWidth="15"/>
      <use href="#hose" stroke="#498681" strokeWidth="3" transform="translate(-3 -3)"/>
      <use href="#ears" stroke="#073c43" strokeWidth="17"/>
      <use href="#ears" stroke="url(#metal)" strokeWidth="11"/>
      <path d="M99 169Q124 207 169 221Q214 207 239 169" stroke="#082f39" strokeWidth="23"/>
      <path d="M99 169Q124 207 169 221Q214 207 239 169" stroke="#1a6061" strokeWidth="12"/>
      <path d="M124 45l15 6m60 0 15-6" stroke="#092f37" strokeWidth="24"/>
      <path d="M124 41l15 6m60 0 15-6" stroke="#417d7d" strokeWidth="6"/>
      <path d="M169 232v10m197-25v19" stroke="#052c34" strokeWidth="28"/>
      <path d="M169 233v8m197-27v21" stroke="#edb45a" strokeWidth="21" strokeLinecap="butt"/>
      <g transform="translate(366 177)">
        <circle r="58" fill="#082f39"/>
        <circle r="51" fill="url(#metal)"/>
        <circle r="42" fill="#faf4df" stroke="#136061" strokeWidth="4"/>
        <circle r="35" stroke="#d8bb85"/>
        <path d="M-18 0h36M0-18v36" stroke="#096561" strokeWidth="11"/>
      </g>
    </g>
    <g stroke="#ffce75" strokeWidth="4" strokeLinecap="round">
      <path d="M343 40v22m-11-11h22M68 281v18m-9-9h18"/>
      <circle cx="425" cy="226" r="5"/><circle cx="51" cy="110" r="4"/>
    </g>
  </svg>;
}
