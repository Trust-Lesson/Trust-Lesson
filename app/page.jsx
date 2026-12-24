import Link from "next/link";
import {
  Shield,
  Star,
  Zap,
  Globe,
  ArrowRight,
  Sparkles,
  Lock,
  Layers,
  GraduationCap,
  MessageSquare,
} from "lucide-react";
import Reveal from "../src/components/Reveal";
import { HeroMotionWrapper, HeroMotionItem, HeroInteractiveButton } from "../src/components/HeroMotion";
import HeroVideoBackground from "../src/components/HeroVideoBackground";
import LandingSnowfall from "../src/components/LandingSnowfall";
import EcosystemLogos from "../src/components/EcosystemLogos";
import CommunityFeedbacks from "../src/components/CommunityFeedbacks";
import Footer from "../src/components/Footer";

const monsterCards = [
  {
    image: "/monsters/mentor.webp",
    name: "Archie the Mentor",
    tag: "1-on-1 Live Pairing",
    title: "Learn directly from senior practitioners",
    desc: "Book live code reviews, portfolio teardowns, and executive mock interviews with experts who actively work in industry.",
  },
  {
    image: "/monsters/knowledge.webp",
    name: "Pixel the Scholar",
    tag: "Milestone Gigs",
    title: "Step-by-step escrow roadmaps",
    desc: "Your funds are deposited into smart escrow and released milestone-by-milestone only when code audits and objectives pass.",
  },
  {
    image: "/monsters/star.webp",
    name: "Nova the Achiever",
    tag: "On-Chain Credentials",
    title: "Reputation that travels anywhere",
    desc: "Every completed session generates an on-chain verifiable credential that belongs to you and proves your verified skill gains.",
  },
  {
    image: "/monsters/oke pose.webp",
    name: "Barnaby the Guardian",
    tag: "Escrow Protection",
    title: "100% dispute-safe payments",
    desc: "Zero upfront ghosting or withheld payments. If expectations aren't met, fair mediation protects both mentors and learners.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-slate-900 overflow-hidden">
      <LandingSnowfall />
      {/* HERO SECTION */}
      <section className="relative min-h-[88vh] md:min-h-screen flex flex-col justify-center pt-24 sm:pt-28 pb-12 sm:pb-16 px-5 sm:px-12 lg:px-16 overflow-hidden bg-[#0f0a24]">
        <HeroVideoBackground />

        {/* Hero Left Content */}
        <HeroMotionWrapper className="relative z-10 max-w-xl lg:max-w-2xl">
          <HeroMotionItem delay={0.05}>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-500/15 backdrop-blur-md border border-purple-300/25 text-purple-100 text-xs font-semibold mb-5 shadow-sm">
              <span>Learn</span>
              <span className="text-purple-300/50">·</span>
              <span>Grow</span>
              <span className="text-purple-300/50">·</span>
              <span>Earn</span>
            </div>
          </HeroMotionItem>

          <HeroMotionItem delay={0.15}>
            <h1
              className="font-extrabold tracking-tight text-white mb-4 sm:mb-5"
              style={{ fontSize: "clamp(36px, 5.5vw, 68px)", lineHeight: 1.06 }}
            >
              Your Knowledge.<br />
              <span className="text-purple-400 drop-shadow-[0_0_24px_rgba(167,139,250,0.45)]">
                On-Chain.
              </span>
            </h1>
          </HeroMotionItem>

          <HeroMotionItem delay={0.25}>
            <p className="text-purple-100/85 text-sm sm:text-base lg:text-lg leading-relaxed mb-7 max-w-lg font-normal">
              Book verified mentors, study groups, and courses with gasless milestone escrow on Arbitrum. Portable on-chain credentials protect both learners and mentors.
            </p>
          </HeroMotionItem>

          <HeroMotionItem delay={0.35}>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-8 sm:mb-10">
              <HeroInteractiveButton
                href="/explore"
                className="min-h-[46px] px-7 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm sm:text-base shadow-xl shadow-purple-700/30 transition-colors flex items-center justify-center gap-2"
                isPrimary={true}
              >
                <span>Get Started</span>
                <ArrowRight size={17} />
              </HeroInteractiveButton>
              <HeroInteractiveButton
                href="#monsters"
                className="min-h-[46px] px-7 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm sm:text-base border border-white/20 backdrop-blur-md transition-colors flex items-center justify-center"
              >
                Learn More
              </HeroInteractiveButton>
            </div>
          </HeroMotionItem>

          {/* Bottom Ecosystem Badges (USDT, USDC, ARBITRUM) */}
          <HeroMotionItem delay={0.45}>
            <div className="pt-1 sm:pt-2">
              <EcosystemLogos />
            </div>
          </HeroMotionItem>
        </HeroMotionWrapper>
      </section>

      {/* SECTION 2: MEET THE LESSON MONSTERS */}
      <section id="monsters" className="bg-white pt-3 sm:pt-6 md:pt-10 pb-12 sm:pb-24 px-6 sm:px-12 max-w-7xl mx-auto">
        <Reveal direction="up" className="text-center mb-6 sm:mb-16">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200 mb-2 sm:mb-3">
            <Sparkles size={13} className="text-purple-600" />
            Fun & Rewarding Mentorship
          </span>
          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-950 tracking-tight">
            Meet the Lesson Monsters
          </h2>
          <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto mt-3">
            Learning complex skills shouldn't feel boring or intimidating. Our platform combines friendly guidance with rigorous smart contract milestones.
          </p>
        </Reveal>

        {/* Monster Cards Grid on Clean White Background */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {monsterCards.map((card, idx) => (
            <Reveal key={card.name} delay={idx * 120} direction="up">
              <div className="h-full rounded-3xl bg-white border-2 border-purple-100 p-6 flex flex-col justify-between hover:border-purple-500 hover:shadow-2xl hover:shadow-purple-500/10 hover:-translate-y-2 transition-all duration-300 group shadow-sm">
                <div>
                  {/* Monster Mascot Image in Soft Lavender Pod */}
                  <div className="w-full h-44 flex items-center justify-center mb-4 relative bg-purple-50/70 rounded-2xl border border-purple-100/80">
                    <img
                      src={card.image}
                      alt={card.name}
                      className="h-36 w-auto object-contain relative z-10 transition-transform duration-300 group-hover:scale-110"
                    />
                  </div>

                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 border border-purple-200">
                    {card.tag}
                  </span>

                  <h3 className="text-lg font-extrabold text-slate-950 mt-2.5 leading-snug">
                    {card.title}
                  </h3>
                  <p className="text-slate-600 text-xs mt-2 leading-relaxed">
                    {card.desc}
                  </p>
                </div>

                <div className="pt-4 border-t border-purple-100 mt-5 flex items-center justify-between text-xs">
                  <span className="text-purple-700 font-bold">{card.name}</span>
                  <Link
                    href="/explore"
                    className="text-purple-600 group-hover:text-purple-800 flex items-center gap-1 font-bold transition-colors"
                  >
                    <span>Explore</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SECTION 3: COMMUNITY TESTIMONIALS & AUTHENTIC USER SATISFACTION */}
      <CommunityFeedbacks />

      {/* SECTION 4: HOW TRUST ESCROW WORKS */}
      <section className="bg-white py-24 max-w-6xl mx-auto px-6 sm:px-12">
        <Reveal direction="up" className="text-center mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-purple-800 bg-purple-100 px-3 py-1 rounded-full border border-purple-200">
            Smart Contract Security
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-950 mt-2">
            The Trust lesson Escrow Engine
          </h2>
          <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto mt-2">
            Automated milestone verification eliminates payment disputes entirely.
          </p>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: "01",
              title: "Deposit into Escrow",
              desc: "Choose a 1-on-1 session slot or multi-milestone gig. Payment is secured on-chain, not given directly to the mentor.",
            },
            {
              step: "02",
              title: "Pair & Execute Goals",
              desc: "Collaborate via live screen-share or review roadmap deliverables according to predefined milestones.",
            },
            {
              step: "03",
              title: "Authorize & Release",
              desc: "Once you verify the outcomes, release the escrow payout. Both sides receive portable reputation points.",
            },
          ].map((item, i) => (
            <Reveal key={item.step} delay={i * 120} direction="up">
              <div className="bg-slate-50 rounded-3xl p-7 border border-slate-200 h-full flex flex-col gap-3 shadow-xs">
                <span className="text-4xl font-extrabold text-purple-400">{item.step}</span>
                <h3 className="text-slate-950 font-bold text-lg">{item.title}</h3>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* SECTION 5: PLAYFUL PURPLE CTA BANNER */}
      <section className="bg-white pb-24 px-6 sm:px-12 max-w-6xl mx-auto">
        <Reveal direction="up">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-purple-800 via-indigo-700 to-purple-900 text-white border border-purple-400/30 p-8 sm:p-14 flex flex-col lg:flex-row items-center justify-between gap-10 shadow-2xl shadow-purple-950/20">
            {/* Background ambient glow */}
            <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-purple-500/25 blur-3xl pointer-events-none" />

            <div className="max-w-xl text-center lg:text-left relative z-10">
              <span className="text-xs font-bold uppercase tracking-wider text-purple-200 bg-white/10 px-3.5 py-1.5 rounded-full inline-block mb-3 border border-white/20">
                Ready to Level Up?
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight mb-4">
                Start Learning On-Chain with Verified Mentors
              </h2>
              <p className="text-purple-100/90 text-sm sm:text-base mb-6">
                Join thousands of learners building real skills with zero-risk escrow protection.
              </p>
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4">
                <Link
                  href="/explore"
                  className="px-7 py-3.5 rounded-2xl bg-white text-purple-950 hover:bg-purple-50 font-extrabold text-sm shadow-xl transition-all hover:scale-105"
                >
                  Explore Offerings
                </Link>
                <Link
                  href="/register"
                  className="px-7 py-3.5 rounded-2xl bg-purple-950/40 hover:bg-purple-950/60 text-white font-semibold text-sm border border-purple-300/40 transition-all"
                >
                  Become a Mentor
                </Link>
              </div>
            </div>

            {/* Cool Pose Monster Mascot */}
            <div className="flex-shrink-0 relative z-10">
              <img
                src="/monsters/cool-pose.webp"
                alt="Cool Lesson Monster"
                className="w-48 sm:w-60 h-auto object-contain drop-shadow-[0_20px_25px_rgba(0,0,0,0.5)] animate-float"
              />
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <Footer />
    </div>
  );
}
