import { Heading } from "@primer/react";
import { useLoaderData } from "react-router";

import { toIsoDate } from "../../services/date";
import { useLivePlan } from "../../services/plan";
import FullWidthPage from "../FullWidthPage/FullWidthPage";
import TopNav from "../TopNav/TopNav";
import TodaySummaryCard from "../TodaySummaryCard/TodaySummaryCard";

function Home() {
  const [plan] = useLivePlan(useLoaderData());

  return (
    <FullWidthPage>
      <Heading as={"h1"} sx={{ mb: 2 }}>
        Meal planner
      </Heading>
      <TodaySummaryCard plan={plan[toIsoDate(new Date())]} />
    </FullWidthPage>
  );
}

export default Home;
