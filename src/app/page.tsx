import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, Check, Coffee, Gift, MessageCircle, QrCode, ShieldCheck, Sparkles, Users } from "lucide-react";

export const metadata: Metadata = {
  title: "CafeLoops — Scan. Reward. Return.",
  description: "Turn a table scan into a reason to return. QR rewards and customer consent tools for independent cafes and restaurants.",
  alternates: { canonical: "/" },
};

const features = [
  { icon: QrCode, title: "A QR for every table", copy: "Give each table a private, replaceable QR link. Guests open the experience in their browser." },
  { icon: Gift, title: "Rewards you configure", copy: "Choose reward types, odds, campaign dates, quotas, minimum bills and claim limits." },
  { icon: ShieldCheck, title: "Consent stays separate", copy: "Collect the details needed for a reward without treating that as promotional opt-in." },
];

const steps = [
  { number: "01", title: "Set up your cafe", copy: "Add a branch, tables and the team members who need access." },
  { number: "02", title: "Place your QR codes", copy: "Download an individual QR for each active table." },
  { number: "03", title: "Welcome a guest back", copy: "Guests register without an app or password and receive a server-selected reward." },
];

const faqs = [
  { question: "Do guests need to install an app?", answer: "No. They scan the table QR and use a mobile web page." },
  { question: "Do guests need to create an account?", answer: "No customer password or account is required to claim a reward." },
  { question: "Does entering a phone number opt someone into marketing?", answer: "No. WhatsApp promotional consent is collected separately and remains optional." },
  { question: "Can I choose the reward odds?", answer: "Yes. Restaurant owners and managers configure each outcome and its probability. CafeLoops does not choose a business default." },
];

export default function MarketingHomePage() {
  return <main className="marketing-page">
    <header className="marketing-nav"><Link className="brand" href="/">cafe<span>loops</span><i>.</i></Link><nav aria-label="Main navigation"><a href="#how-it-works">How it works</a><a href="#features">Features</a><a href="#faq">FAQ</a></nav><div className="marketing-nav-actions"><Link className="nav-login" href="/login">Sign in</Link><Link className="button-primary nav-cta" href="/signup">Get started <ArrowRight size={15} /></Link></div></header>
    <section className="marketing-hero"><div className="hero-copy"><p className="eyebrow">For independent cafes & restaurants</p><h1>Make the next visit feel <em>easy.</em></h1><p className="hero-description">Give guests a simple reason to come back. Table QR codes, rewards you configure, and customer consent that stays clear.</p><div className="hero-actions"><Link className="button-primary hero-cta" href="/signup">Set up your cafe <ArrowRight size={16} /></Link><a className="hero-text-link" href="#how-it-works">See how it works <ArrowDown size={14} /></a></div><div className="hero-points"><span><Check size={14} /> No guest app</span><span><Check size={14} /> Your reward rules</span><span><Check size={14} /> Optional marketing consent</span></div></div><div className="hero-visual" aria-label="Example of a CafeLoops customer reward card"><div className="visual-glow" /><div className="visual-top"><span><Coffee size={15} /> CafeLoops</span><span className="visual-example">Example</span></div><div className="visual-card"><span className="visual-sparkle"><Sparkles size={19} /></span><p className="eyebrow">A little thank-you</p><h2>There’s a treat<br />in your next cup.</h2><span className="visual-scratch">Tap to reveal</span><small>Show your code at the counter</small></div><div className="visual-caption"><span><Gift size={15} /></span><div><b>A reward picked for this visit</b><small>Issued securely by the cafe</small></div><span className="visual-check"><Check size={14} /></span></div></div></section>
    <div className="marketing-ribbon"><span>Scan</span><i>·</i><span>Reward</span><i>·</i><span>Return</span><i>·</i><span>Built for hospitality</span></div>
    <section className="marketing-section" id="features"><div className="section-intro"><p className="eyebrow">A lighter loyalty loop</p><h2>Small moments that bring regulars back.</h2><p>Make the guest experience simple and keep the reward rules in your hands.</p></div><div className="marketing-feature-grid">{features.map(({ icon: Icon, title, copy }) => <article className="marketing-feature" key={title}><span className="marketing-feature-icon"><Icon size={20} /></span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>
    <section className="marketing-how" id="how-it-works"><div className="section-intro"><p className="eyebrow">Three simple steps</p><h2>From table scan to another hello.</h2></div><div className="marketing-steps">{steps.map((step) => <article className="marketing-step" key={step.number}><span>{step.number}</span><h3>{step.title}</h3><p>{step.copy}</p></article>)}</div></section>
    <section className="marketing-owner"><div className="owner-icon"><Users size={21} /></div><div><p className="eyebrow eyebrow-light">Made for the people running the room</p><h2>Your cafe sets the pace.</h2><p>Manage branches and staff, create reward campaigns, and decide what counts as a fair offer for your guests.</p></div><Link className="button-light" href="/signup">Create your workspace <ArrowRight size={15} /></Link></section>
    <section className="marketing-faq" id="faq"><div className="section-intro"><p className="eyebrow">Good to know</p><h2>Questions, answered.</h2></div><div className="faq-list">{faqs.map((faq) => <details key={faq.question}><summary>{faq.question}<span>+</span></summary><p>{faq.answer}</p></details>)}</div></section>
    <section className="marketing-final"><div className="final-icon"><MessageCircle size={20} /></div><p className="eyebrow">Start with one table</p><h2>Give your next guest a reason to return.</h2><p>Set up a CafeLoops workspace and configure your first reward campaign.</p><Link className="button-primary hero-cta" href="/signup">Get started <ArrowRight size={16} /></Link></section>
    <footer className="marketing-footer"><Link className="brand" href="/">cafe<span>loops</span><i>.</i></Link><p>Scan. Reward. Return.</p><div><Link href="/login">Sign in</Link><Link href="/signup">Get started</Link></div><small>© {new Date().getFullYear()} CafeLoops</small></footer>
  </main>;
}
