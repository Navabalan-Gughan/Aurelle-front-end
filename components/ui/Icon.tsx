const PATHS = {
  left: "M12.5 4 6.5 10l6 6",
  right: "m7.5 4 6 6-6 6",
  close: "m5 5 10 10M15 5 5 15",
  minus: "M4 10h12",
  plus: "M4 10h12M10 4v12",
};
export default function Icon({ name }: { name: keyof typeof PATHS }) {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}
