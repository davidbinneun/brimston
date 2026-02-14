
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { LayoutDashboard, Settings, Flame, Server as ServerIcon, LogOut, Menu, X, Wrench } from "lucide-react";
import { User } from "@/entities/User";
import { Server } from "@/entities/Server";
import { Button } from "@/components/ui/button";
import FloatingMic from "./components/shared/FloatingMic";

export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [currentServerIP, setCurrentServerIP] = useState(null);
  const [currentServerId, setCurrentServerId] = useState(null); // New state for serverId
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [hasServers, setHasServers] = useState(true); // New state for checking if user has servers

  useEffect(() => {
    const checkServers = async () => {
      try {
        const user = await User.me();
        const userServers = await Server.filter({ created_by: user.email });
        setHasServers(userServers.length > 0);
      } catch (error) {
        console.error("Failed to check servers:", error);
        setHasServers(false); // Assume no servers if there's an error
      }
    };
    checkServers();
  }, [location.pathname]); // Re-run when path changes, e.g., after creating a new server

  useEffect(() => {
    const getServerIP = async () => {
      try {
        const serverIdFromUrl = new URLSearchParams(location.search).get('serverId');
        const lastServerId = localStorage.getItem('lastServerId');
        const effectiveServerId = serverIdFromUrl || lastServerId;

        if (effectiveServerId) {
          const server = await Server.get(effectiveServerId);
          setCurrentServerIP(`${server.ip}:${server.port}`);
          setCurrentServerId(effectiveServerId); // Set the current server ID
        } else {
          setCurrentServerIP(null);
          setCurrentServerId(null);
        }
      } catch (e) {
        setCurrentServerIP(null);
        setCurrentServerId(null);
      }
    };

    getServerIP();
  }, [location]);

  const handleLogout = async () => {
    await User.logout();
    localStorage.removeItem('lastServerId');
    navigate(createPageUrl('Index'));
  };

  const navigationItems = [
    hasServers && { title: "Dashboard", url: createPageUrl(`Dashboard${currentServerId ? `?serverId=${currentServerId}` : ''}`), icon: LayoutDashboard },
    hasServers && { title: "Configure", url: createPageUrl(`Configure${currentServerId ? `?serverId=${currentServerId}` : ''}`), icon: Wrench }, // Updated Configure item
    { title: "Servers", url: createPageUrl("Servers"), icon: ServerIcon },
    { title: "Settings", url: createPageUrl("Settings"), icon: Settings }
  ].filter(Boolean); // Filter out any false values from conditional rendering


  return (
    <div className="h-screen flex w-full bg-white text-black font-mono overflow-hidden">
      <style>{`
        .bg-texture-white { background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/fb9819f74_whitetexture.jpg'); background-repeat: repeat; }
        .bg-texture-light-gray { background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/1616d5e46_lightgreytexture.jpg'); background-repeat: repeat; }
        .bg-texture-gray { background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/1616d5e46_lightgreytexture.jpg'); background-repeat: repeat; }
        .bg-texture-orange { background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/37c386055_orangetexture.jpg'); background-repeat: repeat; }
        .bg-texture-clouds { background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/16917cfaa_clouds.png'); background-position: center; background-size: cover; }
        
        .btn-orange-textured {
          background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/37c386055_orangetexture.jpg');
          background-repeat: repeat;
          color: white;
          border: 1px solid rgba(0,0,0,0.4);
          text-shadow: 1px 1px 2px black;
        }
        .btn-orange-textured:hover {
          filter: brightness(1.1);
        }
        .input-textured {
          background-image: url('https://qtrypzzcjebvfcihiynt.supabase.co/storage/v1/object/public/base44-prod/public/fb9819f74_whitetexture.jpg');
          background-repeat: repeat;
        }
        
        /* Apply square corners to specific UI components */
        .card, .btn, .button, .input, .select, .dialog, .popover, .dropdown, .tooltip, .alert, .badge,
        button:not(.floating-mic), input, select, textarea, [role="button"]:not(.floating-mic) {
          border-radius: 0 !important;
        }
      `}</style>
      
      <FloatingMic variant="mobile" />

      {isSidebarOpen &&
      <div
        onClick={() => setIsSidebarOpen(false)}
        className="fixed inset-0 bg-black/50 z-10 md:hidden"
        aria-hidden="true" />

      }

      <aside className={`w-64 h-screen flex-shrink-0 border-r border-gray-500 flex flex-col fixed inset-y-0 left-0 z-20 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} bg-texture-gray`}>
        <div className="h-16 flex items-center justify-between px-4 bg-black text-white border-b border-gray-500 flex-shrink-0">
          <div className="flex items-center">
            <Flame className="w-6 h-6 text-orange-500" />
            <h1 className="ml-3 text-xl font-bold tracking-wider">Brimston</h1>
          </div>
          <Button variant="ghost" size="icon" className="md:hidden text-white" onClick={() => setIsSidebarOpen(false)}>
            <X className="w-6 h-6" />
          </Button>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4">
          <ul className="space-y-1">
            {navigationItems.map((item) => {
              const isActive = currentPageName === item.title;
              return (
                <li key={item.title}>
                  <Link
                    to={item.url}
                    className={`flex items-center p-3 transition-colors duration-200 ${
                    isActive ?
                    "text-white btn-orange-textured" :
                    "hover:bg-gray-500/50 text-black"}`
                    }
                    onClick={() => setIsSidebarOpen(false)}>

                    <item.icon className="w-5 h-5 mr-3" />
                    <span>{item.title}</span>
                  </Link>
                </li>);

            })}
          </ul>
        </nav>

        <div className="flex-shrink-0 p-4 border-t border-gray-500 space-y-3">
          <Button
            onClick={handleLogout}
            variant="outline"
            className="w-full bg-texture-white border-red-500 text-red-600 hover:brightness-95 hover:text-red-700">

            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
          <p className="text-xs text-black text-center">© 2025 Brimston Admin Tool.

          </p>
        </div>
      </aside>

      <main className="flex-1 h-screen flex flex-col overflow-x-hidden">
        <header className="h-16 bg-black text-white border-b border-gray-500 flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden mr-2 -ml-2 text-white"
              onClick={() => setIsSidebarOpen(true)}>

              <Menu className="w-6 h-6" />
            </Button>
            <h2 className="text-xl md:text-2xl font-semibold truncate">{currentPageName}</h2>
          </div>
          
          {/* Desktop Header Items */}
          <div className="hidden md:flex items-center gap-4">
            {currentServerIP &&
            <div className="text-sm text-gray-300">
                Connected to: <span className="text-orange-400 font-mono">{currentServerIP}</span>
              </div>
            }
            <FloatingMic variant="desktop" />
          </div>

           {/* Mobile Header Item (IP only, mic is floating) */}
           <div className="md:hidden text-right">
              {currentServerIP &&
            <div className="text-xs text-orange-400 font-mono truncate">{currentServerIP}</div>
            }
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-2 sm:p-6 bg-texture-white">
          {children}
        </div>
      </main>
    </div>);

}
