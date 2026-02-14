import Dashboard from './pages/Dashboard';
import Index from './pages/Index';
import Servers from './pages/Servers';
import Settings from './pages/Settings';
import Configure from './pages/Configure';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "Index": Index,
    "Servers": Servers,
    "Settings": Settings,
    "Configure": Configure,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};