import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useListServices,
  useGetBookingStats,
} from "@workspace/api-client-react";
import {
  Clock,
  Leaf,
  CalendarCheck,
  ChevronRight,
  BadgeDollarSign,
  CheckCircle,
  Heart,
  Users,
  Church,
} from "lucide-react";

export default function Home() {
  const { data: services, isLoading: servicesLoading } = useListServices();
  const { data: stats } = useGetBookingStats();

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-accent/5 py-24 md:py-36">
        <div className="container mx-auto px-4 md:px-6">
          <div className="max-w-3xl">
            <Badge className="mb-6 bg-primary/10 text-primary border-primary/20 hover:bg-primary/20">
              Professional Lawn Care
            </Badge>
            <h1 className="text-5xl md:text-7xl font-serif font-bold text-foreground leading-tight mb-6">
              Your Lawn, <span className="text-primary">Perfectly</span>{" "}
              Maintained
            </h1>
            <p className="text-xl text-muted-foreground mb-10 max-w-xl leading-relaxed">
              NextGen LawCare shows up on time, leaves your yard immaculate, and
              texts you when we're on the way. Book in seconds.
            </p>
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/book">
                <Button
                  size="lg"
                  className="text-lg px-8 py-6 font-semibold"
                  data-testid="button-book-hero"
                >
                  Book a Service
                  <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
              <a href="#services">
                <Button
                  variant="outline"
                  size="lg"
                  className="text-lg px-8 py-6"
                  data-testid="button-view-services"
                >
                  View Services
                </Button>
              </a>
            </div>
          </div>
        </div>
        <div className="absolute -top-20 -right-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 w-64 h-64 bg-accent/5 rounded-full blur-2xl pointer-events-none" />
      </section>

      {/* Stats Bar — real data only */}
      <section className="bg-primary py-10">
        <div className="container mx-auto px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div data-testid="stat-total">
              <p className="text-4xl font-serif font-bold text-primary-foreground">
                {stats ? stats.total : "—"}
              </p>
              <p className="text-sm text-primary-foreground/70 mt-1">
                Total Bookings
              </p>
            </div>
            <div data-testid="stat-confirmed">
              <p className="text-4xl font-serif font-bold text-primary-foreground">
                {stats ? stats.confirmed : "—"}
              </p>
              <p className="text-sm text-primary-foreground/70 mt-1">
                Confirmed Jobs
              </p>
            </div>
            <div data-testid="stat-completed">
              <p className="text-4xl font-serif font-bold text-primary-foreground">
                {stats ? stats.completed : "—"}
              </p>
              <p className="text-sm text-primary-foreground/70 mt-1">
                Completed Jobs
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-24 bg-background">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
              What We Offer
            </Badge>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
              Our Services
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              From a quick trim to a complete lawn overhaul — we have a service
              that fits your yard and your schedule.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {servicesLoading
              ? Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    className="h-48 rounded-2xl"
                    data-testid={`skeleton-service-${i}`}
                  />
                ))
              : services?.map((service) => (
                  <Card
                    key={service.id}
                    className="group hover:shadow-lg transition-all duration-300 border-card-border hover:border-primary/30 rounded-2xl overflow-hidden"
                    data-testid={`card-service-${service.id}`}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="p-2 bg-primary/10 rounded-lg">
                          <Leaf className="h-6 w-6 text-primary" />
                        </div>
                        <Badge
                          variant="secondary"
                          className="text-sm font-semibold"
                        >
                          From ${service.priceFrom}
                        </Badge>
                      </div>
                      <CardTitle className="text-xl mt-3 font-serif">
                        {service.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground mb-4">
                        {service.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <Clock className="h-4 w-4" />
                          <span>{service.durationMinutes} min</span>
                        </div>
                        <Link href="/book">
                          <Button
                            size="sm"
                            variant="outline"
                            className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                            data-testid={`button-book-service-${service.id}`}
                          >
                            Book This
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ))}
          </div>
          <div className="text-center mt-12">
            <Link href="/book">
              <Button size="lg" className="font-semibold px-10">
                Schedule Your Service
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section id="about" className="py-24 bg-muted/30">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
              Who We Are
            </Badge>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-4">
              Young Guys, Big Mission
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              We're a group of young people out here grinding with our mowers — and a portion of what we earn goes toward supporting our local churches and pastors.
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3 mb-16">
            {[
              {
                icon: Users,
                title: "Youth-Powered",
                desc: "We're young people learning to work hard, be responsible, and serve our community — one yard at a time.",
              },
              {
                icon: Church,
                title: "Church First",
                desc: "A portion of every booking goes directly to supporting our local churches, pastors, and ministry needs. Your yard helps fund God's work.",
              },
              {
                icon: Heart,
                title: "Community Love",
                desc: "We're not just here to cut grass. We're here to build something — relationships, character, and a stronger community around us.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex flex-col items-center text-center p-8 bg-primary/5 rounded-2xl border border-primary/10"
              >
                <div className="p-4 bg-primary/10 rounded-full mb-5">
                  <item.icon className="h-7 w-7 text-primary" />
                </div>
                <h3 className="font-serif font-bold text-xl mb-3">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          {/* Mission banner */}
          <div className="bg-primary rounded-2xl p-8 md:p-12 text-center max-w-3xl mx-auto">
            <div className="flex items-center justify-center gap-2 mb-4">
              <Church className="h-6 w-6 text-primary-foreground/80" />
              <span className="text-primary-foreground/80 text-sm font-semibold uppercase tracking-widest">Our Mission</span>
            </div>
            <h3 className="text-2xl md:text-3xl font-serif font-bold text-primary-foreground mb-4">
              Cutting Grass. Funding Purpose.
            </h3>
            <p className="text-primary-foreground/80 text-base leading-relaxed max-w-xl mx-auto mb-6">
              When you book with NextGen LawCare, you're not just getting a clean yard — you're helping young people grow and giving local churches and pastors the resources they need to keep serving the community. Every booking matters. Thank you for believing in us. 🙏
            </p>
            <Link href="/book">
              <Button
                size="lg"
                variant="secondary"
                className="font-semibold bg-primary-foreground text-primary hover:bg-primary-foreground/90"
              >
                Book & Support the Mission
                <ChevronRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-muted/30">
        <div className="container mx-auto px-4 md:px-6 text-center">
          <h2 className="text-4xl md:text-5xl font-serif font-bold text-foreground mb-6">
            Ready to Make a Difference?
          </h2>
          <p className="text-muted-foreground text-lg mb-10 max-w-xl mx-auto">
            Book online in under 2 minutes. Get a clean yard and support local youth and churches at the same time — it's a win all around.
          </p>
          <Link href="/book">
            <Button
              size="lg"
              className="text-lg px-10 py-6 font-semibold"
              data-testid="button-book-cta"
            >
              Book Now — It's Free to Schedule
              <ChevronRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
