// The adjacent card heading supplies the accessible name.
function Mark({children}){
  return <svg className="service-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">{children}</svg>;
}

export function HeartLens(){
  return <Mark>
    <g stroke="var(--lens,#07575e)" strokeLinecap="round">
      <path d="m31 33 10 10" strokeWidth="7"/>
      <circle cx="21" cy="23" r="15" fill="#fff" strokeWidth="4.3"/>
    </g>
    <path fill="#36cc9c" d="M21 31c-1.8-1.6-8.1-6-8.1-10a4.5 4.5 0 0 1 8.1-2.7 4.5 4.5 0 0 1 8.1 2.7c0 4-6.3 8.4-8.1 10Z"/>
    <path stroke="#f6a600" strokeWidth="2.7" strokeLinecap="round" d="m33 7 1-4m3 7 3.5-3m-.5 7 4-.2"/>
  </Mark>;
}

export function SampleTube(){
  return <Mark>
    <g transform="rotate(25 24 24)">
      <path d="M16 13h16v23a8 8 0 0 1-16 0Z" fill="#fff"/>
      <path d="M16 25c6 0 9-7 16-7v18a8 8 0 0 1-16 0Z" fill="#869aff"/>
      <path d="M16 13v23a8 8 0 0 0 16 0V13" stroke="var(--tube,#254bc8)" strokeWidth="3.6"/>
      <path d="M14.5 13h19" stroke="var(--tube,#254bc8)" strokeWidth="4.3" strokeLinecap="round"/>
      <circle cx="22" cy="35" r="2.4" fill="#fff"/><circle cx="26" cy="28" r="1.8" fill="#fff"/>
    </g>
    <circle cx="30" cy="8.5" r="2" fill="#f6a600"/><circle cx="35" cy="3.6" r="3" fill="#ffb51e"/>
  </Mark>;
}

export function LeafShield(){
  return <Mark>
    <path fill="#f5a806" d="M24 3Q16 8 6 10v9q0 18 18 26l1-22Z"/>
    <path fill="#d76909" d="M24 3q8 5 18 7v9q0 18-18 26Z"/>
    <path stroke="#fff" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" d="m15 26 5.5 6L28 23"/>
    <path fill="#fff" d="M25 25Q21 14 37 14q-1 13-10 12 2-5 6-9-6 3-8 8Z"/>
  </Mark>;
}

export function ClinicPin(){
  return <Mark>
    <ellipse cx="24" cy="40" rx="16" ry="4.6" fill="#f88bbb"/>
    <path fill="#c50c60" d="M24 3A15 15 0 0 0 9 18c0 7 8 15 14 22q1 1 2 0c6-7 14-15 14-22A15 15 0 0 0 24 3Z"/>
    <path stroke="white" strokeWidth="5.6" strokeLinecap="round" d="M19 18h10m-5-5v10"/>
  </Mark>;
}
