// A template is rebuilt on every navigation, so each screen plays its entrance again.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="enter">{children}</div>;
}
