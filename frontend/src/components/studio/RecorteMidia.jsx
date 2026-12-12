import React from 'react';

// Trecho da mídia recortado numa área: usado pela lupa da webcam e pela prévia do Podcast.
// ``espelho``: não toca sozinho; quem segue o player (a prévia da Revisão) acha pelo data-espelho.
export function RecorteMidia({ box, mediaUrl, videoRef, onError, espelho = false }) {
  return (
    <video
      ref={videoRef}
      src={mediaUrl}
      autoPlay={!espelho} loop={!espelho} muted playsInline
      data-espelho={espelho || undefined} preload={espelho ? 'auto' : undefined}
      className="absolute max-w-none"
      style={{
        width: `${100 * (100 / box.width)}%`,
        height: `${100 * (100 / box.height)}%`,
        left: `-${box.x * (100 / box.width)}%`,
        top: `-${box.y * (100 / box.height)}%`,
      }}
      onError={onError}
    />
  );
}
