import { useId, useState } from "react";
import { Eye, EyeOff, LockKeyhole, UsersRound, Wrench, BriefcaseBusiness, UserRound, ShieldCheck, Check, ClipboardList, Hammer } from "lucide-react";

export function PasswordField({ leadingIcon = false, ...props }) {
  const [visible, setVisible] = useState(false);
  return <div className={`auth-password${leadingIcon ? " auth-icon-input" : ""}`}>
    {leadingIcon && <LockKeyhole className="auth-input-icon" size={18} aria-hidden="true" />}
    <input {...props} type={visible ? "text" : "password"} />
    <button type="button" className="auth-eye" aria-label={visible ? "Hide password" : "Show password"} title={visible ? "Hide password" : "Show password"} aria-pressed={visible} onClick={() => setVisible(v => !v)}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button>
  </div>;
}

// Decorative, scalable artwork. Unique SVG IDs avoid gradient collisions.
export function AuthOrbit({ variant = "connection" }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const paint = key => `url(#${id}-${key})`;
  const tile = (x,y,size,Icon,gold=false,delay=false) => <g transform={`translate(${x} ${y})`}><g className={`auth-float${delay ? " auth-float-late" : ""}`}>
    <rect x="3" y="7" width={size} height={size} rx="19" fill="#00191f" opacity=".8" />
    <rect width={size} height={size} rx="19" fill={paint(gold ? "goldTile" : "tile")} stroke={paint(gold ? "gold" : "aqua")} strokeWidth="1.6" />
    <path d={`M18 ${size-1} H${size-18}`} stroke={gold ? "#ffdd90" : "#5be5d2"} strokeWidth="2" opacity=".75" filter={paint("glow")} />
    <Icon x={size*.24} y={size*.24} width={size*.52} height={size*.52} stroke={gold ? "#ffdc89" : "#95f2e0"} strokeWidth={1.6} />
  </g></g>;
  return <div className="auth-orbit" aria-hidden="true"><svg viewBox="0 0 460 260" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff1b7"/><stop offset=".4" stopColor="#edc36c"/><stop offset="1" stopColor="#97642c"/></linearGradient>
      <linearGradient id={`${id}-aqua`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#b6fff0"/><stop offset=".44" stopColor="#46cbbd"/><stop offset="1" stopColor="#155a6b"/></linearGradient>
      <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#287e83"/><stop offset=".37" stopColor="#14515c"/><stop offset="1" stopColor="#0a2835"/></linearGradient>
      <linearGradient id={`${id}-goldTile`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#74683e"/><stop offset=".25" stopColor="#304d50"/><stop offset=".8" stopColor="#0b2b35"/><stop offset="1" stopColor="#97733b"/></linearGradient>
      <radialGradient id={`${id}-halo`}><stop stopColor="#33c3b1" stopOpacity=".25"/><stop offset="1" stopColor="#1b6b77" stopOpacity="0"/></radialGradient>
      <radialGradient id={`${id}-platform`}><stop stopColor="#277a80"/><stop offset="1" stopColor="#103340"/></radialGradient>
      <filter id={`${id}-glow`} x="-100%" y="-150%" width="300%" height="400%"><feGaussianBlur stdDeviation="3.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <ellipse cx="230" cy="136" rx="224" ry="125" fill={paint("halo")}/>
    <ellipse cx="230" cy="218" rx="185" ry="28" stroke="#d4af64" strokeOpacity=".28" strokeWidth="1" />
    <path d="M66 204 C66 248 394 248 394 204" fill="#092632" stroke="#296371" />
    <ellipse cx="230" cy="204" rx="164" ry="27" fill={paint("platform")} stroke={paint("aqua")} strokeWidth="1.6" />
    <ellipse cx="230" cy="204" rx="137" ry="19" stroke={paint("gold")} strokeWidth="1.8" opacity=".9"/>
    <path d="M126 216 Q230 240 334 216" stroke="#f6ce77" strokeWidth="2.2" filter={paint("glow")}/>
    {variant === "connection" ? <>
      <path d="M44 186 Q118 50 230 128 T416 184" stroke={paint("gold")} strokeWidth="1.4"/>
      <path d="M90 155 Q230 -18 370 155" stroke="#4ce6ce" strokeOpacity=".75" strokeWidth="1.5" strokeDasharray="5 7"/>
      {tile(52,92,83,UsersRound,false,true)}{tile(178,42,104,Wrench,true)}{tile(325,92,83,BriefcaseBusiness,false,true)}
    </> : variant === "paths" ? <>
      <path d="M230 184 C230 137 132 159 132 98 M230 184 C230 137 328 159 328 98" stroke={paint("gold")} strokeWidth="2"/>
      <path d="M100 94 Q230 14 360 94" stroke="#62d9cd" strokeOpacity=".5" strokeDasharray="4 7"/>
      {tile(78,48,108,UsersRound,false)}{tile(274,48,108,BriefcaseBusiness,true,true)}
      <g transform="translate(208 146)"><circle cx="22" cy="22" r="22" fill="#164e57" stroke="#7be2d3"/><Check x="10" y="10" width="24" height="24" stroke="#d8fff3"/></g>
    </> : variant === "skills" ? <>
      <path d="M62 186 Q92 20 230 37 Q366 39 398 180" stroke={paint("aqua")} strokeWidth="1.2" strokeDasharray="4 6"/>
      <g className="auth-float"><path d="M169 60 V44 Q169 32 181 32 H250 Q262 32 262 44 V60" stroke={paint("gold")} strokeWidth="7"/>
      <rect x="105" y="60" width="212" height="124" rx="20" fill={paint("goldTile")} stroke={paint("gold")} strokeWidth="2"/>
      <path d="M106 103 Q211 146 316 103" stroke="#efc675" strokeWidth="2.5"/><rect x="199" y="108" width="25" height="22" rx="5" fill="#e4bc6b"/><Wrench x="180" y="70" width="62" height="62" stroke="#ffdc89" strokeWidth="1.7"/></g>
      {tile(288,101,88,ClipboardList,false,true)}{tile(54,112,72,Hammer,false,true)}
    </> : <>
      <g className="auth-float"><rect x="117" y="55" width="180" height="120" rx="16" fill="#174b56" stroke="#d2b06e" transform="rotate(-12 207 115)"/><rect x="177" y="51" width="177" height="122" rx="16" fill="#103d47" stroke="#4fbcb6" transform="rotate(10 265 112)"/>
      <rect x="143" y="36" width="174" height="146" rx="19" fill={paint("tile")} stroke={paint("aqua")} strokeWidth="2"/><circle cx="191" cy="84" r="26" fill="#0c3845" stroke="#72dacd"/><UserRound x="174" y="67" width="34" height="34" stroke="#b4f5e7" strokeWidth="1.7"/><path d="M232 72 H291 M232 85 H279 M166 126 H291 M166 141 H278 M166 156 H250" stroke="#7ad0cb" strokeWidth="4" strokeLinecap="round" opacity=".7"/></g>
      <g transform="translate(278 133)"><circle cx="29" cy="29" r="29" fill={paint("tile")} stroke={paint("gold")} strokeWidth="2"/><ShieldCheck x="12" y="12" width="34" height="34" stroke="#ffdb8e" strokeWidth="1.8"/></g>
    </>}
    <g fill="#f4d280"><circle cx="44" cy="186" r="2.7" filter={paint("glow")}/><circle cx="416" cy="184" r="2.5"/><circle cx="230" cy="230" r="2"/></g>
    <g fill="#8bf2df"><circle cx="91" cy="52" r="2"/><circle cx="367" cy="46" r="2.2"/><circle cx="411" cy="114" r="1.6"/></g>
  </svg></div>;
}
