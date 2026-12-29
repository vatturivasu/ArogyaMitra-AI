import './ServiceMarks.css';

export function ServiceMark({service}){
  return <span className="service-mark" data-service={service} aria-hidden="true"/>;
}
