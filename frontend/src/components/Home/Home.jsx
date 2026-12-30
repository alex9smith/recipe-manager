import { useLoaderData } from "react-router";
import { Link } from "react-router-dom";

import { addDays, formatDate, toIsoDate } from "../../services/date";
import { categoryClass, lengthLabel } from "../../services/labels";
import { useLivePlan } from "../../services/plan";
import Source from "../Source/Source";
import TopNav from "../TopNav/TopNav";

import "./Home.css";

const daysAhead = [1, 2, 3, 4, 5, 6];

function Today({ date, planned }) {
  const recipe = planned?.recipe?.name ? planned.recipe : null;
  const notes = planned?.notes;
  return (
    <section
      className={`home-today ${recipe ? categoryClass(recipe.category) : "category"}`}
    >
      <p>
        Today,{" "}
        {formatDate(date, { weekday: "long", day: "numeric", month: "long" })}
      </p>
      <h1>
        {recipe ? (
          <Link to={`/recipes/${recipe.id}`}>{recipe.name}</Link>
        ) : (
          notes || "Nothing planned for today"
        )}
      </h1>
      {recipe?.source && <Source source={recipe.source} />}
      {recipe && <div>{lengthLabel(recipe.length)}</div>}
      {recipe && notes && <div className="home-notes">{notes}</div>}
    </section>
  );
}

function Home() {
  const [plan] = useLivePlan(useLoaderData());
  const today = new Date();

  return (
    <>
      <TopNav />
      <main className="page home">
        <Today date={today} planned={plan[toIsoDate(today)]} />
        <section className="panel">
          <h2>Coming up</h2>
          <ul className="home-days">
            {daysAhead.map((days) => {
              const date = addDays(today, days);
              const planned = plan[toIsoDate(date)];
              const meal = planned?.recipe?.name || planned?.notes;
              return (
                <li key={days}>
                  <span className="home-day">
                    {formatDate(date, { weekday: "short", day: "numeric" })}
                  </span>
                  {planned?.recipe?.name ? (
                    <Link to={`/recipes/${planned.recipe.id}`}>{meal}</Link>
                  ) : (
                    <span className={meal ? "" : "home-empty"}>
                      {meal || "Nothing planned"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <a href="/cdn-cgi/access/logout" className="logout home-logout">
          Log out
        </a>
      </main>
    </>
  );
}

export default Home;
