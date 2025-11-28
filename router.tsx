import { createBrowserRouter, Outlet } from "react-router-dom";
import { AuthProvider } from "@/auth/AuthContext";

import LandingPage from "@/pages/landingpage/LandingPage";
import Registration from "@/pages/registration/Registration";
import MainLayout from "@/components/layout/MainLayout";
import ProviderProfile from "@/pages/profile/providerprofile/ProviderProfile";
import SeekerProfile from "@/pages/profile/seekerprofile/SeekerProfile";
import Dashboard from "@/pages/dashboard/Dashboard";
import CreateWarehouse from "@/pages/warehousecreate/CreateWarehouse";
import WareHousesList from "@/pages/warehouseslist/WareHousesList";
import ViewWarehouseDetails from "@/pages/warehouseslist/listcomponents/ViewWarehouseDetails";
import SearchWarehouses from "@/pages/searchwarehouses/SearchWarehouses";
import ProtectedRoute from "./ProtectedRoute";

export const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      // Public routes
      { index: true, element: <LandingPage /> },
      { path: "register", element: <Registration /> },

      // Protected routes
      {
        element: (
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        ),
        children: [
          { path: "home", element: <Dashboard /> },
          { path: "providerprofile", element: <ProviderProfile /> },
          { path: "seekerprofile", element: <SeekerProfile /> },
          { path: "warehouseslist", element: <WareHousesList /> },
          { path: "warehousesdetails", element: <ViewWarehouseDetails /> },
          { path: "addwarehouse", element: <CreateWarehouse /> },
          { path: "searchwarehouses", element: <SearchWarehouses /> },
        ],
      },
    ],
  },
]);
