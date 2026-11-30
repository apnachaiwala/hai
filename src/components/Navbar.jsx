import { useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useShop } from '../context/ShopContext';
import LoginModal from './LoginModal';

const DEFAULT_LOGO = `${import.meta.env.BASE_URL}logo.svg`;
const publicLinks = [['/', 'Home'], ['/products', 'Products'], ['/about', 'About']];
const adminLinks = [['/admin', 'Admin Dashboard'], ['/admin/products', 'Products'], ['/admin/sales', 'Sales'], ['/admin/purchases', 'Purchases'],
  ['/admin/inventory', 'Inventory'], ['/admin/expenses', 'Expenses'], ['/admin/profit', 'Profit Analytics'], ['/admin/reports', 'Reports'], ['/admin/settings', 'Settings']];

export default function Navbar() {
  const { isAdmin, logout } = useApp();
  const { publicView } = useShop();
  const nav = useNavigate();
  const clicks = useRef([]);
  const [login, setLogin] = useState(false);
  const [menu, setMenu] = useState(false);
  const name = publicView.shop.name || 'Apna Chai Dukan';

  // Triple-click on the shop name (3 clicks within ~0.9 s) only REVEALS the login box.
  // Real security is the server-side password check.
  const onName = () => {
    const now = Date.now();
    clicks.current = [...clicks.current.filter((t) => now - t < 900), now];
    if (clicks.current.length >= 3) { clicks.current = []; if (isAdmin) nav('/admin'); else setLogin(true); }
  };
  const pub = ({ isActive }) => `rounded-lg px-3 py-2 font-medium ${isActive ? 'bg-tea-500 text-white' : 'text-cream-100 hover:bg-brown-700'}`;
  const adm = ({ isActive }) => `whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-medium ${isActive ? 'bg-tea-500 text-white' : 'bg-brown-700 text-cream-100 hover:bg-brown-700/70'}`;

  return (
    <header className="sticky top-0 z-40 bg-brown-800 shadow-md">
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3">
        <div className="flex items-center justify-self-start">
          <img src={publicView.shop.logo || DEFAULT_LOGO} alt={`${name} Logo`} className="h-11 w-11 rounded-full bg-cream-100 object-cover"
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = DEFAULT_LOGO; }} />
        </div>
        <button type="button" onClick={onName} className="select-none text-center font-display text-xl font-bold leading-tight text-cream-100 sm:text-3xl" style={{ cursor: 'default' }}>
          {name}
        </button>
        <div className="justify-self-end">
          <nav className="hidden gap-1 md:flex">{publicLinks.map(([to, l]) => <NavLink key={to} to={to} end className={pub}>{l}</NavLink>)}</nav>
          <button className="p-2 text-cream-100 md:hidden" onClick={() => setMenu(!menu)} aria-label="Menu">{menu ? <X /> : <Menu />}</button>
        </div>
      </div>
      {menu && (
        <nav className="flex flex-col gap-1 border-t border-brown-700 px-4 pb-3 pt-2 md:hidden">
          {publicLinks.map(([to, l]) => <NavLink key={to} to={to} end className={pub} onClick={() => setMenu(false)}>{l}</NavLink>)}
        </nav>
      )}
      {isAdmin && (
        <nav className="border-t border-brown-700 bg-brown-900">
          <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-2">
            {adminLinks.map(([to, l]) => <NavLink key={to} to={to} end={to === '/admin'} className={adm}>{l}</NavLink>)}
            <button onClick={() => { logout(); nav('/'); }} className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-red-700 px-3 py-1.5 text-sm font-medium text-white"><LogOut size={14} /> Logout</button>
          </div>
        </nav>
      )}
      {login && <LoginModal onClose={() => setLogin(false)} />}
    </header>
  );
}