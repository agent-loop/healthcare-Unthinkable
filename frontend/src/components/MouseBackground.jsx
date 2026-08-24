import { useEffect, useRef } from "react";

const PARTICLE_COUNT = 40;

function generateParticles() {
  return Array.from({ length: PARTICLE_COUNT }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    size: `${Math.random() * 3 + 1}px`,
    duration: `${Math.random() * 25 + 15}s`,
    delay: `${Math.random() * 20}s`,
    maxOpacity: Math.random() * 0.2 + 0.05,
  }));
}

const particles = generateParticles();

export default function MouseBackground() {
  const rafRef = useRef(null);
  const targetRef = useRef({ x: 50, y: 50 });
  const currentRef = useRef({ x: 50, y: 50 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      targetRef.current = {
        x: (e.clientX / window.innerWidth) * 100,
        y: (e.clientY / window.innerHeight) * 100,
      };
    };

    const animate = () => {
      const lerp = 0.05;
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * lerp;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * lerp;

      document.documentElement.style.setProperty("--mx", `${currentRef.current.x}%`);
      document.documentElement.style.setProperty("--my", `${currentRef.current.y}%`);

      rafRef.current = requestAnimationFrame(animate);
    };

    window.addEventListener("mousemove", handleMouseMove);
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div className="mouse-bg">
      <div className="particle-field">
        {particles.map((p) => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: p.left,
              bottom: "-20px",
              width: p.size,
              height: p.size,
              "--duration": p.duration,
              "--delay": p.delay,
              "--max-opacity": p.maxOpacity,
            }}
          />
        ))}
      </div>
    </div>
  );
}
