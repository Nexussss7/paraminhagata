import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import { Gift, Heart, Clock, Star } from 'lucide-react'
import Typewriter from './components/Typewriter'
import Snowfall from './components/Snowfall'

function App() {
  const [isOpened, setIsOpened] = useState(false)
  const [showText, setShowText] = useState(false)

  // Mensagem personalizada para Maria Eduarda
  const preChristmasMessage = "Maria Eduarda... Hoje ainda é dia 21... o Natal está quase batendo na porta, mas eu não consegui segurar por mais nenhum segundo a vontade de te dizer o quanto você é especial. \n\nSabe, às vezes o mundo parece girar rápido demais, mas quando eu olho para você, tudo parece fazer sentido. Você não é só uma pessoa incrível, você é o brilho que faltava nos meus dias. \n\nQue este Natal seja apenas o começo de muitos momentos felizes que ainda vamos viver. Você é, sem dúvidas, o meu presente mais bonito. ❤️✨"

  const handleOpen = () => {
    setIsOpened(true)
    confetti({
      particleCount: 180,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#d4af37', '#ffffff', '#c41e3a', '#ff69b4', '#ffd700']
    })

    setTimeout(() => {
      setShowText(true)
    }, 1200)
  }

  return (
    <div className="magic-container">
      <img src="/garden.png" className="garden-bg" alt="Garden" />
      <Snowfall />

      <AnimatePresence mode='wait'>
        {!isOpened ? (
          <motion.div
            key="pre-activation"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ scale: 1.2, opacity: 0, filter: "blur(10px)" }}
            transition={{ duration: 0.8 }}
            style={{ textAlign: 'center', zIndex: 10 }}
          >
            {/* Foto de Maria Eduarda com efeito diferenciado */}
            <motion.div
              className="photo-frame"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5, duration: 1 }}
            >
              <img src="/maria.jpg" alt="Maria Eduarda" />
            </motion.div>

            <motion.h2
              className="maria-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
            >
              Maria Eduarda
            </motion.h2>

            <motion.div
              animate={{
                y: [0, -10, 0],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              onClick={handleOpen}
              style={{ cursor: 'pointer', display: 'inline-block' }}
            >
              <Gift className="gift-icon" color="#d4af37" size={100} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.5 }}
              className="glass-card"
              style={{ marginTop: '20px', padding: '25px', maxWidth: '450px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginBottom: '15px' }}>
                <Clock size={18} color="#d4af37" />
                <span style={{ letterSpacing: '3px', fontSize: '0.8rem', fontWeight: 600 }}>MISSÃO NATAL: 4 DIAS</span>
              </div>
              <p style={{ fontSize: '1rem', fontStyle: 'italic', color: 'rgba(255,255,255,0.8)', lineHeight: 1.4 }}>
                "Para a pessoa que torna cada dia comum em algo extraordinário..."
              </p>
              <button
                className="btn-reveal"
                onClick={handleOpen}
                style={{ width: '100%' }}
              >
                DESCUBRA SUA SURPRESA ✨
              </button>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="card"
            initial={{ opacity: 0, y: 100, rotateX: 45 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ type: 'spring', damping: 12, stiffness: 100 }}
            className="glass-card"
            style={{ perspective: '1000px' }}
          >
            <h1 className="title" style={{ fontSize: '2.2rem' }}>Para Você, Maria...</h1>

            <div className="message-text" style={{ fontSize: '1.2rem', minHeight: '250px' }}>
              {showText && (
                <Typewriter
                  text={preChristmasMessage}
                  delay={90} // Escrita bem mais lenta e pensativa
                />
              )}
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={showText ? { opacity: 1 } : {}}
              transition={{ delay: 35 }} // Ajustado para o texto mais lento
              style={{ textAlign: 'center', marginTop: '20px', display: 'flex', justifyContent: 'center', gap: '20px' }}
            >
              <Heart color="#ff69b4" fill="#ff69b4" size={32} />
              <motion.div
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                <Heart color="#c41e3a" fill="#c41e3a" size={40} />
              </motion.div>
              <Heart color="#ff69b4" fill="#ff69b4" size={32} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer style={{
        position: 'fixed',
        bottom: '15px',
        fontSize: '0.75rem',
        color: 'rgba(255,255,255,0.3)',
        zIndex: 100,
        letterSpacing: '1px'
      }}>
        CRIADO COM TODO O CARINHO PARA MARIA EDUARDA ❤️
      </footer>
    </div>
  )
}

export default App
