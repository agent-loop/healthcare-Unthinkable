import { motion } from "framer-motion";

export default function GlassCard({
  children,
  className = "",
  style = {},
  hoverEffect = false,
  onClick,
  ...props
}) {
  return (
    <motion.div
      className={`glass ${className}`}
      style={{
        padding: "1.75rem",
        ...style,
      }}
      whileHover={hoverEffect ? { y: -3, transition: { duration: 0.2 } } : {}}
      onClick={onClick}
      {...props}
    >
      {children}
    </motion.div>
  );
}
