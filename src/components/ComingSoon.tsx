'use client'

import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { VinylRecord } from './VinylRecord'
import { tracks } from '@/contexts/AudioContext'

export default function ComingSoon() {
  const player = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const track = tracks[index]

  function toggleMusic() {
    const audio = player.current!
    if (audio.paused) void audio.play().catch(() => setPlaying(false))
    else audio.pause()
  }

  useEffect(() => {
    const audio = player.current!
    audio.volume = 0.35

    // Retry on a user gesture if the browser blocks audible autoplay.
    const start = (event?: Event) => {
      if (event?.target instanceof Element && event.target.closest('button')) return
      if (audio.paused) void audio.play().catch(() => {})
    }
    const stopListening = () => {
      document.removeEventListener('click', start)
      document.removeEventListener('keydown', start)
    }
    document.addEventListener('click', start)
    document.addEventListener('keydown', start)
    audio.addEventListener('playing', stopListening)
    start()
    return () => {
      stopListening()
      audio.removeEventListener('playing', stopListening)
      audio.pause()
    }
  }, [index])

  return (
    <main className="relative isolate grid min-h-[100svh] place-items-center overflow-hidden bg-gradient-to-br from-primary via-secondary to-black px-4 py-12 text-center text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-20 bg-[url('/catalog-camera.JPG')] bg-cover bg-[position:35%_center] opacity-[0.45] sm:bg-center" />
      <div className="min-w-0">
        <div aria-hidden="true" className="relative mx-auto mb-6 h-32 w-64 bg-[url('/etnography-white.png')] bg-contain bg-center bg-no-repeat">
          <div className="absolute left-1/2 top-1/2 -z-10 aspect-square w-[min(90vw,24rem)] -translate-x-1/2 -translate-y-1/2 bg-[url('/Logo.png')] bg-contain bg-center bg-no-repeat opacity-20" />
        </div>
        <h1
          className="mb-6 text-[min(11vw,4.5rem)] font-bold leading-none tracking-tight drop-shadow-lg"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          Etnography
        </h1>
        <p className="text-xl font-medium drop-shadow-lg md:text-2xl">Доаѓа наскоро</p>
        <p lang="en" className="mt-2 text-lg drop-shadow-lg md:text-xl">Coming soon</p>
        <div className="mx-auto mt-10 flex max-w-sm items-center gap-3 rounded-3xl border border-white/20 bg-black/65 p-3 text-left backdrop-blur-sm">
          <div className="shrink-0">
            <VinylRecord isPlaying={playing} onClick={toggleMusic} />
          </div>
          <div className="flex-1 text-sm">
            <p className="font-semibold">{track.title}</p>
            <p className="text-white/75">{track.artist}</p>
          </div>
          <button type="button" onClick={toggleMusic}
            aria-label={playing ? 'Паузирај ја музиката' : 'Пушти музика'}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-black hover:bg-neutral-200">
            {playing ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </button>
        </div>
      </div>
      <audio ref={player} src={track.file}
        onEnded={() => setIndex(current => (current + 1) % tracks.length)}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} />
    </main>
  )
}
