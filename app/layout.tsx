import "./globals.css"
import type { Metadata } from "next"
import { Header, Footer } from "@/components/SiteChrome"

export const metadata: Metadata = {
  title: "HowMuchBuild — What will my house cost to build in Nigeria?",
  description: "Free building cost estimator for Nigeria. Get a full bill of materials, check your contractor's quote against market prices, and see current prices of cement, blocks, iron rods, sand and granite.",
  metadataBase: new URL("https://howmuchbuild.ng"),
  openGraph: {
    title: "HowMuchBuild — Know your building cost before you send money",
    description: "Building cost estimator and quote checker for Nigeria.",
    url: "https://howmuchbuild.ng",
    siteName: "HowMuchBuild",
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
