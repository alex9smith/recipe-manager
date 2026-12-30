import { NavLink, useLocation } from "react-router-dom";
import Icon from "../Icon/Icon";

import "./TopNav.css";

const pages = [
  { to: "/", label: "Home", icon: "home" },
  { to: "/plan", label: "Plan", icon: "calendar" },
  { to: "/recipes", label: "Recipes", icon: "book" },
];
const addPage = "/recipes/new";

// Loads the whole page, so that Cloudflare Access can ask for a new login if the last one has expired.
function PageLink({ to, className = "", children }) {
  const { pathname } = useLocation();
  return (
    <NavLink
      to={to}
      end={to === "/"}
      reloadDocument
      className={({ isActive }) =>
        isActive && (to === addPage || pathname !== addPage)
          ? `${className} active`
          : className
      }
    >
      {children}
    </NavLink>
  );
}

function TopNav() {
  return (
    <>
      <header className="topnav">
        <span className="topnav-brand">
          <Icon name="pot" size={26} />
          Meal planner
        </span>
        <nav aria-label="Main">
          {pages.map(({ to, label }) => (
            <PageLink key={to} to={to} className="topnav-link">
              {label}
            </PageLink>
          ))}
        </nav>
        <PageLink to={addPage} className="button button-primary">
          <Icon name="add" size={16} />
          Add recipe
        </PageLink>
        <a href="/cdn-cgi/access/logout" className="logout">
          Log out
        </a>
      </header>
      <nav aria-label="Main" className="tabbar">
        {[...pages, { to: addPage, label: "Add", icon: "add" }].map(
          ({ to, label, icon }) => (
            <PageLink key={to} to={to}>
              <Icon name={icon} size={22} />
              {label}
            </PageLink>
          )
        )}
      </nav>
    </>
  );
}

export default TopNav;
