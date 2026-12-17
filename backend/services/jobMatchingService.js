const Request=require('../models/ServiceRequest');
const Application=require('../models/ServiceApplication');
const {embedRankInputs}=require('./ollamaService');
const clean=v=>typeof v==='string'?v.trim():'';
const category=u=>({'Painter':'Painting','AC Technician':'AC Repair','Cleaning Professional':'Cleaning'}[u.profession]||clean(u.profession));
const cosine=(a,b)=>{let dot=0,x=0,y=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];x+=a[i]**2;y+=b[i]**2;}return x&&y?Math.max(0,Math.min(1,dot/Math.sqrt(x*y))):0;};
async function matchJobs(user){
 const cat=category(user);if(!cat)return [];
 const applied=await Application.distinct('request',{professional:user._id});
 const rows=await Request.find({category:cat,status:'Open',_id:{$nin:applied}}).sort({createdAt:-1}).limit(30).select('title category description location date budget').lean();
 if(!rows.length)return [];
 const skills=Array.isArray(user.skills)?user.skills.filter(s=>typeof s==='string').join(' '):clean(user.skills);
 const profile=[cat,skills,clean(user.about),clean(user.experienceBand)].join(' ').slice(0,1000);
 const vectors=await embedRankInputs([profile,...rows.map(r=>[r.category,r.title,r.description].join(' ').slice(0,1000))]);
 const city=clean(user.city).toLowerCase();
 return rows.map((r,i)=>{const local=!!city&&clean(r.location).toLowerCase().includes(city);const score=Math.round(40+50*cosine(vectors[0],vectors[i+1])+(local?10:0));return {id:String(r._id),title:r.title,category:r.category,location:r.location,date:r.date,budget:r.budget,score,reason:'Matching service category; ranked by semantic profile relevance'+(local?'; matching city text':'')+'.'};}).sort((a,b)=>b.score-a.score).slice(0,5);
}
module.exports={matchJobs};
