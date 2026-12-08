'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import SearchBar from '@/components/ui/SearchBar';

const NAV_LINKS = [
  { href: '/dictionnaire', label: 'Dictionnaire' },
  { href: '/conjugaison', label: 'Conjugaison' },
  { href: '/grammaire', label: 'Grammaire' },
  { href: '/dialogues', label: 'Dialogues' },
  { href: '/guide-arabizi', label: 'Guide Arabizi' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-sahla-bg border-b border-sahla-bgAlt">
      <div className="max-container padding-container">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 select-none">
            <span className="font-display text-2xl font-black text-sahla-dark">
              sahla<span className="text-sahla-primary">.dz</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-6">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-sahla-textSecondary hover:text-sahla-primaryDark transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* SearchBar desktop */}
          <div className="hidden lg:block w-64">
            <SearchBar placeholder="Cherche un mot..." label="Rechercher un mot dans le menu" compact />
          </div>

          {/* Mobile hamburger */}
          <button
            className="lg:hidden p-2 rounded-md text-sahla-textSecondary hover:bg-sahla-bgAlt"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div id="menu-mobile" className="lg:hidden pb-4 pt-2 border-t border-sahla-bgAlt">
            <div className="mb-3">
              <SearchBar placeholder="Cherche un mot..." label="Rechercher un mot dans le menu déplié" />
            </div>
            <nav className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className="px-3 py-2 rounded-md text-sm font-medium text-sahla-dark hover:bg-sahla-bgAlt hover:text-sahla-primaryDark transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
