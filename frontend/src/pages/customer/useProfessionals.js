import { useSession } from "../auth/SessionContext";
import { useEffect, useState } from "react";
export function useProfessionals() {
  const {cache} = useSession();
  const [professionals, setProfessionals] = useState(() => cache.get("professionals") || []);
  const [loading, setLoading] = useState(() => !cache.has("professionals"));
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${(import.meta.env.VITE_API_URL || (import.meta.env.PROD ? window.location.origin : "http://localhost:5000"))}/api/professionals`, { credentials: "include", signal: controller.signal })
      .then(async res => { const data = await res.json(); if (!res.ok || !data.success) throw new Error(data.message || "Unable to load professionals"); return data; })
      .then(data => { if(controller.signal.aborted) return; const records = data.professionals.map(p => ({ ...p, category: ({Painter:"Painting", "AC Technician":"AC Repair", "Cleaning Professional":"Cleaning"})[p.profession] || p.profession, initials: p.name.split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join("").toUpperCase(), color:"teal", available:p.availability === "available", unavailable:p.availability !== "available", distance:p.location || "Location not provided", experience:p.experienceBand || `${p.experience} years`, price:null, reviews:p.totalReviews, rating:p.totalReviews ? p.rating : 0 })); cache.set("professionals", records); setProfessionals(records); })
      .catch(e => { if(e.name !== "AbortError") setError(e.message); })
      .finally(() => { if(!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);
  return {professionals, loading, error};
}
