import { Outlet } from 'react-router-dom';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';

const Main = () => {
    return (
        <div className='min-h-screen bg-[radial-gradient(circle_at_top,_rgba(255,209,102,0.18),_transparent_30%),linear-gradient(180deg,_#fffdf7_0%,_#fff7eb_55%,_#fff3df_100%)] text-stone-900'>
            <Navbar></Navbar>
            <div className="page-shell pt-20"><Outlet></Outlet></div>
            <Footer></Footer>
        </div>
    );
};

export default Main;