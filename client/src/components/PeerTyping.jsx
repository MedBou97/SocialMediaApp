import React from "react";

const PeerTyping = () => {
  return (
    <div className="text-gray-500">
      <span className="mr-0.5 text-xs">Typing</span>
      <span className="inline-flex items-center gap-0.5 text-xs">
        <span className="animate-pulse">●</span>
        <span className="animate-pulse [animation-delay:120ms]">●</span>
        <span className="animate-pulse [animation-delay:240ms]">●</span>
      </span>
    </div>
  );
};

export default PeerTyping;
