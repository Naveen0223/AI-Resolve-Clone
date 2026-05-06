import { Link } from "wouter";
import { Cpu, Shield, Brain, BarChart3, Zap, Server, ArrowRight, CheckCircle } from "lucide-react";
import { useTheme } from "@/contexts/theme";
import { Sun, Moon } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI Root Cause Analysis",
    desc: "Get instant AI-powered root cause analysis with confidence scoring, affected components, and step-by-step remediation.",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: Shield,
    title: "Incident Management",
    desc: "Track and manage incidents from detection to resolution with full timeline history, status tracking, and team collaboration.",
    color: "text-red-500",
    bg: "bg-red-500/10",
  },
  {
    icon: Zap,
    title: "Real-time Alerts",
    desc: "Monitor firing alerts from Prometheus, Datadog, and Grafana in one unified feed. Resolve or silence with one click.",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
  },
  {
    icon: BookOpen,
    title: "AI Runbook Generation",
    desc: "Auto-generate detailed operational runbooks tailored to your incident type, with investigation steps and escalation paths.",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: Server,
    title: "Service Health Monitoring",
    desc: "Register and monitor all your services with real-time health status, uptime tracking, and tier classification.",
    color: "text-green-500",
    bg: "bg-green-500/10",
  },
  {
    icon: BarChart3,
    title: "Analytics & MTTR Tracking",
    desc: "Visualize incident trends, measure MTTR by service, and track your team's reliability improvement over time.",
    color: "text-cyan-500",
    bg: "bg-cyan-500/10",
  },
];

import { BookOpen } from "lucide-react";

export default function Landing() {
  const { theme, toggle } = useTheme();

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Nav */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 text-primary font-bold text-lg">
            <Cpu className="h-5 w-5" />
            AI SRE
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggle}
              className="p-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              href="/sign-in"
              className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-full text-xs font-medium mb-6">
          <Zap className="h-3 w-3" />
          AI-Powered Site Reliability Engineering
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground mb-6 leading-tight">
          Resolve incidents{" "}
          <span className="text-primary">faster</span>
          <br />
          with AI at your side
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
          AI SRE gives your on-call engineers instant root cause analysis, automated runbooks,
          and real-time service health — all in one platform.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link
            href="/sign-up"
            className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
          >
            Start for free
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/sign-in"
            className="flex items-center gap-2 px-6 py-3 border border-border text-foreground rounded-lg text-sm font-semibold hover:bg-muted transition-colors"
          >
            Sign in to your account
          </Link>
        </div>

        {/* Trust badges */}
        <div className="flex items-center justify-center gap-6 mt-12 text-xs text-muted-foreground flex-wrap">
          {["No credit card required", "Free to get started", "AI-powered RCA included"].map((item) => (
            <div key={item} className="flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5 text-green-500" />
              {item}
            </div>
          ))}
        </div>
      </section>

      {/* Dashboard preview placeholder */}
      <section className="max-w-5xl mx-auto px-6 mb-24">
        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-2xl shadow-black/20">
          <div className="flex items-center gap-1.5 px-4 py-3 border-b border-border bg-muted/30">
            <div className="h-2.5 w-2.5 rounded-full bg-red-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-yellow-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-green-400" />
            <span className="ml-2 text-xs text-muted-foreground font-mono">app.ai-sre.io/dashboard</span>
          </div>
          <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Open Incidents", value: "3", color: "text-red-500" },
              { label: "Critical", value: "1", color: "text-red-500" },
              { label: "Firing Alerts", value: "3", color: "text-orange-500" },
              { label: "Avg MTTR", value: "24h", color: "text-foreground" },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-muted/40 rounded-lg p-4 border border-border">
                <div className="text-xs text-muted-foreground mb-1">{kpi.label}</div>
                <div className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</div>
              </div>
            ))}
          </div>
          <div className="px-6 pb-6 grid grid-cols-1 md:grid-cols-3 gap-3">
            {[
              { name: "Payment API", status: "critical", color: "bg-red-500/10 text-red-500" },
              { name: "Product Catalog", status: "degraded", color: "bg-yellow-500/10 text-yellow-500" },
              { name: "Auth Service", status: "healthy", color: "bg-green-500/10 text-green-500" },
            ].map((svc) => (
              <div key={svc.name} className="flex items-center justify-between p-3 bg-muted/30 rounded-md border border-border">
                <span className="text-sm font-medium text-foreground">{svc.name}</span>
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${svc.color}`}>{svc.status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold text-foreground mb-4">Everything your SRE team needs</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            From first alert to post-mortem, AI SRE has the tools to keep your systems reliable.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="p-6 bg-card border border-border rounded-xl hover:border-primary/30 transition-colors">
                <div className={`inline-flex p-2.5 rounded-lg ${f.bg} mb-4`}>
                  <Icon className={`h-5 w-5 ${f.color}`} />
                </div>
                <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-card/50">
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <h2 className="text-3xl font-bold text-foreground mb-4">Ready to reduce your MTTR?</h2>
          <p className="text-muted-foreground mb-8">
            Join your team on AI SRE and start resolving incidents with AI-powered insights.
          </p>
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 px-8 py-3 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-colors"
          >
            Get started for free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <Cpu className="h-3.5 w-3.5 text-primary" />
            <span className="font-semibold text-foreground">AI SRE</span>
          </div>
          <span>AI-powered incident management platform</span>
        </div>
      </footer>
    </div>
  );
}
