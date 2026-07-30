import { useContext, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { IoIosArrowDroprightCircle } from "react-icons/io";
import { AiOutlineHome } from "react-icons/ai";
import { FiPlus } from "react-icons/fi";
import { MdOutlineManageSearch } from "react-icons/md";
import { FiEdit } from "react-icons/fi";
import { LuUsers } from "react-icons/lu";
import { BiFoodMenu } from "react-icons/bi";
import { HiOutlineShoppingBag } from "react-icons/hi2";
import { MdContactPhone } from "react-icons/md";
import { AuthContext } from '../../providers/AuthContext';




const DashBoardNavbar = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { profile } = useContext(AuthContext);

  const role = profile?.role || 'buyer';

  const linkGroups = {
    admin: [
      { to: '/dashBoard/admin-home', label: 'Platform overview', icon: <AiOutlineHome className="w-5 h-5" /> },
      { to: '/dashBoard/all-users', label: 'Users and approvals', icon: <LuUsers className="w-5 h-5" /> },
      { to: '/dashBoard/manage-bookings', label: 'Orders and transactions', icon: <FiEdit className="w-5 h-5" /> },
      { to: '/dashBoard/manage-items', label: 'Product queue', icon: <MdOutlineManageSearch className="w-5 h-5" /> },
      { to: '/dashBoard/add-items', label: 'Add platform item', icon: <FiPlus className="w-5 h-5" /> },
      { to: '/dashBoard/admin-menu', label: 'Categories and grades', icon: <BiFoodMenu className="w-5 h-5" /> },
      { to: '/dashBoard/admin-shop', label: 'Season and rankings', icon: <HiOutlineShoppingBag className="w-5 h-5" /> },
      { to: '/dashBoard/admin-contact', label: 'Notifications desk', icon: <MdContactPhone className="w-5 h-5" /> },
    ],
    seller: [
      { to: '/dashBoard/admin-home', label: 'Sales overview', icon: <AiOutlineHome className="w-5 h-5" /> },
      { to: '/dashBoard/add-items', label: 'Add mango product', icon: <FiPlus className="w-5 h-5" /> },
      { to: '/dashBoard/manage-items', label: 'Stock and pricing', icon: <MdOutlineManageSearch className="w-5 h-5" /> },
      { to: '/dashBoard/manage-bookings', label: 'Received orders', icon: <FiEdit className="w-5 h-5" /> },
      { to: '/dashBoard/all-users', label: 'Sales history', icon: <LuUsers className="w-5 h-5" /> },
      { to: '/dashBoard/admin-menu', label: 'Quality guide', icon: <BiFoodMenu className="w-5 h-5" /> },
      { to: '/dashBoard/admin-shop', label: 'Season and ranking', icon: <HiOutlineShoppingBag className="w-5 h-5" /> },
      { to: '/dashBoard/admin-contact', label: 'Seller support', icon: <MdContactPhone className="w-5 h-5" /> },
    ],
    buyer: [
      { to: '/dashBoard/admin-home', label: 'Buyer overview', icon: <AiOutlineHome className="w-5 h-5" /> },
      { to: '/dashBoard/manage-items', label: 'Cart and checkout', icon: <MdOutlineManageSearch className="w-5 h-5" /> },
      { to: '/dashBoard/manage-bookings', label: 'Track orders', icon: <FiEdit className="w-5 h-5" /> },
      { to: '/dashBoard/all-users', label: 'Rate and review', icon: <LuUsers className="w-5 h-5" /> },
      { to: '/dashBoard/add-items', label: 'Become a seller', icon: <FiPlus className="w-5 h-5" /> },
      { to: '/dashBoard/admin-menu', label: 'Grade guide', icon: <BiFoodMenu className="w-5 h-5" /> },
      { to: '/dashBoard/admin-shop', label: 'Seasonal picks', icon: <HiOutlineShoppingBag className="w-5 h-5" /> },
      { to: '/dashBoard/admin-contact', label: 'Buyer support', icon: <MdContactPhone className="w-5 h-5" /> },
    ],
  };

  const links = linkGroups[role] || linkGroups.buyer;

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  const activeLinkStyle = ({ isActive }) =>
    isActive
      ? 'flex items-center space-x-3 rounded-2xl bg-stone-900 p-3 text-amber-300'
      : 'flex items-center space-x-3 rounded-2xl p-3 text-stone-700 transition hover:bg-orange-50';

  return (
    <>
      <div
        className={`fixed left-0 top-20 z-40 min-h-[calc(100vh-5rem)] transform rounded-r-[2rem] bg-white shadow-[0_24px_60px_rgba(122,77,12,0.12)] ring-1 ring-orange-100 transition-transform duration-300 ease-in-out md:sticky md:top-24 md:w-80 md:translate-x-0 ${isSidebarOpen ? 'w-72 translate-x-0 ' : 'w-72 -translate-x-full'
          }`}
      >
        <div className="border-b border-orange-100 px-6 py-6">
          <p className="text-xs font-bold uppercase tracking-[0.35em] text-orange-500">{role} panel</p>
          <p className="mt-2 font-serif text-3xl font-bold text-stone-900">MangoMart</p>
          <p className="mt-2 text-sm text-stone-500">{profile?.name || profile?.email || 'Role dashboard'}</p>
        </div>
        <nav className="flex-1 overflow-y-auto px-4 py-6">
          <ul className="space-y-2">
            {links.map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} className={activeLinkStyle} aria-current="page" onClick={toggleSidebar}>
                  {link.icon}
                  <span>{link.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <button
        onClick={toggleSidebar}
        className="absolute left-0 top-20 rounded-full bg-orange-400 p-2 text-white transition-colors duration-300 md:hidden"
      >
        <IoIosArrowDroprightCircle className='w-10 h-7' />
      </button>
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 transition-opacity duration-300 bg-black opacity-50 md:hidden"
          onClick={toggleSidebar}
        ></div>
      )}
    </>
  );
};

export default DashBoardNavbar;