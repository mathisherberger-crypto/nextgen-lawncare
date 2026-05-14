import { Leaf, Heart } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container mx-auto px-4 py-10 md:px-6 text-center">
        <div className="flex items-center justify-center gap-2 mb-4">
          <Leaf className="h-6 w-6" />
          <span className="font-serif text-xl font-bold">NextGen LawCare</span>
        </div>
        <p className="text-primary-foreground/80 text-sm leading-relaxed max-w-sm mx-auto mb-6">
          Just a couple guys out here cutting grass and keeping things clean. We appreciate every booking more than you know!
        </p>
        <div className="flex items-center justify-center gap-2 bg-primary-foreground/10 rounded-xl px-6 py-4 max-w-md mx-auto">
          <Heart className="h-5 w-5 text-amber-400 shrink-0" />
          <p className="text-sm text-primary-foreground/90">
            Every booking helps us give back to our church community. Thank you for your support — it genuinely means a lot to us! 🙏
          </p>
        </div>
      </div>
    </footer>
  );
}
