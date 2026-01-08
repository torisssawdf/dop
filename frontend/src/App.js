import React, { useState, useEffect, useCallback, useRef } from "react";
import "@/App.css";
import axios from "axios";
import tmi from "tmi.js";
import confetti from "canvas-confetti";
import { Wheel } from "react-custom-roulette";
import { Settings, Gift, RotateCw, X, Download, ExternalLink, Volume2, VolumeX, Trophy, Users, MessageSquare, Clock, Sparkles, Check, RefreshCw, Eye, Palette, Snowflake, Music, Monitor } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toaster, toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const CHANNEL_NAME = "DASHA_DAST2_RAZA";

// Snowflakes Component
const Snowflakes = ({ settings }) => {
  if (!settings.snowflakes_enabled) return null;
  
  const snowflakes = Array.from({ length: settings.snowflakes_count }, (_, i) => {
    const left = Math.random() * 100;
    const delay = Math.random() * 10;
    const duration = (10 / settings.snowflakes_speed) + Math.random() * 5;
    const size = settings.snowflakes_size * (0.8 + Math.random() * 0.4);
    const color = settings.snowflakes_colors[Math.floor(Math.random() * settings.snowflakes_colors.length)];
    
    return (
      <span
        key={i}
        className="snowflake"
        style={{
          left: `${left}%`,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
          fontSize: `${size}rem`,
          color: color,
          opacity: settings.snowflakes_opacity,
        }}
      >
        ❄
      </span>
    );
  });
  
  return <div className="snowflakes-container">{snowflakes}</div>;
};

// Chat Message Component
const ChatMessage = ({ message, forbiddenWords }) => {
  const hasForbidden = forbiddenWords.some(word => 
    message.message.toLowerCase().includes(word.toLowerCase())
  );
  
  return (
    <div className="chat-message mb-2 px-3 py-2 rounded-lg bg-black/20 backdrop-blur-sm text-sm">
      <div className="flex items-center gap-2 flex-wrap">
        {message.is_mod && (
          <span className="badge-mod text-xs px-2 py-0.5 rounded-full text-white font-semibold">MOD</span>
        )}
        {message.is_vip && (
          <span className="badge-vip text-xs px-2 py-0.5 rounded-full text-white font-semibold">VIP</span>
        )}
        {message.is_sub && (
          <span className="badge-sub text-xs px-2 py-0.5 rounded-full text-white font-semibold">SUB</span>
        )}
        <span className="font-bold text-fuchsia-400">{message.display_name}</span>
        <span className="text-white/50">:</span>
        <span className={hasForbidden ? "blur-text" : ""}>
          {message.message}
        </span>
      </div>
    </div>
  );
};

