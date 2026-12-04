import { memo } from 'react';

function Header({ user, isAuthenticated, watchCount, live, onLogin, onLogout, onOpenWatchlist }) {
  return (
    <header className="header">
      <h1 className="header__brand">PropertySearch</h1>
      <span className={`live-dot${live ? ' live-dot--on' : ''}`} title={live ? 'Live updates on' : 'Live updates offline'}>
        {live ? 'Live' : 'Offline'}
      </span>
      <nav className="header__nav">
        {isAuthenticated ? (
          <>
            <button type="button" className="ghost-btn" onClick={onOpenWatchlist}>
              Watchlist ({watchCount})
            </button>
            <span className="header__user">{user?.name || user?.email}</span>
            <button type="button" className="link-btn" onClick={onLogout}>
              Log out
            </button>
          </>
        ) : (
          <button type="button" className="primary-btn" onClick={onLogin}>
            Log in
          </button>
        )}
      </nav>
    </header>
  );
}

export default memo(Header);
