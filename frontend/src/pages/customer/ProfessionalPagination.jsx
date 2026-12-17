import {useState} from 'react';
export default function ProfessionalPagination({people,renderProfessional}) {
 const [requested,setPage]=useState(1);
 const pages=Math.max(1,Math.ceil(people.length/12));
 const page=Math.min(requested,pages);
 return <><div className="cw-professional-grid">{people.slice((page-1)*12,page*12).map(renderProfessional)}</div>{pages>1 && <nav aria-label="Professional pages" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:12,flexWrap:'wrap',marginTop:24}}><button type="button" className="cw-secondary" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</button><span aria-live="polite">Page {page} of {pages} · {people.length} professionals</span><button type="button" className="cw-secondary" disabled={page===pages} onClick={()=>setPage(page+1)}>Next</button></nav>}</>;
}
