
import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Youtube } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-12">
          <div className="md:col-span-1">
            <Link to="/" className="text-xl font-display font-bold text-foreground flex items-center mb-4">
              <span className="bg-primary text-white w-8 h-8 rounded-lg flex items-center justify-center mr-2">R</span>
              reservatoo
            </Link>
            <p className="text-muted-foreground mb-6 text-sm">
              The easiest way to discover and book restaurants online.
            </p>
            <div className="flex space-x-4">
              <SocialLink href="#" icon={<Facebook size={18} />} label="Facebook" />
              <SocialLink href="#" icon={<Twitter size={18} />} label="Twitter" />
              <SocialLink href="#" icon={<Instagram size={18} />} label="Instagram" />
              <SocialLink href="#" icon={<Youtube size={18} />} label="YouTube" />
            </div>
          </div>
          
          <div>
            <h3 className="font-medium text-sm mb-4">For Diners</h3>
            <ul className="space-y-3">
              <FooterLink href="/restaurants">Find Restaurants</FooterLink>
              <FooterLink href="/reservations">My Reservations</FooterLink>
              <FooterLink href="/about">About Us</FooterLink>
              <FooterLink href="/help">Help Center</FooterLink>
            </ul>
          </div>
          
          <div>
            <h3 className="font-medium text-sm mb-4">For Restaurants</h3>
            <ul className="space-y-3">
              <FooterLink href="/partner">Restaurant Login</FooterLink>
              <FooterLink href="/partner">Partner With Us</FooterLink>
              <FooterLink href="/pricing">Pricing</FooterLink>
              <FooterLink href="/case-studies">Success Stories</FooterLink>
            </ul>
          </div>
          
          <div>
            <h3 className="font-medium text-sm mb-4">Legal</h3>
            <ul className="space-y-3">
              <FooterLink href="/terms">Terms of Service</FooterLink>
              <FooterLink href="/privacy">Privacy Policy</FooterLink>
              <FooterLink href="/cookies">Cookie Policy</FooterLink>
              <FooterLink href="/accessibility">Accessibility</FooterLink>
            </ul>
          </div>
        </div>
        
        <div className="border-t border-border mt-12 pt-6 flex flex-col md:flex-row justify-between items-center">
          <p className="text-muted-foreground text-sm mb-4 md:mb-0">
            &copy; {new Date().getFullYear()} Reservatoo. All rights reserved.
          </p>
          <div className="flex items-center space-x-3">
            <select className="text-sm bg-background border rounded-md px-3 py-1.5">
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="es">Español</option>
              <option value="de">Deutsch</option>
            </select>
            <select className="text-sm bg-background border rounded-md px-3 py-1.5">
              <option value="usd">$ USD</option>
              <option value="eur">€ EUR</option>
              <option value="gbp">£ GBP</option>
            </select>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <li>
      <Link 
        to={href} 
        className="text-muted-foreground hover:text-foreground transition-colors text-sm"
      >
        {children}
      </Link>
    </li>
  );
}

function SocialLink({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a 
      href={href}
      aria-label={label}
      className="w-8 h-8 flex items-center justify-center rounded-full bg-muted text-muted-foreground hover:text-primary hover:bg-accent transition-colors"
    >
      {icon}
    </a>
  );
}
