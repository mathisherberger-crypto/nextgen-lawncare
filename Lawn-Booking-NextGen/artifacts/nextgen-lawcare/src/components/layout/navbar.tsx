import { Link } from "wouter";
import { Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2">
          <Leaf className="h-6 w-6 text-primary" />
          <span className="font-serif text-xl font-bold text-primary">NextGen LawCare</span>
        </Link>
        <nav className="hidden md:flex gap-6">
          <Link href="/#services" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            Services
          </Link>
          <Link href="/#why-us" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            Why Us
          </Link>
        </nav>
        <div className="flex items-center gap-4">
          <Link href="/book">
            <Button className="font-semibold">Book Now</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
