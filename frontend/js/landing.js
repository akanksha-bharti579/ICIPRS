// ===========================
// ICIPRS – Landing Page Script
// ===========================

// Navbar scroll effect
const navbar = document.getElementById('mainNav');
window.addEventListener('scroll', () => {
  if (window.scrollY > 60) navbar.classList.add('scrolled');
  else navbar.classList.remove('scrolled');
});

// Smooth scroll for anchors
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const target = document.querySelector(a.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Counter Animation (intersection observer)
function startCounters() {
  const targets = document.querySelectorAll('[data-target]');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const target = parseInt(el.dataset.target);
        animateCountUp(el, target);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  targets.forEach(el => observer.observe(el));
}

function animateCountUp(el, target, duration = 1800) {
  let start = 0;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    start += step;
    if (start >= target) { el.textContent = target; clearInterval(timer); }
    else el.textContent = Math.floor(start);
  }, 16);
}

// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
if (navToggle) {
  navToggle.addEventListener('click', () => {
    const links = document.querySelector('.nav-links');
    if (links) {
      links.style.display = links.style.display === 'flex' ? 'none' : 'flex';
      links.style.position = 'absolute';
      links.style.top = '70px';
      links.style.right = '1rem';
      links.style.flexDirection = 'column';
      links.style.background = 'rgba(8,11,20,0.98)';
      links.style.border = '1px solid rgba(255,255,255,0.08)';
      links.style.borderRadius = '12px';
      links.style.padding = '0.75rem';
      links.style.gap = '0.3rem';
      links.style.backdropFilter = 'blur(20px)';
      links.style.minWidth = '180px';
    }
  });
}

// Parallax orbs on mouse move
document.addEventListener('mousemove', (e) => {
  const xp = (e.clientX / window.innerWidth - 0.5) * 20;
  const yp = (e.clientY / window.innerHeight - 0.5) * 20;
  const orbs = document.querySelectorAll('.bg-orb');
  orbs.forEach((orb, i) => {
    const factor = (i + 1) * 0.3;
    orb.style.transform = `translate(${xp * factor}px, ${yp * factor}px)`;
  });
});

// Animate features on scroll
const featureCards = document.querySelectorAll('.feature-card');
const featureObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }, i * 80);
      featureObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

featureCards.forEach(card => {
  card.style.opacity = '0';
  card.style.transform = 'translateY(30px)';
  card.style.transition = 'all 0.5s cubic-bezier(0.34,1.56,0.64,1)';
  featureObserver.observe(card);
});

// Stats section animation
const steps = document.querySelectorAll('.step');
const stepsObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }, i * 150);
      stepsObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.2 });

steps.forEach(step => {
  step.style.opacity = '0';
  step.style.transform = 'translateY(30px)';
  step.style.transition = 'all 0.6s ease';
  stepsObserver.observe(step);
});

// Init
window.addEventListener('load', () => {
  startCounters();
});
