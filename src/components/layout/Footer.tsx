import React from 'react';
import { Github, Globe, Leaf, Linkedin, Mail, ShieldCheck, Share2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14532D] text-white">
                <Leaf className="h-4 w-4 text-[#22C55E]" />
              </div>
              <span className="text-base font-bold text-[#14532D]">
                EcoExchange <span className="text-[#16A34A]">AI</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-[#64748B]">
              Give your old electronics a second life. Sell, exchange, donate, or responsibly
              recycle devices through one intelligent circular platform.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0FDF4] px-3 py-1 text-xs font-semibold text-[#14532D]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
              Circular Economy Infrastructure
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B]">Marketplace &amp; Network</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
              <li>
                <Link to="/marketplace" className="hover:text-[#14532D]">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link to="/recyclers" className="hover:text-[#14532D]">
                  Recyclers
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-[#14532D]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/awareness" className="hover:text-[#14532D]">
                  Awareness Hub
                </Link>
              </li>
              <li>
                <Link to="/ai-tools" className="hover:text-[#14532D]">
                  AI &amp; Smart Tools
                </Link>
              </li>
              <li>
                <Link to="/bulk-disposal" className="hover:text-[#14532D]">
                  Bulk Business Disposal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B]">Company &amp; Support</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
              <li>
                <Link to="/about" className="hover:text-[#14532D]">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[#14532D]">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-[#14532D]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#14532D]">
                  Login
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#1E293B]">Legal &amp; Social</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B]">
              <li>
                <Link to="/privacy" className="hover:text-[#14532D]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#14532D]">
                  Terms of Service
                </Link>
              </li>
            </ul>

            <div className="mt-4 flex items-center gap-2">
              {[
                { label: 'Website', href: 'https://ecoexchange.ai', icon: <Globe className="h-4 w-4" /> },
                { label: 'LinkedIn', href: 'https://linkedin.com', icon: <Linkedin className="h-4 w-4" /> },
                { label: 'GitHub', href: 'https://github.com', icon: <Github className="h-4 w-4" /> },
                { label: 'Share', href: 'mailto:support@ecoexchange.ai', icon: <Mail className="h-4 w-4" /> },
              ].map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target={social.href.startsWith('http') ? '_blank' : undefined}
                  rel={social.href.startsWith('http') ? 'noreferrer' : undefined}
                  aria-label={social.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] transition-colors hover:border-[#16A34A] hover:bg-[#F0FDF4] hover:text-[#14532D]"
                >
                  {social.icon}
                </a>
              ))}
              <Link
                to="/contact"
                aria-label="Connect with us"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] transition-colors hover:border-[#16A34A] hover:bg-[#F0FDF4] hover:text-[#14532D]"
              >
                <Share2 className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6 text-xs text-[#64748B] sm:flex-row">
          <p>&copy; {new Date().getFullYear()} EcoExchange AI. All rights reserved.</p>
          <p>Circular Electronics Marketplace &bull; Illustrative Demo Data Active</p>
        </div>
      </div>
    </footer>
  );
};
