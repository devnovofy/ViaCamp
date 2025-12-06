import Registration from './pages/Registration';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import Home from './pages/Home';


export const PAGES = {
    "Registration": Registration,
    "Dashboard": Dashboard,
    "Admin": Admin,
    "Home": Home,
}

export const pagesConfig = {
    mainPage: "Registration",
    Pages: PAGES,
};