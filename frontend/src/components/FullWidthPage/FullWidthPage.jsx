import TopNav from "../TopNav/TopNav";

export default function FullWidthPage({ children }) {
  return (
    <>
      <TopNav />
      <main className="page">
        <div className="panel">{children}</div>
      </main>
    </>
  );
}
