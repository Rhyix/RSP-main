import { memo, useEffect, useMemo, useState } from 'react'
import Particles, { initParticlesEngine } from '@tsparticles/react'
import { loadSlim } from '@tsparticles/slim'

const ParticleBackground = () => {
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine)
    }).then(() => {
      setIsReady(true)
    })
  }, [])

  const options = useMemo(
    () => ({
      fullScreen: { enable: false },
      fpsLimit: 165,
      detectRetina: true,
      pauseOnBlur: true,
      pauseOnOutsideViewport: true,
      background: {
        color: { value: 'transparent' },
      },
      interactivity: {
        detectsOn: 'window',
        events: {
          onHover: {
            enable: true,
            mode: 'repulse',
          },
          onClick: {
            enable: false,
            mode: 'push',
          },
          resize: {
            enable: true,
          },
        },
        modes: {
          repulse: {
            distance: 120,
            duration: 0.85,
            speed: 1,
          },
          push: {
            quantity: 6,
          },
        },
      },
      particles: {
        number: {
          value: 280,
          density: {
            enable: true,
            area: 1100,
          },
        },
        color: {
          value: ['#2563eb', '#3b82f6', '#8b5cf6', '#d946ef', '#ef4444'],
        },
        shape: {
          type: ['line', 'circle'],
        },
        size: {
          value: { min: 0.9, max: 2.4 },
        },
        opacity: {
          value: { min: 0.4, max: 0.95 },
        },
        rotate: {
          value: { min: 0, max: 360 },
          direction: 'random',
          animation: {
            enable: true,
            speed: 6,
            sync: false,
          },
        },
        move: {
          enable: true,
          speed: { min: 0.15, max: 0.65 },
          direction: 'none',
          random: true,
          straight: false,
          outModes: {
            default: 'out',
          },
        },
        links: {
          enable: false,
        },
      },
      responsive: [
        {
          maxWidth: 1024,
          options: {
            particles: {
              number: {
                value: 190,
              },
            },
          },
        },
        {
          maxWidth: 640,
          options: {
            particles: {
              number: {
                value: 130,
              },
              move: {
                speed: { min: 0.1, max: 0.45 },
              },
            },
          },
        },
      ],
    }),
    [],
  )

  if (!isReady) {
    return null
  }

  return (
    <Particles
      id="antigravity-background"
      options={options}
      className="fixed inset-0 z-0"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%' }}
    />
  )
}

export default memo(ParticleBackground)
