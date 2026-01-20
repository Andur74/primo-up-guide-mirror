import { Outlet } from "react-router-dom";
import BottomNav from "./BottomNav";
import MobileHeader from "./MobileHeader";
import { PushPermissionRequest } from "@/components/notifications/PushPermissionRequest";

const AppLayout = () => {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <MobileHeader />
      <main className="flex-1 pb-20 mx-auto w-full max-w-2xl lg:max-w-4xl">
        <div className="px-4 pt-4">
          <PushPermissionRequest />
        </div>
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
};

export default AppLayout;
