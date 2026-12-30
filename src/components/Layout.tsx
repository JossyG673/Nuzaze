import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Icon, LogoMark, type IconName } from './Icon';

const NAV: Array<{ to: string; label: string; icon: IconName }> = [
  { to: '/', label: 'መነሻ', icon: 'home' },
  { to: '/exam', label: 'ሕሊናዬን መመርመር', icon: 'searchHeart' },
  { to: '/library', label: 'መንፈሳዊ ቤተ-መጻሕፍት', icon: 'book' },
  { to: '/plan', label: 'የሕይወት እቅድ', icon: 'calendar' },
  { to: '/records', label: 'መዝገቦቼ', icon: 'records' },
];

export function Layout({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="app-frame">
      <div className="app-shell">
        <header className="app-header">
          <NavLink to="/" className="brandmark" aria-label="መነሻ">
            <LogoMark size={26} />
          </NavLink>
          <div className="brand-text">
            <span className="brand-title">ኑዛዜ</span>
            <span className="brand-sub">የንስሐና የመንፈሳዊ ሕይወት ዝግጅት</span>
          </div>
          <button className="header-action" onClick={() => navigate('/assistant')} aria-label="የመንፈሳዊ አጋዥ">
            <Icon name="assistant" size={20} />
          </button>
          <button className="header-action" onClick={() => navigate('/settings')} aria-label="ቅንብሮች">
            <Icon name="settings" size={20} />
          </button>
        </header>

        <main className="app-content">{children}</main>

        <nav className="bottom-nav" aria-label="ዋና ማውጫ">
          {NAV.map((item) => {
            const active = item.to === '/' ? isHome : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`nav-item${active ? ' active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="nav-icon">
                  <Icon name={item.icon} size={21} />
                </span>
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  action,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
      {onBack ? (
        <button className="header-action" onClick={onBack} aria-label="ተመለስ" style={{ marginTop: 2 }}>
          <Icon name="arrowLeft" size={19} />
        </button>
      ) : null}
      <div className="grow">
        <h1 style={{ fontSize: '1.28rem' }}>{title}</h1>
        {subtitle ? <p className="muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
