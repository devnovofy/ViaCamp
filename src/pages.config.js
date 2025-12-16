import Registration from './pages/Registration';
import Dashboard from './pages/Dashboard';
import Admin from './pages/Admin';
import Home from './pages/Home';
import SuperAdmin from './pages/SuperAdmin';
import Landing from './pages/Landing';
import SessionEnrollments from './pages/SessionEnrollments';
import ClientDetails from './pages/ClientDetails';
import NewCampRegistration from './pages/NewCampRegistration';
import StaffPortal from './pages/StaffPortal';
import CommunicationCenter from './pages/CommunicationCenter';
import CustomReportBuilder from './pages/CustomReportBuilder';


export const PAGES = {
    "Registration": Registration,
    "Dashboard": Dashboard,
    "Admin": Admin,
    "Home": Home,
    "SuperAdmin": SuperAdmin,
    "Landing": Landing,
    "SessionEnrollments": SessionEnrollments,
    "ClientDetails": ClientDetails,
    "NewCampRegistration": NewCampRegistration,
    "StaffPortal": StaffPortal,
    "CommunicationCenter": CommunicationCenter,
    "CustomReportBuilder": CustomReportBuilder,
}

export const pagesConfig = {
    mainPage: "Registration",
    Pages: PAGES,
};