import { Outlet } from 'react-router-dom';
import DashBoardNavbar from './DashBoardNavbar';


const DashBoard = () => {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] gap-6 py-6 font-sans">
      <DashBoardNavbar/>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto rounded-[2rem] bg-white p-6 shadow-[0_24px_60px_rgba(122,77,12,0.08)] ring-1 ring-orange-100 md:p-8">
        <Outlet />
      </div>
    </div>
  );
};

export default DashBoard;