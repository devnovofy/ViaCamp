import Registration from './pages/Registration';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/AdminDashboard';


export const PAGES = {
    "Registration": Registration,
    "Dashboard": Dashboard,
    "AdminDashboard": AdminDashboard,
}

export const pagesConfig = {
    mainPage: "Registration",
    Pages: PAGES,
};