// Winner Modal Component
const WinnerModal = ({ winner, isOpen, onClose, onConfirm, onReroll, settings, winnerMessages }) => {
  const [timeLeft, setTimeLeft] = useState(settings.winner_response_time);
  const [hasResponded, setHasResponded] = useState(false);
  const [responseTime, setResponseTime] = useState(null);
  const timerRef = useRef(null);
  
  useEffect(() => {
    if (isOpen && winner) {
      setTimeLeft(settings.winner_response_time);
      setHasResponded(false);
      setResponseTime(null);
      
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      // Trigger confetti
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#d946ef', '#ec4899', '#a855f7', '#ffffff']
      });
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isOpen, winner, settings.winner_response_time]);
  
  useEffect(() => {
    if (winnerMessages.length > 0 && !hasResponded && winner) {
      const winnerMsg = winnerMessages.find(m => 
        m.username.toLowerCase() === winner.username.toLowerCase()
      );
      if (winnerMsg) {
        setHasResponded(true);
        setResponseTime(settings.winner_response_time - timeLeft);
        clearInterval(timerRef.current);
      }
    }
  }, [winnerMessages, hasResponded, winner, settings.winner_response_time, timeLeft]);
  
  if (!winner) return null;
  
  const timerClass = hasResponded 
    ? "timer-success" 
    : timeLeft <= 5 
      ? "timer-expired" 
      : timeLeft <= 10 
        ? "timer-warning" 
        : "timer-active";
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card border-fuchsia-500/30 max-w-md" data-testid="winner-modal">
        <DialogHeader>
          <DialogTitle className="text-center font-heading text-2xl gradient-text flex items-center justify-center gap-2">
            <Trophy className="w-6 h-6 text-yellow-400" />
            Winner Selected!
          </DialogTitle>
        </DialogHeader>
        
        <div className="winner-card glass-card p-6 text-center space-y-4">
          <div className="text-3xl font-heading font-bold gradient-text" data-testid="winner-name">
            {winner.display_name}
          </div>
          
          <div className={`text-5xl font-mono font-bold ${timerClass}`} data-testid="response-timer">
            {hasResponded ? `${responseTime}s` : `${timeLeft}s`}
          </div>
          
          <div className="flex items-center justify-center gap-2">
            {hasResponded ? (
              <span className="flex items-center gap-2 text-green-400">
                <Check className="w-5 h-5" />
                Responded!
              </span>
            ) : timeLeft === 0 ? (
              <span className="flex items-center gap-2 text-red-400">
                <X className="w-5 h-5" />
                No Response
              </span>
            ) : (
              <span className="flex items-center gap-2 text-white/60">
                <Clock className="w-5 h-5" />
                Waiting for response...
              </span>
            )}
          </div>
          
          {winnerMessages.length > 0 && (
            <div className="mt-4 max-h-32 overflow-y-auto custom-scrollbar">
              <p className="text-xs text-white/50 mb-2">Winner's messages:</p>
              {winnerMessages.filter(m => m.username.toLowerCase() === winner.username.toLowerCase()).map((m, i) => (
                <div key={i} className="text-sm bg-black/30 rounded px-2 py-1 mb-1">
                  {m.message}
                </div>
              ))}
            </div>
          )}
          
          <a
            href={`https://followage.showmasterokda.com/?user=${winner.username}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-ghost inline-flex items-center gap-2 text-sm"
            data-testid="check-follow-btn"
          >
            <ExternalLink className="w-4 h-4" />
            Check Follow Age
          </a>
        </div>
        
        <div className="flex gap-3 mt-4">
          <button
            onClick={onReroll}
            className="btn-ghost flex-1 flex items-center justify-center gap-2"
            data-testid="reroll-btn"
          >
            <RefreshCw className="w-4 h-4" />
            Reroll
          </button>
          <button
            onClick={onConfirm}
            className="btn-primary flex-1 flex items-center justify-center gap-2"
            data-testid="confirm-winner-btn"
          >
            <Check className="w-4 h-4" />
            Confirm
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Roulette Modal Component
const RouletteModal = ({ isOpen, onClose, participants, onWinnerSelected, settings }) => {
  const [mustSpin, setMustSpin] = useState(false);
  const [prizeNumber, setPrizeNumber] = useState(0);
  const [spinDuration, setSpinDuration] = useState(10);
  const [rouletteMode, setRouletteMode] = useState("classic");
  const [eliminationParticipants, setEliminationParticipants] = useState([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioRef = useRef(null);
  
  useEffect(() => {
    if (isOpen) {
      setEliminationParticipants([...participants]);
    }
  }, [isOpen, participants]);
  
  const currentParticipants = rouletteMode === "elimination" ? eliminationParticipants : participants;
  
  const wheelData = currentParticipants.length > 0 
    ? currentParticipants.map((p, i) => ({
        option: p.display_name,
        style: {
          backgroundColor: ['#d946ef', '#a855f7', '#ec4899', '#8b5cf6', '#f472b6'][i % 5],
          textColor: '#ffffff'
        }
      }))
    : [{ option: "No participants", style: { backgroundColor: '#666', textColor: '#fff' }}];
  
  const handleSpinClick = () => {
    if (currentParticipants.length === 0) {
      toast.error("No participants to spin!");
      return;
    }
    
    const newPrizeNumber = Math.floor(Math.random() * currentParticipants.length);
    setPrizeNumber(newPrizeNumber);
    setMustSpin(true);
    
    if (soundEnabled && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {});
    }
  };
  
  const handleStopSpinning = () => {
    setMustSpin(false);
    const winner = currentParticipants[prizeNumber];
    
    if (rouletteMode === "elimination") {
      if (currentParticipants.length > 1) {
        setEliminationParticipants(prev => prev.filter((_, i) => i !== prizeNumber));
        toast.info(`${winner.display_name} eliminated!`);
      } else {
        onWinnerSelected(winner);
        toast.success(`${winner.display_name} is the winner!`);
      }
    } else {
      onWinnerSelected(winner);
      toast.success(`${winner.display_name} wins!`);
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card border-fuchsia-500/30 max-w-2xl" data-testid="roulette-modal">
        <DialogHeader>
          <DialogTitle className="text-center font-heading text-2xl gradient-text flex items-center justify-center gap-2">
            <RotateCw className="w-6 h-6" />
            Spin the Wheel!
          </DialogTitle>
        </DialogHeader>
        
        <audio ref={audioRef} src={settings.roulette_sound_url || "/wheel-spin.mp3"} />
        
        <div className="flex flex-col items-center space-y-6">
          <div className="wheel-container relative">
            <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-30 text-4xl">
              ▼
            </div>
            <Wheel
              mustStartSpinning={mustSpin}
              prizeNumber={prizeNumber}
              data={wheelData}
              onStopSpinning={handleStopSpinning}
              backgroundColors={['#d946ef', '#a855f7', '#ec4899', '#8b5cf6', '#f472b6']}
              textColors={['#ffffff']}
              outerBorderColor="#d946ef"
              outerBorderWidth={3}
              innerBorderColor="#a855f7"
              innerBorderWidth={2}
              radiusLineColor="#ffffff30"
              radiusLineWidth={1}
              spinDuration={spinDuration / 10}
              fontSize={14}
            />
          </div>
          
          <div className="flex flex-wrap gap-4 items-center justify-center">
            <div className="flex items-center gap-2">
              <Label className="text-sm">Mode:</Label>
              <Select value={rouletteMode} onValueChange={setRouletteMode}>
                <SelectTrigger className="w-32 glass-input" data-testid="roulette-mode-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="classic">Classic</SelectItem>
                  <SelectItem value="elimination">Elimination</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="flex items-center gap-2">
              <Label className="text-sm">Duration:</Label>
              <Select value={spinDuration.toString()} onValueChange={(v) => setSpinDuration(parseInt(v))}>
                <SelectTrigger className="w-20 glass-input" data-testid="spin-duration-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5s</SelectItem>
                  <SelectItem value="10">10s</SelectItem>
                  <SelectItem value="15">15s</SelectItem>
                  <SelectItem value="30">30s</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="btn-ghost p-2"
              data-testid="sound-toggle"
            >
              {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </button>
          </div>
          
          {rouletteMode === "elimination" && (
            <div className="text-sm text-white/60">
              Remaining: {currentParticipants.length} / {participants.length}
            </div>
          )}
          
          <button
            onClick={handleSpinClick}
            disabled={mustSpin || currentParticipants.length === 0}
            className="btn-primary text-lg px-8 py-3 disabled:opacity-50"
            data-testid="spin-wheel-btn"
          >
            <Sparkles className="w-5 h-5 inline mr-2" />
            {mustSpin ? "Spinning..." : "Spin!"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Settings Modal Component
const SettingsModal = ({ isOpen, onClose, settings, onSettingsChange }) => {
  const [localSettings, setLocalSettings] = useState(settings);
  
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);
  
  const handleSave = async () => {
    try {
      await axios.put(`${API}/settings`, localSettings);
      onSettingsChange(localSettings);
      toast.success("Settings saved!");
      onClose();
    } catch (error) {
      toast.error("Failed to save settings");
    }
  };
  
  const updateSetting = (key, value) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-card border-fuchsia-500/30 max-w-lg max-h-[80vh] overflow-hidden" data-testid="settings-modal">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl gradient-text flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Settings
          </DialogTitle>
        </DialogHeader>
        
        <Tabs defaultValue="theme" className="w-full">
          <TabsList className="grid grid-cols-6 gap-1 bg-black/20 p-1 rounded-lg mb-4">
            <TabsTrigger value="theme" className="data-[state=active]:bg-fuchsia-600 rounded text-xs p-2">
              <Palette className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="background" className="data-[state=active]:bg-fuchsia-600 rounded text-xs p-2">
              <Eye className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="colors" className="data-[state=active]:bg-fuchsia-600 rounded text-xs p-2">
              <Sparkles className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="snowflakes" className="data-[state=active]:bg-fuchsia-600 rounded text-xs p-2">
              <Snowflake className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="sound" className="data-[state=active]:bg-fuchsia-600 rounded text-xs p-2">
              <Music className="w-4 h-4" />
            </TabsTrigger>
            <TabsTrigger value="obs" className="data-[state=active]:bg-fuchsia-600 rounded text-xs p-2">
              <Monitor className="w-4 h-4" />
            </TabsTrigger>
          </TabsList>
          
          <ScrollArea className="h-[300px] pr-4">
            <TabsContent value="theme" className="space-y-4">
              <div className="space-y-2">
                <Label>Theme</Label>
                <Select value={localSettings.theme} onValueChange={(v) => updateSetting("theme", v)}>
                  <SelectTrigger className="glass-input" data-testid="theme-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="dark">Dark</SelectItem>
                    <SelectItem value="light">Light</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label>Font Family</Label>
                <Select value={localSettings.font_family} onValueChange={(v) => updateSetting("font_family", v)}>
                  <SelectTrigger className="glass-input" data-testid="font-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Fredoka">Fredoka</SelectItem>
                    <SelectItem value="Nunito">Nunito</SelectItem>
                    <SelectItem value="JetBrains Mono">JetBrains Mono</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>
            
            <TabsContent value="background" className="space-y-4">
              <div className="space-y-2">
                <Label>Background Color 1</Label>
                <Input
                  type="color"
                  value={localSettings.background_colors?.[0] || "#3b0764"}
                  onChange={(e) => updateSetting("background_colors", [e.target.value, localSettings.background_colors?.[1] || "#701a75", localSettings.background_colors?.[2] || "#4c1d95"])}
                  className="h-10 cursor-pointer"
                  data-testid="bg-color-1"
                />
              </div>
              <div className="space-y-2">
                <Label>Background Color 2</Label>
                <Input
                  type="color"
                  value={localSettings.background_colors?.[1] || "#701a75"}
                  onChange={(e) => updateSetting("background_colors", [localSettings.background_colors?.[0] || "#3b0764", e.target.value, localSettings.background_colors?.[2] || "#4c1d95"])}
                  className="h-10 cursor-pointer"
                  data-testid="bg-color-2"
                />
              </div>
              <div className="space-y-2">
                <Label>Background Color 3</Label>
                <Input
                  type="color"
                  value={localSettings.background_colors?.[2] || "#4c1d95"}
                  onChange={(e) => updateSetting("background_colors", [localSettings.background_colors?.[0] || "#3b0764", localSettings.background_colors?.[1] || "#701a75", e.target.value])}
                  className="h-10 cursor-pointer"
                  data-testid="bg-color-3"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="colors" className="space-y-4">
              <div className="space-y-2">
                <Label>Primary Color</Label>
                <Input
                  type="color"
                  value={localSettings.primary_color}
                  onChange={(e) => updateSetting("primary_color", e.target.value)}
                  className="h-10 cursor-pointer"
                  data-testid="primary-color"
                />
              </div>
              <div className="space-y-2">
                <Label>Title Gradient Start</Label>
                <Input
                  type="color"
                  value={localSettings.title_gradient?.[0] || "#d946ef"}
                  onChange={(e) => updateSetting("title_gradient", [e.target.value, localSettings.title_gradient?.[1] || "#ec4899"])}
                  className="h-10 cursor-pointer"
                  data-testid="title-gradient-1"
                />
              </div>
              <div className="space-y-2">
                <Label>Title Gradient End</Label>
                <Input
                  type="color"
                  value={localSettings.title_gradient?.[1] || "#ec4899"}
                  onChange={(e) => updateSetting("title_gradient", [localSettings.title_gradient?.[0] || "#d946ef", e.target.value])}
                  className="h-10 cursor-pointer"
                  data-testid="title-gradient-2"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="snowflakes" className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Enable Snowflakes</Label>
                <Switch
                  checked={localSettings.snowflakes_enabled}
                  onCheckedChange={(v) => updateSetting("snowflakes_enabled", v)}
                  data-testid="snowflakes-toggle"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Count: {localSettings.snowflakes_count}</Label>
                <Slider
                  value={[localSettings.snowflakes_count]}
                  onValueChange={([v]) => updateSetting("snowflakes_count", v)}
                  min={10}
                  max={100}
                  step={5}
                  data-testid="snowflakes-count"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Speed: {localSettings.snowflakes_speed.toFixed(1)}x</Label>
                <Slider
                  value={[localSettings.snowflakes_speed]}
                  onValueChange={([v]) => updateSetting("snowflakes_speed", v)}
                  min={0.5}
                  max={3}
                  step={0.1}
                  data-testid="snowflakes-speed"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Size: {localSettings.snowflakes_size.toFixed(1)}x</Label>
                <Slider
                  value={[localSettings.snowflakes_size]}
                  onValueChange={([v]) => updateSetting("snowflakes_size", v)}
                  min={0.5}
                  max={2}
                  step={0.1}
                  data-testid="snowflakes-size"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Opacity: {(localSettings.snowflakes_opacity * 100).toFixed(0)}%</Label>
                <Slider
                  value={[localSettings.snowflakes_opacity]}
                  onValueChange={([v]) => updateSetting("snowflakes_opacity", v)}
                  min={0.1}
                  max={1}
                  step={0.1}
                  data-testid="snowflakes-opacity"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="sound" className="space-y-4">
              <div className="space-y-2">
                <Label>Custom Wheel Sound URL</Label>
                <Input
                  type="text"
                  placeholder="https://example.com/sound.mp3"
                  value={localSettings.roulette_sound_url || ""}
                  onChange={(e) => updateSetting("roulette_sound_url", e.target.value)}
                  className="glass-input"
                  data-testid="sound-url"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Winner Response Time: {localSettings.winner_response_time}s</Label>
                <Slider
                  value={[localSettings.winner_response_time]}
                  onValueChange={([v]) => updateSetting("winner_response_time", v)}
                  min={10}
                  max={60}
                  step={5}
                  data-testid="response-time"
                />
              </div>
              
              <div className="space-y-2">
                <Label>Winner Cooldown: {localSettings.cooldown_hours}h</Label>
                <Slider
                  value={[localSettings.cooldown_hours]}
                  onValueChange={([v]) => updateSetting("cooldown_hours", v)}
                  min={1}
                  max={72}
                  step={1}
                  data-testid="cooldown-hours"
                />
              </div>
            </TabsContent>
            
            <TabsContent value="obs" className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>OBS Overlay Mode</Label>
                <Switch
                  checked={localSettings.obs_mode}
                  onCheckedChange={(v) => updateSetting("obs_mode", v)}
                  data-testid="obs-mode-toggle"
                />
              </div>
              <p className="text-sm text-white/50">
                Enable this to make the background transparent for OBS browser source.
                Only the wheel and winner modal will be visible.
              </p>
            </TabsContent>
          </ScrollArea>
        </Tabs>
        
        <div className="flex gap-3 mt-4 pt-4 border-t border-white/10">
          <button onClick={onClose} className="btn-ghost flex-1" data-testid="cancel-settings-btn">
            Cancel
          </button>
          <button onClick={handleSave} className="btn-primary flex-1" data-testid="save-settings-btn">
            Save Settings
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Main App Component
function App() {
  const [mode, setMode] = useState("giveaway");
  const [settings, setSettings] = useState({
    theme: "dark",
    background_colors: ["#3b0764", "#701a75", "#4c1d95"],
    primary_color: "#d946ef",
    secondary_color: "#a855f7",
    accent_color: "#ec4899",
    title_gradient: ["#d946ef", "#ec4899"],
    snowflakes_enabled: true,
    snowflakes_count: 50,
    snowflakes_speed: 1.0,
    snowflakes_size: 1.0,
    snowflakes_opacity: 0.8,
    snowflakes_colors: ["#ffffff", "#d946ef", "#a855f7"],
    obs_mode: false,
    roulette_sound_url: null,
    winner_response_time: 20,
    cooldown_hours: 24,
    font_family: "Fredoka"
  });
  
  const [chatMessages, setChatMessages] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [winners, setWinners] = useState([]);
  const [currentWinner, setCurrentWinner] = useState(null);
  const [winnerMessages, setWinnerMessages] = useState([]);
  
  const [giveawayActive, setGiveawayActive] = useState(false);
  const [giveawaySettings, setGiveawaySettings] = useState({
    entry_mode: "any",
    keyword: "",
    timer_seconds: 300,
    forbidden_words: []
  });
  const [timerLeft, setTimerLeft] = useState(0);
  
  const [showSettings, setShowSettings] = useState(false);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [showRouletteModal, setShowRouletteModal] = useState(false);
  
  const [forbiddenInput, setForbiddenInput] = useState("");
  
  const chatRef = useRef(null);
  const timerRef = useRef(null);
  const tmiClientRef = useRef(null);
  
  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        const [settingsRes, participantsRes, winnersRes] = await Promise.all([
          axios.get(`${API}/settings`),
          axios.get(`${API}/participants`),
          axios.get(`${API}/winners`)
        ]);
        
        setSettings(settingsRes.data);
        setParticipants(participantsRes.data);
        setWinners(winnersRes.data);
      } catch (error) {
        console.error("Failed to load data:", error);
      }
    };
    
    loadData();
  }, []);
  
  // Connect to Twitch chat
  useEffect(() => {
    const client = new tmi.Client({
      channels: [CHANNEL_NAME]
    });
    
    client.connect().then(() => {
      console.log("Connected to Twitch chat");
      toast.success(`Connected to ${CHANNEL_NAME} chat`);
    }).catch(err => {
      console.error("Failed to connect:", err);
      toast.error("Failed to connect to Twitch chat");
    });
    
    client.on("message", (channel, tags, message, self) => {
      const chatMsg = {
        id: tags.id || Date.now().toString(),
        username: tags.username,
        display_name: tags["display-name"] || tags.username,
        message: message,
        is_vip: tags.vip || false,
        is_mod: tags.mod || false,
        is_sub: tags.subscriber || false,
        timestamp: new Date().toISOString()
      };
      
      setChatMessages(prev => [...prev.slice(-99), chatMsg]);
      
      // Track winner messages
      if (currentWinner && tags.username?.toLowerCase() === currentWinner.username?.toLowerCase()) {
        setWinnerMessages(prev => [...prev, chatMsg]);
      }
    });
    
    tmiClientRef.current = client;
    
    return () => {
      client.disconnect();
    };
  }, [currentWinner]);
  
  // Process messages for giveaway participation
  useEffect(() => {
    if (!giveawayActive || chatMessages.length === 0) return;
    
    const lastMsg = chatMessages[chatMessages.length - 1];
    
    // Check forbidden words
    const hasForbidden = giveawaySettings.forbidden_words.some(word =>
      lastMsg.message.toLowerCase().includes(word.toLowerCase())
    );
    
    if (hasForbidden) return;
    
    // Check entry mode
    let shouldJoin = false;
    
    switch (giveawaySettings.entry_mode) {
      case "any":
        shouldJoin = true;
        break;
      case "plus":
        shouldJoin = lastMsg.message.trim() === "+";
        break;
      case "join":
        shouldJoin = lastMsg.message.toLowerCase().startsWith("!join");
        break;
      case "keyword":
        shouldJoin = giveawaySettings.keyword && 
          lastMsg.message.toLowerCase().includes(giveawaySettings.keyword.toLowerCase());
        break;
      default:
        break;
    }
    
    if (shouldJoin) {
      // Check if already participant
      const exists = participants.some(p => p.username === lastMsg.username);
      if (!exists) {
        const newParticipant = {
          id: lastMsg.id,
          username: lastMsg.username,
          display_name: lastMsg.display_name,
          is_vip: lastMsg.is_vip,
          is_mod: lastMsg.is_mod,
          is_sub: lastMsg.is_sub,
          joined_at: lastMsg.timestamp
        };
        
        setParticipants(prev => [...prev, newParticipant]);
        
        // Save to backend
        axios.post(`${API}/participants`, newParticipant).catch(console.error);
      }
    }
  }, [chatMessages, giveawayActive, giveawaySettings, participants]);
  
  // Timer effect
  useEffect(() => {
    if (giveawayActive && timerLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimerLeft(prev => {
          if (prev <= 1) {
            setGiveawayActive(false);
            clearInterval(timerRef.current);
            toast.info("Timer ended! Pick a winner.");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [giveawayActive]);
  
  // Auto-scroll chat
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [chatMessages]);
  
  // Apply theme
  useEffect(() => {
    document.body.className = settings.theme === "light" ? "theme-light" : "";
    if (settings.obs_mode) {
      document.body.classList.add("obs-mode");
    }
    
    // Apply CSS variables
    const root = document.documentElement;
    if (settings.background_colors) {
      root.style.setProperty("--bg-gradient-1", settings.background_colors[0]);
      root.style.setProperty("--bg-gradient-2", settings.background_colors[1]);
      root.style.setProperty("--bg-gradient-3", settings.background_colors[2]);
    }
    if (settings.title_gradient) {
      root.style.setProperty("--title-gradient-1", settings.title_gradient[0]);
      root.style.setProperty("--title-gradient-2", settings.title_gradient[1]);
    }
    root.style.setProperty("--primary", settings.primary_color);
  }, [settings]);
  
  // Handlers
  const startGiveaway = () => {
    setGiveawayActive(true);
    setTimerLeft(giveawaySettings.timer_seconds);
    toast.success("Giveaway started!");
  };
  
  const stopGiveaway = () => {
    setGiveawayActive(false);
    if (timerRef.current) clearInterval(timerRef.current);
    toast.info("Giveaway stopped");
  };
  
  const pickWinner = async () => {
    if (participants.length === 0) {
      toast.error("No participants!");
      return;
    }
    
    try {
      const response = await axios.post(`${API}/pick-winner?entry_mode=${giveawaySettings.entry_mode}`);
      
      if (response.data.error) {
        toast.error(response.data.error);
        return;
      }
      
      setCurrentWinner(response.data);
      setWinnerMessages([]);
      setShowWinnerModal(true);
      setWinners(prev => [response.data, ...prev]);
      setParticipants(prev => prev.filter(p => p.username !== response.data.username));
    } catch (error) {
      toast.error("Failed to pick winner");
    }
  };
  
  const handleReroll = async () => {
    setShowWinnerModal(false);
    await pickWinner();
  };
  
  const confirmWinner = () => {
    setShowWinnerModal(false);
    setCurrentWinner(null);
    setWinnerMessages([]);
    toast.success("Winner confirmed!");
  };
  
  const clearParticipants = async () => {
    try {
      await axios.delete(`${API}/participants`);
      setParticipants([]);
      toast.success("Participants cleared");
    } catch (error) {
      toast.error("Failed to clear participants");
    }
  };
  
  const exportWinners = () => {
    window.open(`${API}/winners/export`, "_blank");
  };
  
  const addForbiddenWord = () => {
    if (forbiddenInput.trim()) {
      setGiveawaySettings(prev => ({
        ...prev,
        forbidden_words: [...prev.forbidden_words, forbiddenInput.trim()]
      }));
      setForbiddenInput("");
    }
  };
  
  const removeForbiddenWord = (word) => {
    setGiveawaySettings(prev => ({
      ...prev,
      forbidden_words: prev.forbidden_words.filter(w => w !== word)
    }));
  };
  
  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };
  
  const handleRouletteWinner = (winner) => {
    const newWinner = {
      id: Date.now().toString(),
      username: winner.username,
      display_name: winner.display_name,
      entry_mode: "roulette",
      won_at: new Date().toISOString()
    };
    
    setCurrentWinner(newWinner);
    setWinnerMessages([]);
    setShowRouletteModal(false);
    setShowWinnerModal(true);
    
    axios.post(`${API}/winners`, newWinner)
      .then(() => {
        setWinners(prev => [newWinner, ...prev]);
        setParticipants(prev => prev.filter(p => p.username !== winner.username));
      })
      .catch(console.error);
  };
  
  return (
    <div className={`app-container min-h-screen ${settings.obs_mode ? "obs-mode" : ""}`} data-testid="app-container">
      <Toaster position="top-right" richColors />
      <Snowflakes settings={settings} />
      
      {/* Header */}
      {!settings.obs_mode && (
        <header className="fixed top-0 left-0 right-0 z-40 glass-card mx-4 mt-4 rounded-2xl px-6 py-3" data-testid="header">
          <div className="flex items-center justify-between">
            <h1 
              className="font-heading text-2xl md:text-3xl font-bold"
              style={{
                background: `linear-gradient(90deg, ${settings.title_gradient?.[0] || "#d946ef"}, ${settings.title_gradient?.[1] || "#ec4899"})`,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text"
              }}
              data-testid="app-title"
            >
              {CHANNEL_NAME}
            </h1>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMode("giveaway")}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all font-semibold ${
                  mode === "giveaway" ? "bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-lg" : "hover:bg-white/10 text-white/80"
                }`}
                data-testid="giveaway-mode-btn"
              >
                <Gift className="w-4 h-4" />
                🎁 Giveaway
              </button>
              <button
                onClick={() => setMode("roulette")}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all font-semibold ${
                  mode === "roulette" ? "bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white shadow-lg" : "hover:bg-white/10 text-white/80"
                }`}
                data-testid="roulette-mode-btn"
              >
                <RotateCw className="w-4 h-4" />
                🎡 Roulette
              </button>
            </div>
            
            <button
              onClick={() => setShowSettings(true)}
              className="glass-card p-3 rounded-full hover:bg-white/20 transition-all"
              data-testid="settings-btn"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>
      )}
      
      {/* Main Content */}
      <main className={`grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 ${settings.obs_mode ? "" : "pt-28"} h-screen overflow-hidden`}>
        {/* Left Panel - Settings */}
        {!settings.obs_mode && (
          <div className="lg:col-span-3 hidden lg:flex flex-col gap-4" data-testid="left-panel">
            <div className="glass-card p-6 flex flex-col gap-4">
              <h2 className="font-heading text-xl font-semibold flex items-center gap-2">
                {mode === "giveaway" ? (
                  <>
                    <Gift className="w-5 h-5 text-fuchsia-400" />
                    Giveaway Settings
                  </>
                ) : (
                  <>
                    <RotateCw className="w-5 h-5 text-fuchsia-400" />
                    Roulette Settings
                  </>
                )}
              </h2>
              
              {mode === "giveaway" ? (
                <>
                  {/* Timer Input */}
                  <div className="space-y-2">
                    <Label className="text-sm text-white/70">Timer (seconds)</Label>
                    <Input
                      type="number"
                      value={giveawaySettings.timer_seconds}
                      onChange={(e) => setGiveawaySettings(prev => ({
                        ...prev,
                        timer_seconds: parseInt(e.target.value) || 300
                      }))}
                      className="glass-input"
                      disabled={giveawayActive}
                      data-testid="timer-input"
                    />
                  </div>
                  
                  {/* Entry Mode */}
                  <div className="space-y-2">
                    <Label className="text-sm text-white/70">Entry Mode</Label>
                    <Select
                      value={giveawaySettings.entry_mode}
                      onValueChange={(v) => setGiveawaySettings(prev => ({ ...prev, entry_mode: v }))}
                      disabled={giveawayActive}
                    >
                      <SelectTrigger className="glass-input" data-testid="entry-mode-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any Message</SelectItem>
                        <SelectItem value="plus">+ Only</SelectItem>
                        <SelectItem value="join">!join Command</SelectItem>
                        <SelectItem value="keyword">Keyword</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* Keyword Input */}
                  {giveawaySettings.entry_mode === "keyword" && (
                    <div className="space-y-2">
                      <Label className="text-sm text-white/70">Keyword</Label>
                      <Input
                        type="password"
                        value={giveawaySettings.keyword}
                        onChange={(e) => setGiveawaySettings(prev => ({ ...prev, keyword: e.target.value }))}
                        className="glass-input"
                        placeholder="Enter keyword..."
                        disabled={giveawayActive}
                        data-testid="keyword-input"
                      />
                    </div>
                  )}
                  
                  {/* Forbidden Words */}
                  <div className="space-y-2">
                    <Label className="text-sm text-white/70">Forbidden Words</Label>
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        value={forbiddenInput}
                        onChange={(e) => setForbiddenInput(e.target.value)}
                        className="glass-input flex-1"
                        placeholder="Add word..."
                        data-testid="forbidden-input"
                      />
                      <button onClick={addForbiddenWord} className="btn-ghost px-3" data-testid="add-forbidden-btn">
                        +
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {giveawaySettings.forbidden_words.map((word, i) => (
                        <span
                          key={i}
                          className="blur-text bg-black/30 px-2 py-1 rounded text-sm flex items-center gap-1 cursor-pointer hover:blur-none"
                          onClick={() => removeForbiddenWord(word)}
                        >
                          {word}
                          <X className="w-3 h-3" />
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  {/* Timer Display */}
                  {giveawayActive && (
                    <div className="text-center py-4 glass-card rounded-lg">
                      <div className="text-sm text-white/50 mb-1">Time Remaining</div>
                      <div className="text-3xl font-mono font-bold gradient-text" data-testid="timer-display">
                        {formatTime(timerLeft)}
                      </div>
                    </div>
                  )}
                  
                  {/* Action Buttons */}
                  <div className="space-y-2 mt-4">
                    {!giveawayActive ? (
                      <button
                        onClick={startGiveaway}
                        className="btn-primary w-full flex items-center justify-center gap-2"
                        data-testid="start-giveaway-btn"
                      >
                        <Sparkles className="w-4 h-4" />
                        Start Giveaway
                      </button>
                    ) : (
                      <button
                        onClick={stopGiveaway}
                        className="btn-ghost w-full border-red-500/50 text-red-400 hover:bg-red-500/10"
                        data-testid="stop-giveaway-btn"
                      >
                        Stop Giveaway
                      </button>
                    )}
                    
                    <button
                      onClick={pickWinner}
                      className="btn-primary w-full flex items-center justify-center gap-2"
                      disabled={participants.length === 0}
                      data-testid="pick-winner-btn"
                    >
                      <Trophy className="w-4 h-4" />
                      Pick Winner
                    </button>
                    
                    <button
                      onClick={clearParticipants}
                      className="btn-ghost w-full text-sm"
                      disabled={giveawayActive}
                      data-testid="clear-participants-btn"
                    >
                      Reset Participants
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {/* Roulette Mode Content */}
                  <p className="text-sm text-white/60">
                    Spin the wheel to pick a random winner from participants!
                  </p>
                  
                  <div className="text-center py-4 glass-card rounded-lg">
                    <div className="text-sm text-white/50 mb-1">Participants</div>
                    <div className="text-3xl font-mono font-bold gradient-text">
                      {participants.length}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => setShowRouletteModal(true)}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                    disabled={participants.length === 0}
                    data-testid="open-roulette-btn"
                  >
                    <RotateCw className="w-4 h-4" />
                    Spin Wheel
                  </button>
                  
                  <button
                    onClick={clearParticipants}
                    className="btn-ghost w-full text-sm"
                    data-testid="clear-participants-roulette-btn"
                  >
                    Reset Participants
                  </button>
                </>
              )}
            </div>
          </div>
        )}
        
        {/* Center Panel - Chat */}
        <div className={`${settings.obs_mode ? "col-span-12" : "lg:col-span-6"} flex flex-col gap-4`}>
          {!settings.obs_mode && (
            <div className="glass-card p-6 flex-1 flex flex-col" data-testid="chat-panel">
              <h2 className="font-heading text-xl font-semibold flex items-center gap-2 mb-4">
                <MessageSquare className="w-5 h-5 text-fuchsia-400" />
                Twitch Chat
                <span className="text-sm font-normal text-white/50 ml-auto">
                  #{CHANNEL_NAME}
                </span>
              </h2>
              
              <ScrollArea className="flex-1 pr-4" ref={chatRef}>
                <div className="space-y-1" data-testid="chat-messages">
                  {chatMessages.map((msg) => (
                    <ChatMessage
                      key={msg.id}
                      message={msg}
                      forbiddenWords={giveawaySettings.forbidden_words}
                    />
                  ))}
                  {chatMessages.length === 0 && (
                    <div className="text-center text-white/40 py-8">
                      Waiting for chat messages...
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          )}
        </div>
        
        {/* Right Panel - Participants & Winners */}
        {!settings.obs_mode && (
          <div className="lg:col-span-3 flex flex-col gap-4" data-testid="right-panel">
            {/* Participants */}
            <div className="glass-card p-6 flex-1 flex flex-col">
              <h2 className="font-heading text-xl font-semibold flex items-center gap-2 mb-4">
                <Users className="w-5 h-5 text-fuchsia-400" />
                Participants
                <span className="ml-auto bg-fuchsia-600 px-2 py-0.5 rounded-full text-sm">
                  {participants.length}
                </span>
              </h2>
              
              <ScrollArea className="flex-1">
                <div className="space-y-2" data-testid="participants-list">
                  {participants.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-black/20 text-sm"
                    >
                      {p.is_mod && <span className="badge-mod text-xs px-1.5 py-0.5 rounded text-white">M</span>}
                      {p.is_vip && <span className="badge-vip text-xs px-1.5 py-0.5 rounded text-white">V</span>}
                      {p.is_sub && <span className="badge-sub text-xs px-1.5 py-0.5 rounded text-white">S</span>}
                      <span>{p.display_name}</span>
                    </div>
                  ))}
                  {participants.length === 0 && (
                    <div className="text-center text-white/40 py-4 text-sm">
                      No participants yet
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
            
            {/* Winner History */}
            <div className="glass-card p-6 max-h-64 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-heading text-lg font-semibold flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-400" />
                  Winners
                </h2>
                <button
                  onClick={exportWinners}
                  className="btn-ghost p-2 text-sm"
                  title="Export to CSV"
                  data-testid="export-winners-btn"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
              
              <ScrollArea className="flex-1">
                <div className="space-y-2" data-testid="winners-list">
                  {winners.map((w) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-black/20 text-sm"
                    >
                      <span className="font-medium">{w.display_name}</span>
                      <span className={`text-xs ${w.responded ? "text-green-400" : "text-white/40"}`}>
                        {w.responded ? "✓" : "-"}
                      </span>
                    </div>
                  ))}
                  {winners.length === 0 && (
                    <div className="text-center text-white/40 py-4 text-sm">
                      No winners yet
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}
      </main>
      
      {/* Modals */}
      <SettingsModal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        settings={settings}
        onSettingsChange={setSettings}
      />
      
      <WinnerModal
        isOpen={showWinnerModal}
        onClose={() => setShowWinnerModal(false)}
        winner={currentWinner}
        onConfirm={confirmWinner}
        onReroll={handleReroll}
        settings={settings}
        winnerMessages={winnerMessages}
      />
      
      <RouletteModal
        isOpen={showRouletteModal}
        onClose={() => setShowRouletteModal(false)}
        participants={participants}
        onWinnerSelected={handleRouletteWinner}
        settings={settings}
      />
    </div>
  );
}

export default App;
