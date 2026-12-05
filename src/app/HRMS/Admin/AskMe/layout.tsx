import { AskMeSubnav } from "./_components/ask-me-subnav";

// Ask Me shell: prototype `.hv` scope (new screens/ask-me.html) with the `.subnav` route bar on top.
export default function AdminAskMeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="hv" data-page="ask-me">
      <AskMeSubnav />
      {children}
    </div>
  );
}
