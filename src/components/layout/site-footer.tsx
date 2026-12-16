import Image from "next/image";
import { siteConfig } from "@/lib/site-config";
import { Container } from "@/components/ui/primitives";

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line bg-paper">
      <Container className="grid grid-cols-1 gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="max-w-xs">
          <Image src="/brand/lockup-light.svg" alt={siteConfig.name} width={160} height={46} className="h-9 w-auto" />
          <p className="mt-4 text-[15px] text-muted">{siteConfig.tagline}</p>
          <p className="mt-4 text-[13px] text-subtle">Made in Tarlac for Filipino small businesses.</p>
        </div>
        <FooterCol
          title="Product"
          links={[
            ["Features", "#features"],
            ["Pricing", "#pricing"],
            ["Website bundle", "#bundle"],
            ["Android app", "/download"],
            ["FAQ", "#faq"],
          ]}
        />
        <FooterCol
          title="Company"
          links={[
            ["Book a demo", "#demo"],
            ["Founding 20", "#bundle"],
            ["Messenger", siteConfig.contact.messenger],
          ]}
        />
        <div>
          <p className="label">[ Contact ]</p>
          <ul className="mt-4 space-y-2 text-[14px] text-ink-2">
            <li>
              <a className="hover:text-pandan-600" href={`mailto:${siteConfig.contact.email}`}>
                {siteConfig.contact.email}
              </a>
            </li>
            <li>
              <a className="hover:text-pandan-600" href={`tel:${siteConfig.contact.phone.replace(/\s/g, "")}`}>
                {siteConfig.contact.phone}
              </a>
            </li>
            <li className="text-muted">{siteConfig.contact.area}</li>
          </ul>
        </div>
      </Container>
      <Container className="flex flex-col gap-3 border-t border-line py-6 text-[13px] text-subtle sm:flex-row sm:items-center sm:justify-between">
        <p>© {year} {siteConfig.name}. All rights reserved.</p>
        <p>Privacy policy · Terms (coming soon)</p>
      </Container>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <p className="label">[ {title} ]</p>
      <ul className="mt-4 space-y-2 text-[14px] text-ink-2">
        {links.map(([label, href]) => (
          <li key={label}>
            <a className="inline-flex min-h-8 items-center hover:text-pandan-600" href={href}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
