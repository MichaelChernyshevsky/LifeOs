type ProfileCardProps = { name: string; subtitle: string; initials: string; collapsed?: boolean; onClick?: () => void };
export function ProfileCard({ name, subtitle, initials, collapsed = false, onClick }: ProfileCardProps) {
  return <button className={`sidebar-profile ${collapsed ? "is-collapsed" : ""}`} type="button" onClick={onClick} title={collapsed ? name : undefined} aria-label={name}>
    <span className="sidebar-profile-avatar">{initials}</span>
    {!collapsed && <><span className="sidebar-profile-copy"><strong>{name}</strong><small>{subtitle}</small></span><span className="sidebar-profile-more" aria-hidden="true">···</span></>}
  </button>;
}
