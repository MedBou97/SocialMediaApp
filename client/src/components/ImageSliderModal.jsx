// src/components/ImageSliderModal .jsx
import { useEffect, useState, useCallback } from "react";
import { FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";

export default function ImageSliderModal({
  isOpen,
  images = [],
  startIndex = 0,
  onClose,
}) {
  const [idx, setIdx] = useState(startIndex);

  // Keep index in range & sync with opener
  useEffect(() => {
    if (isOpen) setIdx(Math.min(Math.max(0, startIndex), images.length - 1));
  }, [isOpen, startIndex, images.length]);

  // Prevent body scroll while open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => (document.body.style.overflow = prev);
  }, [isOpen]);

  const go = useCallback(
    (dir) => {
      setIdx((p) => (p + dir + images.length) % images.length);
    },
    [images.length]
  );

  // Keyboard controls
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose, go]);

  // Basic swipe (mobile)
  useEffect(() => {
    if (!isOpen) return;
    let startX = 0;
    const onTouchStart = (e) => (startX = e.touches[0].clientX);
    const onTouchEnd = (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(dx > 0 ? -1 : 1);
    };
    const el = document.getElementById("image-slider-modal-pad");
    if (!el) return;
    el.addEventListener("touchstart", onTouchStart);
    el.addEventListener("touchend", onTouchEnd);
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [isOpen, go]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        id="image-slider-modal-pad"
        className="relative w-full max-w-4xl max-h-[90vh] flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute -top-2 right-0 translate-y-[-100%] text-white/90 hover:text-white"
          aria-label="Close"
        >
          <FiX className="w-7 h-7" />
        </button>

        {/* Image */}
        {images[idx] && (
          <img
            src={images[idx].url}
            alt={`image-${idx + 1}`}
            className="max-h-[50vh] w-auto object-contain rounded-lg"
            draggable={false}
            loading="lazy"
          />
        )}

        {/* Arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={() => go(-1)}
              className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow"
              aria-label="Previous"
            >
              <FiChevronLeft className="w-6 h-6" />
            </button>
            <button
              onClick={() => go(1)}
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white rounded-full p-2 shadow"
              aria-label="Next"
            >
              <FiChevronRight className="w-6 h-6" />
            </button>
          </>
        )}

        {/* Dots */}
        {images.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={`h-2 w-2 rounded-full ${
                  i === idx ? "bg-white" : "bg-white/50"
                }`}
                aria-label={`Go to ${i + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
