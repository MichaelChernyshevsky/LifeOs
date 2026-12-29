import { useState } from "react";
import { getPageStyle } from "../../core/styles/Layout";

export function ProfileScreen() {
  const [name, setName] = useState(() => localStorage.getItem("lifeos:profile-name") || "Мой профиль");
  const [email, setEmail] = useState(() => localStorage.getItem("lifeos:profile-email") || "");
  const [saved, setSaved] = useState(false);
  function save() { localStorage.setItem("lifeos:profile-name", name); localStorage.setItem("lifeos:profile-email", email); setSaved(true); window.setTimeout(() => setSaved(false), 1800); }
  return <div className="dashboard profile-page" style={getPageStyle()}><div className="page-heading"><div><div className="overline">АККАУНТ LIfEOS</div><h1>Профиль</h1><p>Основная информация вашего аккаунта.</p></div></div>
    <section className="panel profile-form"><div className="profile-large-avatar">{name.trim().charAt(0).toUpperCase() || "М"}</div><div className="profile-fields"><label>Имя<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Как к вам обращаться" /></label><label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" /></label><div className="profile-save-row"><button className="primary-button" onClick={save}>Сохранить изменения</button>{saved && <span className="save-success">Изменения сохранены</span>}</div></div></section>
  </div>;
}
