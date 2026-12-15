import "./globals.css";
export const metadata = {
  title: "The Open Cup · Zayne Rodel",
  description: "Zayne Rodel’s essays on Enochian magick, the A∴A∴, prayer and self-enquiry.",
  icons: {icon:"/favicon.svg"}
};
export default function Layout({children}:{children: React.ReactNode}) {
  return <html lang="en-ZA"><body>{children}</body></html>;
}
