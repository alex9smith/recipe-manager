import { Heading } from "@primer/react";
import { useLoaderData } from "react-router";

import { toIsoDate } from "../../services/date";
import { useLivePlan } from "../../services/plan";
import FullWidthPage from "../FullWidthPage/FullWidthPage";
import TodaySummaryCard from "../TodaySummaryCard/TodaySummaryCard";

import "./Home.css";

function Home() {
  const [plan] = useLivePlan(useLoaderData());

  return (
    <FullWidthPage>
      <Heading as={"h1"} sx={{ mb: 2 }}>
        Meal planner
      </Heading>
      <TodaySummaryCard plan={plan[toIsoDate(new Date())]} />
      <a href="/cdn-cgi/access/logout" className="logout home-logout">
        Log out
      </a>
    </FullWidthPage>
  );
}

export default Home;
