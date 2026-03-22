import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Music, Trophy, Terminal, Cpu, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface Point {
  x: number;
  y: number;
}

interface Track {
  id: number;
  title: string;
  artist: string;
  url: string;
  cover: string;
}

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 };
const SPEED = 120; // Slightly faster for more tension

const DUMMY_TRACKS: Track[] = [
  {
    id: 1,
    title: "NULL_POINTER_EXCEPTION",
    artist: "VOID_WALKER",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/seed/glitch1/200/200"
  },
  {
    id: 2,
    title: "KERNEL_PANIC_0x00",
    artist: "ROOT_ACCESS",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/seed/glitch2/200/200"
  },
  {
    id: 3,
    title: "DATA_CORRUPTION_V3",
    artist: "SILICON_GHOST",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/seed/glitch3/200/200"
  }
];

// --- Components ---

const SnakeGame: React.FC<{ 
  onScoreChange: (score: number) => void;
  isMusicPlaying: boolean;
  setIsMusicPlaying: (playing: boolean) => void;
}> = ({ onScoreChange, isMusicPlaying, setIsMusicPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const eatAudio = useRef<HTMLAudioElement>(new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'));
  const gameOverAudio = useRef<HTMLAudioElement>(new Audio('https://assets.mixkit.co/active_storage/sfx/2572/2572-preview.mp3'));
  
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);

  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setGameOver(false);
    setScore(0);
    onScoreChange(0);
    setFood(generateFood(INITIAL_SNAKE));
    setIsPaused(false);
    setIsMusicPlaying(true);
  };

  useEffect(() => {
    onScoreChange(score);
  }, [score, onScoreChange]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (direction.y === 0) setDirection({ x: 0, y: -1 }); break;
        case 'ArrowDown': if (direction.y === 0) setDirection({ x: 0, y: 1 }); break;
        case 'ArrowLeft': if (direction.x === 0) setDirection({ x: -1, y: 0 }); break;
        case 'ArrowRight': if (direction.x === 0) setDirection({ x: 1, y: 0 }); break;
        case ' ': setIsPaused(prev => !prev); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      const head = snake[0];
      const newHead = {
        x: (head.x + direction.x + GRID_SIZE) % GRID_SIZE,
        y: (head.y + direction.y + GRID_SIZE) % GRID_SIZE,
      };

      if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        gameOverAudio.current.play().catch(() => {});
        setIsMusicPlaying(false);
        return;
      }

      const newSnake = [newHead, ...snake];

      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
        eatAudio.current.currentTime = 0;
        eatAudio.current.play().catch(() => {});
      } else {
        newSnake.pop();
      }

      setSnake(newSnake);
    };

    const interval = setInterval(moveSnake, SPEED);
    return () => clearInterval(interval);
  }, [snake, direction, food, gameOver, isPaused, generateFood]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear with static noise effect
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add noise
    for (let i = 0; i < 1000; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const opacity = Math.random() * 0.05;
        ctx.fillStyle = `rgba(0, 242, 255, ${opacity})`;
        ctx.fillRect(x, y, 1, 1);
    }

    // Grid
    ctx.strokeStyle = 'rgba(255, 0, 255, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Food (Magenta Glitch)
    ctx.fillStyle = '#ff00ff';
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#ff00ff';
    ctx.fillRect(food.x * cellSize + 2, food.y * cellSize + 2, cellSize - 4, cellSize - 4);

    // Snake (Cyan Glitch)
    ctx.shadowColor = '#00f2ff';
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#00f2ff' : 'rgba(0, 242, 255, 0.7)';
      ctx.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
      
      // Add small glitch offset occasionally
      if (Math.random() > 0.98) {
          ctx.fillStyle = '#ff00ff';
          ctx.fillRect(segment.x * cellSize + 5, segment.y * cellSize, 2, cellSize);
      }
    });
    ctx.shadowBlur = 0;

  }, [snake, food]);

  return (
    <div className="relative border-4 border-magenta-500 neon-border-magenta">
      <div className="absolute top-2 right-2 z-20">
        <motion.button
          whileHover={{ scale: 1.1, boxShadow: "0 0 10px #00f2ff" }}
          whileTap={{ scale: 0.9 }}
          onClick={() => {
            setIsPaused(prev => !prev);
            if (!isPaused) setIsMusicPlaying(false);
            else setIsMusicPlaying(true);
          }}
          className="p-2 bg-black/50 border border-cyan-500 text-cyan-400 font-pixel text-[8px] hover:bg-cyan-400 hover:text-black transition-all"
        >
          {isPaused ? 'RESUME_PROCESS' : 'HALT_PROCESS'}
        </motion.button>
      </div>
      <canvas
        ref={canvasRef}
        width={400}
        height={400}
        className="bg-black"
      />
      
      <AnimatePresence>
        {(gameOver || isPaused) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 backdrop-grayscale"
          >
            {gameOver ? (
              <>
                <h2 className="text-4xl font-pixel text-neon-pink mb-4 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h2>
                <p className="text-xl font-mono text-cyan-400 mb-6 tracking-[0.5em]">SCORE_LOG: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-8 py-3 bg-neon-pink text-black font-pixel text-xs hover:bg-white transition-all neon-border-magenta"
                >
                  REBOOT_SYSTEM
                </button>
              </>
            ) : (
              <>
                <h2 className="text-4xl font-pixel text-neon-blue mb-4 glitch-text" data-text="IDLE_STATE">IDLE_STATE</h2>
                <p className="text-cyan-600 font-mono mb-6 animate-pulse tracking-widest">AWAITING_INPUT_SIGNAL...</p>
                <button 
                  onClick={() => {
                    setIsPaused(false);
                    setIsMusicPlaying(true);
                  }}
                  className="px-8 py-3 border-2 border-neon-blue text-neon-blue font-pixel text-xs hover:bg-neon-blue hover:text-black transition-all"
                >
                  INITIALIZE
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const MusicPlayer: React.FC<{ 
  isPlaying: boolean; 
  setIsPlaying: (playing: boolean) => void 
}> = ({ isPlaying, setIsPlaying }) => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [volume, setVolume] = useState(0.5);
  const audioRef = useRef<HTMLAudioElement>(null);

  const currentTrack = DUMMY_TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(() => setIsPlaying(false));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % DUMMY_TRACKS.length);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + DUMMY_TRACKS.length) % DUMMY_TRACKS.length);
  };

  return (
    <div className="w-full max-w-md p-6 bg-black border-2 border-cyan-500 neon-border-cyan relative overflow-hidden">
      {/* Background static noise simulation */}
      <div className="absolute inset-0 opacity-5 pointer-events-none bg-[url('https://grainy-gradients.vercel.app/noise.svg')]" />
      
      <div className="flex items-center gap-4 mb-6 relative z-10">
        <div className="w-20 h-20 bg-zinc-800 border-2 border-magenta-500 relative overflow-hidden">
          <img src={currentTrack.cover} alt="Cover" className="w-full h-full object-cover grayscale contrast-150" referrerPolicy="no-referrer" />
          {isPlaying && (
              <div className="absolute inset-0 bg-cyan-500/20 animate-pulse" />
          )}
        </div>
        <div className="flex-1 overflow-hidden">
          <h3 className="text-sm font-pixel truncate text-cyan-400 mb-1 glitch-text" data-text={currentTrack.title}>{currentTrack.title}</h3>
          <p className="text-xs font-mono text-magenta-500 tracking-tighter uppercase">{currentTrack.artist}</p>
        </div>
      </div>

      <audio 
        ref={audioRef} 
        src={currentTrack.url} 
        onEnded={nextTrack}
      />

      <div className="flex flex-col gap-6 relative z-10">
        <div className="h-2 bg-zinc-900 border border-cyan-900 overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: isPlaying ? '100%' : '15%' }}
            transition={{ duration: isPlaying ? 180 : 0.5, ease: "linear" }}
            className="h-full bg-cyan-400"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <motion.button 
              whileHover={{ scale: 1.1, x: -2, color: "#00f2ff" }}
              whileTap={{ scale: 0.9 }}
              onClick={prevTrack} 
              className="p-2 text-cyan-800 transition-colors"
            >
              <SkipBack className="w-5 h-5" />
            </motion.button>
            
            <motion.button 
              layout
              whileHover={{ scale: 1.05, boxShadow: "0 0 15px #00f2ff" }}
              whileTap={{ scale: 0.95 }}
              animate={{ 
                backgroundColor: isPlaying ? "#ff00ff" : "#00f2ff",
                color: isPlaying ? "#ffffff" : "#000000"
              }}
              onClick={togglePlay}
              className="px-6 py-2 font-pixel text-[10px] transition-all relative overflow-hidden group"
            >
              <span className="relative z-10">{isPlaying ? 'HALT' : 'EXEC'}</span>
              <motion.div 
                className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500"
              />
            </motion.button>

            <motion.button 
              whileHover={{ scale: 1.1, x: 2, color: "#00f2ff" }}
              whileTap={{ scale: 0.9 }}
              onClick={nextTrack} 
              className="p-2 text-cyan-800 transition-colors"
            >
              <SkipForward className="w-5 h-5" />
            </motion.button>
          </div>

          <div className="flex items-center gap-2">
            <motion.div
              animate={{ rotate: isPlaying ? [0, 5, -5, 0] : 0 }}
              transition={{ repeat: Infinity, duration: 2 }}
            >
              <Cpu className="w-4 h-4 text-magenta-500" />
            </motion.div>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-16 h-1 bg-zinc-800 appearance-none cursor-pointer accent-magenta-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [highScore, setHighScore] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);

  const handleScoreChange = useCallback((score: number) => {
    setCurrentScore(score);
    setHighScore(prev => Math.max(prev, score));
  }, []);

  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* CRT Effects */}
      <div className="crt-overlay" />
      <div className="scanline" />
      
      {/* Background Grid */}
      <div className="absolute inset-0 opacity-10 pointer-events-none" 
           style={{ backgroundImage: 'radial-gradient(#00f2ff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

      <header className="mb-12 text-center z-10">
        <motion.div
          animate={{ x: [0, -2, 2, 0], y: [0, 1, -1, 0] }}
          transition={{ duration: 0.2, repeat: Infinity, repeatType: "mirror" }}
        >
          <h1 
            className="text-6xl font-pixel text-white mb-4 glitch-text" 
            data-text="NEURAL_LINK_V1"
          >
            NEURAL_LINK_V1
          </h1>
        </motion.div>
        <div className="flex items-center justify-center gap-4 text-magenta-500 font-mono text-sm tracking-[0.4em]">
          <Terminal className="w-4 h-4" />
          <span>ENCRYPTION_ACTIVE</span>
          <Zap className="w-4 h-4" />
        </div>
      </header>

      <main className="flex flex-col xl:flex-row items-start gap-16 z-10">
        {/* Game Section */}
        <div className="flex flex-col items-center">
          <div className="flex gap-12 mb-6 w-full justify-between border-b border-cyan-900 pb-2">
            <div className="flex flex-col">
              <span className="text-[10px] text-cyan-800 font-pixel mb-1">DATA_STREAM</span>
              <span className="text-4xl font-mono text-cyan-400 leading-none">{currentScore.toString().padStart(5, '0')}</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[10px] text-magenta-800 font-pixel mb-1 flex items-center gap-2">
                <Trophy className="w-3 h-3" /> ARCHIVE_MAX
              </span>
              <span className="text-4xl font-mono text-magenta-500 leading-none">{highScore.toString().padStart(5, '0')}</span>
            </div>
          </div>
          
          <SnakeGame 
            onScoreChange={handleScoreChange} 
            isMusicPlaying={isMusicPlaying}
            setIsMusicPlaying={setIsMusicPlaying}
          />
          
          <div className="mt-8 grid grid-cols-2 gap-4 w-full text-[10px] font-mono text-zinc-600">
            <div className="flex items-center gap-2 border border-zinc-900 p-2">
                <span className="text-cyan-500">DIR_CMD:</span> ARROW_KEYS
            </div>
            <div className="flex items-center gap-2 border border-zinc-900 p-2">
                <span className="text-magenta-500">INT_CMD:</span> SPACE_BAR
            </div>
          </div>
        </div>

        {/* Music Section */}
        <div className="flex flex-col gap-8">
          <MusicPlayer 
            isPlaying={isMusicPlaying}
            setIsPlaying={setIsMusicPlaying}
          />
          
          <div className="p-6 bg-black border border-magenta-900/30 font-mono text-xs text-zinc-500">
            <div className="flex items-center gap-3 mb-4 text-magenta-500">
                <Cpu className="w-4 h-4" />
                <span className="font-pixel text-[8px]">CORE_METRICS</span>
            </div>
            <div className="space-y-2">
                <div className="flex justify-between">
                    <span>BUFFER_LOAD:</span>
                    <span className="text-cyan-400">98.4%</span>
                </div>
                <div className="flex justify-between">
                    <span>SIGNAL_STRENGTH:</span>
                    <span className="text-neon-green">OPTIMAL</span>
                </div>
                <div className="flex justify-between">
                    <span>LATENCY:</span>
                    <span className="text-magenta-500">12ms</span>
                </div>
            </div>
            <div className="mt-6 pt-4 border-t border-zinc-900">
                <p className="leading-relaxed opacity-50 italic">
                    "THE_SILICON_DREAMS_ARE_PERSISTENT. DO_NOT_DISCONNECT_THE_NEURAL_INTERFACE_DURING_TRANSMISSION."
                </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-16 font-mono text-[10px] text-zinc-800 tracking-[1em] uppercase z-10">
        SYSTEM_VERSION_4.0.2 // (C) 2026_VOID_CORP
      </footer>
    </div>
  );
}
