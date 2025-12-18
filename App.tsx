
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { SUPERHERO_POWERS, LOADING_MESSAGES } from './constants';
import { SuperheroPower, AppStatus, GenerationResult } from './types';
import { transformToSuperhero } from './services/geminiService';

const App: React.FC = () => {
  const [status, setStatus] = useState<AppStatus>('IDLE');
  const [userImage, setUserImage] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('');
  const [selectedPower, setSelectedPower] = useState<SuperheroPower>(SUPERHERO_POWERS[0]);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState(LOADING_MESSAGES[0]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle loading message cycling
  useEffect(() => {
    let interval: number;
    if (status === 'GENERATING') {
      interval = window.setInterval(() => {
        setLoadingMsg(prev => {
          const currentIndex = LOADING_MESSAGES.indexOf(prev);
          return LOADING_MESSAGES[(currentIndex + 1) % LOADING_MESSAGES.length];
        });
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [status]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Image size too large. Please keep it under 5MB.");
        return;
      }
      setImageMimeType(file.type);
      const reader = new FileReader();
      reader.onloadend = () => {
        setUserImage(reader.result as string);
        setStatus('IDLE');
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateHero = async () => {
    if (!userImage) return;
    
    setStatus('GENERATING');
    setError(null);

    try {
      const resultUrl = await transformToSuperhero(
        userImage,
        imageMimeType,
        selectedPower.prompt
      );

      if (resultUrl) {
        setResult({
          imageUrl: resultUrl,
          prompt: selectedPower.prompt
        });
        setStatus('RESULT');
      } else {
        throw new Error("No image data returned from AI");
      }
    } catch (err: any) {
      setError(err.message || "Failed to forge your superhero. Please try again.");
      setStatus('IDLE');
    }
  };

  const handleShare = async () => {
    if (!result?.imageUrl) return;
    
    try {
      const response = await fetch(result.imageUrl);
      const blob = await response.blob();
      const file = new File([blob], 'my-superhero.png', { type: 'image/png' });

      if (navigator.share) {
        await navigator.share({
          files: [file],
          title: 'I became a Superhero!',
          text: 'Generated with HeroForge AI',
        });
      } else {
        // Fallback: Download
        const link = document.createElement('a');
        link.href = result.imageUrl;
        link.download = 'my-superhero.png';
        link.click();
      }
    } catch (err) {
      console.error("Sharing failed", err);
    }
  };

  const shareToFacebook = () => {
    // Note: Direct image sharing via URL requires a hosted image.
    // For local blobs/base64, we share the app link and prompt the user to upload their downloaded hero.
    const navUrl = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(window.location.href);
    window.open(navUrl, '_blank', 'width=600,height=400');
  };

  const reset = () => {
    setStatus('IDLE');
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen flex flex-col items-center pb-12">
      {/* Header */}
      <header className="w-full py-8 px-4 text-center bg-gradient-to-b from-slate-900 to-transparent">
        <h1 className="hero-font text-6xl md:text-8xl text-yellow-400 drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)] mb-2 uppercase italic">
          HeroForge AI
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto">
          Unleash your hidden potential. Transform any photo into a legendary defender of justice.
        </p>
      </header>

      <main className="w-full max-w-4xl px-4 flex-grow flex flex-col gap-8">
        {status === 'GENERATING' ? (
          <div className="flex flex-col items-center justify-center py-24 animate-pulse">
            <div className="w-32 h-32 mb-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin"></div>
            <h2 className="hero-font text-4xl text-yellow-400 mb-4">{loadingMsg}</h2>
            <p className="text-slate-500 italic">This usually takes about 20-30 seconds...</p>
          </div>
        ) : status === 'RESULT' && result ? (
          <div className="flex flex-col items-center gap-8 animate-in fade-in zoom-in duration-700">
             <div className="relative group overflow-hidden rounded-2xl shadow-2xl border-4 border-yellow-400">
                <img 
                  src={result.imageUrl} 
                  alt="Your Superhero" 
                  className="w-full max-w-md aspect-square object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                  <span className="hero-font text-3xl text-white tracking-widest">{selectedPower.name}</span>
                </div>
             </div>

             <div className="flex flex-wrap justify-center gap-4 w-full">
                <button 
                  onClick={handleShare}
                  className="flex-1 min-w-[150px] bg-yellow-400 hover:bg-yellow-500 text-slate-900 hero-font text-2xl py-4 rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
                >
                   🚀 Share Hero
                </button>
                <button 
                  onClick={shareToFacebook}
                  className="flex-1 min-w-[150px] bg-[#1877F2] hover:bg-[#166fe5] text-white hero-font text-2xl py-4 rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
                >
                  <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                  Share FB
                </button>
                <button 
                  onClick={() => {
                    const link = document.createElement('a');
                    link.href = result.imageUrl;
                    link.download = 'my-superhero.png';
                    link.click();
                  }}
                  className="flex-1 min-w-[150px] bg-slate-700 hover:bg-slate-600 text-white hero-font text-2xl py-4 rounded-xl shadow-lg transition-transform active:scale-95"
                >
                  💾 Save
                </button>
                <button 
                  onClick={reset}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-slate-400 hero-font text-xl py-3 rounded-xl transition-all"
                >
                  Create Another
                </button>
             </div>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {/* Step 1: Upload */}
            <section className="bg-slate-800/50 p-8 rounded-3xl border border-slate-700 flex flex-col items-center shadow-xl">
              <div className="w-full flex items-center gap-4 mb-6">
                <span className="w-10 h-10 rounded-full bg-yellow-400 text-slate-900 flex items-center justify-center font-bold">1</span>
                <h2 className="hero-font text-3xl">Upload Your Photo</h2>
              </div>
              
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={`w-full max-w-md aspect-square rounded-2xl border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-slate-800/80 group ${userImage ? 'border-yellow-400' : 'border-slate-600'}`}
              >
                {userImage ? (
                  <div className="relative w-full h-full p-2">
                    <img src={userImage} className="w-full h-full object-cover rounded-xl" alt="Preview" />
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 rounded-xl">
                      <p className="text-white font-bold">Change Photo</p>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="text-6xl mb-4 group-hover:scale-110 transition-transform">📸</div>
                    <p className="text-slate-400 text-center px-6">Click to upload your portrait.<br/><span className="text-sm opacity-50">Clear faces work best!</span></p>
                  </>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*" 
                  onChange={handleFileChange}
                />
              </div>
            </section>

            {/* Step 2: Choose Power */}
            <section className="bg-slate-800/50 p-8 rounded-3xl border border-slate-700 flex flex-col shadow-xl">
              <div className="w-full flex items-center gap-4 mb-6">
                <span className="w-10 h-10 rounded-full bg-yellow-400 text-slate-900 flex items-center justify-center font-bold">2</span>
                <h2 className="hero-font text-3xl">Choose Your Archetype</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {SUPERHERO_POWERS.map((power) => (
                  <button
                    key={power.id}
                    onClick={() => setSelectedPower(power)}
                    className={`p-4 rounded-2xl text-left transition-all border-2 flex flex-col gap-2 relative overflow-hidden group ${
                      selectedPower.id === power.id 
                      ? 'border-yellow-400 bg-slate-700 ring-2 ring-yellow-400/20' 
                      : 'border-slate-700 bg-slate-900/50 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between z-10">
                      <span className="text-3xl">{power.icon}</span>
                      <div className={`w-3 h-3 rounded-full bg-gradient-to-r ${power.color}`}></div>
                    </div>
                    <h3 className="hero-font text-xl z-10">{power.name}</h3>
                    <p className="text-xs text-slate-400 leading-tight z-10">{power.description}</p>
                    
                    {/* Background accent */}
                    {selectedPower.id === power.id && (
                       <div className={`absolute -right-4 -bottom-4 w-16 h-16 rounded-full blur-2xl opacity-40 bg-gradient-to-r ${power.color}`}></div>
                    )}
                  </button>
                ))}
              </div>
            </section>

            {/* Error Message */}
            {error && (
              <div className="bg-red-500/10 border border-red-500 text-red-400 p-4 rounded-xl text-center">
                {error}
              </div>
            )}

            {/* CTA */}
            <button
              disabled={!userImage}
              onClick={generateHero}
              className={`w-full py-6 rounded-2xl hero-font text-4xl shadow-2xl transition-all relative overflow-hidden group ${
                userImage 
                ? 'bg-yellow-400 hover:bg-yellow-500 text-slate-900 cursor-pointer' 
                : 'bg-slate-700 text-slate-500 cursor-not-allowed opacity-50'
              }`}
            >
              <span className="relative z-10">FORGE MY HERO!</span>
              {userImage && (
                <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 skew-x-12"></div>
              )}
            </button>
          </div>
        )}
      </main>

      <footer className="w-full py-8 px-4 text-center mt-auto">
        <p className="text-slate-600 text-sm">
          Built with Gemini AI &middot; For Heroic Purposes Only
        </p>
      </footer>
    </div>
  );
};

export default App;
