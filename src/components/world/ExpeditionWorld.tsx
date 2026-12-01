import { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import useMotionPreference from "../ui/useMotionPreference";
import Interactive3DButton from "../ui/Interactive3DButton";
import AboutPanel from "../panels/AboutPanel";
import ProjectsPanel from "../panels/ProjectsPanel";
import SkillsPanel from "../panels/SkillsPanel";
import ExperiencePanel from "../panels/ExperiencePanel";
import CertificatesPanel from "../panels/CertificatesPanel";
import ResumePanel from "../panels/ResumePanel";
import GithubPanel from "../panels/GithubPanel";
import ContactPanel from "../panels/ContactPanel";
import ContactCatch from "../panels/ContactCatch";
import LightField from "./LightField";
import Stardust from "./Stardust";
import "./portfolio-effects.css";
import "./section-cards.css";

const ROLES = [
  "Software Developer",
  "AI/ML Engineer",
  "Backend Developer",
  "UI/UX Enthusiast"
];

const SECTIONS = [
  { id: "about", label: "About", Component: AboutPanel },
  { id: "projects", label: "Projects", Component: ProjectsPanel },
  { id: "skills", label: "Skills", Component: SkillsPanel },
  { id: "experience", label: "Experience", Component: ExperiencePanel },
  { id: "certificates", label: "Certificates", Component: CertificatesPanel },
  { id: "resume", label: "Resume", Component: ResumePanel },
  { id: "github", label: "GitHub", Component: GithubPanel },
  { id: "contact", label: "Contact", Component: ContactPanel },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export default function ExpeditionWorld() {
  const heroRef = useRef<HTMLElement>(null);
  const skipToContact = useRef(false);
  const sectionHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  
  const reducedMotion = useMotionPreference();
  const [hireOpen, setHireOpen] = useState(false);

  // About is open on arrival — no click needed to see content.
  const [activeSection, setActiveSection] = useState<SectionId>("about");
  const [roleIndex, setRoleIndex] = useState(0);

  // Dynamic Role Switcher
  useEffect(() => {
    if (reducedMotion) return;
    const interval = setInterval(() => {
      setRoleIndex((prev) => (prev + 1) % ROLES.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [reducedMotion]);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"]
  });

  // Parallax for Hero Background
  const bgY = useTransform(scrollYProgress, [0, 0.5], ["0%", "30%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.46, 1], [1, 1, 0.83]);

  const scrollBehavior = reducedMotion ? "instant" : "smooth";

  const handleNavClick = (sectionId: SectionId) => {
    setActiveSection(sectionId);
    detailHeadingRef.current?.focus({ preventScroll: true });
    detailRef.current?.scrollIntoView({ behavior: scrollBehavior, block: "start" });
  };

  const showSectionGrid = (returnToCard = false) => {
    const target = returnToCard
      ? document.getElementById(`section-card-${activeSection}`)
      : sectionHeadingRef.current;
    target?.focus({ preventScroll: true });
    const scrollTarget = returnToCard ? target : target?.closest("nav");
    scrollTarget?.scrollIntoView({ behavior: scrollBehavior, block: returnToCard ? "nearest" : "start" });
  };

  const active = SECTIONS.find(section => section.id === activeSection) ?? SECTIONS[0];
  const ActiveComponent = active.Component;

  return (
    <main className="professional-portfolio">
      
      {/* --- HERO / INTRO SECTION --- */}
      <section ref={heroRef} className="hero-section">
        <motion.div 
          className="hero-background"
          style={{ 
            backgroundImage: "url('/assets/environment/basecamp.jpg')", // Keeping the cinematic BG, but styling it cleaner
            y: reducedMotion ? 0 : bgY
          }}
        />
        <div className="hero-aurora" aria-hidden="true" />
        <div className="hero-overlay" />

        <motion.div 
          className="hero-content-wrapper"
          style={{ opacity: reducedMotion ? 1 : heroOpacity }}
        >
          <motion.div 
            className="profile-image-container"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <img src="/assets/profile.jpeg" alt="Guddu Mishra" className="profile-image" />
            <div className="profile-glow" aria-hidden="true" />
            <div className="portrait-orbits" aria-hidden="true"><i /><i /><i /></div>

            <motion.button
              type="button"
              className="hire-button"
              onClick={() => setHireOpen(true)}
              aria-haspopup="dialog"
              initial={{ opacity: 0, scale: 0.6, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 1, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              whileHover={reducedMotion ? undefined : { y: -3 }}
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
            >
              <span className="hire-button-mark" aria-hidden="true">✦</span> HIRE ME
            </motion.button>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            GUDDU MISHRA
          </motion.h1>

          <div className="role-switcher-container">
            <AnimatePresence mode="wait">
              <motion.p
                key={roleIndex}
                className="dynamic-role"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.4 }}
              >
                {ROLES[roleIndex]}
              </motion.p>
            </AnimatePresence>
          </div>

          <motion.p 
            className="hero-tagline"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.6 }}
          >
            Building practical software, machine learning systems, and exceptional digital experiences.
          </motion.p>

          <motion.div 
            className="hero-actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
          >
            <Interactive3DButton 
              label="VIEW PROJECTS" 
              icon="🚀" 
              onClick={() => handleNavClick("projects")} 
            />
            <Interactive3DButton
              label="DOWNLOAD RESUME"
              icon="📄"
              onClick={() => handleNavClick("resume")}
            />
          </motion.div>

          <motion.button
            type="button"
            className="scroll-down-hint"
            aria-label="Explore portfolio sections"
            animate={reducedMotion ? undefined : { y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
            onClick={() => showSectionGrid()}
          >
            <span aria-hidden="true">↓</span>
          </motion.button>
        </motion.div>
      </section>

      {/* --- CONTENT SECTION --- */}
      <section className="content-section">

        <nav
          className="section-browser"
          aria-labelledby="section-browser-heading"
        >
          <Stardust />
          <h2 id="section-browser-heading" ref={sectionHeadingRef} tabIndex={-1}>Explore the portfolio</h2>
          <div className="section-card-grid">
            {SECTIONS.map(section => (
              <button
                type="button"
                key={section.id}
                id={`section-card-${section.id}`}
                className="section-card"
                aria-pressed={activeSection === section.id}
                aria-controls="portfolio-detail"
                onClick={() => handleNavClick(section.id)}
              >
                <img src={`/assets/sections/${section.id}.webp`} alt="" width={380} height={508} loading="lazy" decoding="async" />
                <span className="section-card-frame" aria-hidden="true" />
                <span>{section.label}</span>
                <span className="section-card-arrow" aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="content-display-area" id="portfolio-detail" role="region" aria-labelledby="portfolio-detail-heading">
          <div className="section-detail-header" ref={detailRef}>
            <h2 id="portfolio-detail-heading" ref={detailHeadingRef} tabIndex={-1}>{active.label}</h2>
            <button className="section-return" type="button" onClick={() => showSectionGrid(true)}>
              <span aria-hidden="true">↑</span> All sections
            </button>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.23 }}
              className="content-panel-wrapper"
            >
              <ActiveComponent />
            </motion.div>
          </AnimatePresence>
        </div>

      </section>
      
      <section className="portfolio-finale" aria-labelledby="finale-heading">
        <LightField />
        <div className="finale-content">
          <h2 id="finale-heading">Let’s build something together.</h2>
          <p>Have a role, project, or collaboration in mind? I’d like to hear about it.</p>
          <button className="finale-cta" type="button" onClick={() => handleNavClick("contact")}>
            Get in touch <span aria-hidden="true">&nbsp;↗</span>
          </button>
        </div>
      </section>

      <AnimatePresence onExitComplete={() => {
        if (skipToContact.current) {
          skipToContact.current = false;
          requestAnimationFrame(() => handleNavClick("contact"));
        }
      }}>
        {hireOpen && (
          <ContactCatch
            onClose={() => setHireOpen(false)}
            onSkip={() => {
              skipToContact.current = true;
              setHireOpen(false);
            }}
          />
        )}
      </AnimatePresence>
      <footer className="portfolio-footer">
        <p>© {new Date().getFullYear()} Guddu Mishra. All rights reserved.</p>
      </footer>
    </main>
  );
}