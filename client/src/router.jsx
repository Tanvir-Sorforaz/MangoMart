import { createBrowserRouter } from "react-router-dom";
import Main from "./Layout/Main";
import Home from "./components/Home/Home";
import LoginForm from "./components/LogInForm/LoginForm";
import OurMangoes from "./components/OurMangoes/OurMangoes";
import ContactUs from "./components/ContactUs/ContactUs";
import DashBoard from "./components/DashBoard/DashBoard";
import AddItems from "./components/DashBoard/AddItems";
import ManageItems from "./components/DashBoard/ManageItems";
import ManageBookings from "./components/DashBoard/ManageBookings";
import AllUsers from "./components/DashBoard/AllUsers";
import AdminMenu from "./components/DashBoard/AdminMenu";
import AdminShop from "./components/DashBoard/AdminShop";
import AdminContact from "./components/DashBoard/AdminContact";
import AdminHome from "./components/DashBoard/AdminHome";
import Profile from "./components/Profile/Profile";
import ErrorPage from "./components/ErrorPage";
import ProtectedRoute from "./components/ProtectedRoute";


const router = createBrowserRouter([
  {
    path: "/",
    element: <Main></Main>,
    errorElement: <ErrorPage />,
    children: [
      {
        path: "/",
        element: <Home></Home>,
      },
      {
        path: '/contact',
        element: <ContactUs></ContactUs>,
      },
      {
        path: "/profile",
        element: <ProtectedRoute><Profile /></ProtectedRoute>,
      },
      {
        path: '/dashBoard',
        element: <ProtectedRoute><DashBoard></DashBoard></ProtectedRoute>,
        children: [
          {
            index: true,
            element: <AdminHome />
          },
          {
            path: 'admin-home',
            element: <AdminHome />,
          },
          {
            path: 'add-items',
            element: <AddItems />,
          },
          {
            path: 'manage-items',
            element: <ManageItems />,
          },
          {
            path: 'my-products',
            element: <ManageItems />,
          },
          {
            path: 'manage-bookings',
            element: <ManageBookings />,
          },
          {
            path: 'all-users',
            element: <AllUsers />,
          },
          {
            path: 'admin-menu',
            element: <AdminMenu />,
          },
          {
            path: 'admin-shop',
            element: <AdminShop />,
          },
          {
            path: 'admin-contact',
            element: <AdminContact />,
          },
        ],
      },
      {
        path: "/shop",
        element: <OurMangoes></OurMangoes>
      }
    ],
  },
  {
    path: "/login",
    element: <LoginForm></LoginForm>
  }
]);

export default router;