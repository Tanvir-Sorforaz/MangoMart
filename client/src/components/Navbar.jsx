import { useContext, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { AuthContext } from "../providers/AuthContext";
import { FaShoppingCart, FaUserCircle } from "react-icons/fa";
import { FaAppleWhole } from "react-icons/fa6";

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { user, profile, cartCount, logOut } = useContext(AuthContext);

  const avatarName = profile?.name || user?.displayName || user?.email || "User";
  const avatarFallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(
    avatarName
  )}&background=f97316&color=fff`;

  const avatarSrc = profile?.photoURL || user?.photoURL || avatarFallback;

  const handleImgError = (e) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = avatarFallback;
  };

  const navLinks = [
    { to: "/", label: "Home" },
    { to: "/shop", label: "Marketplace" },
    { to: "/contact", label: "Contact" },
    { to: "/dashBoard", label: "Dashboard" },
  ];


  return (
    <nav className="fixed left-0 top-0 z-50 w-full border-b border-white/40 bg-white/75 ">
      <div className="page-shell flex h-20 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3 text-stone-900">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,_#ffb347,_#ff8243)] text-2xl text-white shadow-lg shadow-orange-200">
            <FaAppleWhole />
          </span>
          <div>
            <p className="font-serif text-2xl font-bold tracking-wide">MangoMart</p>
            <p className="text-xs uppercase tracking-[0.35em] text-stone-500">Local sellers, direct buyers</p>
          </div>
        </Link>

        <div className="hidden items-center gap-2 text-sm font-semibold text-stone-700 md:flex">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `rounded-full px-4 py-2 transition ${isActive ? "bg-stone-900 text-white" : "hover:bg-white hover:text-stone-900"}`}
            >
              {link.label}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {profile?.role !== "admin" && (
            <NavLink to="/dashBoard/manage-items" className="relative rounded-full border border-amber-300 bg-white px-4 py-2 text-stone-800 shadow-sm transition hover:-translate-y-0.5">
              <FaShoppingCart className="text-lg" />
              <span className="absolute -right-2 -top-2 rounded-full bg-orange-500 px-1.5 py-0.5 text-xs font-bold text-white">{cartCount}</span>
            </NavLink>
          )}

          {/* {user ? (
            <div className="flex items-center gap-3 rounded-full bg-stone-900 px-4 py-2 text-white shadow-lg">
              <div>
                <p className="text-sm font-semibold">{profile?.name || user.displayName || user.email}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-amber-300">{profile?.role || "buyer"}</p>
              </div>
              {user.photoURL ? (
                <img src={user.photoURL} alt={user.displayName || "MangoMart user"} className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <FaUserCircle className="text-3xl text-amber-300" />
              )}
              <button onClick={logOut} className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] transition hover:bg-white/20">
                Sign Out
              </button>
            </div>
          ) : (
            <Link to="/login" className="rounded-full bg-stone-900 px-5 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:-translate-y-0.5 hover:bg-orange-500">
              Login
            </Link>
          )} */}

          {user ? (
  <div className="dropdown dropdown-end">
    <div
      tabIndex={0}
      role="button"
      className="btn btn-ghost rounded-full flex items-center gap-3 px-2 hover:bg-base-200"
    >
      <div className="hidden text-right lg:block">
        <p className="text-sm font-semibold">
          {profile?.name || user.displayName || user.email}
        </p>
        <p className="text-xs capitalize text-orange-500">
          {profile?.role || "Buyer"}
        </p>
      </div>

      <div className="avatar">
        <div className="w-10 rounded-full ring ring-orange-400 ring-offset-2">
          <img src={avatarSrc} alt={avatarName} onError={handleImgError} />
        </div>
      </div>
    </div>

    <ul
      tabIndex={0}
      className="menu dropdown-content z-[999] mt-3 w-60 rounded-2xl border border-base-300 bg-base-100 p-2 shadow-2xl"
    >
      <li className="pointer-events-none mb-2 border-b pb-2">
        <div>
          <p className="font-semibold">
            {profile?.name || user.displayName || user.email}
          </p>
          <p className="text-xs opacity-70">
            {profile?.role || "Buyer"}
          </p>
        </div>
      </li>

      <li>
        <Link to="/profile">👤 Profile</Link>
      </li>

      <li>
        <Link to="/dashBoard">📊 Dashboard</Link>
      </li>

      <div className="divider my-1"></div>

      <li>
        <button
          onClick={logOut}
          className="text-error font-semibold"
        >
          🚪 Logout
        </button>
      </li>
    </ul>
  </div>
) : (
  <Link
    to="/login"
    className="rounded-full bg-stone-900 px-5 py-3 text-sm font-bold uppercase tracking-[0.2em] text-white transition hover:bg-orange-500"
  >
    Login
  </Link>
)}  




          
        </div>
      </div>

      <button
        className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-900 text-white shadow-lg md:hidden"
        aria-label="Open menu"
        aria-controls="sidebar"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <div className="relative w-6 h-4">
          <span className={`absolute block h-0.5 w-full bg-white rounded transition-all duration-300 ${open ? "top-2 rotate-45" : "top-0"}`}></span>
          <span className={`absolute block h-0.5 w-full bg-white rounded transition-transform duration-300 ease-out ${open ? "opacity-0" : "top-2"}`}></span>
          <span className={`absolute block h-0.5 w-full bg-white rounded transition-all duration-300 ${open ? "top-2 -rotate-45" : "top-4"}`}></span>
        </div>
      </button>

      <div
        id="sidebar"
        className={`fixed right-0 top-20 z-50 flex h-[calc(100%-5rem)] w-72 flex-col gap-5 border-l border-white/20 bg-stone-950/95 px-6 py-8 text-gray-100 shadow-lg transition-transform duration-300 ease-out md:hidden
          ${open ? "translate-x-0" : "translate-x-full"}`}
      >
        {navLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={() => setOpen(false)}
            className={({ isActive }) => `rounded-2xl px-4 py-3 text-lg font-semibold ${isActive ? "bg-orange-500 text-white" : "bg-white/5"}`}
          >
            {link.label}
          </NavLink>
        ))}
        {profile?.role !== "admin" && (
          <Link to="/dashBoard/manage-items" onClick={() => setOpen(false)} className="flex items-center justify-between rounded-2xl bg-white/5 px-4 py-3 text-lg font-semibold">
            Cart
            <span className="rounded-full bg-orange-500 px-2 py-1 text-sm">{cartCount}</span>
          </Link>
        )}
        {user ? (
          <button onClick={() => { setOpen(false); logOut(); }} className="rounded-2xl bg-white px-4 py-3 font-bold text-stone-900">
            Sign Out
          </button>
        ) : (
          <Link to="/login" onClick={() => setOpen(false)} className="rounded-2xl bg-orange-500 px-4 py-3 font-bold text-white">
            Login
          </Link>
        )}
      </div>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 bg-black/40 md:hidden z-40"
        />
      )}
    </nav>
  );
}
