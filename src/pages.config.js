import Registration from './pages/Registration';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import Home from './pages/Home';
import SuperAdmin from './pages/SuperAdmin';
import Landing from './pages/Landing';


export const PAGES = {
    "Registration": Registration,
    "Dashboard": Dashboard,
    "Admin": Admin,
    "Home": Home,
    "SuperAdmin": SuperAdmin,
    "Landing": Landing,
}

export const pagesConfig = {
    mainPage: "Registration",
    Pages: PAGES,
};